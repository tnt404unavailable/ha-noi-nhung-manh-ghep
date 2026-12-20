import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Swiper, SwiperSlide } from 'swiper/react';
import { EffectCreative, Keyboard, Mousewheel } from 'swiper/modules';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Compass,
  MapPin,
  Menu,
  MessageSquare,
  PenLine,
  Utensils,
  X,
} from 'lucide-react';
import { matchesCategoryFilter, normalizeFilterCategory, places } from '../data/places';
import { fetchPublishedPosts, isCmsConfigured } from '../services/cmsApi';
import { assetUrl } from '../lib/assetUrl';
import ThemeToggle from './ThemeToggle';
import VcbArticleDetail from './VcbArticleDetail';

const DEFAULT_FALLBACK_IMG = '/images/stock/hanoi-old-quarter.webp';
const LOGO_IMG = '/logo.svg';
const EASE_CINEMA = [0.22, 1, 0.36, 1];

const RAIL_SECTIONS = [
  { id: 'exp-hero', code: '01', label: 'Khám phá' },
  { id: 'exp-eat', code: '02', label: 'Đi đâu ăn gì' },
  { id: 'exp-play', code: '03', label: 'Đi đâu chơi gì' },
  { id: 'exp-footer', code: '04', label: 'Chân trang' },
];

