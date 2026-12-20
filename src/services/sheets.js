import { getApiUrl } from './cmsApi';

export async function submitContributionToSheet(payload, { signal } = {}) {
  let resp;
  try {
    resp = await fetch(getApiUrl('/api/posts'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error('Không thể kết nối tới máy chủ tiếp nhận. Vui lòng kiểm tra mạng và thử lại.');
  }

  const text = await resp.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      `Máy chủ trả về phản hồi không hợp lệ (HTTP ${resp.status}). Kiểm tra lại cấu hình Cloudflare D1.`
    );
  }

  if (!resp.ok || !data?.ok) {
    throw new Error(
      data?.error || 'Hệ thống chưa thể ghi nhận câu chuyện lúc này. Vui lòng thử lại sau.'
    );
  }

  return data;
}
