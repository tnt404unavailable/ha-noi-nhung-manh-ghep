import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  Grid3X3,
  Map as MapIcon,
  MapPin,
  Menu,
  MessageSquare,
  Pause,
  Play,
  Search,
  Sparkles,
  Utensils,
  X,
  Image as ImageIcon,
} from 'lucide-react';
import { matchesCategoryFilter, places } from '../data/places';
import { fetchPublishedPosts, isCmsConfigured } from '../services/cmsApi';
import { assetUrl } from '../lib/assetUrl';
import { isVideoMediaUrl, resolveCardImage } from '../lib/mediaHelpers';
import ThemeToggle from './ThemeToggle';

const VcbArticleDetail = lazy(() => import('./VcbArticleDetail'));
const HanoiMap = lazy(() => import('./HanoiMap'));

const DEFAULT_FALLBACK_IMG = '/images/stock/hanoi-old-quarter.webp';
const LOGO_IMG = '/logo.svg';
const EASE_CINEMA = [0.22, 1, 0.36, 1];
const DESKTOP_WINDOW_SIZE = 5;

const GROUPS = [
  { key: 'all', label: 'Tất cả', subtitle: 'Toàn bộ điểm ghim Hà Nội', icon: Compass },
  { key: 'eat', label: 'Đi đâu ăn gì', subtitle: 'Quán quen, vị mùa đông', icon: Utensils },
  { key: 'play', label: 'Đi đâu chơi gì', subtitle: 'Góc phố, mặt hồ, di sản', icon: MapPin },
];

