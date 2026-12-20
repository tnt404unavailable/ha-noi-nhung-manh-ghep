// Hanoi Pins — Unified Cloudflare D1 + R2 Worker API Client
// Uses same-origin `/api/*` endpoints on Cloudflare Workers by default.
// Optionally override with `VITE_API_BASE_URL` for local testing against a live Worker.

const PUBLISHED_CACHE_KEY = 'hn_cms_published_v2';
const PUBLISHED_TTL_MS = 60 * 1000; // 60 seconds
const ITINERARY_CACHE_PREFIX = 'hn_itinerary_cache_v2:';
const ITINERARY_TTL_MS = 30 * 60 * 1000;

export function getApiBase() {
  return String(import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
}

export function getApiUrl(path) {
  const base = getApiBase();
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

// Kept for backward compatibility with existing callers
export function getValidatedWebhookUrl() {
  return getApiUrl('/api/posts');
}

export function isCmsConfigured() {
  return true;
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
  // Still display Google Drive links nicely if not mirrored yet
  const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch && fileMatch[1]) {
    return `https://lh3.googleusercontent.com/d/${fileMatch[1]}`;
  }
  const idMatch = trimmed.match(/drive\.google\.com\/(?:open|uc)\?[^#]*id=([a-zA-Z0-9_-]+)/);
  if (idMatch && idMatch[1]) {
    return `https://lh3.googleusercontent.com/d/${idMatch[1]}`;
  }
  return trimmed;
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

  const placeName = String(raw.placeName || raw.place_name || '').trim();
  const headline = String(raw.headline || '').trim() || placeName;

  return {
    id: String(raw.id || '').trim(),
    headline,
    sapo: String(raw.sapo || '').trim(),
    placeName,
    address: String(raw.address || '').trim(),
    category: String(raw.category || 'Tâm sự Hà Nội').trim(),
    lat: hasValidCoords ? latNum : null,
    lng: hasValidCoords ? lngNum : null,
    story: String(raw.story || '').trim(),
    mediaUrl: normalizeMediaUrl(raw.mediaUrl || raw.media_url),
    author: String(raw.author || 'Cộng tác viên').trim(),
    status: String(raw.status || 'Chờ duyệt').trim(),
    editorNote: String(raw.editorNote || raw.editor_note || '').trim(),
    commentCount: Number(raw.commentCount || raw.comment_count || 0) || 0,
    createdAt: raw.createdAt || raw.created_at || '',
    updatedAt: raw.updatedAt || raw.updated_at || '',
  };
}

export function normalizeComment(raw = {}) {
  return {
    id: String(raw.id || raw.commentId || '').trim(),
    postId: String(raw.postId || raw.post_id || '').trim(),
    nickname: String(raw.nickname || raw.author || 'Độc giả').trim(),
    content: String(raw.content || '').trim(),
    status: String(raw.status || 'Hiển thị').trim(),
    createdAt: String(raw.createdAt || raw.created_at || '').trim(),
  };
}

export function normalizeLog(raw = {}) {
  return {
    id: String(raw.id || '').trim(),
    timestamp: String(raw.timestamp || raw.createdAt || raw.created_at || '').trim(),
    actor: String(raw.actor || 'Admin').trim(),
    action: String(raw.action || '').trim(),
    targetId: String(raw.targetId || raw.target_id || '').trim(),
    summary: String(raw.summary || '').trim(),
    details: String(raw.details || '').trim(),
  };
}

async function parseJson(resp, contextLabel) {
  const text = await resp.text();
  if (!text) {
    throw new Error(`${contextLabel}: Máy chủ trả về phản hồi rỗng (HTTP ${resp.status}).`);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      `${contextLabel}: Phản hồi không phải JSON hợp lệ (HTTP ${resp.status}). Kiểm tra lại binding Cloudflare D1 (DB).`
    );
  }
}

async function postJson(path, body, contextLabel, { signal, adminKey } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (adminKey) headers['X-Admin-Pin'] = String(adminKey).trim();

  let resp;
  try {
    resp = await fetch(getApiUrl(path), {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error(`${contextLabel}: Không thể kết nối tới máy chủ Cloudflare Worker.`);
  }

  const data = await parseJson(resp, contextLabel);
  if (!resp.ok || data?.ok === false) {
    throw new Error(data?.error || `${contextLabel}: Thao tác thất bại (HTTP ${resp.status}).`);
  }
  return data;
}

export async function fetchPublishedPosts({ signal, forceRefresh = false } = {}) {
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

  const url = forceRefresh ? `${getApiUrl('/api/posts')}?_t=${Date.now()}` : getApiUrl('/api/posts');
  let resp;
  try {
    resp = await fetch(url, { method: 'GET', cache: 'no-store', signal });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error('Không thể kết nối tới cơ sở dữ liệu bài viết.');
  }

  const data = await parseJson(resp, 'Tải bài viết công khai');
  if (!resp.ok || data?.ok === false) {
    throw new Error(data?.error || `Lỗi tải bài viết công khai (HTTP ${resp.status}).`);
  }

  const posts = (Array.isArray(data.items) ? data.items : [])
    .map(normalizeCmsPost)
    .filter((p) => p.id && p.status === 'Đã lên web');

  try {
    sessionStorage.setItem(PUBLISHED_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), posts }));
  } catch {
    // Ignore storage errors
  }

  return posts;
}

export async function fetchComments(postId, { signal, forceRefresh = false } = {}) {
  if (!postId) return [];
  const url = `${getApiUrl('/api/comments')}?postId=${encodeURIComponent(postId)}${
    forceRefresh ? `&_t=${Date.now()}` : ''
  }`;
  let resp;
  try {
    resp = await fetch(url, { method: 'GET', cache: 'no-store', signal });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error('Không thể tải bình luận lúc này.');
  }
  const data = await parseJson(resp, 'Tải bình luận');
  if (!resp.ok || data?.ok === false) {
    throw new Error(data?.error || `Lỗi tải bình luận (HTTP ${resp.status}).`);
  }
  return (Array.isArray(data.items) ? data.items : []).map(normalizeComment);
}

export async function submitComment({ postId, nickname, content }, { signal } = {}) {
  const data = await postJson(
    '/api/comments',
    { postId, nickname, content },
    'Gửi bình luận',
    { signal }
  );
  clearPublishedPostsCache();
  return data;
}

export async function fetchAdminData(adminKey, { signal } = {}) {
  const data = await postJson(
    '/api/admin/data',
    { adminKey: String(adminKey).trim() },
    'Tải dữ liệu quản trị',
    { signal, adminKey }
  );
  return {
    items: (Array.isArray(data.items) ? data.items : []).map(normalizeCmsPost),
    comments: (Array.isArray(data.comments) ? data.comments : []).map(normalizeComment),
    logs: (Array.isArray(data.logs) ? data.logs : []).map(normalizeLog),
  };
}

export async function updateAdminPost(adminKey, payload, { signal } = {}) {
  const data = await postJson(
    '/api/admin/posts/update',
    { adminKey: String(adminKey).trim(), ...payload },
    'Cập nhật bài viết',
    { signal, adminKey }
  );
  clearPublishedPostsCache();
  return data;
}

export async function deleteAdminPost(adminKey, { id, reason = '' }, { signal } = {}) {
  const data = await postJson(
    '/api/admin/posts/delete',
    { adminKey: String(adminKey).trim(), id, reason },
    'Xóa bài viết',
    { signal, adminKey }
  );
  clearPublishedPostsCache();
  return data;
}

export async function moderateAdminComment(adminKey, { commentId, mode }, { signal } = {}) {
  const data = await postJson(
    '/api/admin/comments/moderate',
    { adminKey: String(adminKey).trim(), commentId, mode },
    'Kiểm duyệt bình luận',
    { signal, adminKey }
  );
  clearPublishedPostsCache();
  return data;
}

export async function aiReviewPost(adminKey, id, { signal } = {}) {
  const data = await postJson(
    '/api/admin/ai-review',
    { adminKey: String(adminKey).trim(), id },
    'AI duyệt bài',
    { signal, adminKey }
  );
  clearPublishedPostsCache();
  return data;
}

export async function mirrorAdminPostImage(adminKey, { id, mediaUrl }, { signal } = {}) {
  const data = await postJson(
    '/api/admin/mirror-image',
    { adminKey: String(adminKey).trim(), id, mediaUrl },
    'Đồng bộ ảnh lên R2',
    { signal, adminKey }
  );
  clearPublishedPostsCache();
  return data;
}

export function getAdminExportCsvUrl(adminKey) {
  return `${getApiUrl('/api/admin/export-csv')}?adminKey=${encodeURIComponent(
    String(adminKey || '').trim()
  )}`;
}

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
      reason: String(s.reason || s.description || '').trim(),
      tip: String(s.tip || s.note || '').trim(),
      lat: hasCoords ? latNum : null,
      lng: hasCoords ? lngNum : null,
      fromSite: Boolean(s.fromSite && s.postId),
      postId: s.postId ? String(s.postId).trim() : '',
    };
  });

  return {
    title: String(src.title || 'Lộ trình gợi ý tại Hà Nội').trim(),
    duration: String(src.duration || 'Nửa ngày').trim(),
    vibe: String(src.vibe || 'Thong thả').trim(),
    summary: String(src.summary || '').trim(),
    stops,
  };
}

export async function suggestItinerary(rawQuery, { signal } = {}) {
  const query = String(rawQuery || '').trim();
  if (!query) throw new Error('Vui lòng nhập nhu cầu hành trình.');

  const cacheKey = `${ITINERARY_CACHE_PREFIX}${query.toLowerCase()}`;
  try {
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed && Date.now() - parsed.savedAt < ITINERARY_TTL_MS && parsed.itinerary) {
        return parsed.itinerary;
      }
    }
  } catch {
    // Ignore cache errors
  }

  const data = await postJson('/api/itinerary', { query }, 'Gợi ý lộ trình', { signal });
  const itinerary = normalizeItinerary(data);

  try {
    sessionStorage.setItem(cacheKey, JSON.stringify({ savedAt: Date.now(), itinerary }));
  } catch {
    // Ignore cache errors
  }

  return itinerary;
}
