import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Swiper, SwiperSlide } from 'swiper/react';
import { EffectCreative, Keyboard, Mousewheel } from 'swiper/modules';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  ExternalLink,
  Flame,
  MapPin,
  Menu,
  PenLine,
  Plus,
  Search,
  SlidersHorizontal,
  Tag,
  User,
  X,
} from 'lucide-react';
import { getLocalEditorialArticles } from '../data/stories';
import { fetchPublishedPosts, isCmsConfigured } from '../services/cmsApi';
import { assetUrl } from '../lib/assetUrl';
import ThemeToggle from './ThemeToggle';
import VcbArticleDetail from './VcbArticleDetail';

const DEFAULT_FALLBACK_IMG = '/images/stock/hanoi-old-quarter.webp';
const LOGO_IMG = '/logo.svg';
const EASE_CINEMA = [0.22, 1, 0.36, 1];

const STORY_TABS = [
  'Tất cả',
  'Phóng sự nổi bật',
  'Tâm sự Hà Nội',
  'Đi đâu ăn gì',
  'Đi đâu chơi gì',
];

const RAIL_SECTIONS = [
  { id: 'st-frontpage', code: '01', label: 'Trang nhất' },
  { id: 'st-list', code: '02', label: 'Danh sách bài' },
  { id: 'st-footer', code: '03', label: 'Cộng đồng' },
];