function withBase(path) {
  const baseRaw = import.meta.env.BASE_URL || '/';
  const base = baseRaw.endsWith('/') ? baseRaw.slice(0, -1) : baseRaw;
  if (!path || path === '/') return base ? `${base}/` : '/';
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

function resolveImg(url, category) {
  return resolveCardImage(url, category);
}

function cmsPostToPlace(post) {
  const isEat = matchesCategoryFilter(post.category, 'Đi đâu ăn gì');
  const category = isEat ? 'Đi đâu ăn gì' : 'Đi đâu chơi gì';
  const rawMedia = post.mediaUrl || '';
  const hasVideo = isVideoMediaUrl(rawMedia);
  const lat = Number(post.lat);
  const lng = Number(post.lng);
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0;
  return {
    id: post.id,
    slug: post.id,
    name: post.placeName || post.headline,
    category,
    district: post.district || 'Hà Nội',
    address: post.address || 'Hà Nội',
    spaceOrPrice: post.author ? `Đóng góp: ${post.author}` : 'Đóng góp cộng đồng',
    bestTime: 'Tự do',
    coords: hasCoords ? [lat, lng] : [21.0285, 105.8542],
    date: post.createdAt || '16 Th12, 2026',
    readTime: post.readTime || '3 phút đọc',
    author: post.author || 'Cộng tác viên Hanoi Pins',
    // Symbolic photo only on Explore cards/thumbnails; real video opens inside the article!
    image: hasVideo ? resolveCardImage(rawMedia, category) : rawMedia || DEFAULT_FALLBACK_IMG,
    mediaUrl: rawMedia || DEFAULT_FALLBACK_IMG,
    hasVideo,
    photoCredit: hasVideo ? 'Bài có video · Mở bài để xem' : post.author ? `Ảnh: ${post.author}` : '',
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
    mediaUrl: place.mediaUrl || place.image || DEFAULT_FALLBACK_IMG,
    mediaCaption: place.address || place.name,
    author: place.author || 'Nhóm biên tập Hanoi Pins',
    createdAt: place.date || '16 Th12, 2026',
    readTime: place.readTime || '3 phút đọc',
    tags: [place.category, place.district, 'Khám phá Hà Nội'].filter(Boolean),
  };
}

export default function ExploreDeck() {
  const [cmsPosts, setCmsPosts] = useState([]);
  const [activeGroup, setActiveGroup] = useState('all'); // 'all' | 'eat' | 'play'
  const [activeIndex, setActiveIndex] = useState(0);
  const [stageMode, setStageMode] = useState('photo'); // 'photo' | 'map'
  const [drawerOpen, setDrawerOpen] = useState(false); // Silver Palace right-edge group drawer
  const [galleryOpen, setGalleryOpen] = useState(false); // Silver Palace full-screen Faction Gallery overlay
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedPlaceSlug, setSelectedPlaceSlug] = useState(null);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [autoPlayEnabled, setAutoPlayEnabled] = useState(true);
  const [isStageHovered, setIsStageHovered] = useState(false);
  const [autoTick, setAutoTick] = useState(0);
  const stageTopRef = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Fetch published community posts from D1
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
    const fromCms = (cmsPosts || []).map(cmsPostToPlace);
    return [...fromCms, ...places];
  }, [cmsPosts]);

  const eatPlaces = useMemo(
    () => allPlaces.filter((p) => matchesCategoryFilter(p.category, 'Đi đâu ăn gì')),
    [allPlaces]
  );
  const playPlaces = useMemo(
    () => allPlaces.filter((p) => matchesCategoryFilter(p.category, 'Đi đâu chơi gì')),
    [allPlaces]
  );

  const groupCounts = useMemo(
    () => ({
      all: allPlaces.length,
      eat: eatPlaces.length,
      play: playPlaces.length,
    }),
    [allPlaces.length, eatPlaces.length, playPlaces.length]
  );

  const groupPlaces = useMemo(() => {
    if (activeGroup === 'eat') return eatPlaces;
    if (activeGroup === 'play') return playPlaces;
    return allPlaces;
  }, [activeGroup, allPlaces, eatPlaces, playPlaces]);

  const filteredGalleryPlaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return groupPlaces;
    return groupPlaces.filter((p) =>
      `${p.name} ${p.district} ${p.address} ${p.shortStory}`.toLowerCase().includes(q)
    );
  }, [groupPlaces, searchQuery]);

  const safeIdx = groupPlaces.length > 0 ? Math.min(activeIndex, groupPlaces.length - 1) : 0;
  const activePlace = groupPlaces[safeIdx] || allPlaces[0] || null;

  // Read URL ?place= / ?cat= on mount (supports both English & Vietnamese params like ?cat=Đi đâu ăn gì)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const cat = (params.get('cat') || '').trim().toLowerCase();
    if (cat === 'eat' || cat === 'an-gi' || cat.includes('ăn')) {
      setActiveGroup('eat');
    } else if (cat === 'play' || cat === 'choi-gi' || cat.includes('chơi') || cat === 'đi đâu') {
      setActiveGroup('play');
    } else if (cat === 'all' || cat.includes('tất cả')) {
      setActiveGroup('all');
    }
    const placeParam = params.get('place');
    if (placeParam) setSelectedPlaceSlug(placeParam);
  }, []);

  // PC Auto-Play: smoothly loop through places every 5.5s (pauses on hover, map mode, drawer/gallery, or hidden tab)
  useEffect(() => {
    if (
      isMobileViewport ||
      !autoPlayEnabled ||
      isStageHovered ||
      stageMode === 'map' ||
      drawerOpen ||
      galleryOpen ||
      selectedPlaceSlug ||
      groupPlaces.length <= 1
    ) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setActiveIndex((prev) => (prev + 1) % groupPlaces.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [
    isMobileViewport,
    autoPlayEnabled,
    isStageHovered,
    stageMode,
    drawerOpen,
    galleryOpen,
    selectedPlaceSlug,
    groupPlaces.length,
    autoTick,
  ]);

  // Crossfade persistent atmospheric background photo with active place
  useEffect(() => {
    if (!activePlace) return;
    window.dispatchEvent(
      new CustomEvent('hp:hero-slide', {
        detail: { image: resolveImg(activePlace.image, activePlace.category) },
      })
    );
  }, [activePlace?.image, activePlace?.category]);

  // Update Astro mini progress bar
  useEffect(() => {
    const total = Math.max(1, groupPlaces.length);
    window.dispatchEvent(
      new CustomEvent('hp:deck-progress', {
        detail: { index: safeIdx, total, progress: (safeIdx + 1) / total },
      })
    );
  }, [safeIdx, groupPlaces.length]);

  // Keyboard navigation: ArrowLeft/ArrowRight cycle places, Escape closes drawer/gallery
  useEffect(() => {
    const onKey = (e) => {
      if (selectedPlaceSlug) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape') {
        if (galleryOpen) setGalleryOpen(false);
        else if (drawerOpen) setDrawerOpen(false);
        else if (mobileMenuOpen) setMobileMenuOpen(false);
      } else if (!galleryOpen && groupPlaces.length > 1) {
        if (e.key === 'ArrowRight') setActiveIndex((i) => (i + 1) % groupPlaces.length);
        else if (e.key === 'ArrowLeft')
          setActiveIndex((i) => (i - 1 + groupPlaces.length) % groupPlaces.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [galleryOpen, drawerOpen, mobileMenuOpen, groupPlaces.length, selectedPlaceSlug]);

  const handleSelectGroup = useCallback((groupKey) => {
    setActiveGroup(groupKey);
    setActiveIndex(0);
    setAutoTick((t) => t + 1);
    setMobileMenuOpen(false);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (groupKey === 'eat') url.searchParams.set('cat', 'Đi đâu ăn gì');
      else if (groupKey === 'play') url.searchParams.set('cat', 'Đi đâu chơi gì');
      else url.searchParams.delete('cat');
      window.history.replaceState({}, '', url.pathname + url.search);
    }
  }, []);

  const handlePrev = useCallback(() => {
    if (!groupPlaces.length) return;
    setActiveIndex((i) => (i - 1 + groupPlaces.length) % groupPlaces.length);
    setAutoTick((t) => t + 1);
  }, [groupPlaces.length]);

  const handleNext = useCallback(() => {
    if (!groupPlaces.length) return;
    setActiveIndex((i) => (i + 1) % groupPlaces.length);
    setAutoTick((t) => t + 1);
  }, [groupPlaces.length]);

  const handleJumpToPlace = useCallback(
    (place, closeOverlays = true) => {
      const idx = groupPlaces.findIndex((p) => p.id === place.id);
      if (idx >= 0) {
        setActiveIndex(idx);
      } else {
        const allIdx = allPlaces.findIndex((p) => p.id === place.id);
        setActiveGroup('all');
        setActiveIndex(allIdx >= 0 ? allIdx : 0);
      }
      if (closeOverlays) {
        setGalleryOpen(false);
        setDrawerOpen(false);
      }
      setAutoTick((t) => t + 1);
      if (typeof window !== 'undefined' && window.scrollY > 120) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [groupPlaces, allPlaces]
  );

  // True infinite circular window of 5 thumbnails centered on active item
  const avatarWindow = useMemo(() => {
    const len = groupPlaces.length;
    if (len === 0) return [];
    if (len <= DESKTOP_WINDOW_SIZE) {
      return groupPlaces.map((p, i) => ({ place: p, index: i, slotKey: `${p.id}-${i}` }));
    }
    const half = Math.floor(DESKTOP_WINDOW_SIZE / 2);
    const result = [];
    for (let offset = -half; offset <= half; offset++) {
      const idx = (safeIdx + offset + len) % len;
      result.push({ place: groupPlaces[idx], index: idx, slotKey: `${groupPlaces[idx].id}-${idx}` });
    }
    return result;
  }, [groupPlaces, safeIdx]);

  // Article detail view when user clicks "Đọc chi tiết"
  const selectedPlaceObj = useMemo(() => {
    if (!selectedPlaceSlug) return null;
    return (
      allPlaces.find((p) => p.slug === selectedPlaceSlug || p.id === selectedPlaceSlug) || null
    );
  }, [allPlaces, selectedPlaceSlug]);

  if (selectedPlaceObj) {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense
          fallback={
            <div className="min-h-[100dvh] flex items-center justify-center text-sm font-semibold text-[#F5C438]">
              Đang mở bài viết...
            </div>
          }
        >
          <VcbArticleDetail
            article={placeToArticle(selectedPlaceObj)}
            onBack={() => {
              setSelectedPlaceSlug(null);
              const url = new URL(window.location.href);
              url.searchParams.delete('place');
              window.history.replaceState({}, '', url.pathname + url.search);
            }}
          />
        </Suspense>
      </MotionConfig>
    );
  }

  const activeCoords =
    Array.isArray(activePlace?.coords) && activePlace.coords.length === 2
      ? [Number(activePlace.coords[0]), Number(activePlace.coords[1])]
      : [21.0285, 105.8542];

  const mapsUrl = activePlace
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        activePlace.address || `${activePlace.name}, Hà Nội`
      )}`
    : 'https://www.google.com/maps';

  return (
    <MotionConfig reducedMotion="user">
      <div className="hp-deck-shell relative min-h-[100dvh] w-full text-white">
        {/* Top 2px Golden Progress Hairline */}
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 h-[2px] z-[75] pointer-events-none bg-white/10"
        >
          <div
            className="h-full w-full bg-gradient-to-r from-[#FFF3B8] via-[#F5C438] to-[#D97706] origin-left transition-transform duration-300 ease-out"
            style={{
              transform: `scaleX(${Math.max(0.03, (safeIdx + 1) / Math.max(1, groupPlaces.length))})`,
            }}
          />
        </div>

        {/* =================================================================
            FLUSH ARCHITECTURAL HEADER (Hanoi Pins Identity)
           ================================================================= */}
        <header className="fixed top-0 left-0 right-0 z-[60] bg-[#120E05]/84 backdrop-blur-md border-b border-[#F3DF9A]/18 text-white">
          <div className="w-full h-14 sm:h-16 flex items-stretch justify-between pl-4 sm:pl-8 pr-0">
            <a
              href={withBase('/')}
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
                <button
                  type="button"
                  onClick={() => handleSelectGroup('all')}
                  aria-current="page"
                  className="relative inline-flex items-center gap-1.5 text-sm font-semibold text-[#F5C438] cursor-pointer"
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
                <div className="invisible opacity-0 translate-y-1 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 absolute left-0 top-full w-56 z-50">
                  <div className="hsr-glass-plate border-t-2 border-[#F5C438] shadow-2xl py-1.5">
                    {GROUPS.map((g) => (
                      <button
                        key={g.key}
                        type="button"
                        onClick={() => handleSelectGroup(g.key)}
                        className={`w-full text-left flex items-center justify-between px-4 py-2.5 text-sm transition-colors cursor-pointer ${
                          activeGroup === g.key
                            ? 'text-[#F5C438] font-bold bg-white/8'
                            : 'text-white/90 hover:text-[#F5C438] hover:bg-white/8'
                        }`}
                      >
                        <span>{g.label}</span>
                        <span className="text-xs opacity-70">{groupCounts[g.key]}</span>
                      </button>
                    ))}
                    <div className="border-t border-white/10 mt-1 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setDrawerOpen(true);
                          setGalleryOpen(true);
                        }}
                        className="w-full text-left flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#F5C438] hover:bg-white/8 cursor-pointer"
                      >
                        <Grid3X3 className="w-3.5 h-3.5" />
                        Mở thư viện ảnh
                      </button>
                    </div>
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

            <div className="flex items-stretch">
              <div className="self-center mr-2.5 sm:mr-3">
                <ThemeToggle />
              </div>

              <a
                href={withBase('/dong-gop')}
                style={{ viewTransitionName: 'hp-cta-dock' }}
                className="hsr-header-dock hp-shimmer-btn hidden sm:inline-flex items-center gap-2.5 pl-8 pr-6 sm:pr-8 text-xs font-extrabold uppercase tracking-[0.12em]"
              >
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

        {/* =================================================================
            MAIN SILVER-PALACE-INSPIRED SPOTLIGHT STAGE (Hanoi Pins Palette)
           ================================================================= */}
        <main
          ref={stageTopRef}
          className="relative z-10 w-full md:min-h-[100dvh] flex flex-col justify-center pt-[72px] md:pt-20 pb-8 md:pb-8"
        >
          <div className="max-w-[1380px] mx-auto w-full px-4 sm:px-8 lg:px-12">
            {/* Compact Group Bar (quick access on mobile & desktop) */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4 md:mb-6">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar" role="tablist" aria-label="Nhóm địa điểm">
                {GROUPS.map((g) => {
                  const Icon = g.icon;
                  const active = activeGroup === g.key;
                  return (
                    <button
                      key={g.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleSelectGroup(g.key)}
                      className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                        active
                          ? 'bg-[#F5C438] text-[#140F04] border-[#F5C438]'
                          : 'bg-[#120E05]/62 text-[#F3DF9A] border-[#F3DF9A]/25 hover:border-[#F5C438]/70 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{g.label}</span>
                      <span className={`text-[10px] ${active ? 'opacity-75' : 'opacity-60'}`}>
                        {groupCounts[g.key]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                {!isMobileViewport && groupPlaces.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setAutoPlayEnabled((v) => !v)}
                    title={autoPlayEnabled ? 'Tạm dừng tự động chuyển' : 'Bật tự động chuyển cảnh'}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer border ${
                      autoPlayEnabled
                        ? 'bg-[#120E05]/70 border-[#F5C438]/55 text-[#F5C438] hover:bg-[#F5C438] hover:text-[#140F04]'
                        : 'bg-[#120E05]/60 border-white/25 text-white/75 hover:border-[#F5C438]/60 hover:text-white'
                    }`}
                  >
                    {autoPlayEnabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{autoPlayEnabled ? 'Tự chạy' : 'Đã dừng'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(true);
                    setGalleryOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#120E05]/70 border border-[#F5C438]/45 text-[#F5C438] hover:bg-[#F5C438] hover:text-[#140F04] transition-colors cursor-pointer"
                >
                  <Grid3X3 className="w-3.5 h-3.5" />
                  <span>Thư viện nhóm ({groupPlaces.length})</span>
                </button>
              </div>
            </div>

            {activePlace && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
                {/* LEFT INFO PANEL (Silver Palace Roles Information Column) */}
                <div className="lg:col-span-6 order-2 lg:order-1 flex flex-col gap-4 relative min-w-0">
                  <motion.div
                    key={`${activeGroup}-${activePlace.id}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.34, ease: EASE_CINEMA }}
                    className="space-y-3.5"
                  >
                      {/* Ghosted Oversized Watermark Title behind headline */}
                      <div className="relative">
                        <span
                          aria-hidden="true"
                          className="hidden md:block pointer-events-none select-none font-extrabold uppercase tracking-[-0.04em] text-5xl xl:text-6xl leading-none text-[#F5C438]/[0.09] -mb-6 truncate"
                        >
                          {activePlace.district || activePlace.category}
                        </span>
                        <h1 className="relative text-2xl sm:text-4xl xl:text-[40px] font-extrabold leading-[1.14] tracking-[-0.03em] text-white lg:line-clamp-2">
                          {activePlace.name}
                        </h1>
                      </div>

                      {/* Category / District / Counter Badges */}
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-[#F5C438] text-[#140F04]">
                          {activePlace.category}
                        </span>
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-[#120E05]/70 border border-[#F3DF9A]/30 text-[#FFF3B8]">
                          <MapPin className="w-3 h-3 text-[#F5C438]" />
                          {activePlace.district}
                        </span>
                        <span className="text-xs font-bold text-[#F3DF9A]/75 tabular-nums">
                          {String(safeIdx + 1).padStart(2, '0')} / {String(groupPlaces.length).padStart(2, '0')}
                        </span>
                      </div>

                      {/* Bold Pull-Quote (clamped cleanly on desktop so UI never jumps) */}
                      {activePlace.shortStory && (
                        <blockquote className="text-sm sm:text-[16px] font-bold leading-[1.55] text-[#FFF3B8] border-l-2 border-[#F5C438] pl-3.5 lg:line-clamp-3">
                          “{activePlace.shortStory}”
                        </blockquote>
                      )}

                      {/* Full Editorial Note */}
                      {activePlace.fullNote && activePlace.fullNote !== activePlace.shortStory && (
                        <p className="text-xs sm:text-sm leading-[1.68] text-white/82 max-w-xl lg:line-clamp-3">
                          {activePlace.fullNote}
                        </p>
                      )}

                      {/* Practical Info Strip */}
                      <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-xs text-[#F3DF9A]/88">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#F5C438] shrink-0" />
                          <span className="truncate max-w-[280px] sm:max-w-[360px]">{activePlace.address}</span>
                        </span>
                        {activePlace.bestTime && (
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-[#F5C438] shrink-0" />
                            <span>{activePlace.bestTime}</span>
                          </span>
                        )}
                        {activePlace.spaceOrPrice && (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                            <span>{activePlace.spaceOrPrice}</span>
                          </span>
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onMouseEnter={() => import('./VcbArticleDetail')}
                          onFocus={() => import('./VcbArticleDetail')}
                          onClick={() => setSelectedPlaceSlug(activePlace.slug || activePlace.id)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F5C438] hover:bg-[#FEF08A] text-[#140F04] text-xs font-extrabold uppercase tracking-[0.08em] transition-colors cursor-pointer"
                        >
                          <span>Đọc chi tiết</span>
                          <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.5} />
                        </button>
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#120E05]/72 border border-[#F3DF9A]/35 text-[#FFF3B8] hover:border-[#F5C438] hover:text-white text-xs font-bold transition-colors"
                        >
                          <span>Chỉ đường Google Maps</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        {activePlace.commentCount > 0 && (
                          <span className="inline-flex items-center gap-1 text-xs text-[#F3DF9A]/80 ml-1">
                            <MessageSquare className="w-3.5 h-3.5 text-[#F5C438]" />
                            {activePlace.commentCount}
                          </span>
                        )}
                      </div>
                    </motion.div>

                  {/* SILVER PALACE CIRCULAR THUMBNAIL SELECTOR RAIL (Infinite Loop) */}
                  <div className="pt-2 flex items-center">
                    <div
                      onMouseEnter={() => setIsStageHovered(true)}
                      onMouseLeave={() => setIsStageHovered(false)}
                      className="inline-flex items-center gap-2 sm:gap-2.5 px-2.5 py-2 rounded-full bg-[#120E05]/78 backdrop-blur-md border border-[#F3DF9A]/30 shadow-xl max-w-full"
                    >
                      <button
                        type="button"
                        onClick={handlePrev}
                        aria-label="Địa điểm trước"
                        className="w-9 h-9 rounded-full bg-[#F5C438] hover:bg-[#FEF08A] text-[#140F04] flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" strokeWidth={2.6} />
                      </button>

                      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar px-0.5">
                        {avatarWindow.map(({ place, index, slotKey }) => {
                          const isAct = index === safeIdx;
                          return (
                            <button
                              key={slotKey}
                              type="button"
                              onClick={() => {
                                setActiveIndex(index);
                                setAutoTick((t) => t + 1);
                              }}
                              title={place.name}
                              aria-label={`Xem ${place.name}`}
                              className={`relative w-11 h-11 sm:w-14 sm:h-14 rounded-full p-0.5 shrink-0 transition-all duration-200 cursor-pointer ${
                                isAct
                                  ? 'ring-2 ring-[#F5C438] opacity-100 scale-105 bg-[#F5C438]/20'
                                  : 'opacity-60 hover:opacity-95 scale-95'
                              }`}
                            >
                              <img
                                src={resolveImg(place.image, place.category)}
                                alt={place.name}
                                loading={isAct ? 'eager' : 'lazy'}
                                decoding="async"
                                onError={(e) => {
                                  if (e.currentTarget.dataset.fb) return;
                                  e.currentTarget.dataset.fb = '1';
                                  e.currentTarget.src = assetUrl(DEFAULT_FALLBACK_IMG);
                                }}
                                className="w-full h-full rounded-full object-cover"
                              />
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={handleNext}
                        aria-label="Địa điểm tiếp theo"
                        className="w-9 h-9 rounded-full bg-[#F5C438] hover:bg-[#FEF08A] text-[#140F04] flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" strokeWidth={2.6} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* RIGHT FOCAL STAGE: PHOTO OR INLINE MAP (with Silver Palace Vertical Mode Toggle Pill) */}
                <div className="lg:col-span-6 order-1 lg:order-2 relative flex items-center gap-3">
                  <div className="flex-1 relative rounded-2xl overflow-hidden border border-[#F3DF9A]/25 bg-[#120E05]/70 shadow-2xl aspect-[16/11] sm:aspect-[16/10] lg:aspect-[5/4] lg:max-h-[64dvh]">
                    {stageMode === 'photo' ? (
                      <motion.div
                        key={`photo-${activeGroup}-${activePlace.id}`}
                        initial={{ opacity: 0.2, scale: 1.02 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.36, ease: EASE_CINEMA }}
                        className="absolute inset-0"
                      >
                        <img
                          src={resolveImg(activePlace.image, activePlace.category)}
                          alt={activePlace.name}
                          loading="eager"
                          onError={(e) => {
                            if (e.currentTarget.dataset.fb) return;
                            e.currentTarget.dataset.fb = '1';
                            e.currentTarget.src = assetUrl(DEFAULT_FALLBACK_IMG);
                          }}
                          className="w-full h-full object-cover"
                        />
                        {(activePlace.hasVideo || isVideoMediaUrl(activePlace.mediaUrl)) && (
                          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#120E05]/84 border border-[#F5C438]/60 text-[#F5C438] text-[10px] font-extrabold uppercase tracking-wider">
                            <Play className="w-3 h-3 fill-[#F5C438]" />
                            <span>Video trong bài</span>
                          </span>
                        )}
                        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#120E05]/85 to-transparent pointer-events-none" />
                        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2 text-[11px] text-white/85">
                          <span className="truncate font-semibold">{activePlace.name}</span>
                          {activePlace.photoCredit && (
                            <span className="truncate text-white/65 hidden sm:inline">
                              {activePlace.photoCredit}
                            </span>
                          )}
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="map-stage"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.22 }}
                        className="absolute inset-0"
                      >
                        <Suspense
                          fallback={
                            <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-[#F3DF9A]/80">
                              Đang tải bản đồ...
                            </div>
                          }
                        >
                          <HanoiMap
                            places={groupPlaces}
                            activePlaceId={activePlace.id}
                            focusCoords={activeCoords}
                            mode="full"
                            heightClass="h-full"
                            onSelectPlace={(p) => handleJumpToPlace(p, false)}
                          />
                        </Suspense>
                      </motion.div>
                    )}
                  </div>

                  {/* VERTICAL MODE TOGGLE PILL (exact Silver Palace 2D pill interaction) */}
                  <button
                    type="button"
                    onClick={() => setStageMode((m) => (m === 'photo' ? 'map' : 'photo'))}
                    title={stageMode === 'photo' ? 'Chuyển sang bản đồ' : 'Chuyển sang ảnh'}
                    aria-label={stageMode === 'photo' ? 'Xem trên bản đồ' : 'Xem ảnh địa điểm'}
                    className="hp-sp-mode-pill hidden sm:flex flex-col items-center gap-1.5 p-1.5 rounded-full bg-[#120E05]/82 border border-[#F3DF9A]/35 backdrop-blur-md cursor-pointer shrink-0 shadow-xl"
                  >
                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                        stageMode === 'photo'
                          ? 'bg-[#F5C438] text-[#140F04]'
                          : 'hp-sp-mode-inactive'
                      }`}
                    >
                      <ImageIcon className="w-4 h-4" />
                    </span>
                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                        stageMode === 'map'
                          ? 'bg-[#F5C438] text-[#140F04]'
                          : 'hp-sp-mode-inactive'
                      }`}
                    >
                      <MapIcon className="w-4 h-4" />
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* =================================================================
            SMOOTH SCROLLABLE PLACES LIST (Desktop & Mobile)
           ================================================================= */}
        <section className="relative z-10 max-w-[1380px] mx-auto w-full px-4 sm:px-8 lg:px-12 pb-16 pt-2">
          <div className="flex items-center justify-between mb-4 pt-5 border-t border-[#F3DF9A]/20">
            <h2 className="text-base sm:text-lg font-extrabold text-white">
              Tất cả trong nhóm ({groupPlaces.length})
            </h2>
            <button
              type="button"
              onClick={() => setStageMode((m) => (m === 'photo' ? 'map' : 'photo'))}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F5C438] cursor-pointer hover:underline"
            >
              {stageMode === 'photo' ? <MapIcon className="w-3.5 h-3.5" /> : <ImageIcon className="w-3.5 h-3.5" />}
              <span>{stageMode === 'photo' ? 'Xem bản đồ' : 'Xem ảnh'}</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {groupPlaces.map((p, idx) => {
              const isAct = idx === safeIdx;
              return (
                <motion.button
                  key={p.id}
                  type="button"
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.42, ease: EASE_CINEMA }}
                  onClick={() => handleJumpToPlace(p, false)}
                  className={`w-full text-left flex gap-3 p-2.5 rounded-xl border transition-colors cursor-pointer ${
                    isAct
                      ? 'bg-[#F5C438]/18 border-[#F5C438]'
                      : 'bg-[#120E05]/68 border-[#F3DF9A]/18 hover:border-[#F5C438]/60'
                  }`}
                >
                  <img
                    src={resolveImg(p.image, p.category)}
                    alt={p.name}
                    loading="lazy"
                    className="w-20 h-20 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#F5C438]">
                      {p.district} · {p.category}
                    </p>
                    <h3 className="text-sm font-extrabold text-white line-clamp-1 mt-0.5">{p.name}</h3>
                    <p className="text-xs text-white/75 line-clamp-2 mt-1 leading-snug">{p.shortStory}</p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* =================================================================
            RIGHT-EDGE SLIDE TRIGGER (Silver Palace .camp-area)
           ================================================================= */}
        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          aria-label="Mở bảng danh mục và thư viện"
          className="hidden lg:flex fixed right-0 top-1/2 -translate-y-1/2 z-[58] flex-col items-center gap-2 py-4 px-2 rounded-l-xl bg-[#120E05]/82 border border-r-0 border-[#F3DF9A]/35 text-[#F5C438] hover:bg-[#F5C438] hover:text-[#140F04] transition-colors cursor-pointer shadow-xl"
        >
          <ChevronLeft className="w-4 h-4" />
          <span
            className="text-[10px] font-extrabold uppercase tracking-[0.2em]"
            style={{ writingMode: 'vertical-rl' }}
          >
            Nhóm &amp; Thư viện
          </span>
        </button>

        {/* =================================================================
            SLIDE-OUT GROUP DRAWER + FULL-SCREEN GALLERY (Silver Palace .camp-wrap)
           ================================================================= */}
        <AnimatePresence>
          {drawerOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="fixed inset-0 z-[90] flex justify-end"
            >
              <div
                onClick={() => {
                  setGalleryOpen(false);
                  setDrawerOpen(false);
                }}
                className="fixed inset-0 bg-black/72 backdrop-blur-xs"
              />

              {/* Full-screen Gallery columns panel (shown when galleryOpen === true) */}
              <AnimatePresence>
                {galleryOpen && (
                  <motion.div
                    initial={{ opacity: 0, x: 40 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 40 }}
                    transition={{ duration: 0.3, ease: EASE_CINEMA }}
                    className="relative z-10 flex-1 h-full bg-[#120E05]/95 border-r border-[#F3DF9A]/20 flex flex-col overflow-hidden"
                  >
                    <div className="p-4 sm:p-6 border-b border-[#F3DF9A]/18 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5C438]">
                          Thư viện theo nhóm
                        </p>
                        <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                          {GROUPS.find((g) => g.key === activeGroup)?.label} ({filteredGalleryPlaces.length})
                        </h2>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="relative flex-1 sm:w-72">
                          <Search className="w-4 h-4 text-[#F3DF9A]/60 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Tìm tên quán, phố, quận..."
                            className="w-full pl-9 pr-3 py-2 rounded-full bg-white/8 border border-[#F3DF9A]/30 text-xs sm:text-sm text-white placeholder:text-white/45 focus:outline-none focus:border-[#F5C438]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setGalleryOpen(false);
                            setDrawerOpen(false);
                          }}
                          aria-label="Đóng thư viện"
                          className="w-9 h-9 rounded-full border border-[#F3DF9A]/35 flex items-center justify-center text-[#F3DF9A] hover:bg-[#F5C438] hover:text-[#140F04] transition-colors cursor-pointer shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
                        {filteredGalleryPlaces.map((p) => {
                          const isAct = activePlace?.id === p.id;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => handleJumpToPlace(p, true)}
                              className={`group relative rounded-xl overflow-hidden border text-left aspect-[3/4] cursor-pointer transition-all ${
                                isAct
                                  ? 'border-[#F5C438] ring-2 ring-[#F5C438]'
                                  : 'border-white/15 hover:border-[#F5C438]/75'
                              }`}
                            >
                              <img
                                src={resolveImg(p.image, p.category)}
                                alt={p.name}
                                loading="lazy"
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                              {(p.hasVideo || isVideoMediaUrl(p.mediaUrl)) && (
                                <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#120E05]/84 border border-[#F5C438]/60 text-[#F5C438] text-[9px] font-extrabold uppercase">
                                  <Play className="w-2.5 h-2.5 fill-[#F5C438]" />
                                  Video
                                </span>
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-[#120E05]/92 via-[#120E05]/25 to-transparent" />
                              <div className="absolute inset-x-0 bottom-0 p-3">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#F5C438]">
                                  {p.district}
                                </p>
                                <h3 className="text-xs sm:text-sm font-extrabold text-white leading-snug line-clamp-2 mt-0.5">
                                  {p.name}
                                </h3>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      {filteredGalleryPlaces.length === 0 && (
                        <p className="text-center text-sm text-white/60 py-14">
                          Không tìm thấy địa điểm khớp từ khóa.
                        </p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Right vertical sidebar (Silver Palace .camp-side) */}
              <motion.aside
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ duration: 0.28, ease: EASE_CINEMA }}
                aria-label="Chọn nhóm địa điểm"
                className="relative z-20 w-[230px] sm:w-[250px] h-full bg-[#120E05]/98 border-l border-[#F3DF9A]/25 p-5 flex flex-col justify-between shrink-0"
              >
                <div>
                  <div className="flex items-center justify-between pb-4 border-b border-white/12">
                    <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#F5C438]">
                      Chuyên mục
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setGalleryOpen(false);
                        setDrawerOpen(false);
                      }}
                      aria-label="Đóng"
                      className="p-1 text-white/75 hover:text-[#F5C438] cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="mt-6 space-y-3">
                    {GROUPS.map((g) => {
                      const Icon = g.icon;
                      const isAct = activeGroup === g.key;
                      return (
                        <button
                          key={g.key}
                          type="button"
                          onClick={() => handleSelectGroup(g.key)}
                          className={`w-full p-3.5 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                            isAct
                              ? 'bg-[#F5C438]/16 border-[#F5C438] text-white'
                              : 'bg-white/4 border-white/10 text-white/75 hover:border-[#F3DF9A]/45 hover:text-white'
                          }`}
                        >
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                              isAct ? 'bg-[#F5C438] text-[#140F04]' : 'bg-white/10 text-[#F5C438]'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-extrabold leading-tight">{g.label}</p>
                            <p className="text-[11px] opacity-70 truncate mt-0.5">
                              {groupCounts[g.key]} điểm ghim
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setGalleryOpen((v) => !v)}
                  className="w-full py-3 rounded-full bg-[#F5C438] hover:bg-[#FEF08A] text-[#140F04] text-xs font-extrabold uppercase tracking-[0.08em] transition-colors cursor-pointer"
                >
                  {galleryOpen ? 'Về sân khấu chính' : 'Thư viện nhóm'}
                </button>
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Header Menu Drawer */}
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
                className="fixed right-0 top-0 bottom-0 w-72 max-w-[85vw] bg-[#120E05]/98 text-white border-l border-[#F5C438]/30 p-6 flex flex-col justify-between shadow-2xl"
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
                  <div className="mt-5 space-y-2">
                    <a href={withBase('/')} className="block py-2 text-sm font-semibold text-white hover:text-[#F5C438]">
                      Trang chủ
                    </a>
                    {GROUPS.map((g) => (
                      <button
                        key={g.key}
                        type="button"
                        onClick={() => handleSelectGroup(g.key)}
                        className="block w-full text-left py-2 text-sm font-semibold text-[#F5C438] cursor-pointer"
                      >
                        {g.label} ({groupCounts[g.key]})
                      </button>
                    ))}
                    <a href={withBase('/cau-chuyen')} className="block py-2 text-sm font-semibold text-white hover:text-[#F5C438]">
                      Câu chuyện Hà Nội
                    </a>
                    <a href={withBase('/dong-gop')} className="block py-2 text-sm font-semibold text-white hover:text-[#F5C438]">
                      Gửi gắm câu chuyện
                    </a>
                  </div>
                </div>
                <p className="text-[11px] text-white/50">© 2026 Hanoi Pins</p>
              </motion.nav>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
