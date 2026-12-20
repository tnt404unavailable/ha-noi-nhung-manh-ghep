import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  FileText,
  Globe,
  Loader2,
  MapPin,
  Menu,
  PenLine,
  Upload,
  X,
} from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import VcbArticleDetail from './VcbArticleDetail';
import { CONTRIBUTE_CATEGORIES } from '../data/places';
import { geocodeFirstHanoiMatch } from '../services/gogoduk';
import { submitContributionToSheet } from '../services/sheets';
import {
  uploadMediaToR2,
  mirrorMediaUrlToR2,
  isR2MediaUrl,
  isVideoMediaUrl,
} from '../services/mediaUpload';
import { assetUrl } from '../lib/assetUrl';

const LOGO_IMG = '/logo.svg';

const EASE_CINEMA = [0.22, 1, 0.36, 1];

const EDITORIAL_STEPS = [
  {
    step: 'Bước 01',
    title: 'Tiếp nhận đề xuất',
    desc: 'Bạn đọc gửi thông tin địa điểm, câu chuyện cá nhân và ảnh/video qua biểu mẫu, không cần đăng ký tài khoản.',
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
    title: 'Xuất bản lên chuyên mục',
    desc: 'Câu chuyện và điểm ghim được đưa vào kho dữ liệu biên tập (src/data/) và xuất bản tại mục Câu chuyện & Khám phá.',
    icon: Globe,
  },
];

