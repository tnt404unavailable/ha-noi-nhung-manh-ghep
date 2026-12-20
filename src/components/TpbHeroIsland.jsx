import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  MapPin,
  Search,
} from 'lucide-react';
import { assetUrl } from '../lib/assetUrl';

const HERO_SLIDES = [
  {
    id: 'slide-1',
    kicker: 'Mỗi điểm ghim, một câu chuyện.',
    title: 'Hà Nội những ngày cuối năm – Một thành phố chậm lại?',
    subtitle:
      'Theo chân một ngày mùa đông từ sáu giờ sáng bên mặt hồ mù sương đến mười giờ đêm bên bếp than hồng nơi góc phố cổ.',
    image: '/images/stock/hoan-kiem-lake.webp',
    primaryCta: { label: 'Đọc phóng sự ngay', href: '/cau-chuyen/ha-noi-nhung-ngay-cuoi-nam' },
    secondaryCta: { label: 'Khám phá bản đồ', href: '/kham-pha#ban-do-so' },
  },
  {
    id: 'slide-2',
    kicker: 'Sống trọn từng nhịp phố.',
    title: 'Từ bát phở Bát Đàn sáng sớm đến hoàng hôn cầu Long Biên',
    subtitle:
      'Mỗi địa điểm đều mang câu chuyện riêng, khung giờ đẹp nhất để ghé thăm và những mảnh ký ức thân thuộc của người Hà Nội.',
    image: '/images/stock/long-bien-dusk.webp',
    primaryCta: { label: 'Khám phá địa điểm', href: '/kham-pha' },
    secondaryCta: {
      label: 'Đi đâu ăn gì',
      href: '/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20%C4%83n%20g%C3%AC',
    },
  },
  {
    id: 'slide-3',
    kicker: 'Gửi gắm góc Hà Nội của bạn.',
    title: 'Hàng quán quen, con ngõ nhỏ và những câu chuyện chưa kể',
    subtitle:
      'Chia sẻ tọa độ và kỷ niệm đáng nhớ của riêng bạn để đội ngũ Hanoi Pins biên tập, xác minh và ghim lên bản đồ cộng đồng.',
    image: '/images/stock/hanoi-tree-street.webp',
    primaryCta: { label: 'Gửi gắm câu chuyện', href: '/dong-gop' },
    secondaryCta: { label: 'Đọc góc cộng đồng', href: '/cau-chuyen' },
  },
];

const SLIDE_DURATION_MS = 6800;

function withBase(path) {
  const base = import.meta.env.BASE_URL || '/';
  const cleanBase = base.endsWith('/') ? base.slice(0, -1) : base;
  return `${cleanBase}${path.startsWith('/') ? path : `/${path}`}`;
}

