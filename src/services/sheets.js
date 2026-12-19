import { getValidatedWebhookUrl } from './cmsApi';

export async function submitContributionToSheet(payload, { signal } = {}) {
  const url = getValidatedWebhookUrl();

  let resp;
  try {
    resp = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      redirect: 'follow',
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
    const isHtml = text.trim().startsWith('<');
    throw new Error(
      isHtml
        ? `Máy chủ Apps Script trả về trang HTML thay vì JSON (HTTP ${resp.status}). Kiểm tra quyền triển khai "Anyone".`
        : 'Phản hồi từ máy chủ không phải JSON hợp lệ.'
    );
  }

  if (!resp.ok || !data?.ok) {
    throw new Error(
      data?.error || 'Hệ thống chưa thể ghi nhận câu chuyện lúc này. Vui lòng thử lại sau.'
    );
  }

  return data;
}