function withBase(path) {
  const baseRaw = import.meta.env.BASE_URL || '/';
  const base = baseRaw.endsWith('/') ? baseRaw.slice(0, -1) : baseRaw;
  if (!path || path === '/') return base ? `${base}/` : '/';
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

function resolveThumb(url) {
  if (!url) return assetUrl(DEFAULT_FALLBACK_IMG);
  return assetUrl(url);
}

function normalizeStorySubCategory(cat = '') {
  const value = String(cat || '').trim().toLowerCase();
  if (value.includes('phóng sự') || value.includes('nổi bật')) return 'Phóng sự nổi bật';
  if (value.includes('ăn')) return 'Đi đâu ăn gì';
  if (value.includes('chơi') || value.includes('trốn phố')) return 'Đi đâu chơi gì';
  return 'Tâm sự Hà Nội';
}

function parseDateTimestamp(val) {
  if (!val) return 0;
  const str = String(val).trim();
  const normalized = str.includes('T') ? str : str.replace(' ', 'T');
  const d = new Date(normalized);
  if (!Number.isNaN(d.getTime())) return d.getTime();
  return 0;
}

function formatDateIso(val) {
  if (!val) return '2026.12';
  const d = new Date(String(val).replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return String(val).slice(0, 10);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

function buildExcerpt(article) {
  const base = article.sapo || article.story || '';
  return base.replace(/\s+/g, ' ').trim();
}

function splitParagraphs(text = '') {
  return String(text || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export default function StoriesDeck() {
  const swiperRef = useRef(null);
  const readerScrollRef = useRef(null);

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

  const [cmsPosts, setCmsPosts] = useState([]);
  const [cmsLoading, setCmsLoading] = useState(false);

  // Sóng Trẻ Magazine list state
  const [activeTab, setActiveTab] = useState('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');
  const [page, setPage] = useState(1);
  const [isCompactViewport, setIsCompactViewport] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  // Active article being read ("đọc bài nào hiện bài đó")
  const [selectedArticleId, setSelectedArticleId] = useState(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px), (max-height: 760px)');
    const mqMobile = window.matchMedia('(max-width: 767px)');
    const sync = () => {
      setIsCompactViewport(mq.matches);
      setIsMobileViewport(mqMobile.matches);
    };
    sync();
    mq.addEventListener?.('change', sync);
    mqMobile.addEventListener?.('change', sync);
    return () => {
      mq.removeEventListener?.('change', sync);
      mqMobile.removeEventListener?.('change', sync);
    };
  }, []);

  // On mobile, sync active slide & Astro mini progress bar smoothly as user scrolls
  useEffect(() => {
    if (!isMobileViewport) return undefined;
    const sectionIds = ['st-frontpage', 'st-list', 'st-footer'];
    let rafId = 0;
    const updateOnScroll = () => {
      rafId = 0;
      const scrollY = window.scrollY;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, scrollY / maxScroll));
      const idx = progress < 0.35 ? 0 : progress < 0.78 ? 1 : 2;
      setActiveSlide(idx);
      window.dispatchEvent(
        new CustomEvent('hp:deck-progress', {
          detail: { index: idx, total: sectionIds.length, progress },
        })
      );
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateOnScroll);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    updateOnScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isMobileViewport]);

  const perPage = isCompactViewport ? 2 : 3;

  // Fetch published CMS posts
  useEffect(() => {
    let active = true;
    if (!isCmsConfigured()) return undefined;
    setCmsLoading(true);
    fetchPublishedPosts()
      .then((list) => {
        if (active && Array.isArray(list)) setCmsPosts(list);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCmsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const localEditorial = useMemo(() => getLocalEditorialArticles(), []);
  const allArticles = useMemo(() => {
    const map = new Map();
    [...localEditorial, ...cmsPosts].forEach((item) => {
      if (item?.id) map.set(String(item.id), item);
    });
    return Array.from(map.values());
  }, [localEditorial, cmsPosts]);

  // Lead story + Latest list (Sóng Trẻ Trang Nhất)
  const leadArticle = useMemo(() => {
    const flagship = allArticles.find((a) => a.isFlagship);
    return flagship || allArticles[0] || null;
  }, [allArticles]);

  const latestSideArticles = useMemo(() => {
    if (!leadArticle) return [];
    return allArticles.filter((a) => a.id !== leadArticle.id).slice(0, 5);
  }, [allArticles, leadArticle]);

  // "Đọc nhiều nhất" (#1 -> #5 ranked sidebar like Sóng Trẻ)
  const mostReadArticles = useMemo(() => allArticles.slice(0, 5), [allArticles]);

  // Selected article object for inline reader
  const selectedArticle = useMemo(() => {
    if (!selectedArticleId) return null;
    return allArticles.find((a) => String(a.id) === String(selectedArticleId)) || null;
  }, [allArticles, selectedArticleId]);

  const relatedArticles = useMemo(() => {
    if (!selectedArticle) return allArticles.slice(0, 5);
    return allArticles.filter((a) => a.id !== selectedArticle.id).slice(0, 5);
  }, [allArticles, selectedArticle]);

  // Sync ?bai=<id> or ?q=<query> from URL on initial mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const bai = params.get('bai');
    if (bai) setSelectedArticleId(bai);
    const q = params.get('q');
    if (q) {
      setSearchQuery(q.trim());
      window.setTimeout(() => swiperRef.current?.slideTo(1, 500), 120);
    }
  }, []);

  // Open / close inline article reader ("đọc bài nào hiện bài đó")
  const openArticle = useCallback((article) => {
    if (!article?.id) return;
    setSelectedArticleId(article.id);
    window.dispatchEvent(
      new CustomEvent('hp:hero-slide', {
        detail: { image: resolveThumb(article.mediaUrl) },
      })
    );
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('bai', article.id);
      window.history.replaceState({}, '', url.toString());
    }
    window.requestAnimationFrame(() => {
      readerScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }, []);

  const closeArticle = useCallback(() => {
    setSelectedArticleId(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('bai');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  // Unlock viewport scroll when reading an article (?bai=...) OR on mobile viewport
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle(
        'hp-landing-lock',
        !selectedArticle && !isMobileViewport
      );
    }
    const sw = swiperRef.current;
    if (!sw) return;
    if (selectedArticle || mobileMenuOpen || isMobileViewport) {
      sw.mousewheel?.disable();
      sw.keyboard?.disable();
    } else {
      sw.mousewheel?.enable();
      sw.keyboard?.enable();
    }
  }, [selectedArticle, mobileMenuOpen, isMobileViewport]);

  // Escape key closes inline reader
  useEffect(() => {
    if (!selectedArticle) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') closeArticle();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedArticle, closeArticle]);

  // Crossfade ambient BG when hovering story items
  const syncAmbientBg = useCallback((imgUrl) => {
    if (!imgUrl) return;
    window.dispatchEvent(
      new CustomEvent('hp:hero-slide', { detail: { image: resolveThumb(imgUrl) } })
    );
  }, []);

  // Filtered & sorted list for Slide 2
  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allArticles.filter((article) => {
      if (activeTab !== 'Tất cả') {
        if (normalizeStorySubCategory(article.category) !== activeTab) return false;
      }
      if (!q) return true;
      const haystack = [
        article.headline,
        article.placeName,
        article.sapo,
        article.address,
        article.author,
        article.category,
        article.subTag,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    const sorted = [...list].sort((a, b) => {
      const diff = parseDateTimestamp(b.createdAt) - parseDateTimestamp(a.createdAt);
      return sortOrder === 'oldest' ? -diff : diff;
    });

    if (activeTab === 'Tất cả' && sortOrder === 'newest' && !q) {
      const fIdx = sorted.findIndex((item) => item.isFlagship);
      if (fIdx > 0) {
        const [flagship] = sorted.splice(fIdx, 1);
        sorted.unshift(flagship);
      }
    }
    return sorted;
  }, [allArticles, activeTab, sortOrder, searchQuery]);

  useEffect(() => {
    setPage(1);
  }, [activeTab, sortOrder, searchQuery, perPage]);

  const totalPages = Math.max(1, Math.ceil(filteredArticles.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginatedArticles = filteredArticles.slice(
    (safePage - 1) * perPage,
    safePage * perPage
  );

  // Swiper navigation + Astro ambient events
  const handleSlideTo = useCallback(
    (index) => {
      setMobileMenuOpen(false);
      if (isMobileViewport) {
        const ids = ['st-frontpage', 'st-list', 'st-footer'];
        const target = document.getElementById(ids[index] || ids[0]);
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      swiperRef.current?.slideTo(index, 700);
    },
    [isMobileViewport]
  );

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

  const handleQuickCategory = (tab) => {
    setActiveTab(tab);
    if (activeSlide !== 1) {
      handleSlideTo(1);
    }
  };

  if (selectedArticle) {
    return (
      <VcbArticleDetail
        article={selectedArticle}
        articleId={selectedArticle.id}
        allArticles={allArticles}
        onBackToList={closeArticle}
        onSelectArticle={openArticle}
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
          HSR-INSPIRED FLUSH ARCHITECTURAL HEADER (MATCHES LANDING PAGE)
         ================================================================= */}
      <header
        className={`fixed top-0 left-0 right-0 z-[60] text-white transition-all duration-300 ${
          activeSlide > 0 || selectedArticle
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

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-stretch gap-8" aria-label="Điều hướng chính">
            <div className="relative flex items-stretch group">
              <a
                href={withBase('/kham-pha')}
                className="relative inline-flex items-center gap-1.5 text-sm font-semibold text-white/90 hover:text-[#F5C438] transition-colors"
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
                <div className="hsr-glass-plate border-t-2 border-[#F5C438] shadow-2xl py-1.5">
                  <a
                    href={withBase('/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20%C4%83n%20g%C3%AC')}
                    className="block px-4 py-2.5 text-sm text-white/90 hover:text-[#F5C438] hover:bg-white/8 transition-colors"
                  >
                    Đi đâu ăn gì
                  </a>
                  <a
                    href={withBase('/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20ch%C6%A1i%20g%C3%AC')}
                    className="block px-4 py-2.5 text-sm text-white/90 hover:text-[#F5C438] hover:bg-white/8 transition-colors"
                  >
                    Đi đâu chơi gì
                  </a>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                closeArticle();
                handleSlideTo(0);
              }}
              aria-current="page"
              className="group relative inline-flex items-center text-sm font-semibold text-[#F5C438] cursor-pointer"
            >
              <span>Câu chuyện</span>
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F5C438]" />
            </button>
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
              <span className="w-1.5 h-1.5 bg-[#140F04] rounded-full inline-block" />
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
                    <a
                      href={withBase('/kham-pha')}
                      className="block py-1.5 text-sm font-semibold text-white hover:text-[#F5C438]"
                    >
                      Khám phá (Ăn gì &amp; Chơi gì)
                    </a>
                    <a
                      href={withBase('/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20%C4%83n%20g%C3%AC')}
                      className="block py-1.5 pl-3 text-sm text-white/75 hover:text-[#F5C438]"
                    >
                      Đi đâu ăn gì
                    </a>
                    <a
                      href={withBase('/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20ch%C6%A1i%20g%C3%AC')}
                      className="block py-1.5 pl-3 text-sm text-white/75 hover:text-[#F5C438]"
                    >
                      Đi đâu chơi gì
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        closeArticle();
                        handleSlideTo(0);
                      }}
                      className="block py-1.5 text-sm font-semibold text-[#F5C438] cursor-pointer"
                    >
                      Câu chuyện Hà Nội
                    </button>
                  </div>

                  <div className="pt-4 border-t border-white/12 space-y-1">
                    <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-widest text-white/50 mb-2">
                      Chuyển trang nhanh
                    </p>
                    {RAIL_SECTIONS.map((sec, idx) => (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => {
                          closeArticle();
                          handleSlideTo(idx);
                        }}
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
      {!selectedArticle && (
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
                    className={`block rounded-full transition-all duration-300 ${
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
      )}

      {/* =================================================================
          SWIPER 14 FULL-VIEWPORT VERTICAL DECK (LIGHT SCROLL -> NEXT PAGE)
         ================================================================= */}
      <div className="hp-stories-deck-shell fixed inset-0 z-10 h-[100dvh] w-full overflow-hidden">
        <Swiper
          enabled={!isMobileViewport}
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
              SLIDE 1: TRANG NHẤT KIỂU SÓNG TRẺ (BÀI ĐINH + DANH SÁCH TIN MỚI)
             =============================================================== */}
          <SwiperSlide>
            <section
              id="st-frontpage"
              className="h-[100dvh] w-full bg-transparent text-white flex flex-col justify-center pt-16 sm:pt-18 pb-[max(14px,env(safe-area-inset-bottom))] sm:pb-4 overflow-hidden"
            >
              <motion.div
                initial={false}
                animate={isMobileViewport || activeSlide === 0 ? { opacity: 1, y: 0 } : { opacity: 0.18, y: -18 }}
                transition={{ duration: 0.52, ease: EASE_CINEMA }}
                className="max-w-7xl mx-auto w-full px-4 sm:px-8 flex flex-col justify-center gap-3 sm:gap-4"
              >
                {/* Top Newsroom Strip: Breadcrumb + Title + Quick Category Bar */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-2.5 border-b border-[#F3DF9A]/22 pb-3">
                  <div>
                    <div className="flex items-center gap-2 font-mono-tech text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-white/60 mb-1">
                      <a href={withBase('/')} className="hover:text-[#F5C438] transition-colors">
                        Trang chủ
                      </a>
                      <span className="text-[#F5C438]">/</span>
                      <span className="text-[#FFF3B8]">Câu chuyện</span>
                      <span className="hidden sm:inline text-white/35">·</span>
                      <span className="hidden sm:inline text-[#F5C438] font-semibold">
                        {allArticles.length} bài viết đã xuất bản
                      </span>
                    </div>
                    <h1 className="font-serif-editorial text-[clamp(1.6rem,3.8vw,2.6rem)] font-extrabold tracking-[-0.03em] leading-[1.08] hp-gradient-text">
                      Câu chuyện Hà Nội
                    </h1>
                  </div>

                  {/* Category Strip (Sóng Trẻ Top Nav Bar style) */}
                  <div className="swiper-no-swiping flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    {STORY_TABS.map((tab) => {
                      const isAct = tab === activeTab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => handleQuickCategory(tab)}
                          data-cursor="LỌC"
                          className={`sp-tab px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.06em] whitespace-nowrap cursor-pointer shrink-0 ${
                            isAct ? 'sp-tab--active' : ''
                          }`}
                        >
                          {tab}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Sóng Trẻ 12-Col Frontpage Grid: Left Lead Story + Right Latest Stories List */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-stretch">
                  {/* LEFT 7 COLS: BÀI ĐINH / TIN NỔI BẬT */}
                  {leadArticle && (
                    <div className="lg:col-span-7 flex">
                      <button
                        type="button"
                        onClick={() => openArticle(leadArticle)}
                        onMouseEnter={() => syncAmbientBg(leadArticle.mediaUrl)}
                        data-cursor="ĐỌC"
                        className="group text-left w-full hsr-corners hsr-glass-plate hp-spotlight-card border-b-2 border-[#F5C438]/60 hover:border-[#F5C438] overflow-hidden flex flex-col justify-between cursor-pointer transition-colors"
                      >
                        <div className="relative h-[185px] sm:h-[250px] lg:h-[300px] overflow-hidden bg-[#120E05]">
                          <img
                            src={resolveThumb(leadArticle.mediaUrl)}
                            alt={leadArticle.headline || leadArticle.placeName}
                            className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-600 ease-out"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#120E05] via-[#120E05]/25 to-transparent" />
                          <span className="sp-tag absolute top-3 left-0 font-mono-tech text-[10px] font-bold uppercase tracking-[0.14em]">
                            {leadArticle.category || 'Phóng sự nổi bật'}
                          </span>
                          <span className="hp-on-photo-badge absolute top-3 right-3 px-2.5 py-1 bg-[#120E05]/82 border border-[#F5C438]/45 font-mono-tech text-[10px] font-bold text-[#F5C438]">
                            TIN TIÊU ĐIỂM
                          </span>
                        </div>

                        <div className="p-4 sm:p-5 space-y-2 relative z-10">
                          <div className="flex flex-wrap items-center gap-3 font-mono-tech text-[11px] text-white/65">
                            <span className="inline-flex items-center gap-1 text-[#F5C438] font-semibold">
                              <Calendar className="w-3.5 h-3.5" />
                              {formatDateIso(leadArticle.createdAt)}
                            </span>
                            <span>{leadArticle.author || 'Nhóm biên tập Hanoi Pins'}</span>
                            {leadArticle.readTime && (
                              <span className="hidden sm:inline-flex items-center gap-1">
                                <Clock className="w-3 h-3 text-[#F5C438]" />
                                {leadArticle.readTime}
                              </span>
                            )}
                          </div>

                          <h2 className="font-serif-editorial text-lg sm:text-2xl font-extrabold text-white leading-snug line-clamp-2 group-hover:text-[#F5C438] transition-colors">
                            {leadArticle.headline || leadArticle.placeName}
                          </h2>

                          <p className="text-xs sm:text-sm text-white/75 leading-relaxed line-clamp-2">
                            {buildExcerpt(leadArticle)}
                          </p>

                          <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                            <span className="text-[11px] text-[#F3DF9A]/80 truncate">
                              {leadArticle.address || 'Hà Nội'}
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#F5C438]">
                              Đọc bài ngay
                              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                            </span>
                          </div>
                        </div>
                      </button>
                    </div>
                  )}

                  {/* RIGHT 5 COLS: DANH SÁCH TIN MỚI NHẤT KIỂU SÓNG TRẺ */}
                  <div className="lg:col-span-5 flex flex-col justify-between hsr-corners hsr-glass-plate border-t-2 border-[#F5C438] p-3.5 sm:p-4">
                    <div className="flex items-center justify-between pb-2.5 border-b border-[#F3DF9A]/20">
                      <span className="inline-flex items-center gap-2 font-mono-tech text-xs font-extrabold uppercase tracking-[0.14em] text-[#F5C438]">
                        <span className="w-1.5 h-1.5 bg-[#F5C438] rounded-full inline-block" />
                        Bài viết mới nhất
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSlideTo(1)}
                        className="text-[11px] font-bold text-white/70 hover:text-[#F5C438] inline-flex items-center gap-1 cursor-pointer"
                      >
                        Tất cả <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="divide-y divide-[#F3DF9A]/14 flex-1 flex flex-col justify-between">
                      {latestSideArticles.slice(0, isCompactViewport ? 3 : 5).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => openArticle(item)}
                          onMouseEnter={() => syncAmbientBg(item.mediaUrl)}
                          data-cursor="ĐỌC"
                          className="sp-banner-row group w-full text-left py-2.5 px-2 flex items-center gap-3 cursor-pointer"
                        >
                          <div className="w-20 sm:w-24 h-14 shrink-0 overflow-hidden bg-[#120E05] border border-[#F3DF9A]/22">
                            <img
                              src={resolveThumb(item.mediaUrl)}
                              alt={item.headline || item.placeName}
                              loading="lazy"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-400"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 font-mono-tech text-[10px] uppercase tracking-wider text-white/55">
                              <span className="text-[#F5C438] font-semibold truncate">
                                {item.subTag || item.category}
                              </span>
                              <span>·</span>
                              <span className="shrink-0">{formatDateIso(item.createdAt)}</span>
                            </div>
                            <h3 className="text-xs sm:text-sm font-bold text-white/92 group-hover:text-[#F5C438] leading-snug line-clamp-2 mt-0.5 transition-colors">
                              {item.headline || item.placeName}
                            </h3>
                          </div>
                          <Plus
                            className="sp-banner-plus w-4 h-4 text-white/45 shrink-0"
                            strokeWidth={2.2}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Light Scroll Cue */}
                <div className="flex items-center justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => handleSlideTo(1)}
                    className="inline-flex items-center gap-2 font-mono-tech text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-[#F3DF9A]/75 hover:text-[#F5C438] transition-colors cursor-pointer"
                  >
                    <span>Cuộn nhẹ để xem danh sách bài viết &amp; Đọc nhiều nhất</span>
                    <ChevronDown className="w-3.5 h-3.5 animate-bounce text-[#F5C438]" />
                  </button>
                </div>
              </motion.div>
            </section>
          </SwiperSlide>

          {/* ===============================================================
              SLIDE 2: DANH SÁCH BÀI VIẾT + ĐỌC NHIỀU NHẤT (SÓNG TRẺ FEED)
             =============================================================== */}
          <SwiperSlide>
            <section
              id="st-list"
              className="h-[100dvh] w-full bg-[#120E05]/38 text-white flex flex-col justify-center pt-16 sm:pt-18 pb-[max(14px,env(safe-area-inset-bottom))] sm:pb-4 overflow-hidden"
            >
              <motion.div
                initial={isMobileViewport ? { opacity: 0, y: 20 } : false}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.08 }}
                animate={isMobileViewport ? undefined : activeSlide === 1 ? { opacity: 1, y: 0 } : { opacity: 0.18, y: 24 }}
                transition={{ duration: 0.52, ease: EASE_CINEMA }}
                className="max-w-7xl mx-auto w-full px-4 sm:px-8 flex flex-col justify-center gap-3.5 sm:gap-4"
              >
                {/* Filter + Search + Sort Bar */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pb-3 border-b border-[#F3DF9A]/22">
                  <div
                    role="tablist"
                    aria-label="Lọc câu chuyện theo chuyên mục"
                    className="swiper-no-swiping flex items-center gap-1.5 overflow-x-auto no-scrollbar"
                  >
                    {STORY_TABS.map((tab) => {
                      const isAct = tab === activeTab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          role="tab"
                          aria-selected={isAct}
                          onClick={() => setActiveTab(tab)}
                          data-cursor="LỌC"
                          className={`sp-tab px-3 py-1.5 sm:px-3.5 sm:py-2 text-[11px] font-extrabold uppercase tracking-[0.07em] whitespace-nowrap cursor-pointer shrink-0 inline-flex items-center gap-1.5 ${
                            isAct ? 'sp-tab--active' : ''
                          }`}
                        >
                          {isAct && (
                            <span className="w-1.5 h-1.5 bg-[#140F04] rounded-full inline-block" />
                          )}
                          <span>{tab}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="swiper-no-swiping flex items-stretch gap-2">
                    <div className="relative flex-1 sm:w-56 flex items-center bg-[#140F05]/85 border border-[#F3DF9A]/28 focus-within:border-[#F5C438] transition-colors">
                      <Search className="w-3.5 h-3.5 text-[#F5C438] absolute left-3 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Tìm bài viết..."
                        className="w-full h-9 pl-8 pr-7 bg-transparent focus:outline-none text-xs text-white placeholder:text-white/50"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Xóa từ khóa"
                          className="absolute right-2 text-white/60 hover:text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="inline-flex items-stretch border border-[#F3DF9A]/28 bg-[#140F05]/85 shrink-0">
                      <span className="hidden sm:inline-flex items-center px-2 text-[#F5C438] border-r border-[#F3DF9A]/18">
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                      </span>
                      {[
                        { id: 'newest', label: 'Mới nhất' },
                        { id: 'oldest', label: 'Cũ nhất' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSortOrder(opt.id)}
                          className={`px-2.5 sm:px-3 text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                            sortOrder === opt.id
                              ? 'bg-[#F5C438] text-[#140F04]'
                              : 'text-white/70 hover:text-white hover:bg-white/6'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 12-Col Sóng Trẻ Magazine Feed + Sidebar Đọc Nhiều Nhất */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                  {/* LEFT 8 COLS: Horizontal Editorial Rows */}
                  <div className="lg:col-span-8 flex flex-col justify-between gap-3">
                    {filteredArticles.length === 0 ? (
                      <div className="hsr-corners hsr-glass-plate py-12 px-6 text-center space-y-3">
                        <p className="font-serif-editorial text-lg font-bold text-white">
                          Không tìm thấy bài viết phù hợp
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('Tất cả');
                            setSearchQuery('');
                          }}
                          className="hsr-btn-gold px-4 py-2 text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                        >
                          Xem tất cả bài viết
                        </button>
                      </div>
                    ) : (
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={`${activeTab}-${sortOrder}-${safePage}-${searchQuery}`}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          transition={{ duration: 0.28, ease: EASE_CINEMA }}
                          className="space-y-3"
                        >
                          {paginatedArticles.map((article) => (
                            <button
                              key={article.id}
                              type="button"
                              onClick={() => openArticle(article)}
                              onMouseEnter={() => syncAmbientBg(article.mediaUrl)}
                              data-cursor="ĐỌC"
                              className="group w-full text-left hsr-cut-tr hsr-glass-plate hp-spotlight-card border-b border-[#F3DF9A]/25 hover:border-[#F5C438] overflow-hidden flex flex-row transition-colors cursor-pointer"
                            >
                              <div className="w-[116px] sm:w-[196px] h-[112px] sm:h-[132px] shrink-0 overflow-hidden bg-[#120E05] relative">
                                <img
                                  src={resolveThumb(article.mediaUrl)}
                                  alt={article.headline || article.placeName}
                                  loading="lazy"
                                  onError={(e) => {
                                    if (e.currentTarget.dataset.fallback) return;
                                    e.currentTarget.dataset.fallback = 'true';
                                    e.currentTarget.src = assetUrl(DEFAULT_FALLBACK_IMG);
                                  }}
                                  className="w-full h-full object-cover group-hover:scale-[1.06] transition-transform duration-500"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-[#120E05]/70 via-transparent to-transparent" />
                                <span className="hidden sm:inline-block sp-tag absolute bottom-2 left-0 font-mono-tech text-[9px] font-bold uppercase tracking-wider">
                                  {article.subTag || article.category}
                                </span>
                              </div>

                              <div className="p-3 sm:p-4 flex-1 min-w-0 flex flex-col justify-between relative z-10">
                                <div>
                                  <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px] text-white/60 mb-1">
                                    <span className="text-[#F5C438] font-semibold">
                                      {formatDateIso(article.createdAt)} · {article.category}
                                    </span>
                                    {article.readTime && (
                                      <span className="hidden sm:inline text-white/50">
                                        {article.readTime}
                                      </span>
                                    )}
                                  </div>

                                  <h3 className="font-serif-editorial text-sm sm:text-base font-bold text-white leading-snug line-clamp-2 group-hover:text-[#F5C438] transition-colors">
                                    {article.headline || article.placeName}
                                  </h3>

                                  <p className="hidden sm:line-clamp-2 mt-1 text-xs text-white/70 leading-relaxed">
                                    {buildExcerpt(article)}
                                  </p>
                                </div>

                                <div className="mt-1.5 flex items-center justify-between text-[11px]">
                                  <span className="text-white/55 truncate">
                                    {article.author || 'Hanoi Pins'}
                                  </span>
                                  <span className="inline-flex items-center gap-1 font-bold uppercase tracking-wider text-[#F5C438] shrink-0 ml-2">
                                    Đọc bài
                                    <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                                  </span>
                                </div>
                              </div>
                            </button>
                          ))}
                        </motion.div>
                      </AnimatePresence>
                    )}

                    {/* Pagination Row */}
                    <div className="flex items-center justify-between gap-3 pt-1">
                      <span className="font-mono-tech text-[11px] text-white/60">
                        {cmsLoading
                          ? 'Đang đồng bộ bài mới...'
                          : `Hiển thị ${filteredArticles.length} bài viết`}
                      </span>

                      {totalPages > 1 && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={safePage <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            aria-label="Trang trước"
                            className="w-8 h-8 bg-[#120E05]/75 hover:bg-[#F5C438] hover:text-[#140F04] disabled:opacity-30 border border-[#F3DF9A]/35 flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>

                          {Array.from({ length: totalPages }, (_, idx) => {
                            const num = idx + 1;
                            const active = num === safePage;
                            return (
                              <button
                                key={num}
                                type="button"
                                onClick={() => setPage(num)}
                                className={`w-8 h-8 font-mono-tech text-xs font-bold transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[#F5C438] text-[#140F04] border border-[#FFF3B8]'
                                    : 'bg-[#120E05]/70 text-white/75 border border-[#F3DF9A]/25 hover:border-[#F5C438]'
                                }`}
                              >
                                {num}
                              </button>
                            );
                          })}

                          <button
                            type="button"
                            disabled={safePage >= totalPages}
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            aria-label="Trang tiếp"
                            className="w-8 h-8 bg-[#120E05]/75 hover:bg-[#F5C438] hover:text-[#140F04] disabled:opacity-30 border border-[#F3DF9A]/35 flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* RIGHT 4 COLS: XEM NHIỀU NHẤT (#1 -> #5 KIỂU SÓNG TRẺ) */}
                  <aside className="hidden lg:flex lg:col-span-4 flex-col justify-between hsr-corners hsr-glass-plate border-t-2 border-[#F5C438] p-4">
                    <div>
                      <div className="flex items-center gap-2 pb-3 border-b border-[#F3DF9A]/20">
                        <Flame className="w-4 h-4 text-[#F5C438]" />
                        <span className="font-mono-tech text-xs font-extrabold uppercase tracking-[0.14em] text-[#F5C438]">
                          Xem nhiều nhất
                        </span>
                      </div>

                      <div className="divide-y divide-[#F3DF9A]/14">
                        {mostReadArticles.map((item, idx) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => openArticle(item)}
                            onMouseEnter={() => syncAmbientBg(item.mediaUrl)}
                            data-cursor="ĐỌC"
                            className="group w-full text-left py-3 flex items-start gap-3 cursor-pointer hover:bg-white/[0.04] px-1.5 transition-colors"
                          >
                            <span className="font-mono-tech text-lg font-extrabold leading-none text-[#F5C438] w-7 shrink-0 pt-0.5">
                              #{idx + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <span className="block font-mono-tech text-[10px] uppercase tracking-wider text-white/50">
                                {item.category}
                              </span>
                              <p className="text-xs font-bold text-white/90 group-hover:text-[#F5C438] leading-snug line-clamp-2 mt-0.5 transition-colors">
                                {item.headline || item.placeName}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#F3DF9A]/18">
                      <a
                        href={withBase('/dong-gop')}
                              className="hsr-btn-gold w-full py-2.5 text-center text-[11px] font-extrabold uppercase tracking-[0.1em] flex items-center justify-center gap-1.5"
                      >
                        <PenLine className="w-3.5 h-3.5" />
                        <span>Gửi câu chuyện của bạn</span>
                      </a>
                    </div>
                  </aside>
                </div>
              </motion.div>
            </section>
          </SwiperSlide>

          {/* ===============================================================
              SLIDE 3: CLOSING CTA & ARCHITECTURAL FOOTER
             =============================================================== */}
          <SwiperSlide>
            <section
              id="st-footer"
              aria-label="Chân trang Hanoi Pins"
              className="h-[100dvh] w-full bg-transparent text-white flex flex-col justify-between pt-16 sm:pt-20 overflow-hidden"
            >
              <motion.div
                initial={isMobileViewport ? { opacity: 0, y: 20 } : false}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.08 }}
                animate={isMobileViewport ? undefined : activeSlide === 2 ? { opacity: 1, y: 0 } : { opacity: 0.18, y: 24 }}
                transition={{ duration: 0.52, ease: EASE_CINEMA }}
                className="flex-1 flex items-center px-4 sm:px-8"
              >
                <div className="max-w-7xl mx-auto w-full">
                  <div className="hsr-corners hsr-glass-plate hp-spotlight-card p-6 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="max-w-2xl space-y-2.5">
                      <p className="inline-flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#F5C438]">
                        <span className="w-1.5 h-1.5 bg-[#F5C438] rounded-full inline-block" />
                        Cộng đồng cùng kể chuyện
                      </p>
                      <h2 className="font-serif-editorial text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                        Có một góc Hà Nội nào bạn muốn ghim lại cho người đến sau?
                      </h2>
                      <motion.div
                        initial={false}
                        animate={{ scaleX: activeSlide === 2 ? 1 : 0 }}
                        transition={{ duration: 0.55, delay: 0.1, ease: EASE_CINEMA }}
                        className="hsr-rule origin-left mt-2"
                      />
                      <p className="text-xs sm:text-sm text-white/75 leading-relaxed pt-1">
                        Gửi địa điểm yêu thích cùng ký ức của riêng bạn. Tòa soạn Hanoi Pins sẽ biên
                        tập và lan tỏa tới cộng đồng bạn đọc.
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
                        href={withBase('/kham-pha')}
                        data-cursor="KHÁM PHÁ"
                        className="hsr-btn-ghost inline-flex items-center gap-2 px-5 py-3.5 text-xs font-bold uppercase tracking-[0.1em]"
                      >
                        <span>Khám phá Ăn &amp; Chơi →</span>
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
                        <a
                          href={withBase('/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20%C4%83n%20g%C3%AC')}
                          className="hover:text-[#F5C438] transition-colors"
                        >
                          Đi đâu ăn gì
                        </a>
                      </li>
                      <li>
                        <a
                          href={withBase('/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20ch%C6%A1i%20g%C3%AC')}
                          className="hover:text-[#F5C438] transition-colors"
                        >
                          Đi đâu chơi gì
                        </a>
                      </li>
                      <li>
                        <a
                          href={withBase('/dong-gop')}
                                  className="hover:text-[#F5C438] transition-colors"
                        >
                          Gửi gắm câu chuyện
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