function withBase(path) {
  const baseRaw = import.meta.env.BASE_URL || '/';
  const base = baseRaw.endsWith('/') ? baseRaw.slice(0, -1) : baseRaw;
  if (!path || path === '/') return base ? `${base}/` : '/';
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

function resolveImg(url) {
  if (!url) return assetUrl(DEFAULT_FALLBACK_IMG);
  return assetUrl(url);
}

function cmsPostToPlace(post) {
  const isEat = matchesCategoryFilter(post.category, 'Đi đâu ăn gì');
  const lat = Number(post.lat);
  const lng = Number(post.lng);
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0;
  return {
    id: post.id,
    slug: post.id,
    name: post.placeName || post.headline,
    category: isEat ? 'Đi đâu ăn gì' : 'Đi đâu chơi gì',
    district: post.district || 'Hà Nội',
    address: post.address || 'Hà Nội',
    spaceOrPrice: post.author ? `Đóng góp: ${post.author}` : 'Đóng góp cộng đồng',
    bestTime: 'Tự do',
    coords: hasCoords ? [lat, lng] : [21.0285, 105.8542],
    date: post.createdAt || '16 Th12, 2026',
    readTime: post.readTime || '3 phút đọc',
    author: post.author || 'Cộng tác viên Hanoi Pins',
    image: post.mediaUrl || DEFAULT_FALLBACK_IMG,
    shortStory: post.sapo || (post.story ? `${post.story.slice(0, 180)}...` : ''),
    fullNote: post.story || '',
    commentCount: Number(post.commentCount) || 0,
    isCommunityPublished: true,
  };
}

function placeToArticle(place) {
  if (!place) return null;
  const lat = Array.isArray(place.coords) ? Number(place.coords[0]) : 21.0285;
  const lng = Array.isArray(place.coords) ? Number(place.coords[1]) : 105.8542;
  const paragraphs = [];
  if (place.shortStory) paragraphs.push(place.shortStory);
  if (place.fullNote && place.fullNote !== place.shortStory) paragraphs.push(place.fullNote);

  return {
    id: place.slug || place.id,
    placeId: place.id,
    headline: place.name,
    placeName: place.name,
    sapo: place.shortStory || '',
    story: paragraphs.join('\n\n'),
    category: place.category || 'Khám phá Hà Nội',
    subTag: place.district || 'Hà Nội',
    address: place.address || 'Hà Nội',
    bestTime: place.bestTime || '',
    spaceOrPrice: place.spaceOrPrice || '',
    lat: Number.isFinite(lat) ? lat : 21.0285,
    lng: Number.isFinite(lng) ? lng : 105.8542,
    mediaUrl: place.image || DEFAULT_FALLBACK_IMG,
    mediaCaption: place.address || place.name,
    author: place.author || 'Nhóm biên tập Hanoi Pins',
    createdAt: place.date || '16 Th12, 2026',
    readTime: place.readTime || '3 phút đọc',
    tags: [place.category, place.district, 'Khám phá Hà Nội'].filter(Boolean),
  };
}

export default function ExploreDeck() {
  const swiperRef = useRef(null);
  const playStripRef = useRef(null);

  const [activeSlide, setActiveSlide] = useState(0);
  const [deckProgress, setDeckProgress] = useState(0);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('hp:deck-progress', {
        detail: { index: activeSlide, total: RAIL_SECTIONS.length },
      })
    );
  }, [activeSlide]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [eatIdx, setEatIdx] = useState(0);
  const [playIdx, setPlayIdx] = useState(0);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [cmsPosts, setCmsPosts] = useState([]);

  // Fetch community places (strictly classified into Eat or Play)
  useEffect(() => {
    let active = true;
    if (!isCmsConfigured()) return undefined;
    fetchPublishedPosts()
      .then((list) => {
        if (active && Array.isArray(list)) setCmsPosts(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const allPlaces = useMemo(() => {
    const community = cmsPosts
      .filter((p) => p?.id && (p.placeName || p.headline))
      .map(cmsPostToPlace);
    return [...places, ...community];
  }, [cmsPosts]);

  const eatPlaces = useMemo(
    () => allPlaces.filter((p) => matchesCategoryFilter(p.category, 'Đi đâu ăn gì')),
    [allPlaces]
  );

  const playPlaces = useMemo(
    () => allPlaces.filter((p) => matchesCategoryFilter(p.category, 'Đi đâu chơi gì')),
    [allPlaces]
  );

  const safeEatIdx = Math.min(eatIdx, Math.max(0, eatPlaces.length - 1));
  const safePlayIdx = Math.min(playIdx, Math.max(0, playPlaces.length - 1));
  const activeEat = eatPlaces[safeEatIdx] || eatPlaces[0] || null;
  const activePlay = playPlaces[safePlayIdx] || playPlaces[0] || null;

  // Crossfade ambient background synced with active slide & active place
  useEffect(() => {
    let targetImg = null;
    if (activeSlide === 1 && activeEat) targetImg = activeEat.image;
    else if (activeSlide === 2 && activePlay) targetImg = activePlay.image;
    else if (activeSlide === 0 && activeEat) targetImg = activeEat.image;

    if (targetImg) {
      window.dispatchEvent(
        new CustomEvent('hp:hero-slide', { detail: { image: resolveImg(targetImg) } })
      );
    }
  }, [activeSlide, activeEat, activePlay]);

  // Sync URL query params (?cat=Đi đâu ăn gì | Đi đâu chơi gì, ?place=<slug>)
  const initSyncedRef = useRef(false);
  useEffect(() => {
    if (typeof window === 'undefined' || initSyncedRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const catParam = params.get('cat');
    const slug = params.get('place');

    if (slug) {
      const eIdx = eatPlaces.findIndex((p) => p.slug === slug || p.id === slug);
      if (eIdx >= 0) {
        setEatIdx(eIdx);
        setSelectedPlace(eatPlaces[eIdx]);
        window.setTimeout(() => swiperRef.current?.slideTo(1, 0), 80);
        initSyncedRef.current = true;
        return;
      }
      const pIdx = playPlaces.findIndex((p) => p.slug === slug || p.id === slug);
      if (pIdx >= 0) {
        setPlayIdx(pIdx);
        setSelectedPlace(playPlaces[pIdx]);
        window.setTimeout(() => swiperRef.current?.slideTo(2, 0), 80);
        initSyncedRef.current = true;
        return;
      }
    }

    if (catParam) {
      const norm = normalizeFilterCategory(catParam);
      if (norm === 'Đi đâu ăn gì') {
        window.setTimeout(() => swiperRef.current?.slideTo(1, 500), 100);
      } else if (norm === 'Đi đâu chơi gì') {
        window.setTimeout(() => swiperRef.current?.slideTo(2, 500), 100);
      }
    }
    initSyncedRef.current = true;
  }, [eatPlaces, playPlaces]);

  const allPlaceArticles = useMemo(() => allPlaces.map(placeToArticle), [allPlaces]);

  const openPlace = useCallback((place) => {
    if (!place) return;
    setSelectedPlace(place);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('place', place.slug || place.id);
      window.history.replaceState({}, '', url.toString());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const closePlace = useCallback(() => {
    setSelectedPlace(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('place');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  // Unlock viewport scroll when reading a place article, lock for deck mode
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('hp-landing-lock', !selectedPlace);
    }
    const sw = swiperRef.current;
    if (!sw) return;
    if (selectedPlace || mobileMenuOpen) {
      sw.mousewheel?.disable();
      sw.keyboard?.disable();
    } else {
      sw.mousewheel?.enable();
      sw.keyboard?.enable();
    }
  }, [selectedPlace, mobileMenuOpen]);

  // Escape key returns from article view to Explore deck
  useEffect(() => {
    if (!selectedPlace) return undefined;
    const onKey = (ev) => {
      if (ev.key === 'Escape') closePlace();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedPlace, closePlace]);

  // Swiper handlers
  const handleSlideTo = useCallback((index) => {
    setMobileMenuOpen(false);
    swiperRef.current?.slideTo(index, 700);
  }, []);

  const handleSwiperProgress = useCallback((_swiper, progress) => {
    const p = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
    setDeckProgress(p);
    window.dispatchEvent(new CustomEvent('hp:deck-progress', { detail: { progress: p } }));
  }, []);

  const handleSwiperSlideChange = useCallback((swiper) => {
    const nextIdx = swiper.activeIndex;
    const prevIdx = swiper.previousIndex ?? 0;
    const dir = nextIdx >= prevIdx ? 1 : -1;
    setActiveSlide(nextIdx);
    const pct = nextIdx / Math.max(1, RAIL_SECTIONS.length - 1);
    setDeckProgress(pct);
    window.dispatchEvent(
      new CustomEvent('hp:deck-change', {
        detail: { index: nextIdx, previousIndex: prevIdx, direction: dir, progress: pct },
      })
    );
  }, []);

  const scrollPlayStrip = (dir) => {
    playStripRef.current?.scrollBy({ left: dir * 260, behavior: 'smooth' });
  };

  if (selectedPlace) {
    const activeArticle = placeToArticle(selectedPlace);
    return (
      <VcbArticleDetail
        article={activeArticle}
        articleId={activeArticle.id}
        allArticles={allPlaceArticles}
        backLabel="Khám phá"
        backHref="/kham-pha"
        activeNav="explore"
        onBackToList={closePlace}
        onSelectArticle={(relArt) => {
          const found = allPlaces.find(
            (p) => (p.slug || p.id) === relArt.id || p.id === relArt.placeId
          );
          if (found) openPlace(found);
        }}
      />
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="hp-deck-shell">
      {/* Top 2px Golden Progress Hairline */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2px] z-[75] pointer-events-none bg-white/10"
      >
        <div
          className="h-full w-full bg-gradient-to-r from-[#FFF3B8] via-[#F5C438] to-[#D97706] origin-left transition-transform duration-300 ease-out"
          style={{ transform: `scaleX(${Math.max(0.03, deckProgress)})` }}
        />
      </div>

      {/* =================================================================
          HSR-INSPIRED FLUSH ARCHITECTURAL HEADER
         ================================================================= */}
      <header
        className={`fixed top-0 left-0 right-0 z-[60] text-white transition-all duration-300 ${
          activeSlide > 0
            ? 'bg-[#120E05]/88 backdrop-blur-md border-b border-[#F3DF9A]/18'
            : 'bg-gradient-to-b from-[#120E05]/76 to-transparent border-b border-white/8'
        }`}
      >
        <div className="w-full h-14 sm:h-16 flex items-stretch justify-between pl-4 sm:pl-8 pr-0">
          {/* Brand Logo */}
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

          {/* Desktop Navigation: Khám phá (Chỉ Ăn gì & Chơi gì) + Câu chuyện */}
          <nav className="hidden md:flex items-stretch gap-8" aria-label="Điều hướng chính">
            <div className="relative flex items-stretch group">
              <button
                type="button"
                onClick={() => handleSlideTo(0)}
                aria-current="page"
                className="relative inline-flex items-center gap-1.5 text-sm font-semibold text-[#F5C438] transition-colors cursor-pointer"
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
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F5C438]" />
              </button>

              <div className="invisible opacity-0 translate-y-1 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 absolute left-0 top-full w-52 z-50">
                <div className="hsr-glass-plate border-t-2 border-[#F5C438] shadow-2xl py-1.5">
                  <button
                    type="button"
                    onClick={() => handleSlideTo(1)}
                    className="w-full text-left block px-4 py-2.5 text-sm text-white/90 hover:text-[#F5C438] hover:bg-white/8 transition-colors cursor-pointer"
                  >
                    Đi đâu ăn gì ({eatPlaces.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSlideTo(2)}
                    className="w-full text-left block px-4 py-2.5 text-sm text-white/90 hover:text-[#F5C438] hover:bg-white/8 transition-colors cursor-pointer"
                  >
                    Đi đâu chơi gì ({playPlaces.length})
                  </button>
                </div>
              </div>
            </div>

            <a
              href={withBase('/cau-chuyen')}
              className="group relative inline-flex items-center text-sm font-semibold text-white/90 hover:text-[#F5C438] transition-colors"
            >
              <span>Câu chuyện</span>
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F5C438] scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
            </a>
          </nav>

          {/* Right Slanted Gold Dock */}
          <div className="flex items-stretch">
            <div className="self-center mr-2.5 sm:mr-3">
              <ThemeToggle />
            </div>

            <a
              href={withBase('/dong-gop')}
              data-cursor="GỬI"
              style={{ viewTransitionName: 'hp-cta-dock' }}
              className="hsr-header-dock hp-shimmer-btn hidden sm:inline-flex items-center gap-2.5 pl-8 pr-6 sm:pr-8 text-xs font-extrabold uppercase tracking-[0.12em]"
            >
              <span className="w-1.5 h-1.5 bg-[#140F04] rotate-45 inline-block" />
              <span>Gửi gắm câu chuyện</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.5} />
            </a>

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
              className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            />
            <motion.nav
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.28, ease: EASE_CINEMA }}
              aria-label="Điều hướng di động"
              className="fixed right-0 top-0 bottom-0 w-72 max-w-[85vw] bg-[#120E05]/96 backdrop-blur-md text-white border-l border-[#F5C438]/30 p-6 flex flex-col justify-between shadow-2xl"
            >
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-white/12">
                  <img
                    src={assetUrl(LOGO_IMG)}
                    alt="Hanoi Pins"
                    className="hp-brand-logo-img h-7 w-auto"
                  />
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Đóng menu"
                    className="p-1.5 text-white/80 hover:text-[#F5C438] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="mt-5 space-y-4">
                  <div className="space-y-1">
                    <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-widest text-[#F5C438] mb-2">
                      Chuyên mục
                    </p>
                    <a
                      href={withBase('/')}
                      className="block py-1.5 text-sm font-semibold text-white hover:text-[#F5C438]"
                    >
                      Trang chủ
                    </a>
                    <button
                      type="button"
                      onClick={() => handleSlideTo(1)}
                      className="block py-1.5 text-sm font-semibold text-[#F5C438] cursor-pointer"
                    >
                      Đi đâu ăn gì ({eatPlaces.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSlideTo(2)}
                      className="block py-1.5 text-sm font-semibold text-[#F5C438] cursor-pointer"
                    >
                      Đi đâu chơi gì ({playPlaces.length})
                    </button>
                    <a
                      href={withBase('/cau-chuyen')}
                      className="block py-1.5 text-sm font-semibold text-white hover:text-[#F5C438]"
                    >
                      Câu chuyện Hà Nội
                    </a>
                  </div>

                  <div className="pt-4 border-t border-white/12 space-y-1">
                    <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-widest text-white/50 mb-2">
                      Chuyển trang nhanh
                    </p>
                    {RAIL_SECTIONS.map((sec, idx) => (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => handleSlideTo(idx)}
                        className={`w-full text-left py-1.5 text-xs flex items-center gap-2.5 cursor-pointer ${
                          idx === activeSlide
                            ? 'text-[#F5C438] font-bold'
                            : 'text-white/70 hover:text-white'
                        }`}
                      >
                        <span className="font-mono-tech text-[10px]">{sec.code}</span>
                        <span>{sec.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/12">
                <a
                  href={withBase('/dong-gop')}
                      className="hsr-btn-gold w-full py-3 text-center text-xs font-extrabold uppercase tracking-wider block"
                >
                  Gửi gắm câu chuyện
                </a>
              </div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =================================================================
          RIGHT EDGE BORDERLESS DIAMOND NAVIGATION RAIL (XL+)
         ================================================================= */}
      <aside
        aria-label="Điều hướng phần trang"
        className="hidden xl:flex fixed right-6 top-1/2 -translate-y-1/2 z-[55] flex-col items-center gap-4"
      >
        <span className="font-mono-tech text-[10px] font-bold tracking-widest text-[#F5C438]">
          0{activeSlide + 1}
        </span>

        <div className="relative flex flex-col items-center gap-4 py-2">
          <div
            aria-hidden="true"
            className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px bg-gradient-to-b from-transparent via-[#F3DF9A]/25 to-transparent"
          />
          {RAIL_SECTIONS.map((sec, idx) => {
            const isAct = idx === activeSlide;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => handleSlideTo(idx)}
                title={`${sec.code} — ${sec.label}`}
                aria-label={`Đi tới ${sec.label}`}
                className="group relative flex items-center justify-center w-5 h-5 cursor-pointer"
              >
                <span
                  className={`block rotate-45 transition-all duration-300 ${
                    isAct
                      ? 'w-2.5 h-2.5 bg-[#F5C438] shadow-[0_0_12px_#F5C438]'
                      : 'w-1.5 h-1.5 bg-white/40 group-hover:bg-[#F3DF9A] group-hover:scale-125'
                  }`}
                />
                <span className="pointer-events-none absolute right-7 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-[#120E05]/92 border-r-2 border-[#F5C438] text-[10px] font-mono-tech uppercase tracking-wider text-[#FFF3B8] whitespace-nowrap opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all">
                  {sec.code} · {sec.label}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => handleSlideTo(0)}
          aria-label="Lên đầu trang"
          data-cursor="LÊN"
          className={`w-7 h-7 flex items-center justify-center text-[#F3DF9A] hover:text-[#140F04] hover:bg-[#F5C438] border border-[#F3DF9A]/35 transition-all duration-300 cursor-pointer ${
            activeSlide > 0 ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.5} />
        </button>
      </aside>

      {/* =================================================================
          SWIPER 14 FULL-VIEWPORT VERTICAL DECK (LIGHT SCROLL -> NEXT PAGE)
         ================================================================= */}
      <div className="fixed inset-0 z-10 h-[100dvh] w-full overflow-hidden">
        <Swiper
          direction="vertical"
          modules={[Mousewheel, Keyboard, EffectCreative]}
          effect="creative"
          creativeEffect={{
            perspective: false,
            limitProgress: 1,
            prev: {
              shadow: false,
              translate: [0, '-16%', 0],
              scale: 0.95,
              opacity: 0,
            },
            next: {
              shadow: false,
              translate: [0, '100%', 0],
              scale: 1,
              opacity: 1,
            },
          }}
          speed={700}
          slidesPerView={1}
          watchSlidesProgress
          simulateTouch={false}
          preventClicks={false}
          preventClicksPropagation={false}
          touchStartPreventDefault={false}
          noSwiping
          noSwipingSelector="a, button, input, textarea, select, [role='tab'], .swiper-no-swiping"
          threshold={8}
          shortSwipes
          longSwipesRatio={0.16}
          resistanceRatio={0.42}
          mousewheel={{
            forceToAxis: true,
            sensitivity: 1.15,
            thresholdDelta: 6,
            thresholdTime: 440,
            releaseOnEdges: false,
          }}
          keyboard={{ enabled: true, onlyInViewport: true }}
          onSwiper={(sw) => {
            swiperRef.current = sw;
          }}
          onProgress={handleSwiperProgress}
          onSlideChange={handleSwiperSlideChange}
          className="hp-landing-swiper"
        >
          {/* ===============================================================
              SLIDE 1: HERO KHÁM PHÁ — CHỈ 2 TRỤ CỘT: ĂN GÌ & CHƠI GÌ
             =============================================================== */}
          <SwiperSlide>
            <section
              id="exp-hero"
              className="h-[100dvh] w-full bg-transparent text-white flex flex-col justify-start md:justify-center pt-[72px] sm:pt-20 pb-[max(14px,env(safe-area-inset-bottom))] sm:pb-4 overflow-hidden"
            >
              <motion.div
                initial={false}
                animate={activeSlide === 0 ? { opacity: 1, y: 0 } : { opacity: 0.18, y: -18 }}
                transition={{ duration: 0.52, ease: EASE_CINEMA }}
                className="max-w-7xl mx-auto w-full px-4 sm:px-8 flex flex-col justify-start md:justify-center gap-3.5 sm:gap-7"
              >
                {/* Header Copy */}
                <div className="max-w-3xl space-y-2">
                  <div className="flex items-center gap-2 font-mono-tech text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-white/60">
                    <a href={withBase('/')} className="hover:text-[#F5C438] transition-colors">
                      Trang chủ
                    </a>
                    <span className="text-[#F5C438]">/</span>
                    <span className="text-[#FFF3B8]">Khám phá</span>
                  </div>

                  <h1 className="font-serif-editorial text-[clamp(1.8rem,4.8vw,3.3rem)] font-extrabold tracking-[-0.035em] leading-[1.06] hp-gradient-text">
                    Đi đâu ở Hà Nội?
                  </h1>

                  <motion.div
                    initial={false}
                    animate={{ scaleX: activeSlide === 0 ? 1 : 0 }}
                    transition={{ duration: 0.55, delay: 0.1, ease: EASE_CINEMA }}
                    className="hsr-rule origin-left"
                  />

                  <p className="text-xs sm:text-base text-white/80 leading-relaxed pt-1">
                    Hai lát cắt rõ nét nhất của phố phường Hà Nội: <strong>Đi đâu ăn gì</strong> và{' '}
                    <strong>Đi đâu chơi gì</strong>. Chọn chuyên mục bên dưới hoặc cuộn nhẹ xuống
                    để khám phá từng điểm dừng.
                  </p>
                </div>

                {/* 2 Architectural Pillar Cards: ONLY Eat & Play */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                  {/* PILLAR 01: ĐI ĐÂU ĂN GÌ */}
                  <button
                    type="button"
                    onClick={() => handleSlideTo(1)}
                    onMouseEnter={() => {
                      if (eatPlaces[0]) {
                        window.dispatchEvent(
                          new CustomEvent('hp:hero-slide', {
                            detail: { image: resolveImg(eatPlaces[0].image) },
                          })
                        );
                      }
                    }}
                    data-cursor="ĂN GÌ"
                    className="group text-left hsr-corners hsr-glass-plate hp-spotlight-card border-b-2 border-[#F3DF9A]/28 hover:border-[#F5C438] overflow-hidden flex flex-col justify-between cursor-pointer transition-colors"
                  >
                    <div className="relative h-[124px] sm:h-[225px] overflow-hidden bg-[#120E05]">
                      <img
                        src={resolveImg(eatPlaces[0]?.image || '/images/stock/pho-beef.webp')}
                        alt="Đi đâu ăn gì"
                        className="w-full h-full object-cover group-hover:scale-[1.06] transition-transform duration-600 ease-out"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#120E05] via-[#120E05]/25 to-transparent" />
                      <span className="sp-tag absolute top-3 left-0 font-mono-tech text-[10px] font-bold uppercase tracking-[0.14em]">
                        01 · Ẩm thực Hà Nội
                      </span>
                      <span className="hp-on-photo-badge absolute top-3 right-3 px-2.5 py-1 bg-[#120E05]/80 border border-[#F3DF9A]/35 font-mono-tech text-[10px] font-bold text-[#F5C438]">
                        {eatPlaces.length} ĐỊA ĐIỂM
                      </span>
                    </div>

                    <div className="p-4 sm:p-6 space-y-2 relative z-10">
                      <div className="flex items-center gap-2 text-[#F5C438]">
                        <Utensils className="w-4 h-4" strokeWidth={2} />
                        <span className="font-mono-tech text-[11px] font-bold uppercase tracking-wider">
                          Phở sáng · Cà phê trứng · Quà chiều
                        </span>
                      </div>
                      <h2 className="font-serif-editorial text-xl sm:text-2xl font-extrabold text-white group-hover:text-[#F5C438] transition-colors">
                        Đi đâu ăn gì
                      </h2>
                      <p className="text-xs sm:text-sm text-white/75 line-clamp-2">
                        Những hàng quán giữ nếp cũ giữa lòng phố cổ — từ bát phở Bát Đàn sáng sớm
                        đến tách cà phê trứng trong ngõ nhỏ.
                      </p>
                      <span className="pt-2 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#F5C438]">
                        Mở danh sách Ăn gì
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                      </span>
                    </div>
                  </button>

                  {/* PILLAR 02: ĐI ĐÂU CHƠI GÌ */}
                  <button
                    type="button"
                    onClick={() => handleSlideTo(2)}
                    onMouseEnter={() => {
                      if (playPlaces[0]) {
                        window.dispatchEvent(
                          new CustomEvent('hp:hero-slide', {
                            detail: { image: resolveImg(playPlaces[0].image) },
                          })
                        );
                      }
                    }}
                    data-cursor="CHƠI GÌ"
                    className="group text-left hsr-corners hsr-glass-plate hp-spotlight-card border-b-2 border-[#F3DF9A]/28 hover:border-[#F5C438] overflow-hidden flex flex-col justify-between cursor-pointer transition-colors"
                  >
                    <div className="relative h-[124px] sm:h-[225px] overflow-hidden bg-[#120E05]">
                      <img
                        src={resolveImg(playPlaces[0]?.image || '/images/stock/long-bien-dusk.webp')}
                        alt="Đi đâu chơi gì"
                        className="w-full h-full object-cover group-hover:scale-[1.06] transition-transform duration-600 ease-out"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#120E05] via-[#120E05]/25 to-transparent" />
                      <span className="sp-tag absolute top-3 left-0 font-mono-tech text-[10px] font-bold uppercase tracking-[0.14em]">
                        02 · Không gian &amp; Dạo phố
                      </span>
                      <span className="hp-on-photo-badge absolute top-3 right-3 px-2.5 py-1 bg-[#120E05]/80 border border-[#F3DF9A]/35 font-mono-tech text-[10px] font-bold text-[#F5C438]">
                        {playPlaces.length} ĐỊA ĐIỂM
                      </span>
                    </div>

                    <div className="p-4 sm:p-6 space-y-2 relative z-10">
                      <div className="flex items-center gap-2 text-[#F5C438]">
                        <Compass className="w-4 h-4" strokeWidth={2} />
                        <span className="font-mono-tech text-[11px] font-bold uppercase tracking-wider">
                          Cầu Long Biên · Phan Đình Phùng · Phố Sách
                        </span>
                      </div>
                      <h2 className="font-serif-editorial text-xl sm:text-2xl font-extrabold text-white group-hover:text-[#F5C438] transition-colors">
                        Đi đâu chơi gì
                      </h2>
                      <p className="text-xs sm:text-sm text-white/75 line-clamp-2">
                        Những tuyến phố rợp tán cây, bảo tàng cổ, bán đảo ven hồ và góc trốn phố
                        giữa nhịp sống Thủ đô.
                      </p>
                      <span className="pt-2 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#F5C438]">
                        Mở danh sách Chơi gì
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                      </span>
                    </div>
                  </button>
                </div>

                {/* Scroll Hint */}
                <div className="flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => handleSlideTo(1)}
                    className="inline-flex items-center gap-2 font-mono-tech text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-[#F3DF9A]/75 hover:text-[#F5C438] transition-colors cursor-pointer"
                  >
                    <span>Cuộn nhẹ xuống để khám phá Đi đâu ăn gì</span>
                    <ChevronDown className="w-3.5 h-3.5 animate-bounce text-[#F5C438]" />
                  </button>
                </div>
              </motion.div>
            </section>
          </SwiperSlide>

          {/* ===============================================================
              SLIDE 2: ĐI ĐÂU ĂN GÌ (INTERACTIVE SHOWCASE + FILMSTRIP)
             =============================================================== */}
          <SwiperSlide>
            <section
              id="exp-eat"
              className="h-[100dvh] w-full bg-[#120E05]/36 text-white flex flex-col justify-center pt-16 sm:pt-18 pb-[max(14px,env(safe-area-inset-bottom))] sm:pb-4 overflow-hidden"
            >
              <motion.div
                initial={false}
                animate={activeSlide === 1 ? { opacity: 1, y: 0 } : { opacity: 0.18, y: 24 }}
                transition={{ duration: 0.52, ease: EASE_CINEMA }}
                className="max-w-7xl mx-auto w-full px-4 sm:px-8 flex flex-col justify-center gap-4"
              >
                {/* Section Header + Counter + Arrows */}
                <div className="flex items-end justify-between gap-3 border-b border-[#F3DF9A]/22 pb-3">
                  <div>
                    <p className="inline-flex items-center gap-2 font-mono-tech text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] text-[#F5C438]">
                      <Utensils className="w-3.5 h-3.5" />
                      01 / Ẩm thực Hà Nội
                    </p>
                    <h2 className="font-serif-editorial text-2xl sm:text-3xl font-extrabold text-white mt-0.5">
                      Đi đâu ăn gì
                    </h2>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-tech text-xs font-bold text-[#F5C438] tracking-widest">
                      {String(safeEatIdx + 1).padStart(2, '0')} /{' '}
                      {String(Math.max(1, eatPlaces.length)).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setEatIdx((i) => (i - 1 + eatPlaces.length) % Math.max(1, eatPlaces.length))
                      }
                      aria-label="Địa điểm ăn trước"
                      className="w-8 h-8 bg-[#120E05]/75 hover:bg-[#F5C438] hover:text-[#140F04] border border-[#F3DF9A]/35 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEatIdx((i) => (i + 1) % Math.max(1, eatPlaces.length))}
                      aria-label="Địa điểm ăn tiếp theo"
                      className="w-8 h-8 bg-[#120E05]/75 hover:bg-[#F5C438] hover:text-[#140F04] border border-[#F3DF9A]/35 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Active Eat Spotlight Showcase */}
                {activeEat && (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeEat.id}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.34, ease: EASE_CINEMA }}
                      className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-stretch"
                    >
                      {/* Left 7 cols: Signature 16:9 Visual Card */}
                      <div className="lg:col-span-7">
                        <div className="exp-feature-card exp-feature-card--active group hsr-corners bg-[#120E05] border border-[#F5C438]/65 shadow-2xl shadow-black/50 overflow-hidden">
                          <button
                            type="button"
                            onClick={() => openPlace(activeEat)}
                            data-cursor="XEM"
                            className="block w-full text-left cursor-pointer"
                          >
                            <div className="relative h-[195px] sm:h-[275px] lg:h-[310px] overflow-hidden bg-[#120E05]">
                              <img
                                src={resolveImg(activeEat.image)}
                                alt={activeEat.name}
                                className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-600 ease-out"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-[#120E05]/75 via-transparent to-[#120E05]/25" />
                              <span className="sp-tag absolute top-3 left-0 font-mono-tech text-[10px] font-bold uppercase tracking-[0.14em]">
                                Đi đâu ăn gì
                              </span>
                              <span className="hp-on-photo-badge absolute top-3 right-3 px-2.5 py-1 bg-[#120E05]/80 border border-[#F3DF9A]/35 font-mono-tech text-[11px] font-bold text-[#F5C438]">
                                #{String(safeEatIdx + 1).padStart(2, '0')}
                              </span>
                            </div>

                            <div className="exp-feature-meta px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3">
                              <div className="min-w-0 flex items-center gap-2.5">
                                <span className="font-mono-tech text-xs font-extrabold opacity-75 shrink-0">
                                  {String(safeEatIdx + 1).padStart(2, '0')}
                                </span>
                                <h3 className="font-serif-editorial text-sm sm:text-base font-extrabold truncate">
                                  {activeEat.name}
                                </h3>
                              </div>
                              <span className="exp-meta-sub font-mono-tech text-[11px] font-semibold whitespace-nowrap shrink-0">
                                {activeEat.district}
                              </span>
                            </div>
                          </button>
                        </div>
                      </div>

                      {/* Right 5 cols: Dossier */}
                      <div className="lg:col-span-5 flex">
                        <div className="hsr-corners hsr-glass-plate hp-spotlight-card w-full p-4 sm:p-6 flex flex-col justify-between border-l-2 border-[#F5C438]/60">
                          <div className="relative z-10 space-y-2.5">
                            <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tech uppercase tracking-wider">
                              <span className="text-[#F5C438] font-bold">
                                Ẩm thực · {activeEat.district}
                              </span>
                              {activeEat.commentCount > 0 && (
                                <span className="inline-flex items-center gap-1 text-white/70">
                                  <MessageSquare className="w-3.5 h-3.5 text-[#F5C438]" />
                                  {activeEat.commentCount}
                                </span>
                              )}
                            </div>

                            <h3 className="font-serif-editorial text-xl sm:text-2xl font-extrabold text-white leading-snug">
                              {activeEat.name}
                            </h3>

                            <div className="hsr-rule" />

                            <div className="space-y-1.5 text-xs text-white/78 pt-1">
                              <p className="flex items-start gap-2">
                                <MapPin className="w-3.5 h-3.5 text-[#F5C438] shrink-0 mt-0.5" />
                                <span>{activeEat.address}</span>
                              </p>
                              <p className="flex items-center gap-2">
                                <Clock className="w-3.5 h-3.5 text-[#F5C438] shrink-0" />
                                <span>
                                  Giờ đẹp nhất:{' '}
                                  <strong className="text-[#FFF3B8]">{activeEat.bestTime}</strong>
                                </span>
                              </p>
                              <p className="flex items-center gap-2">
                                <Utensils className="w-3.5 h-3.5 text-[#F5C438] shrink-0" />
                                <span>{activeEat.spaceOrPrice}</span>
                              </p>
                            </div>

                            <p className="text-xs sm:text-sm text-white/82 leading-relaxed line-clamp-3 sm:line-clamp-4 pt-1">
                              {activeEat.shortStory}
                            </p>
                          </div>

                          <div className="relative z-10 mt-4 pt-3 border-t border-[#F3DF9A]/18 flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => openPlace(activeEat)}
                              data-cursor="ĐỌC"
                              className="hsr-btn-gold hp-shimmer-btn inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-extrabold uppercase tracking-[0.08em] cursor-pointer"
                            >
                              <span>Đọc chi tiết</span>
                              <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.4} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleSlideTo(2)}
                              className="hsr-btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold uppercase tracking-[0.06em] cursor-pointer"
                            >
                              <span>Sang Chơi gì ↓</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                )}

                {/* Clickable Filmstrip Selector for all Eat Places */}
                <div className="swiper-no-swiping grid grid-cols-3 sm:flex items-center gap-2.5 overflow-x-auto no-scrollbar pt-1">
                  {eatPlaces.map((place, idx) => {
                    const isAct = idx === safeEatIdx;
                    return (
                      <button
                        key={place.id}
                        type="button"
                        onClick={() => setEatIdx(idx)}
                        data-cursor="CHỌN"
                        className={`exp-thumb-item sm:w-52 shrink-0 flex items-center gap-2.5 p-1.5 bg-[#120E05]/85 text-left cursor-pointer ${
                          isAct ? 'exp-thumb-item--active' : ''
                        }`}
                      >
                        <img
                          src={resolveImg(place.image)}
                          alt={place.name}
                          className="w-12 sm:w-16 h-10 sm:h-11 object-cover shrink-0"
                        />
                        <div className="min-w-0 hidden sm:block">
                          <span className="block font-mono-tech text-[9px] text-[#F5C438] font-bold">
                            {String(idx + 1).padStart(2, '0')} · {place.district}
                          </span>
                          <span className="block text-xs font-bold text-white truncate">
                            {place.name}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </section>
          </SwiperSlide>

          {/* ===============================================================
              SLIDE 3: ĐI ĐÂU CHƠI GÌ (INTERACTIVE SHOWCASE + FILMSTRIP)
             =============================================================== */}
          <SwiperSlide>
            <section
              id="exp-play"
              className="h-[100dvh] w-full bg-transparent text-white flex flex-col justify-center pt-16 sm:pt-18 pb-[max(14px,env(safe-area-inset-bottom))] sm:pb-4 overflow-hidden"
            >
              <motion.div
                initial={false}
                animate={activeSlide === 2 ? { opacity: 1, y: 0 } : { opacity: 0.18, y: 24 }}
                transition={{ duration: 0.52, ease: EASE_CINEMA }}
                className="max-w-7xl mx-auto w-full px-4 sm:px-8 flex flex-col justify-center gap-4"
              >
                {/* Section Header + Counter + Arrows */}
                <div className="flex items-end justify-between gap-3 border-b border-[#F3DF9A]/22 pb-3">
                  <div>
                    <p className="inline-flex items-center gap-2 font-mono-tech text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] text-[#F5C438]">
                      <Compass className="w-3.5 h-3.5" />
                      02 / Không gian &amp; Trải nghiệm
                    </p>
                    <h2 className="font-serif-editorial text-2xl sm:text-3xl font-extrabold text-white mt-0.5">
                      Đi đâu chơi gì
                    </h2>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-tech text-xs font-bold text-[#F5C438] tracking-widest">
                      {String(safePlayIdx + 1).padStart(2, '0')} /{' '}
                      {String(Math.max(1, playPlaces.length)).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPlayIdx(
                          (i) => (i - 1 + playPlaces.length) % Math.max(1, playPlaces.length)
                        )
                      }
                      aria-label="Địa điểm chơi trước"
                      className="w-8 h-8 bg-[#120E05]/75 hover:bg-[#F5C438] hover:text-[#140F04] border border-[#F3DF9A]/35 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlayIdx((i) => (i + 1) % Math.max(1, playPlaces.length))}
                      aria-label="Địa điểm chơi tiếp theo"
                      className="w-8 h-8 bg-[#120E05]/75 hover:bg-[#F5C438] hover:text-[#140F04] border border-[#F3DF9A]/35 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Active Play Spotlight Showcase */}
                {activePlay && (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activePlay.id}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.34, ease: EASE_CINEMA }}
                      className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-stretch"
                    >
                      {/* Left 7 cols: Signature 16:9 Visual Card */}
                      <div className="lg:col-span-7">
                        <div className="exp-feature-card exp-feature-card--active group hsr-corners bg-[#120E05] border border-[#F5C438]/65 shadow-2xl shadow-black/50 overflow-hidden">
                          <button
                            type="button"
                            onClick={() => openPlace(activePlay)}
                            data-cursor="XEM"
                            className="block w-full text-left cursor-pointer"
                          >
                            <div className="relative h-[195px] sm:h-[275px] lg:h-[310px] overflow-hidden bg-[#120E05]">
                              <img
                                src={resolveImg(activePlay.image)}
                                alt={activePlay.name}
                                className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-600 ease-out"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-[#120E05]/75 via-transparent to-[#120E05]/25" />
                              <span className="sp-tag absolute top-3 left-0 font-mono-tech text-[10px] font-bold uppercase tracking-[0.14em]">
                                Đi đâu chơi gì
                              </span>
                              <span className="hp-on-photo-badge absolute top-3 right-3 px-2.5 py-1 bg-[#120E05]/80 border border-[#F3DF9A]/35 font-mono-tech text-[11px] font-bold text-[#F5C438]">
                                #{String(safePlayIdx + 1).padStart(2, '0')}
                              </span>
                            </div>

                            <div className="exp-feature-meta px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3">
                              <div className="min-w-0 flex items-center gap-2.5">
                                <span className="font-mono-tech text-xs font-extrabold opacity-75 shrink-0">
                                  {String(safePlayIdx + 1).padStart(2, '0')}
                                </span>
                                <h3 className="font-serif-editorial text-sm sm:text-base font-extrabold truncate">
                                  {activePlay.name}
                                </h3>
                              </div>
                              <span className="exp-meta-sub font-mono-tech text-[11px] font-semibold whitespace-nowrap shrink-0">
                                {activePlay.district}
                              </span>
                            </div>
                          </button>
                        </div>
                      </div>

                      {/* Right 5 cols: Dossier */}
                      <div className="lg:col-span-5 flex">
                        <div className="hsr-corners hsr-glass-plate hp-spotlight-card w-full p-4 sm:p-6 flex flex-col justify-between border-l-2 border-[#F5C438]/60">
                          <div className="relative z-10 space-y-2.5">
                            <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tech uppercase tracking-wider">
                              <span className="text-[#F5C438] font-bold">
                                Không gian · {activePlay.district}
                              </span>
                              {activePlay.commentCount > 0 && (
                                <span className="inline-flex items-center gap-1 text-white/70">
                                  <MessageSquare className="w-3.5 h-3.5 text-[#F5C438]" />
                                  {activePlay.commentCount}
                                </span>
                              )}
                            </div>

                            <h3 className="font-serif-editorial text-xl sm:text-2xl font-extrabold text-white leading-snug">
                              {activePlay.name}
                            </h3>

                            <div className="hsr-rule" />

                            <div className="space-y-1.5 text-xs text-white/78 pt-1">
                              <p className="flex items-start gap-2">
                                <MapPin className="w-3.5 h-3.5 text-[#F5C438] shrink-0 mt-0.5" />
                                <span>{activePlay.address}</span>
                              </p>
                              <p className="flex items-center gap-2">
                                <Clock className="w-3.5 h-3.5 text-[#F5C438] shrink-0" />
                                <span>
                                  Giờ đẹp nhất:{' '}
                                  <strong className="text-[#FFF3B8]">{activePlay.bestTime}</strong>
                                </span>
                              </p>
                              <p className="flex items-center gap-2">
                                <Compass className="w-3.5 h-3.5 text-[#F5C438] shrink-0" />
                                <span>{activePlay.spaceOrPrice}</span>
                              </p>
                            </div>

                            <p className="text-xs sm:text-sm text-white/82 leading-relaxed line-clamp-3 sm:line-clamp-4 pt-1">
                              {activePlay.shortStory}
                            </p>
                          </div>

                          <div className="relative z-10 mt-4 pt-3 border-t border-[#F3DF9A]/18 flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => openPlace(activePlay)}
                              data-cursor="ĐỌC"
                              className="hsr-btn-gold hp-shimmer-btn inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-extrabold uppercase tracking-[0.08em] cursor-pointer"
                            >
                              <span>Đọc chi tiết</span>
                              <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.4} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleSlideTo(1)}
                              className="hsr-btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold uppercase tracking-[0.06em] cursor-pointer"
                            >
                              <span>↑ Về Ăn gì</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                )}

                {/* Scrollable Filmstrip for all Play Places */}
                <div className="swiper-no-swiping flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => scrollPlayStrip(-1)}
                    aria-label="Cuộn trái"
                    className="w-8 h-14 shrink-0 bg-[#120E05]/75 hover:bg-[#F5C438] hover:text-[#140F04] border border-[#F3DF9A]/28 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <div
                    ref={playStripRef}
                    className="flex-1 flex items-center gap-2.5 overflow-x-auto no-scrollbar py-0.5"
                  >
                    {playPlaces.map((place, idx) => {
                      const isAct = idx === safePlayIdx;
                      return (
                        <button
                          key={place.id}
                          type="button"
                          onClick={() => setPlayIdx(idx)}
                          data-cursor="CHỌN"
                          className={`exp-thumb-item w-28 sm:w-48 shrink-0 flex items-center gap-2 p-1.5 bg-[#120E05]/85 text-left cursor-pointer ${
                            isAct ? 'exp-thumb-item--active' : ''
                          }`}
                        >
                          <img
                            src={resolveImg(place.image)}
                            alt={place.name}
                            loading="lazy"
                            className="w-full sm:w-14 h-10 sm:h-11 object-cover shrink-0"
                          />
                          <div className="min-w-0 hidden sm:block">
                            <span className="block font-mono-tech text-[9px] text-[#F5C438] font-bold">
                              {String(idx + 1).padStart(2, '0')} · {place.district}
                            </span>
                            <span className="block text-xs font-bold text-white truncate">
                              {place.name}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => scrollPlayStrip(1)}
                    aria-label="Cuộn phải"
                    className="w-8 h-14 shrink-0 bg-[#120E05]/75 hover:bg-[#F5C438] hover:text-[#140F04] border border-[#F3DF9A]/28 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            </section>
          </SwiperSlide>

          {/* ===============================================================
              SLIDE 4: CLOSING CTA & ARCHITECTURAL FOOTER
             =============================================================== */}
          <SwiperSlide>
            <section
              id="exp-footer"
              aria-label="Chân trang Hanoi Pins"
              className="h-[100dvh] w-full bg-transparent text-white flex flex-col justify-between pt-16 sm:pt-20 overflow-hidden"
            >
              <motion.div
                initial={false}
                animate={activeSlide === 3 ? { opacity: 1, y: 0 } : { opacity: 0.18, y: 24 }}
                transition={{ duration: 0.52, ease: EASE_CINEMA }}
                className="flex-1 flex items-center px-4 sm:px-8"
              >
                <div className="max-w-7xl mx-auto w-full">
                  <div className="hsr-corners hsr-glass-plate hp-spotlight-card p-6 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="max-w-2xl space-y-2.5">
                      <p className="inline-flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#F5C438]">
                        <span className="w-1.5 h-1.5 bg-[#F5C438] rotate-45 inline-block" />
                        Đóng góp địa điểm mới
                      </p>
                      <h2 className="font-serif-editorial text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                        Bạn biết một quán ngon hay góc chơi hay ở Hà Nội chưa có trên danh sách?
                      </h2>
                      <motion.div
                        initial={false}
                        animate={{ scaleX: activeSlide === 3 ? 1 : 0 }}
                        transition={{ duration: 0.55, delay: 0.1, ease: EASE_CINEMA }}
                        className="hsr-rule origin-left mt-2"
                      />
                      <p className="text-xs sm:text-sm text-white/75 leading-relaxed pt-1">
                        Chia sẻ địa chỉ, khung giờ đẹp và kỷ niệm của bạn để tòa soạn Hanoi Pins
                        biên tập và giới thiệu tới cộng đồng.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <a
                        href={withBase('/dong-gop')}
                                  data-cursor="GỬI"
                        className="hsr-btn-gold hp-shimmer-btn inline-flex items-center gap-2 px-6 py-3.5 text-xs font-extrabold uppercase tracking-[0.1em]"
                      >
                        <PenLine className="w-4 h-4" strokeWidth={2.3} />
                        <span>Gửi gắm câu chuyện</span>
                      </a>
                      <a
                        href={withBase('/cau-chuyen')}
                        data-cursor="ĐỌC"
                        className="hsr-btn-ghost inline-flex items-center gap-2 px-5 py-3.5 text-xs font-bold uppercase tracking-[0.1em]"
                      >
                        <span>Đọc câu chuyện →</span>
                      </a>
                    </div>
                  </div>
                </div>
              </motion.div>

              <footer className="w-full border-t border-[#F5C438]/40 bg-[#0E0A03]/92 backdrop-blur-md text-white shrink-0">
                <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-8 grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-8">
                  <div className="md:col-span-5 space-y-1.5">
                    <a href={withBase('/')} aria-label="Hanoi Pins" className="inline-block">
                      <img
                        src={assetUrl(LOGO_IMG)}
                        alt="Hanoi Pins"
                        className="hp-brand-logo-img h-9 w-auto"
                      />
                    </a>
                    <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F5C438]">
                      Mỗi điểm ghim, một câu chuyện.
                    </p>
                    <p className="text-xs text-white/70 leading-relaxed max-w-md">
                      Sản phẩm báo chí - kể chuyện đa phương tiện và cẩm nang khám phá Hà Nội từ góc
                      nhìn đời thường.
                    </p>
                  </div>

                  <div className="md:col-span-3">
                    <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F3DF9A] mb-2">
                      Chuyên mục
                    </p>
                    <ul className="grid grid-cols-2 md:grid-cols-1 gap-x-4 gap-y-1 text-xs text-white/75">
                      <li>
                        <a href={withBase('/')} className="hover:text-[#F5C438] transition-colors">
                          Trang chủ
                        </a>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => handleSlideTo(1)}
                          className="hover:text-[#F5C438] transition-colors cursor-pointer"
                        >
                          Đi đâu ăn gì
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => handleSlideTo(2)}
                          className="hover:text-[#F5C438] transition-colors cursor-pointer"
                        >
                          Đi đâu chơi gì
                        </button>
                      </li>
                      <li>
                        <a
                          href={withBase('/cau-chuyen')}
                          className="hover:text-[#F5C438] transition-colors"
                        >
                          Câu chuyện Hà Nội
                        </a>
                      </li>
                    </ul>
                  </div>

                  <div className="md:col-span-4">
                    <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F3DF9A] mb-2">
                      Tòa soạn Hanoi Pins
                    </p>
                    <p className="text-xs text-white/70 leading-relaxed">
                      Dữ liệu biên tập được lưu tại{' '}
                      <code className="font-mono-tech text-[11px] bg-white/8 text-[#F5C438] px-1.5 py-0.5 border border-[#F3DF9A]/25">
                        src/data/
                      </code>
                      . Đóng góp từ bạn đọc được xác minh thủ công 3 bước trước khi xuất bản.
                    </p>
                  </div>
                </div>

                <div className="border-t border-white/10">
                  <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3 pb-[max(12px,env(safe-area-inset-bottom))] flex flex-wrap items-center justify-between gap-3 text-[11px] text-white/55">
                    <span>© 2026 Hanoi Pins — Hà Nội Những Mảnh Ghép.</span>
                    <button
                      type="button"
                      onClick={() => handleSlideTo(0)}
                      className="inline-flex items-center gap-1 text-[#F5C438] hover:text-white font-semibold transition-colors cursor-pointer"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                      Đầu trang
                    </button>
                  </div>
                </div>
              </footer>
            </section>
          </SwiperSlide>
        </Swiper>
      </div>

      </div>
    </MotionConfig>
  );
}