export default function TpbHeroIsland() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const sectionRef = useRef(null);

  const currentSlide = HERO_SLIDES[activeIdx];

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, SLIDE_DURATION_MS);
    return () => clearInterval(timer);
  }, [paused, activeIdx]);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('hp:hero-slide', {
        detail: {
          image: assetUrl(currentSlide.image),
          index: activeIdx,
        },
      })
    );
  }, [activeIdx, currentSlide.image]);

  const handleMouseMove = (e) => {
    const el = sectionRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    setParallax({ x: nx, y: ny });
  };

  const handleMouseLeave = () => {
    setPaused(false);
    setParallax({ x: 0, y: 0 });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    window.location.href = q
      ? withBase(`/kham-pha?q=${encodeURIComponent(q)}#ban-do-so`)
      : withBase('/kham-pha#ban-do-so');
  };

  const handlePrev = () => {
    setActiveIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const handleNext = () => {
    setActiveIdx((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const handleScrollDown = () => {
    window.dispatchEvent(new CustomEvent('hp:snap-next'));
  };

  return (
    <section
      id="sec-hero"
      ref={sectionRef}
      aria-label="Hero Hanoi Pins"
      onMouseEnter={() => setPaused(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full min-h-[100svh] bg-transparent text-white overflow-hidden flex flex-col justify-between pt-20 pb-6"
    >
      <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 flex-1 flex flex-col justify-center py-6 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left 8 Cols (Scroll-Linked Exit Parallax Layer) */}
          <div data-hero-copy className="lg:col-span-8 max-w-3xl hp-gpu">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentSlide.id}
                initial={{ opacity: 0, y: 26, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -18, scale: 0.99 }}
                transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="text-sm sm:text-base font-bold uppercase tracking-[0.2em] hp-gradient-text-warm mb-3">
                  {currentSlide.kicker}
                </p>

                <h1 className="font-serif-editorial text-3xl sm:text-5xl lg:text-[58px] font-extrabold tracking-[-0.035em] leading-[1.09] text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.45)]">
                  {currentSlide.title}
                </h1>

                <p className="mt-5 text-base sm:text-lg text-white/85 leading-relaxed max-w-2xl font-normal">
                  {currentSlide.subtitle}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <a
                    href={withBase(currentSlide.primaryCta.href)}
                    data-magnetic
                    data-cursor="ĐỌC"
                    className="hp-shimmer-btn inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#F5B800] hover:bg-[#FFCC29] text-[#1A1405] text-sm font-extrabold tracking-tight shadow-xl shadow-[#F5B800]/30 transition-colors"
                  >
                    {currentSlide.primaryCta.label}
                    <ArrowRight className="w-4 h-4" strokeWidth={2.4} />
                  </a>

                  <a
                    href={withBase(currentSlide.secondaryCta.href)}
                    data-magnetic
                    data-cursor="MỞ"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/12 hover:bg-[#F5B800]/20 backdrop-blur-xl border border-[#FDE047]/35 text-white text-sm font-semibold transition-colors shadow-lg shadow-black/15"
                  >
                    <Compass className="w-4 h-4 text-[#FDE047]" strokeWidth={2} />
                    {currentSlide.secondaryCta.label}
                  </a>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right 4 Cols: Mouse-Parallax + Scroll-Exit Holographic Golden Card */}
          <div data-hero-card className="hidden lg:flex lg:col-span-4 justify-end hp-tilt-stage hp-gpu">
            <div
              style={{
                transform: `perspective(1000px) rotateY(${(parallax.x * 16).toFixed(2)}deg) rotateX(${(-parallax.y * 14).toFixed(2)}deg) translate3d(${(parallax.x * -18).toFixed(1)}px, ${(parallax.y * -14).toFixed(1)}px, 0)`,
                transition: 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="relative w-full max-w-[340px]"
            >
              <div className="hp-beam-card hp-scanline rounded-2xl bg-[#1C1505]/72 backdrop-blur-md border border-[#FDE047]/25 p-5 shadow-2xl shadow-black/45 space-y-4">
                <div className="flex items-center justify-between text-xs text-white/85">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    <MapPin className="w-4 h-4 text-[#F5B800]" strokeWidth={2.2} />
                    Điểm ghim đang xem
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F5B800]/20 border border-[#FDE047]/40 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#FDE047]">
                    Live Map
                  </span>
                </div>

                <div className="aspect-[16/10] rounded-xl overflow-hidden border border-[#FDE047]/20 relative">
                  <AnimatePresence mode="wait">
                    <motion.img
                      key={currentSlide.id}
                      src={assetUrl(currentSlide.image)}
                      alt={currentSlide.title}
                      initial={{ opacity: 0, scale: 1.1 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                      className="w-full h-full object-cover"
                    />
                  </AnimatePresence>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                  <div className="rounded-xl bg-white/10 border border-[#FDE047]/15 px-2 py-2.5">
                    <p className="font-display-num text-lg font-bold text-white leading-none">
                      11+
                    </p>
                    <p className="text-[10px] text-white/75 mt-1 font-medium">Địa điểm</p>
                  </div>
                  <div className="rounded-xl bg-white/10 border border-[#FDE047]/15 px-2 py-2.5">
                    <p className="font-display-num text-lg font-bold text-white leading-none">5+</p>
                    <p className="text-[10px] text-white/75 mt-1 font-medium">Câu chuyện</p>
                  </div>
                  <div className="rounded-xl bg-white/10 border border-[#FDE047]/15 px-2 py-2.5">
                    <p className="font-display-num text-lg font-bold text-[#FDE047] leading-none">
                      03
                    </p>
                    <p className="text-[10px] text-white/75 mt-1 font-medium">Hành trình</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Slide Controls + Frosted Search Bar + Scroll Down Cue */}
      <div data-hero-dock className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 space-y-4 hp-gpu">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 flex-1 max-w-md">
            {HERO_SLIDES.map((slide, idx) => {
              const isActive = idx === activeIdx;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-label={`Chuyển tới slide ${idx + 1}`}
                  className="group flex-1 py-2 cursor-pointer text-left"
                >
                  <div className="h-1.5 w-full rounded-full bg-white/20 backdrop-blur-sm overflow-hidden">
                    {isActive ? (
                      <motion.div
                        key={`${slide.id}-${paused ? 'p' : 'r'}`}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{
                          duration: paused ? 0 : SLIDE_DURATION_MS / 1000,
                          ease: 'linear',
                        }}
                        className="h-full w-full bg-gradient-to-r from-[#F59E0B] to-[#FEF08A] origin-left"
                      />
                    ) : (
                      <div className="h-full w-0 bg-white/70 group-hover:w-full transition-all duration-300" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Slide trước"
              data-magnetic
              className="w-10 h-10 rounded-full bg-[#1C1505]/70 hover:bg-[#F5B800] hover:text-[#1A1405] backdrop-blur-xl border border-[#FDE047]/30 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={2.2} />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Slide tiếp theo"
              data-magnetic
              className="w-10 h-10 rounded-full bg-[#1C1505]/70 hover:bg-[#F5B800] hover:text-[#1A1405] backdrop-blur-xl border border-[#FDE047]/30 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={2.2} />
            </button>
          </div>
        </div>

        {/* Frosted Golden Glass Search Bar */}
        <div className="hp-beam-card rounded-2xl bg-[#1C1505]/76 backdrop-blur-md border border-[#FDE047]/25 shadow-2xl shadow-black/40 p-3.5 sm:p-4 text-white">
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <div className="relative flex-1">
              <Search
                strokeWidth={2}
                className="w-4 h-4 text-[#FDE047] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Nhập tên phố, ngõ, địa điểm tại Hà Nội (vd: Bát Đàn, Phan Đình Phùng, Cầu Giấy)..."
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/10 border border-white/15 focus:bg-white/15 focus:border-[#FDE047] focus:outline-none text-sm text-white placeholder:text-white/60 transition-colors"
              />
            </div>

            <button
              type="submit"
              data-magnetic
              data-cursor="TÌM"
              className="hp-shimmer-btn px-6 py-3 rounded-xl bg-[#F5B800] hover:bg-[#FFCC29] text-[#1A1405] text-xs sm:text-sm font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0 shadow-lg shadow-[#F5B800]/30"
            >
              <MapPin className="w-4 h-4" strokeWidth={2.3} />
              Tìm điểm ghim
            </button>
          </form>
        </div>

        {/* Minimal Animated Scroll Cue */}
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={handleScrollDown}
            data-cursor="CUỘN"
            aria-label="Cuộn sang trang tiếp theo"
            className="group inline-flex items-center gap-2 text-[11px] font-mono-tech uppercase tracking-[0.2em] text-white/65 hover:text-[#FDE047] transition-colors cursor-pointer"
          >
            <span className="w-4 h-6 rounded-full border border-[#FDE047]/45 flex justify-center pt-1">
              <span className="w-1 h-1.5 rounded-full bg-[#F5B800] hp-scroll-cue-dot" />
            </span>
            <span>Cuộn xuống</span>
          </button>
        </div>
      </div>
    </section>
  );
}
