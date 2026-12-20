const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB

const ALLOWED_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

function getCorsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const allowOrigin = origin || '*';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
  };
}

function jsonResponse(data, status = 200, request) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...(request ? getCorsHeaders(request) : {}),
    },
  });
}

function buildObjectKey(ext) {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const id = crypto.randomUUID();
  return `uploads/${year}/${month}/${id}.${ext}`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Preflight CORS for /api/upload
    if (request.method === 'OPTIONS' && url.pathname.startsWith('/api/')) {
      return new Response(null, { status: 204, headers: getCorsHeaders(request) });
    }

    // 1. Upload endpoint: POST /api/upload -> saves to R2 bucket
    if (request.method === 'POST' && url.pathname === '/api/upload') {
      if (!env.MEDIA_BUCKET) {
        return jsonResponse(
          {
            ok: false,
            error: 'Chưa gắn R2 bucket (MEDIA_BUCKET) trên Cloudflare Workers.',
          },
          500,
          request
        );
      }

      let formData;
      try {
        formData = await request.formData();
      } catch {
        return jsonResponse(
          { ok: false, error: 'Dữ liệu tải lên phải là multipart/form-data.' },
          400,
          request
        );
      }

      const file = formData.get('file');
      if (!file || typeof file === 'string') {
        return jsonResponse({ ok: false, error: 'Không tìm thấy tệp ảnh/video.' }, 400, request);
      }

      const mimeType = String(file.type || '').toLowerCase();
      const ext = ALLOWED_TYPES[mimeType];
      if (!ext) {
        return jsonResponse(
          {
            ok: false,
            error: 'Định dạng chưa hỗ trợ. Chỉ chấp nhận JPG, PNG, WebP, GIF, MP4 hoặc WebM.',
          },
          415,
          request
        );
      }

      const isVideo = mimeType.startsWith('video/');
      const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
      if (file.size > maxBytes) {
        const maxMb = isVideo ? 25 : 10;
        return jsonResponse(
          { ok: false, error: `Tệp vượt quá giới hạn ${maxMb} MB.` },
          413,
          request
        );
      }

      const key = buildObjectKey(ext);
      try {
        await env.MEDIA_BUCKET.put(key, file.stream(), {
          httpMetadata: {
            contentType: mimeType,
            cacheControl: 'public, max-age=31536000, immutable',
          },
        });
      } catch (err) {
        return jsonResponse(
          { ok: false, error: `Không thể lưu tệp lên R2: ${err?.message || 'Lỗi nội bộ'}` },
          500,
          request
        );
      }

      const publicUrl = `${url.origin}/api/media/${key}`;
      return jsonResponse({ ok: true, key, url: publicUrl }, 201, request);
    }

    // 2. Serve endpoint: GET /api/media/<key>
    if ((request.method === 'GET' || request.method === 'HEAD') && url.pathname.startsWith('/api/media/')) {
      if (!env.MEDIA_BUCKET) {
        return new Response('R2 bucket not configured', { status: 500 });
      }

      const key = decodeURIComponent(url.pathname.slice('/api/media/'.length));
      if (!key || key.includes('..') || !key.startsWith('uploads/')) {
        return new Response('Not Found', { status: 404 });
      }

      const object = await env.MEDIA_BUCKET.get(key);
      if (!object) {
        return new Response('Not Found', { status: 404 });
      }

      const headers = new Headers();
      object.writeHttpMetadata(headers);
      headers.set('ETag', object.httpEtag);
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      headers.set('Access-Control-Allow-Origin', '*');

      return new Response(request.method === 'HEAD' ? null : object.body, {
        status: 200,
        headers,
      });
    }

    // 3. Static Astro assets fallback
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Not Found', { status: 404 });
  },
};
