import { useRef, useState } from 'react';
import { CheckCircle2, ClipboardCheck, FileText, Globe, Loader2, MapPin, Upload } from 'lucide-react';
import HanoiMap from '../components/HanoiMap';
import ArticleView from '../components/ArticleView';
import { CONTRIBUTE_CATEGORIES } from '../data/places';
import { geocodeFirstHanoiMatch } from '../services/gogoduk';
import { submitContributionToSheet } from '../services/sheets';

const EDITORIAL_STEPS = [
  {
    step: 'Bước 01',
    title: 'Tiếp nhận đề xuất',
    desc: 'Bạn đọc gửi thông tin địa điểm, câu chuyện cá nhân và ảnh/video qua biểu mẫu (hoặc Google Forms ở bản mở rộng), không cần đăng ký tài khoản.',
    icon: FileText,
  },
  {
    step: 'Bước 02',
    title: 'Xác minh & Biên tập thủ công',
    desc: 'Nhóm biên tập kiểm tra lại địa chỉ, tọa độ thực tế tại Hà Nội, tính xác thực của thông tin và gọt giũa câu chữ giữ nguyên giọng kể.',
    icon: ClipboardCheck,
  },
  {
    step: 'Bước 03',
    title: 'Xuất bản lên bản đồ & chuyên mục',
    desc: 'Câu chuyện và điểm ghim được đưa vào kho dữ liệu biên tập (src/data/), gắn ghim lên Bản đồ số và hiển thị tại mục Hà Nội trong tôi.',
    icon: Globe,
  },
];

