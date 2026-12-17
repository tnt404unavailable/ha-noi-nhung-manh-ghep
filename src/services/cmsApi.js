const PUBLISHED_CACHE_KEY = 'hn_cms_published_v1';
const PUBLISHED_TTL_MS = 60 * 1000; // 60 seconds

export function getValidatedWebhookUrl() {
  const raw = (import.meta.env.VITE_SHEETS_WEBHOOK_URL || '').trim();
  if (!raw) {
    throw new Error(
      'Chưa cấu hình VITE_SHEETS_WEBHOOK_URL trong tệp .env.'
    );
  }
  if (!raw.endsWith('/exec')) {
    throw new Error(
      'URL VITE_SHEETS_WEBHOOK_URL không hợp lệ: phải kết thúc bằng "/exec" (Google Apps Script Web App).'
    );
  }
  return raw;
}

export function isCmsConfigured() {
  const raw = (import.meta.env.VITE_SHEETS_WEBHOOK_URL || '').trim();
  return Boolean(raw && raw.endsWith('/exec'));
}

export function clearPublishedPostsCache() {
  try {
    sessionStorage.removeItem(PUBLISHED_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function normalizeMediaUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  // Convert Google Drive share links: https://drive.google.com/file/d/FILE_ID/view...
  const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch && fileMatch[1]) {
    return `https://lh3.googleusercontent.com/d/${fileMatch[1]}`;
  }
  // Convert Google Drive open?id=FILE_ID or uc?id=FILE_ID
  const idMatch = trimmed.match(/drive\.google\.com\/(?:open|uc)\?[^#]*id=([a-zA-Z0-9_-]+)/);
  if (idMatch && idMatch[1]) {
    return `https://lh3.googleusercontent.com/d/${idMatch[1]}`;
  }
  return trimmed;
}

async function parseJsonSafely(resp, contextLabel) {
  const text = await resp.text();
  if (!text) {
    throw new Error(`${contextLabel}: Máy chủ trả về phản hồi rỗng (HTTP ${resp.status}).`);
  }
  try {
    return JSON.parse(text);
  } catch {
    const isHtml = text.trim().startsWith('<');
    const preview = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
    throw new Error(
      isHtml
        ? `${contextLabel}: Apps Script trả về trang HTML thay vì JSON (HTTP ${resp.status}). Kiểm tra lại quyền triển khai "Anyone" hoặc URL /exec. (${preview})`
        : `${contextLabel}: Phản hồi không phải JSON hợp lệ (${preview}).`
    );
  }
}

export function normalizeCmsPost(raw = {}) {
  const latNum =
    raw.lat !== '' && raw.lat !== null && raw.lat !== undefined ? Number(raw.lat) : null;
  const lngNum =
    raw.lng !== '' && raw.lng !== null && raw.lng !== undefined ? Number(raw.lng) : null;
  const hasValidCoords =
    typeof latNum === 'number' &&
    !Number.isNaN(latNum) &&
    typeof lngNum === 'number' &&
    !Number.isNaN(lngNum) &&
    latNum !== 0 &&
    lngNum !== 0;

  const placeName = String(raw.placeName || '').trim();
  const headline = String(raw.headline || '').trim() || placeName;

  return {
    id: String(raw.id || '').trim(),
    headline,
    sapo: String(raw.sapo || '').trim(),
    placeName,
    address: String(raw.address || '').trim(),
    category: String(raw.category || 'Góc Hà Nội').trim(),
    lat: hasValidCoords ? latNum : null,
    lng: hasValidCoords ? lngNum : null,
    story: String(raw.story || '').trim(),
    mediaUrl: normalizeMediaUrl(raw.mediaUrl),
    author: String(raw.author || 'Cộng tác viên').trim(),
    status: String(raw.status || 'Chờ duyệt').trim(),
    editorNote: String(raw.editorNote || '').trim(),
    commentCount: Number(raw.commentCount || 0) || 0,
    createdAt: raw.createdAt || raw.timestamp || '',
    updatedAt: raw.updatedAt || '',
  };
}

export function normalizeComment(raw = {}) {
  return {
    id: String(raw.id || raw.commentId || '').trim(),
    postId: String(raw.postId || '').trim(),
    nickname: String(raw.nickname || raw.author || 'Độc giả').trim(),
    content: String(raw.content || '').trim(),
    status: String(raw.status || 'Hiển thị').trim(),
    createdAt: String(raw.createdAt || raw.timestamp || '').trim(),
  };
}

export function normalizeLog(raw = {}) {
  return {
    id: String(raw.id || raw.logId || '').trim(),
    timestamp: String(raw.timestamp || raw.createdAt || '').trim(),
    actor: String(raw.actor || raw.user || 'Quản trị viên').trim(),
    action: String(raw.action || '').trim(),
    targetId: String(raw.targetId || raw.id || '').trim(),
    summary: String(raw.summary || raw.title || '').trim(),
    details: String(raw.details || raw.detail || raw.reason || '').trim(),
  };
}

/**
 * GET danh sách bài "Đã lên web" (không custom header để tránh CORS preflight).
 */
export async function fetchPublishedPosts({ signal, forceRefresh = false } = {}) {
  const baseUrl = getValidatedWebhookUrl();

  if (!forceRefresh) {
    try {
      const cachedRaw = sessionStorage.getItem(PUBLISHED_CACHE_KEY);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (parsed && Date.now() - parsed.savedAt < PUBLISHED_TTL_MS && Array.isArray(parsed.posts)) {
          return parsed.posts;
        }
      }
    } catch {
      // Ignore cache errors
    }
  }

  const targetUrl = forceRefresh
    ? `${baseUrl}?_t=${Date.now()}`
    : baseUrl;

  let resp;
  try {
    resp = await fetch(targetUrl, {
      method: 'GET',
      redirect: 'follow',
      cache: 'no-store',
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error('Không thể kết nối tới Google Sheet để tải bài viết công khai.');
  }

  const data = await parseJsonSafely(resp, 'Tải bài viết công khai');
  if (!resp.ok || data?.ok === false) {
    throw new Error(data?.error || `Lỗi tải bài viết công khai (HTTP ${resp.status}).`);
  }

  const rawList = Array.isArray(data.items)
    ? data.items
    : Array.isArray(data.posts)
    ? data.posts
    : Array.isArray(data.data)
    ? data.data
    : Array.isArray(data)
    ? data
    : [];

  const posts = rawList
    .map(normalizeCmsPost)
    .filter((p) => p.id && p.status === 'Đã lên web');

  try {
    sessionStorage.setItem(PUBLISHED_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), posts }));
  } catch {
    // Ignore cache errors
  }

  return posts;
}

/**
 * GET bình luận hiển thị của 1 bài viết (không custom header).
 */
export async function fetchComments(postId, { signal, forceRefresh = false } = {}) {
  const baseUrl = getValidatedWebhookUrl();
  if (!postId) return [];

  let targetUrl = `${baseUrl}?type=comments&postId=${encodeURIComponent(postId)}`;
  if (forceRefresh) {
    targetUrl += `&_t=${Date.now()}`;
  }

  let resp;
  try {
    resp = await fetch(targetUrl, {
      method: 'GET',
      redirect: 'follow',
      cache: 'no-store',
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error('Không thể tải bình luận lúc này.');
  }

  const data = await parseJsonSafely(resp, 'Tải bình luận');
  if (!resp.ok || data?.ok === false) {
    throw new Error(data?.error || 'Không thể đọc dữ liệu bình luận.');
  }

  const rawList = Array.isArray(data.comments)
    ? data.comments
    : Array.isArray(data.data)
    ? data.data
    : Array.isArray(data)
    ? data
    : [];

  return rawList.map(normalizeComment);
}

async function postAppsScript(payload, contextLabel, { signal } = {}) {
  const url = getValidatedWebhookUrl();
  let resp;
  try {
    resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow',
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error(`${contextLabel}: Không thể kết nối mạng tới Google Apps Script.`);
  }

  const data = await parseJsonSafely(resp, contextLabel);
  if (!resp.ok || !data?.ok) {
    throw new Error(data?.error || `${contextLabel} thất bại (HTTP ${resp.status}).`);
  }
  return data;
}

export async function submitComment({ postId, nickname, content }, { signal } = {}) {
  const data = await postAppsScript(
    { action: 'add_comment', postId, nickname, content },
    'Gửi bình luận',
    { signal }
  );
  clearPublishedPostsCache();
  return {
    ok: true,
    comment: normalizeComment(
      data.comment || {
        id: data.id || `BL-${Date.now()}`,
        postId,
        nickname,
        content,
        status: 'Hiển thị',
        createdAt: data.createdAt || new Date().toLocaleString('vi-VN'),
      }
    ),
  };
}

export async function fetchAdminData(adminKey, { signal } = {}) {
  if (!String(adminKey || '').trim()) {
    throw new Error('Vui lòng nhập mã PIN quản trị.');
  }

  const data = await postAppsScript(
    { action: 'list_admin', adminKey: String(adminKey).trim() },
    'Tải dữ liệu quản trị',
    { signal }
  );

  const rawItems = Array.isArray(data.items)
    ? data.items
    : Array.isArray(data.posts)
    ? data.posts
    : Array.isArray(data.rows)
    ? data.rows
    : Array.isArray(data.data)
    ? data.data
    : [];

  const rawComments = Array.isArray(data.comments) ? data.comments : [];
  const rawLogs = Array.isArray(data.logs) ? data.logs : [];

  return {
    items: rawItems.map(normalizeCmsPost),
    comments: rawComments.map(normalizeComment),
    logs: rawLogs.map(normalizeLog),
  };
}

export async function updateAdminPost(adminKey, payload, { signal } = {}) {
  const data = await postAppsScript(
    { action: 'update_post', adminKey: String(adminKey).trim(), ...payload },
    'Cập nhật bài viết',
    { signal }
  );
  clearPublishedPostsCache();
  return data;
}

export async function deleteAdminPost(adminKey, { id, reason = '' }, { signal } = {}) {
  const data = await postAppsScript(
    { action: 'delete_post', adminKey: String(adminKey).trim(), id, reason },
    'Xóa bài viết',
    { signal }
  );
  clearPublishedPostsCache();
  return data;
}

export async function moderateAdminComment(adminKey, { commentId, mode }, { signal } = {}) {
  const data = await postAppsScript(
    { action: 'moderate_comment', adminKey: String(adminKey).trim(), commentId, mode },
    'Kiểm duyệt bình luận',
    { signal }
  );
  clearPublishedPostsCache();
  return data;
}

const ITINERARY_CACHE_PREFIX = 'hn_itinerary_cache_v1:';
const ITINERARY_TTL_MS = 30 * 60 * 1000;

function normalizeItinerary(raw = {}) {
  const src = raw.itinerary || raw.result || raw;
  const rawStops = Array.isArray(src.stops) ? src.stops : [];
  const stops = rawStops.map((s, idx) => {
    const latNum = s.lat !== '' && s.lat !== null && s.lat !== undefined ? Number(s.lat) : null;
    const lngVal = s.lng ?? s.lon;
    const lngNum =
      lngVal !== '' && lngVal !== null && lngVal !== undefined ? Number(lngVal) : null;
    const hasCoords =
      typeof latNum === 'number' &&
      !Number.isNaN(latNum) &&
      typeof lngNum === 'number' &&
      !Number.isNaN(lngNum) &&
      latNum !== 0 &&
      lngNum !== 0;

    return {
      order: Number(s.order || idx + 1),
      time: String(s.time || s.timeSlot || '').trim(),
      placeName: String(s.placeName || s.name || '').trim(),
      address: String(s.address || '').trim(),
      reason: String(s.reason || '').trim(),
      tip: String(s.tip || '').trim(),
      lat: hasCoords ? latNum : null,
      lng: hasCoords ? lngNum : null,
      fromSite: Boolean(s.fromSite),
      postId: String(s.postId || '').trim(),
    };
  });

  return {
    title: String(src.title || 'Lộ trình gợi ý tại Hà Nội').trim(),
    duration: String(src.duration || '').trim(),
    vibe: String(src.vibe || '').replace(/·/g, '|').trim(),
    summary: String(src.summary || '').trim(),
    stops,
  };
}

/**
 * Gợi ý lộ trình Hà Nội bằng Gemini API thông qua Apps Script (cache theo từ khóa).
 */
export async function suggestItinerary(rawQuery, { signal } = {}) {
  const cleaned = String(rawQuery || '').trim();
  if (cleaned.length < 3) {
    throw new Error('Vui lòng nhập mô tả ngắn (tối thiểu 3 ký tự) để tạo lộ trình.');
  }

  const cacheKey = ITINERARY_CACHE_PREFIX + cleaned.toLowerCase();
  try {
    const cachedRaw = sessionStorage.getItem(cacheKey);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw);
      if (parsed && Date.now() - parsed.savedAt < ITINERARY_TTL_MS && parsed.itinerary) {
        return parsed.itinerary;
      }
    }
  } catch {
    // Ignore cache errors
  }

  const url = getValidatedWebhookUrl();
  let resp;
  try {
    resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow',
      body: JSON.stringify({ action: 'suggest_itinerary', query: cleaned }),
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error('Mạng yếu hoặc không thể kết nối tới máy chủ tạo lộ trình. Vui lòng thử lại.');
  }

  if (resp.status === 429) {
    throw new Error('Hệ thống đang quá tải hoặc hết hạn mức trong phút này. Vui lòng đợi ít phút rồi thử lại.');
  }

  const data = await parseJsonSafely(resp, 'Gợi ý lộ trình');
  if (!resp.ok || !data?.ok) {
    const msg = String(data?.error || '');
    if (msg.includes('429') || msg.toLowerCase().includes('rate') || msg.toLowerCase().includes('quota')) {
      throw new Error('Dịch vụ gợi ý lộ trình đang chạm giới hạn truy vấn. Vui lòng thử lại sau ít phút.');
    }
    if (msg.toLowerCase().includes('key') || msg.toLowerCase().includes('api_key')) {
      throw new Error('Chưa cấu hình khóa Gemini API trên Google Apps Script.');
    }
    throw new Error(msg || 'Không thể tạo lộ trình lúc này. Vui lòng thử lại.');
  }

  const itinerary = normalizeItinerary(data);
  if (!itinerary.stops.length) {
    throw new Error('Chưa tìm được điểm dừng phù hợp cho yêu cầu này. Hãy thử mô tả cụ thể hơn.');
  }

  try {
    sessionStorage.setItem(
      cacheKey,
      JSON.stringify({ savedAt: Date.now(), itinerary })
    );
  } catch {
    // Ignore cache errors
  }

  return itinerary;
}