function withBase(path) {
  const baseRaw = import.meta.env.BASE_URL || '/';
  const base = baseRaw.endsWith('/') ? baseRaw.slice(0, -1) : baseRaw;
  if (!path || path === '/') return base ? `${base}/` : '/';
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

export default function ContributeDeck() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [HanoiMapComp, setHanoiMapComp] = useState(null);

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
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [geoPin, setGeoPin] = useState(null);
  const [submittedItem, setSubmittedItem] = useState(null);
  const [viewMode, setViewMode] = useState('edit'); // 'edit' | 'preview'

  const abortRef = useRef(null);
  const submitAbortRef = useRef(null);

  // Lazy-load Leaflet map only in browser when geocoded pin is present
  useEffect(() => {
    if (!geoPin || HanoiMapComp) return undefined;
    let active = true;
    import('./HanoiMap')
      .then((mod) => {
        if (active && mod?.default) setHanoiMapComp(() => mod.default);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [geoPin, HanoiMapComp]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const isVideo =
      String(file.type || '').startsWith('video/') || isVideoMediaUrl(file.name || '');
    const maxBytes = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      setError(`Tệp "${file.name}" vượt quá giới hạn ${isVideo ? '50 MB cho video' : '10 MB cho ảnh'}.`);
      return;
    }
    if (mediaPreview && mediaPreview.startsWith('blob:')) {
      URL.revokeObjectURL(mediaPreview);
    }
    const url = URL.createObjectURL(file);
    setSelectedFile(file);
    setMediaPreview(url);
    setForm((prev) => ({ ...prev, mediaUrl: '' }));
    setError('');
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

    if (
      !form.placeName.trim() ||
      !form.address.trim() ||
      !form.story.trim() ||
      !form.authorName.trim()
    ) {
      setError('Vui lòng điền đầy đủ tên địa điểm, khu vực/địa chỉ, câu chuyện và bút danh.');
      return;
    }
    if (!form.agreed) {
      setError(
        'Vui lòng xác nhận đồng ý bản quyền và cho phép nhóm biên tập hiệu đính trước khi đăng.'
      );
      return;
    }

    if (submitAbortRef.current) submitAbortRef.current.abort();
    const controller = new AbortController();
    submitAbortRef.current = controller;

    setError('');
    setSubmitting(true);

    let finalMediaUrl = form.mediaUrl.trim();
    if (selectedFile) {
      setUploadingMedia(true);
      try {
        const uploaded = await uploadMediaToR2(selectedFile, { signal: controller.signal });
        finalMediaUrl = uploaded.url;
        setForm((prev) => ({ ...prev, mediaUrl: finalMediaUrl }));
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setError(err.message || 'Không thể tải ảnh lên Cloudflare R2. Vui lòng thử lại.');
        setUploadingMedia(false);
        setSubmitting(false);
        return;
      } finally {
        setUploadingMedia(false);
      }
    } else if (finalMediaUrl && /^https?:\/\//i.test(finalMediaUrl) && !isR2MediaUrl(finalMediaUrl)) {
      // Automatically mirror pasted Google Drive / external URLs into Cloudflare R2
      setUploadingMedia(true);
      try {
        const mirrored = await mirrorMediaUrlToR2(finalMediaUrl, { signal: controller.signal });
        if (mirrored?.url) {
          finalMediaUrl = mirrored.url;
          setForm((prev) => ({ ...prev, mediaUrl: finalMediaUrl }));
        }
      } catch {
        // Best-effort: keep original URL so Apps Script DriveApp/mirror fallback can handle it
      } finally {
        setUploadingMedia(false);
      }
    }

    const payload = {
      placeName: form.placeName.trim(),
      address: form.address.trim(),
      category: form.category,
      lat: form.coords?.lat ?? '',
      lng: form.coords?.lon ?? '',
      story: form.story.trim(),
      mediaUrl: finalMediaUrl,
      author: form.authorName.trim(),
      consent: Boolean(form.agreed),
    };

    try {
      const res = await submitContributionToSheet(payload, { signal: controller.signal });
      setSubmittedItem({
        ...form,
        mediaUrl: finalMediaUrl,
        receiptId: res.id || 'MG-001',
        mediaPreview: finalMediaUrl || mediaPreview,
        submittedAt: new Date().toLocaleString('vi-VN'),
      });
      setSelectedFile(null);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setError(err.message || 'Không thể gửi câu chuyện lúc này. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    if (mediaPreview && mediaPreview.startsWith('blob:')) {
      URL.revokeObjectURL(mediaPreview);
    }
    setSubmittedItem(null);
    setSelectedFile(null);
    setUploadingMedia(false);
    setMediaPreview('');
    setGeoPin(null);
    setViewMode('edit');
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
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative z-10 min-h-screen transition-colors duration-300" style={{ color: 'var(--hp-ink)' }}>
        {/* =================================================================
            HSR FLUSH ARCHITECTURAL HEADER (SYNCED ACROSS ALL PAGES)
           ================================================================= */}
        <header
          className="fixed top-0 left-0 right-0 z-[60] backdrop-blur-md border-b transition-colors duration-300"
          style={{
            backgroundColor: 'var(--hp-header-bg)',
            borderColor: 'var(--hp-border)',
            color: 'var(--hp-ink)',
          }}
        >
          <div className="w-full h-14 sm:h-16 flex items-stretch justify-between pl-4 sm:pl-8 pr-0">
            <a
              href={withBase('/')}
              data-cursor="HOME"
              aria-label="Hanoi Pins — Trang chủ"
              style={{ viewTransitionName: 'hp-brand-logo' }}
              className="inline-flex items-center shrink-0 py-1.5"
            >
              <img
                src={assetUrl(LOGO_IMG)}
                alt="Hanoi Pins"
                className="hp-brand-logo-img h-8 sm:h-9 w-auto"
              />
            </a>

            <nav className="hidden md:flex items-stretch gap-8" aria-label="Điều hướng chính">
              <div className="relative flex items-stretch group">
                <a
                  href={withBase('/kham-pha')}
                  className="relative inline-flex items-center gap-1.5 text-sm font-semibold hover:text-[#D99B00] transition-colors"
                >
                  <span>Khám phá</span>
                  <svg
                    className="w-3.5 h-3.5 transition-transform duration-200 group-hover:rotate-180"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F5C438] scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
                </a>

                <div className="invisible opacity-0 translate-y-1 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 absolute left-0 top-full w-52 z-50">
                  <div className="hsr-glass-plate border border-t-2 border-t-[#F5C438] shadow-2xl py-1.5">
                    <a
                      href={withBase('/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20%C4%83n%20g%C3%AC')}
                      className="block px-4 py-2.5 text-sm hover:text-[#D99B00] transition-colors"
                    >
                      Đi đâu ăn gì
                    </a>
                    <a
                      href={withBase('/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20ch%C6%A1i%20g%C3%AC')}
                      className="block px-4 py-2.5 text-sm hover:text-[#D99B00] transition-colors"
                    >
                      Đi đâu chơi gì
                    </a>
                  </div>
                </div>
              </div>

              <a
                href={withBase('/cau-chuyen')}
                className="group relative inline-flex items-center text-sm font-semibold hover:text-[#D99B00] transition-colors"
              >
                <span>Câu chuyện</span>
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F5C438] scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
              </a>
            </nav>

            <div className="flex items-stretch">
              <div className="self-center mr-2.5 sm:mr-3">
                <ThemeToggle />
              </div>

              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                aria-current="page"
                style={{ viewTransitionName: 'hp-cta-dock' }}
                className="hsr-header-dock hp-shimmer-btn hidden sm:inline-flex items-center gap-2.5 pl-8 pr-6 sm:pr-8 text-xs font-extrabold uppercase tracking-[0.12em] cursor-pointer"
              >
                <span className="w-1.5 h-1.5 bg-[#140F04] rounded-full inline-block" />
                <span>Gửi gắm câu chuyện</span>
                <PenLine className="w-3.5 h-3.5" strokeWidth={2.4} />
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Mở menu"
                className="md:hidden inline-flex items-center justify-center px-4 bg-[#F5C438] text-[#140F04] cursor-pointer"
              >
                <Menu className="w-5 h-5" strokeWidth={2.3} />
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[95] md:hidden"
            >
              <div
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 bg-black/65 backdrop-blur-xs"
              />
              <motion.nav
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ duration: 0.28, ease: EASE_CINEMA }}
                aria-label="Điều hướng di động"
                className="fixed right-0 top-0 bottom-0 w-72 max-w-[85vw] backdrop-blur-md border-l border-[#F5C438]/35 p-6 flex flex-col justify-between shadow-2xl"
                style={{
                  backgroundColor: 'var(--hp-surface-solid)',
                  color: 'var(--hp-ink)',
                }}
              >
                <div>
                  <div
                    className="flex items-center justify-between pb-4 border-b"
                    style={{ borderColor: 'var(--hp-border)' }}
                  >
                    <img
                      src={assetUrl(LOGO_IMG)}
                      alt="Hanoi Pins"
                      className="hp-brand-logo-img h-7 w-auto"
                    />
                    <button
                      type="button"
                      onClick={() => setMobileMenuOpen(false)}
                      aria-label="Đóng menu"
                      className="p-1.5 cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="mt-5 space-y-2">
                    <a href={withBase('/')} className="block py-1.5 text-sm font-semibold">
                      Trang chủ
                    </a>
                    <a href={withBase('/kham-pha')} className="block py-1.5 text-sm font-semibold">
                      Khám phá (Ăn gì &amp; Chơi gì)
                    </a>
                    <a href={withBase('/cau-chuyen')} className="block py-1.5 text-sm font-semibold">
                      Câu chuyện Hà Nội
                    </a>
                    <span
                      className="block py-1.5 text-sm font-bold"
                      style={{ color: 'var(--hp-gold-deep)' }}
                    >
                      Gửi gắm câu chuyện
                    </span>
                  </div>
                </div>
              </motion.nav>
            </motion.div>
          )}
        </AnimatePresence>

        {/* =================================================================
            MAIN CONTRIBUTE SHELL (SYNCED ARCHITECTURAL HANOI GOLD UI)
           ================================================================= */}
        <main className="pt-14 sm:pt-16">
          {/* Hero Header Band (Transparent over warm golden translucent photo with light text) */}
          <section
            className="hp-open-on-photo border-b bg-transparent"
            style={{
              borderColor: 'rgba(245, 196, 56, 0.34)',
            }}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-4">
              <div
                className="flex items-center gap-1.5 font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#FFF3B8]/85"
              >
                <a href={withBase('/')} className="hover:text-[#F5C438] hover:underline">
                  Trang chủ
                </a>
                <ChevronRight className="w-3.5 h-3.5 text-[#F5C438]" />
                <span className="font-bold text-[#F5C438]">
                  Gửi gắm câu chuyện
                </span>
              </div>

              <div className="max-w-3xl space-y-3">
                <p className="inline-flex items-center gap-2 font-mono-tech text-xs font-bold uppercase tracking-[0.2em] hp-gradient-text-warm">
                  <span className="w-1.5 h-1.5 bg-[#F5C438] rounded-full inline-block" />
                  Cộng đồng cùng kể chuyện
                </p>
                <h1 className="font-serif-editorial text-3xl sm:text-5xl font-extrabold leading-[1.1] tracking-[-0.03em] hp-gradient-text">
                  Gửi một điểm ghim Hanoi Pins
                </h1>
                <div className="hsr-rule" />
                <p
                  className="text-sm sm:text-base leading-relaxed pt-1 text-[#FFF8E1]"
                >
                  Đó có thể là quán ăn sinh viên bạn ghé suốt bốn năm đại học, một hàng cây bạn đi
                  qua mỗi chiều, hay góc phố đầu tiên khiến bạn thấy mình thuộc về thành phố này.
                </p>
              </div>
            </div>
          </section>

          {/* 12-Col Form & Editorial Process Grid */}
          <section className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* LEFT 7 COLS: FORM OR PREVIEW OR RECEIPT */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE_CINEMA }}
              className="lg:col-span-7 hp-vcb-card hsr-corners p-5 sm:p-8"
            >
              {submittedItem ? (
                <div className="space-y-6">
                  <div
                    className="flex items-start gap-3.5 p-5 border border-l-[4px]"
                    style={{
                      borderColor: 'var(--hp-border)',
                      borderLeftColor: '#F5C438',
                      backgroundColor: 'var(--hp-gold-tint)',
                    }}
                  >
                    <CheckCircle2
                      className="w-6 h-6 shrink-0 mt-0.5 text-[#F5C438]"
                      strokeWidth={2}
                    />
                    <div className="space-y-1.5">
                      <p
                        className="font-mono-tech text-[11px] font-bold uppercase tracking-wider"
                        style={{ color: 'var(--hp-gold-deep)' }}
                      >
                        Mã tiếp nhận: {submittedItem.receiptId} · Trạng thái: Chờ duyệt
                      </p>
                      <h2
                        className="font-serif-editorial text-xl sm:text-2xl font-extrabold"
                        style={{ color: 'var(--hp-ink)' }}
                      >
                        Đã ghi nhận câu chuyện của bạn
                      </h2>
                      <p className="text-sm leading-relaxed" style={{ color: 'var(--hp-ink-secondary)' }}>
                        Cảm ơn <strong style={{ color: 'var(--hp-ink)' }}>{submittedItem.authorName}</strong>.
                        Câu chuyện đang ở trạng thái{' '}
                        <strong style={{ color: 'var(--hp-ink)' }}>Chờ duyệt</strong> trong quy trình
                        biên tập thủ công 3 bước trước khi xuất bản lên Hanoi Pins.
                      </p>
                    </div>
                  </div>

                  <div
                    className="p-5 border space-y-2.5"
                    style={{
                      borderColor: 'var(--hp-border)',
                      backgroundColor: 'var(--hp-surface-soft)',
                    }}
                  >
                    <span className="sp-tag font-mono-tech text-[10px] font-bold uppercase tracking-wider">
                      Bản xem trước · {submittedItem.category}
                    </span>
                    <h3
                      className="font-serif-editorial text-xl font-extrabold"
                      style={{ color: 'var(--hp-ink)' }}
                    >
                      {submittedItem.placeName}
                    </h3>
                    <p className="text-xs" style={{ color: 'var(--hp-ink-muted)' }}>
                      {submittedItem.address}
                    </p>
                    {submittedItem.coords && (
                      <p
                        className="text-xs font-mono-tech font-semibold"
                        style={{ color: 'var(--hp-gold-deep)' }}
                      >
                        Tọa độ đã lưu: {submittedItem.coords.lat.toFixed(5)},{' '}
                        {submittedItem.coords.lon.toFixed(5)}
                      </p>
                    )}
                    <p
                      className="text-sm leading-relaxed pt-2"
                      style={{ color: 'var(--hp-ink-secondary)' }}
                    >
                      {submittedItem.story}
                    </p>
                    {submittedItem.mediaPreview && (
                      <img
                        src={submittedItem.mediaPreview}
                        alt={submittedItem.placeName}
                        className="w-full h-48 object-cover mt-3 border"
                        style={{ borderColor: 'var(--hp-border)' }}
                      />
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={resetForm}
                      className="hsr-btn-gold hp-shimmer-btn px-6 py-3 text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                    >
                      Gửi thêm một câu chuyện khác
                    </button>
                    <a
                      href={withBase('/cau-chuyen')}
                      className="hsr-btn-ghost px-5 py-3 text-xs font-bold uppercase tracking-wider"
                    >
                      <span>Xem các câu chuyện →</span>
                    </a>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Form Header + Edit / Preview Tabs */}
                  <div
                    className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b"
                    style={{ borderColor: 'var(--hp-border)' }}
                  >
                    <div>
                      <p
                        className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.16em]"
                        style={{ color: 'var(--hp-gold-deep)' }}
                      >
                        Tòa soạn mở Hanoi Pins
                      </p>
                      <h2
                        className="font-serif-editorial text-xl sm:text-2xl font-extrabold mt-0.5"
                        style={{ color: 'var(--hp-ink)' }}
                      >
                        {viewMode === 'preview' ? 'Xem trước bài viết' : 'Biểu mẫu đóng góp'}
                      </h2>
                    </div>

                    <div role="tablist" className="flex items-center gap-1.5">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={viewMode === 'edit'}
                        onClick={() => setViewMode('edit')}
                        className={`sp-tab px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-wider cursor-pointer ${
                          viewMode === 'edit' ? 'sp-tab--active' : ''
                        }`}
                      >
                        Soạn thảo
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={viewMode === 'preview'}
                        onClick={() => setViewMode('preview')}
                        className={`sp-tab px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-wider cursor-pointer ${
                          viewMode === 'preview' ? 'sp-tab--active' : ''
                        }`}
                      >
                        Xem trước bài
                      </button>
                    </div>
                  </div>

                  {viewMode === 'preview' ? (
                    <div
                      className="border p-2 sm:p-4"
                      style={{ borderColor: 'var(--hp-border)' }}
                    >
                      <VcbArticleDetail
                        previewMode={true}
                        article={{
                          id: 'preview-draft',
                          headline: form.placeName || 'Tiêu đề câu chuyện Hà Nội',
                          placeName: form.placeName || 'Địa điểm chưa đặt tên',
                          address: form.address || 'Hà Nội',
                          category: form.category,
                          lat: form.coords?.lat ?? null,
                          lng: form.coords?.lon ?? null,
                          sapo:
                            form.story
                              ? `${form.story.slice(0, 140)}${form.story.length > 140 ? '...' : ''}`
                              : 'Đoạn mở đầu câu chuyện của bạn sẽ hiển thị tại đây...',
                          story:
                            form.story ||
                            'Nội dung câu chuyện của bạn sẽ hiển thị đầy đủ tại đây theo giao diện bài viết chuẩn Hanoi Pins.',
                          mediaUrl: mediaPreview || form.mediaUrl,
                          author: form.authorName || 'Cộng tác viên Hanoi Pins',
                          createdAt: new Date().toISOString(),
                          readTime: '3 phút đọc',
                        }}
                      />
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-5">
                      {error && (
                        <div className="p-3.5 border border-l-4 border-[#E5A400] bg-[#F5C438]/15 text-xs sm:text-sm font-semibold">
                          {error}
                        </div>
                      )}

                      <div>
                        <label
                          className="block font-mono-tech text-[11px] font-bold uppercase tracking-wider mb-1.5"
                          style={{ color: 'var(--hp-ink)' }}
                          htmlFor="placeName"
                        >
                          Tên địa điểm <span className="text-[#E5A400]">*</span>
                        </label>
                        <input
                          id="placeName"
                          type="text"
                          value={form.placeName}
                          onChange={(e) => setForm({ ...form, placeName: e.target.value })}
                          placeholder="Ví dụ: Quán trà đá đầu ngõ 12 Phan Đình Phùng"
                          className="hp-input-themed w-full px-3.5 py-2.5 text-sm"
                        />
                      </div>

                      <div>
                        <label
                          className="block font-mono-tech text-[11px] font-bold uppercase tracking-wider mb-1.5"
                          style={{ color: 'var(--hp-ink)' }}
                          htmlFor="address"
                        >
                          Khu vực / Địa chỉ <span className="text-[#E5A400]">*</span>
                        </label>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            id="address"
                            type="text"
                            value={form.address}
                            onChange={(e) => setForm({ ...form, address: e.target.value })}
                            placeholder="Số nhà, ngõ, phố, quận..."
                            className="hp-input-themed flex-1 px-3.5 py-2.5 text-sm"
                          />
                          <button
                            type="button"
                            onClick={handleGeocodeAddress}
                            disabled={geoLoading}
                            className="hsr-btn-ghost px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
                          >
                            {geoLoading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <MapPin className="w-3.5 h-3.5 text-[#F5C438]" strokeWidth={2} />
                            )}
                            <span>Định vị địa chỉ</span>
                          </button>
                        </div>

                        {geoError && (
                          <p className="mt-1.5 text-xs font-semibold text-[#D97706]">{geoError}</p>
                        )}

                        {geoPin && (
                          <div
                            className="mt-3 space-y-2 border p-3"
                            style={{
                              borderColor: 'var(--hp-border)',
                              backgroundColor: 'var(--hp-surface-soft)',
                            }}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span
                                className="font-mono-tech font-bold"
                                style={{ color: 'var(--hp-gold-deep)' }}
                              >
                                Đã xác nhận vị trí: {geoPin.lat.toFixed(5)}, {geoPin.lon.toFixed(5)}
                              </span>
                              <span style={{ color: 'var(--hp-ink-muted)' }}>
                                {geoPin.district || geoPin.city}
                              </span>
                            </div>
                            {HanoiMapComp ? (
                              <HanoiMapComp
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
                            ) : (
                              <div className="h-[190px] flex items-center justify-center text-xs">
                                <Loader2 className="w-4 h-4 animate-spin text-[#F5C438] mr-2" />
                                Đang tải bản đồ xác nhận tọa độ...
                              </div>
                            )}
                            <p className="text-[11px]" style={{ color: 'var(--hp-ink-muted)' }}>
                              Có thể kéo ghim hoặc bấm trực tiếp lên bản đồ để tinh chỉnh tọa độ.
                            </p>
                          </div>
                        )}
                      </div>

                      <div>
                        <label
                          className="block font-mono-tech text-[11px] font-bold uppercase tracking-wider mb-1.5"
                          style={{ color: 'var(--hp-ink)' }}
                          htmlFor="category"
                        >
                          Nhóm chuyên mục
                        </label>
                        <select
                          id="category"
                          value={form.category}
                          onChange={(e) => setForm({ ...form, category: e.target.value })}
                          className="hp-input-themed w-full px-3.5 py-2.5 text-sm"
                        >
                          {CONTRIBUTE_CATEGORIES.map((c) => (
                            <option key={c} value={c} className="text-[#1A1508] bg-white">
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          className="block font-mono-tech text-[11px] font-bold uppercase tracking-wider mb-1.5"
                          style={{ color: 'var(--hp-ink)' }}
                          htmlFor="story"
                        >
                          Câu chuyện cá nhân / Lý do yêu thích{' '}
                          <span className="text-[#E5A400]">*</span>
                        </label>
                        <textarea
                          id="story"
                          rows={5}
                          value={form.story}
                          onChange={(e) => setForm({ ...form, story: e.target.value })}
                          placeholder="Hãy kể lại một kỷ niệm, khoảnh khắc hoặc lý do khiến nơi này đặc biệt với bạn..."
                          className="hp-input-themed w-full px-3.5 py-2.5 text-sm leading-relaxed"
                        />
                      </div>

                      <div>
                        <label
                          className="block font-mono-tech text-[11px] font-bold uppercase tracking-wider mb-1.5"
                          style={{ color: 'var(--hp-ink)' }}
                        >
                          Link ảnh hoặc video (tùy chọn)
                        </label>
                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <label className="hsr-btn-ghost inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider cursor-pointer shrink-0">
                            <Upload className="w-4 h-4 text-[#F5C438]" strokeWidth={2} />
                            <span>Chọn ảnh / video</span>
                            <input
                              type="file"
                              accept="image/*,video/*,.mov,.mp4,.webm,.m4v,.3gp"
                              onChange={handleFileChange}
                              className="hidden"
                            />
                          </label>
                          <input
                            type="text"
                            value={form.mediaUrl}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (selectedFile) {
                                setSelectedFile(null);
                                if (mediaPreview && mediaPreview.startsWith('blob:')) {
                                  URL.revokeObjectURL(mediaPreview);
                                }
                                setMediaPreview('');
                              }
                              setForm({ ...form, mediaUrl: val });
                            }}
                            placeholder="Hoặc dán liên kết Google Drive / URL ảnh..."
                            className="hp-input-themed flex-1 px-3.5 py-2.5 text-sm"
                          />
                        </div>
                        {selectedFile && (
                          <div
                            className="mt-2 flex items-center justify-between gap-2 text-xs"
                            style={{ color: 'var(--hp-ink-secondary)' }}
                          >
                            <span className="truncate">
                              Sẽ tải lên Cloudflare R2: <strong style={{ color: 'var(--hp-ink)' }}>{selectedFile.name}</strong>
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedFile(null);
                                if (mediaPreview && mediaPreview.startsWith('blob:')) {
                                  URL.revokeObjectURL(mediaPreview);
                                }
                                setMediaPreview('');
                              }}
                              className="text-[#E5A400] hover:underline shrink-0 cursor-pointer"
                            >
                              Bỏ tệp
                            </button>
                          </div>
                        )}
                        {mediaPreview && (
                          (selectedFile &&
                            (String(selectedFile.type || '').startsWith('video/') ||
                              isVideoMediaUrl(selectedFile.name || ''))) ||
                          isVideoMediaUrl(form.mediaUrl) ? (
                            <video
                              src={mediaPreview}
                              controls
                              playsInline
                              muted
                              preload="metadata"
                              className="mt-3 w-full max-h-64 bg-black border"
                              style={{ borderColor: 'var(--hp-border)' }}
                            />
                          ) : (
                            <img
                              src={mediaPreview}
                              alt="Xem trước ảnh đóng góp"
                              className="mt-3 w-full h-44 object-cover border"
                              style={{ borderColor: 'var(--hp-border)' }}
                            />
                          )
                        )}
                      </div>

                      <div>
                        <label
                          className="block font-mono-tech text-[11px] font-bold uppercase tracking-wider mb-1.5"
                          style={{ color: 'var(--hp-ink)' }}
                          htmlFor="authorName"
                        >
                          Tên hoặc bút danh người đóng góp <span className="text-[#E5A400]">*</span>
                        </label>
                        <input
                          id="authorName"
                          type="text"
                          value={form.authorName}
                          onChange={(e) => setForm({ ...form, authorName: e.target.value })}
                          placeholder="Ví dụ: Ngọc Mai (Sinh viên năm 2)"
                          className="hp-input-themed w-full px-3.5 py-2.5 text-sm"
                        />
                      </div>

                      <label
                        className="flex items-start gap-2.5 text-xs sm:text-sm cursor-pointer leading-relaxed"
                        style={{ color: 'var(--hp-ink-secondary)' }}
                      >
                        <input
                          type="checkbox"
                          checked={form.agreed}
                          onChange={(e) => setForm({ ...form, agreed: e.target.checked })}
                          className="mt-1 accent-[#F5C438]"
                        />
                        <span>
                          Tôi xác nhận câu chuyện và hình ảnh là do tôi thực hiện/sở hữu hợp pháp,
                          đồng ý để nhóm biên tập{' '}
                          <strong style={{ color: 'var(--hp-ink)' }}>Hanoi Pins</strong> kiểm chứng
                          và biên tập trước khi đăng tải.
                        </span>
                      </label>

                      <div className="pt-2">
                        <button
                          type="submit"
                          disabled={submitting}
                          data-cursor="GỬI"
                          className="hsr-btn-gold hp-shimmer-btn w-full sm:w-auto px-7 py-3.5 disabled:opacity-60 text-xs font-extrabold uppercase tracking-[0.1em] inline-flex items-center justify-center gap-2 cursor-pointer"
                        >
                          {submitting ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <PenLine className="w-4 h-4" strokeWidth={2.3} />
                          )}
                          <span>
                            {uploadingMedia
                              ? 'Đang tải ảnh lên R2...'
                              : submitting
                              ? 'Đang gửi...'
                              : 'Gửi gắm câu chuyện'}
                          </span>
                          {!submitting && <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.5} />}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </motion.div>

            {/* RIGHT 5 COLS: 3-STEP EDITORIAL PROCESS */}
            <motion.aside
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08, ease: EASE_CINEMA }}
              className="lg:col-span-5 space-y-5"
            >
              <div className="hp-vcb-card hsr-corners border-t-2 border-t-[#F5C438] p-6 sm:p-7 space-y-5">
                <div className="space-y-2">
                  <p
                    className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.16em]"
                    style={{ color: 'var(--hp-gold-deep)' }}
                  >
                    Minh bạch quy trình (MVP)
                  </p>
                  <h2
                    className="font-serif-editorial text-2xl font-extrabold leading-snug"
                    style={{ color: 'var(--hp-ink)' }}
                  >
                    Quy trình biên tập &amp; kiểm chứng 3 bước
                  </h2>
                  <div className="hsr-rule" />
                  <p className="text-xs sm:text-sm leading-relaxed pt-1" style={{ color: 'var(--hp-ink-muted)' }}>
                    Để đảm bảo chất lượng thông tin và giữ đúng tinh thần báo chí kể chuyện, mọi bài
                    đóng góp đều được đội ngũ Hanoi Pins xác minh trước khi xuất bản.
                  </p>
                </div>

                <div className="space-y-3.5">
                  {EDITORIAL_STEPS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.step}
                        className="p-4 border flex gap-3.5 transition-colors"
                        style={{
                          borderColor: 'var(--hp-border)',
                          backgroundColor: 'var(--hp-surface-soft)',
                        }}
                      >
                        <div className="w-9 h-9 bg-[#F5C438] text-[#140F04] flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" strokeWidth={2.2} />
                        </div>
                        <div>
                          <span
                            className="font-mono-tech text-[10px] font-extrabold uppercase tracking-wider"
                            style={{ color: 'var(--hp-gold-deep)' }}
                          >
                            {item.step}
                          </span>
                          <h3
                            className="font-serif-editorial font-extrabold text-sm sm:text-base"
                            style={{ color: 'var(--hp-ink)' }}
                          >
                            {item.title}
                          </h3>
                          <p
                            className="text-xs leading-relaxed mt-1"
                            style={{ color: 'var(--hp-ink-muted)' }}
                          >
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div
                  className="p-4 border border-l-[3px] text-xs leading-relaxed"
                  style={{
                    borderColor: 'var(--hp-border)',
                    borderLeftColor: '#F5C438',
                    backgroundColor: 'var(--hp-gold-tint)',
                    color: 'var(--hp-ink-secondary)',
                  }}
                >
                  <strong style={{ color: 'var(--hp-ink)' }}>Ghi chú kỹ thuật MVP:</strong> Biểu mẫu
                  nối trực tiếp tới <strong style={{ color: 'var(--hp-ink)' }}>Google Sheets</strong>{' '}
                  để tiếp nhận bài viết miễn phí trước khi biên tập viên đưa vào kho dữ liệu{' '}
                  <code
                    className="font-mono-tech px-1.5 py-0.5 border"
                    style={{
                      borderColor: 'var(--hp-border)',
                      color: 'var(--hp-gold-deep)',
                    }}
                  >
                    src/data/
                  </code>
                  .
                </div>
              </div>
            </motion.aside>
          </section>
        </main>

        {/* =================================================================
            SYNCED ARCHITECTURAL FOOTER
           ================================================================= */}
        <footer
          className="w-full border-t-2 border-[#F5C438] backdrop-blur-md transition-colors duration-300"
          style={{
            backgroundColor: 'var(--hp-footer-bg)',
            color: 'var(--hp-ink)',
          }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-5 space-y-2">
              <a href={withBase('/')} aria-label="Hanoi Pins" className="inline-block">
                <img
                  src={assetUrl(LOGO_IMG)}
                  alt="Hanoi Pins"
                  className="hp-brand-logo-img h-9 w-auto"
                />
              </a>
              <p
                className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.16em]"
                style={{ color: 'var(--hp-gold-deep)' }}
              >
                Mỗi điểm ghim, một câu chuyện.
              </p>
              <p className="text-xs leading-relaxed max-w-md" style={{ color: 'var(--hp-ink-muted)' }}>
                Sản phẩm báo chí - kể chuyện đa phương tiện và cẩm nang khám phá Hà Nội từ góc nhìn
                đời thường.
              </p>
            </div>

            <div className="md:col-span-3">
              <p
                className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.16em] mb-2"
                style={{ color: 'var(--hp-gold-deep)' }}
              >
                Chuyên mục
              </p>
              <ul className="space-y-1.5 text-xs" style={{ color: 'var(--hp-ink-secondary)' }}>
                <li>
                  <a href={withBase('/')} className="hover:text-[#D99B00] transition-colors">
                    Trang chủ
                  </a>
                </li>
                <li>
                  <a href={withBase('/kham-pha')} className="hover:text-[#D99B00] transition-colors">
                    Khám phá (Ăn gì &amp; Chơi gì)
                  </a>
                </li>
                <li>
                  <a href={withBase('/cau-chuyen')} className="hover:text-[#D99B00] transition-colors">
                    Câu chuyện Hà Nội
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-2">
              <p
                className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.16em]"
                style={{ color: 'var(--hp-gold-deep)' }}
              >
                Tòa soạn Hanoi Pins
              </p>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--hp-ink-muted)' }}>
                Mọi chia sẻ từ bạn đọc đều được kiểm chứng và tôn trọng bản quyền tác giả trước khi
                xuất bản.
              </p>
            </div>
          </div>

          <div className="border-t" style={{ borderColor: 'var(--hp-border)' }}>
            <div
              className="max-w-7xl mx-auto px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3 text-[11px]"
              style={{ color: 'var(--hp-ink-muted)' }}
            >
              <span>© 2026 Hanoi Pins — Hà Nội Những Mảnh Ghép.</span>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center gap-1 font-bold cursor-pointer"
                style={{ color: 'var(--hp-gold-deep)' }}
              >
                <ChevronUp className="w-3.5 h-3.5" />
                Đầu trang
              </button>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