export default function ContributePage() {
  const [form, setForm] = useState({
    placeName: '',
    address: '',
    category: 'Tâm sự Hà Nội',
    story: '',
    mediaUrl: '',
    authorName: '',
    agreed: false,
    coords: null,
  });
  const [mediaPreview, setMediaPreview] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [geoPin, setGeoPin] = useState(null);
  const [submittedItem, setSubmittedItem] = useState(null);
  const [viewMode, setViewMode] = useState('edit'); // 'edit' | 'preview'
  const abortRef = useRef(null);
  const submitAbortRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setMediaPreview(url);
    setForm((prev) => ({ ...prev, mediaUrl: file.name }));
  };

  const handleGeocodeAddress = async () => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setGeoError('');
    setGeoLoading(true);
    try {
      const resolved = await geocodeFirstHanoiMatch(form.address || form.placeName, {
        signal: controller.signal,
      });
      setForm((prev) => ({
        ...prev,
        address: resolved.address || prev.address,
        coords: { lat: resolved.lat, lon: resolved.lon },
      }));
      setGeoPin(resolved);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setGeoError(err.message || 'Không thể định vị địa chỉ này.');
    } finally {
      setGeoLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!form.placeName.trim() || !form.address.trim() || !form.story.trim() || !form.authorName.trim()) {
      setError('Vui lòng điền đầy đủ tên địa điểm, khu vực/địa chỉ, câu chuyện và bút danh.');
      return;
    }
    if (!form.agreed) {
      setError('Vui lòng xác nhận đồng ý bản quyền và cho phép nhóm biên tập hiệu đính trước khi đăng.');
      return;
    }

    if (submitAbortRef.current) submitAbortRef.current.abort();
    const controller = new AbortController();
    submitAbortRef.current = controller;

    setError('');
    setSubmitting(true);

    const payload = {
      placeName: form.placeName.trim(),
      address: form.address.trim(),
      category: form.category,
      lat: form.coords?.lat ?? '',
      lng: form.coords?.lon ?? '',
      story: form.story.trim(),
      mediaUrl: form.mediaUrl.trim(),
      author: form.authorName.trim(),
      consent: Boolean(form.agreed),
    };

    try {
      const res = await submitContributionToSheet(payload, { signal: controller.signal });
      setSubmittedItem({
        ...form,
        receiptId: res.id || 'MG-001',
        mediaPreview,
        submittedAt: new Date().toLocaleString('vi-VN'),
      });
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setError(err.message || 'Không thể gửi câu chuyện lúc này. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white text-[#1D1D1B]">
      {/* Header */}
      <section className="border-b border-[#004b3F] bg-[#F7F7F5]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D23F3D]">
            Cộng đồng cùng kể chuyện
          </p>
          <h1 className="font-serif-editorial text-3xl sm:text-5xl font-semibold mt-2">
            Gửi một điểm ghim Hanoi Pins
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#666660] leading-relaxed">
            Đó có thể là quán ăn sinh viên bạn ghé suốt bốn năm đại học, một hàng cây bạn đi qua
            mỗi chiều, hay góc phố đầu tiên khiến bạn thấy mình thuộc về thành phố này.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Form Column */}
        <div className="lg:col-span-7 rounded border border-[#004b3F] bg-white p-6 sm:p-8">
          {submittedItem ? (
            <div className="space-y-5">
              <div className="flex items-start gap-3 p-4 rounded bg-[#F7F7F5] border border-[#004b3F]">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#1D1D1B]" strokeWidth={1.5} />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D23F3D]">
                    Mã tiếp nhận: {submittedItem.receiptId} | Trạng thái: Chờ duyệt
                  </p>
                  <h2 className="text-xl font-semibold mt-1">
                    Đã ghi nhận câu chuyện của bạn
                  </h2>
                  <p className="text-sm text-[#666660] mt-1 leading-relaxed">
                    Cảm ơn <strong className="text-[#1D1D1B]">{submittedItem.authorName}</strong>.
                    Câu chuyện đang ở trạng thái <strong className="text-[#1D1D1B]">Chờ duyệt</strong>{' '}
                    trong quy trình biên tập thủ công 3 bước của phiên bản thử nghiệm MVP trước khi
                    được xuất bản lên bản đồ.
                  </p>
                </div>
              </div>

              <div className="rounded border border-[#004b3F] bg-[#F7F7F5] p-5 space-y-2">
                <span className="text-[11px] font-semibold text-[#D23F3D] uppercase tracking-wider">
                  Bản xem trước | {submittedItem.category}
                </span>
                <h3 className="font-serif-editorial text-xl font-semibold">
                  {submittedItem.placeName}
                </h3>
                <p className="text-xs text-[#666660]">{submittedItem.address}</p>
                {submittedItem.coords && (
                  <p className="text-xs font-mono text-[#1D1D1B]">
                    Tọa độ đã lưu: {submittedItem.coords.lat.toFixed(5)},{' '}
                    {submittedItem.coords.lon.toFixed(5)}
                  </p>
                )}
                <p className="text-sm text-[#1D1D1B] leading-relaxed pt-2">
                  {submittedItem.story}
                </p>
                {submittedItem.mediaPreview && (
                  <img
                    src={submittedItem.mediaPreview}
                    alt={submittedItem.placeName}
                    className="w-full h-48 object-cover rounded mt-3 border border-[#004b3F] saturate-[0.94]"
                  />
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setSubmittedItem(null);
                  setMediaPreview('');
                  setGeoPin(null);
                  setForm({
                    placeName: '',
                    address: '',
                    category: 'Tâm sự Hà Nội',
                    story: '',
                    mediaUrl: '',
                    authorName: '',
                    agreed: false,
                    coords: null,
                  });
                }}
                className="px-5 py-2.5 rounded bg-[#D23F3D] hover:bg-[#B53230] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Gửi thêm một câu chuyện khác
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E5E5E5]">
                <h2 className="font-article-serif text-2xl font-bold text-[#222222]">
                  {viewMode === 'preview' ? 'Xem trước bài báo' : 'Biểu mẫu đóng góp'}
                </h2>
                <div role="tablist" className="flex items-center gap-1.5">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'edit'}
                    onClick={() => setViewMode('edit')}
                    className={`px-3 py-1.5 rounded-[2px] text-xs font-semibold border cursor-pointer transition-colors ${
                      viewMode === 'edit'
                        ? 'bg-[#222222] text-white border-[#222222]'
                        : 'bg-white text-[#757575] border-[#E5E5E5] hover:border-[#222222]'
                    }`}
                  >
                    Soạn thảo
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'preview'}
                    onClick={() => setViewMode('preview')}
                    className={`px-3 py-1.5 rounded-[2px] text-xs font-semibold border cursor-pointer transition-colors ${
                      viewMode === 'preview'
                        ? 'bg-[#D23F3D] text-white border-[#D23F3D]'
                        : 'bg-white text-[#757575] border-[#E5E5E5] hover:border-[#D23F3D]'
                    }`}
                  >
                    Xem trước bài báo
                  </button>
                </div>
              </div>

              {viewMode === 'preview' ? (
                <div className="border border-[#E5E5E5] rounded-[2px]">
                  <ArticleView
                    previewMode={true}
                    post={{
                      headline: form.placeName || 'Tiêu đề câu chuyện Hà Nội',
                      placeName: form.placeName || 'Địa điểm chưa đặt tên',
                      address: form.address || 'Hà Nội',
                      category: form.category,
                      lat: form.coords?.lat ?? null,
                      lng: form.coords?.lon ?? null,
                      story: form.story || 'Nội dung câu chuyện sẽ hiển thị tại đây...',
                      mediaUrl: mediaPreview || form.mediaUrl,
                      author: form.authorName || 'Cộng tác viên',
                      createdAt: new Date().toISOString(),
                    }}
                  />
                </div>
              ) : (
            <form onSubmit={handleSubmit} className="space-y-5">

              {error && (
                <div className="p-3.5 rounded bg-[#F7F7F5] border border-[#D23F3D] text-xs sm:text-sm text-[#D23F3D]">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" htmlFor="placeName">
                  Tên địa điểm <span className="text-[#D23F3D]">*</span>
                </label>
                <input
                  id="placeName"
                  type="text"
                  value={form.placeName}
                  onChange={(e) => setForm({ ...form, placeName: e.target.value })}
                  placeholder="Ví dụ: Quán trà đá đầu ngõ 12 Phan Đình Phùng"
                  className="w-full px-3.5 py-2.5 rounded border border-[#004b3F] bg-[#F7F7F5] text-sm focus:outline-none focus:border-[#1D1D1B] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" htmlFor="address">
                  Khu vực / Địa chỉ <span className="text-[#D23F3D]">*</span>
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="address"
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Số nhà, ngõ, phố, quận..."
                    className="flex-1 px-3.5 py-2.5 rounded border border-[#004b3F] bg-[#F7F7F5] text-sm focus:outline-none focus:border-[#1D1D1B] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleGeocodeAddress}
                    disabled={geoLoading}
                    className="px-4 py-2.5 rounded border border-[#1D1D1B] bg-white hover:bg-[#1D1D1B] hover:text-white text-[#1D1D1B] text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {geoLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <MapPin className="w-3.5 h-3.5" strokeWidth={1.5} />
                    )}
                    Định vị địa chỉ
                  </button>
                </div>

                {geoError && <p className="mt-1.5 text-xs text-[#D23F3D]">{geoError}</p>}

                {geoPin && (
                  <div className="mt-3 space-y-2 rounded border border-[#004b3F] bg-[#F7F7F5] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#1D1D1B]">
                        Đã xác nhận vị trí: {geoPin.lat.toFixed(5)}, {geoPin.lon.toFixed(5)}
                      </span>
                      <span className="text-[#666660]">{geoPin.district || geoPin.city}</span>
                    </div>
                    <HanoiMap
                      places={[]}
                      searchPin={geoPin}
                      mode="preview"
                      draggablePin={true}
                      onPinMove={({ lat, lng }) => {
                        setForm((prev) => ({ ...prev, coords: { lat, lon: lng } }));
                        setGeoPin((prev) => (prev ? { ...prev, lat, lon: lng } : prev));
                      }}
                      heightClass="h-[190px]"
                    />
                    <p className="text-[11px] text-[#666660]">
                      Có thể kéo ghim hoặc bấm trực tiếp lên bản đồ để tinh chỉnh tọa độ.
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" htmlFor="category">
                  Nhóm chuyên mục
                </label>
                <select
                  id="category"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded border border-[#004b3F] bg-[#F7F7F5] text-sm focus:outline-none focus:border-[#1D1D1B] focus:bg-white"
                >
                  {CONTRIBUTE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" htmlFor="story">
                  Câu chuyện cá nhân / Lý do yêu thích <span className="text-[#D23F3D]">*</span>
                </label>
                <textarea
                  id="story"
                  rows={5}
                  value={form.story}
                  onChange={(e) => setForm({ ...form, story: e.target.value })}
                  placeholder="Hãy kể lại một kỷ niệm, khoảnh khắc hoặc lý do khiến nơi này đặc biệt với bạn..."
                  className="w-full px-3.5 py-2.5 rounded border border-[#004b3F] bg-[#F7F7F5] text-sm focus:outline-none focus:border-[#1D1D1B] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                  Link ảnh hoặc video (tùy chọn)
                </label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded border border-[#004b3F] bg-[#F7F7F5] text-xs font-semibold text-[#1D1D1B] cursor-pointer hover:border-[#1D1D1B]">
                    <Upload className="w-4 h-4" strokeWidth={1.5} /> Chọn tệp ảnh
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={form.mediaUrl}
                    onChange={(e) => setForm({ ...form, mediaUrl: e.target.value })}
                    placeholder="Hoặc dán liên kết Google Drive / ảnh..."
                    className="flex-1 px-3.5 py-2.5 rounded border border-[#004b3F] bg-[#F7F7F5] text-sm focus:outline-none focus:border-[#1D1D1B] focus:bg-white"
                  />
                </div>
                {mediaPreview && (
                  <img
                    src={mediaPreview}
                    alt="Xem trước ảnh đóng góp"
                    className="mt-3 w-full h-44 object-cover rounded border border-[#004b3F] saturate-[0.94]"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" htmlFor="authorName">
                  Tên hoặc bút danh người đóng góp <span className="text-[#D23F3D]">*</span>
                </label>
                <input
                  id="authorName"
                  type="text"
                  value={form.authorName}
                  onChange={(e) => setForm({ ...form, authorName: e.target.value })}
                  placeholder="Ví dụ: Ngọc Mai (Sinh viên năm 2)"
                  className="w-full px-3.5 py-2.5 rounded border border-[#004b3F] bg-[#F7F7F5] text-sm focus:outline-none focus:border-[#1D1D1B] focus:bg-white"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs sm:text-sm text-[#666660] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.agreed}
                  onChange={(e) => setForm({ ...form, agreed: e.target.checked })}
                  className="mt-1 accent-[#D23F3D]"
                />
                <span>
                  Tôi xác nhận câu chuyện và hình ảnh là do tôi thực hiện/sở hữu hợp pháp, đồng ý
                  để nhóm biên tập <strong className="text-[#1D1D1B]">Hanoi Pins</strong>{' '}
                  kiểm chứng và biên tập trước khi đăng tải.
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-7 py-3 rounded bg-[#D23F3D] hover:bg-[#B53230] disabled:opacity-60 active:scale-[0.98] text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                {submitting ? 'Đang gửi...' : 'Gửi gắm câu chuyện'}
              </button>
            </form>
              )}
            </div>
          )}
        </div>

        {/* 3-Step Manual Editorial Process */}
        <aside className="lg:col-span-5 space-y-5">
          <div className="rounded border border-[#004b3F] bg-[#F7F7F5] p-6 sm:p-7 space-y-5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D23F3D]">
                Minh bạch quy trình thử nghiệm (MVP)
              </p>
              <h2 className="font-serif-editorial text-2xl font-semibold mt-1">
                Quy trình biên tập &amp; kiểm chứng 3 bước
              </h2>
              <p className="text-sm text-[#666660] mt-2 leading-relaxed">
                Để đảm bảo chất lượng thông tin và giữ đúng tinh thần báo chí kể chuyện, phiên bản
                thử nghiệm chưa mở hệ thống tài khoản hay đăng bài tự động.
              </p>
            </div>

            <div className="space-y-3.5">
              {EDITORIAL_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="p-4 rounded bg-white border border-[#004b3F] flex gap-3.5"
                  >
                    <div className="w-8 h-8 rounded bg-[#F7F7F5] border border-[#004b3F] text-[#1D1D1B] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" strokeWidth={1.5} />
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D23F3D]">
                        {item.step}
                      </span>
                      <h3 className="font-serif-editorial font-semibold text-base">{item.title}</h3>
                      <p className="text-xs text-[#666660] leading-relaxed mt-1">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-4 rounded border border-[#004b3F] bg-white text-xs text-[#666660] leading-relaxed">
              <strong className="text-[#1D1D1B]">Ghi chú kỹ thuật MVP:</strong> Ở quy mô nhóm sinh
              viên/tòa soạn thử nghiệm, biểu mẫu này có thể nối trực tiếp với{' '}
              <strong className="text-[#1D1D1B]">Google Forms / Google Sheets</strong> để tiếp nhận
              bài viết miễn phí trước khi biên tập viên cập nhật vào{' '}
              <code className="text-[#D23F3D]">src/data/</code>.
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
