const MAX_IMAGE_WIDTH = 1600;
const COMPRESS_QUALITY = 0.82;
const SKIP_COMPRESS_BYTES = 300 * 1024; // 300 KB
const COMPRESSIBLE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

/**
 * Resize and compress JPG/PNG/WebP images in the browser before uploading to R2.
 * Leaves GIFs, videos, and already-small images untouched.
 */
async function compressImageIfNeeded(file) {
  if (!file || !COMPRESSIBLE_TYPES.has(file.type)) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const { naturalWidth: w, naturalHeight: h } = img;
      if (!w || !h) {
        resolve(file);
        return;
      }

      if (w <= MAX_IMAGE_WIDTH && file.size <= SKIP_COMPRESS_BYTES) {
        resolve(file);
        return;
      }

      const scale = w > MAX_IMAGE_WIDTH ? MAX_IMAGE_WIDTH / w : 1;
      const targetW = Math.round(w * scale);
      const targetH = Math.round(h * scale);

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, targetW, targetH);

      const outputType = 'image/webp';
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const baseName = (file.name || 'image').replace(/\.[^.]+$/, '');
          const compressedFile = new File([blob], `${baseName}.webp`, {
            type: outputType,
            lastModified: Date.now(),
          });
          resolve(compressedFile);
        },
        outputType,
        COMPRESS_QUALITY
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export function isVideoMediaUrl(rawUrl = '') {
  const clean = String(rawUrl || '').split('?')[0].toLowerCase();
  return /\.(mp4|mov|webm|m4v|3gp|ogv)$/.test(clean);
}

/**
 * Upload an image or video directly to the Cloudflare Worker + R2 endpoint.
 * Uses relative `/api/upload` by default (same-origin on Cloudflare Workers).
 */
export async function uploadMediaToR2(file, { signal } = {}) {
  if (!file) {
    throw new Error('Không có tệp để tải lên.');
  }

  const isVideo =
    String(file.type || '').startsWith('video/') || isVideoMediaUrl(file.name || '');
  const maxBytes = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(
      `Tệp "${file.name}" vượt quá giới hạn ${isVideo ? '50 MB (video)' : '10 MB (ảnh)'}.`
    );
  }

  const endpoint = (import.meta.env.VITE_MEDIA_UPLOAD_URL || '/api/upload').trim();
  const readyFile = isVideo ? file : await compressImageIfNeeded(file);

  const formData = new FormData();
  formData.append('file', readyFile);

  let resp;
  try {
    resp = await fetch(endpoint, {
      method: 'POST',
      body: formData,
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error('Không thể kết nối tới dịch vụ tải ảnh (Cloudflare R2). Vui lòng thử lại.');
  }

  const text = await resp.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      `Dịch vụ tải ảnh trả về phản hồi không hợp lệ (HTTP ${resp.status}). Kiểm tra lại cấu hình Worker & R2 bucket.`
    );
  }

  if (!resp.ok || !data?.ok || !data?.url) {
    throw new Error(
      data?.error || `Tải ảnh lên thất bại (HTTP ${resp.status}). Vui lòng thử lại sau.`
    );
  }

  return data;
}

export function isR2MediaUrl(rawUrl = '') {
  const s = String(rawUrl || '').trim();
  return s.includes('/api/media/uploads/');
}

/**
 * Mirror any external image/video URL (including Google Drive share links)
 * straight into Cloudflare R2 via POST /api/mirror-to-r2.
 */
export async function mirrorMediaUrlToR2(sourceUrl, { signal } = {}) {
  const trimmed = String(sourceUrl || '').trim();
  if (!trimmed) {
    throw new Error('Không có đường dẫn ảnh để đồng bộ lên R2.');
  }
  if (isR2MediaUrl(trimmed)) {
    return { ok: true, url: trimmed, alreadyOnR2: true };
  }

  const baseUpload = (import.meta.env.VITE_MEDIA_UPLOAD_URL || '/api/upload').trim();
  const endpoint = baseUpload.endsWith('/api/upload')
    ? baseUpload.replace(/\/api\/upload$/, '/api/mirror-to-r2')
    : '/api/mirror-to-r2';

  let resp;
  try {
    resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sourceUrl: trimmed }),
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error('Không thể kết nối tới endpoint đồng bộ ảnh R2.');
  }

  const text = await resp.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Endpoint đồng bộ ảnh R2 trả về phản hồi không hợp lệ (HTTP ${resp.status}).`);
  }

  if (!resp.ok || !data?.ok || !data?.url) {
    throw new Error(data?.error || `Không thể đẩy ảnh nguồn lên R2 (HTTP ${resp.status}).`);
  }

  return data;
}
