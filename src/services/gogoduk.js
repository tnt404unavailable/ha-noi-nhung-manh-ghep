const GOGODUK_BASE_URL = 'https://api.gogoduk.com';
const HANOI_FOCUS = { lat: 21.0285, lon: 105.8542 };
const CACHE_PREFIX = 'gogoduk_cache_v2:';
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

function getApiKey() {
  return (import.meta.env.VITE_GOGODUK_API_KEY || '').trim();
}

function normalizeHanoiQuery(rawQuery) {
  const cleaned = String(rawQuery || '').trim();
  if (!cleaned) return '';
  const lower = cleaned.toLowerCase();
  const hasHanoi = lower.includes('hà nội') || lower.includes('ha noi');
  return hasHanoi ? cleaned : `${cleaned}, Hà Nội`;
}

function readCache(key) {
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.savedAt !== 'number') return null;
    if (Date.now() - parsed.savedAt > CACHE_TTL_MS) {
      sessionStorage.removeItem(CACHE_PREFIX + key);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCache(key, data) {
  try {
    sessionStorage.setItem(
      CACHE_PREFIX + key,
      JSON.stringify({ savedAt: Date.now(), data })
    );
  } catch {
    // Ignore storage quota errors
  }
}

function mapHttpError(status, payload) {
  if (status === 401 || status === 403) {
    return 'Khóa GoGoDuk API không hợp lệ hoặc thiếu quyền geocoding:read.';
  }
  if (status === 429) {
    const retry = payload?.retry_after ? ` Vui lòng thử lại sau ${payload.retry_after} giây.` : '';
    return `Đã hết hạn mức truy vấn GoGoDuk trong ngày hoặc phút này.${retry}`;
  }
  if (status === 400) {
    return 'Từ khóa tìm kiếm chưa hợp lệ (cần tối thiểu 2 ký tự).';
  }
  return payload?.error || 'Không thể tra cứu địa chỉ lúc này. Vui lòng thử lại.';
}

function createSessionToken() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export async function suggestHanoiAddresses(rawQuery, { signal } = {}) {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('Chưa cấu hình VITE_GOGODUK_API_KEY trong tệp .env.');
  }

  const trimmed = String(rawQuery || '').trim();
  if (trimmed.length < 2) {
    throw new Error('Vui lòng nhập ít nhất 2 ký tự để tìm địa chỉ.');
  }

  const queryWithHanoi = normalizeHanoiQuery(trimmed);
  const cacheKey = `suggest:${queryWithHanoi.toLowerCase()}`;
  const cached = readCache(cacheKey);
  if (cached) {
    return cached;
  }

  const sessionToken = createSessionToken();
  const params = new URLSearchParams({
    input: queryWithHanoi,
    lang: 'vi',
    country: 'VN',
    'focus.lat': String(HANOI_FOCUS.lat),
    'focus.lon': String(HANOI_FOCUS.lon),
    sessionToken,
  });

  let resp;
  try {
    resp = await fetch(`${GOGODUK_BASE_URL}/v1/suggest?${params.toString()}`, {
      headers: { 'X-API-Key': apiKey },
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error('Không thể kết nối mạng tới GoGoDuk API.');
  }

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(mapHttpError(resp.status, data));
  }

  const predictions = Array.isArray(data.predictions) ? data.predictions : [];
  if (predictions.length === 0) {
    throw new Error(`Không tìm thấy địa chỉ phù hợp cho "${trimmed}" tại Hà Nội.`);
  }

  const result = {
    query: queryWithHanoi,
    sessionToken,
    predictions,
  };
  writeCache(cacheKey, result);
  return result;
}

export async function resolveGoGoDukPlace(placeId, sessionToken, { signal } = {}) {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('Chưa cấu hình VITE_GOGODUK_API_KEY trong tệp .env.');
  }
  if (!placeId) {
    throw new Error('Thiếu mã địa điểm (placeId) để định vị.');
  }

  const cacheKey = `resolve:${placeId}`;
  const cached = readCache(cacheKey);
  if (cached) {
    return cached;
  }

  const params = new URLSearchParams({
    id: placeId,
    lang: 'vi',
  });
  if (sessionToken) {
    params.set('sessionToken', sessionToken);
  }

  let resp;
  try {
    resp = await fetch(`${GOGODUK_BASE_URL}/v1/place/resolve?${params.toString()}`, {
      headers: { 'X-API-Key': apiKey },
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error('Không thể kết nối mạng tới GoGoDuk API.');
  }

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(mapHttpError(resp.status, data));
  }

  const r = data.result;
  if (!r || typeof r.lat !== 'number' || typeof r.lon !== 'number') {
    throw new Error('Không lấy được tọa độ cho địa chỉ này.');
  }

  const normalized = {
    placeId: r.placeId,
    name: r.name,
    address: r.address,
    lat: r.lat,
    lon: r.lon,
    district: r.district || null,
    city: r.city || 'Thành phố Hà Nội',
    country: r.country || 'VN',
  };

  writeCache(cacheKey, normalized);
  return normalized;
}

export async function geocodeFirstHanoiMatch(rawQuery, { signal } = {}) {
  const { predictions, sessionToken } = await suggestHanoiAddresses(rawQuery, { signal });
  const first = predictions[0];
  return resolveGoGoDukPlace(first.placeId, sessionToken, { signal });
}
