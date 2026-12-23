import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  ChevronRight,
  ChevronUp,
  Clock,
  ExternalLink,
  Link2,
  Loader2,
  Mail,
  MapPin,
  Menu,
  Navigation,
  PenLine,
  Share2,
  Tag,
  Type,
  User,
  X,
} from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import CommentSection from './CommentSection';
import { getLocalEditorialArticles } from '../data/stories';
import { fetchPublishedPosts, isCmsConfigured } from '../services/cmsApi';
import { assetUrl } from '../lib/assetUrl';
import { isVideoMediaUrl, resolveCardImage } from '../lib/mediaHelpers';

const DEFAULT_FALLBACK_IMG = '/images/stock/hanoi-old-quarter.webp';
const LOGO_IMG = '/logo.svg';
const HOAN_KIEM_FALLBACK = [21.0285, 105.8542];
const EASE_CINEMA = [0.22, 1, 0.36, 1];
const FONT_SCALES = [
  { id: 100, label: '100%', rem: 1 },
  { id: 120, label: '120%', rem: 1.15 },
  { id: 150, label: '150%', rem: 1.3 },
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

function formatDateTimeVcb(val) {
  if (!val) return '17/12/2026 08:00';
  const raw = String(val).trim();
  const d = new Date(raw.includes('T') ? raw : raw.replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return raw;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${mi}`;
}

function splitParagraphs(text = '') {
  return String(text || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function parseCoordPair(article) {
  const lat = Number(article?.lat ?? article?.coords?.[0]);
  const lng = Number(article?.lng ?? article?.lon ?? article?.coords?.[1]);
  if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) {
    return [lat, lng];
  }
  return HOAN_KIEM_FALLBACK;
}

export default function VcbArticleDetail({
  article: propArticle = null,
  articleId = null,
  allArticles: propAllArticles = null,
  onBackToList = null,
  onSelectArticle = null,
  backLabel = 'Câu chuyện',
  backHref = '/cau-chuyen',
  activeNav = 'stories',
  previewMode = false,
}) {
  const [fontScale, setFontScale] = useState(100);
  const [copied, setCopied] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cmsPosts, setCmsPosts] = useState([]);
  const [HanoiMapComp, setHanoiMapComp] = useState(null);

  // Defer loading Leaflet map until browser is idle so article text & cover paint instantly
  useEffect(() => {
    if (previewMode || typeof window === 'undefined') return undefined;
    let active = true;
    let timerId = null;
    let idleId = null;
    const loadMap = () => {
      import('./HanoiMap')
        .then((mod) => {
          if (active && mod?.default) setHanoiMapComp(() => mod.default);
        })
        .catch(() => {});
    };
    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(loadMap, { timeout: 1200 });
    } else {
      timerId = window.setTimeout(loadMap, 450);
    }
    return () => {
      active = false;
      if (idleId !== null && 'cancelIdleCallback' in window) window.cancelIdleCallback(idleId);
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [previewMode]);

  // Fetch CMS posts when standalone (not in preview mode) and propAllArticles not provided
  useEffect(() => {
    if (previewMode || Array.isArray(propAllArticles)) return undefined;
    if (!isCmsConfigured()) return undefined;
    let active = true;
    fetchPublishedPosts()
      .then((list) => {
        if (active && Array.isArray(list)) setCmsPosts(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [previewMode, propAllArticles]);

  const mergedArticles = useMemo(() => {
    if (Array.isArray(propAllArticles) && propAllArticles.length > 0) return propAllArticles;
    const map = new Map();
    [...getLocalEditorialArticles(), ...cmsPosts].forEach((item) => {
      if (item?.id) map.set(String(item.id), item);
    });
    return Array.from(map.values());
  }, [propAllArticles, cmsPosts]);

  const article = useMemo(() => {
    if (propArticle) return propArticle;
    if (articleId) {
      return (
        mergedArticles.find((a) => String(a.id).toLowerCase() === String(articleId).toLowerCase()) ||
        mergedArticles[0] ||
        null
      );
    }
    return mergedArticles[0] || null;
  }, [propArticle, articleId, mergedArticles]);

  const relatedArticles = useMemo(() => {
    if (!article) return mergedArticles.slice(0, 3);
    return mergedArticles.filter((a) => String(a.id) !== String(article.id)).slice(0, 3);
  }, [article, mergedArticles]);

  // Map places & coordinates for the article sidebar map
  const mapCoords = useMemo(() => parseCoordPair(article), [article]);
  const mapPlaces = useMemo(() => {
    if (!article) return [];
    if (Array.isArray(article.storyMapPlaces) && article.storyMapPlaces.length > 0) {
      return article.storyMapPlaces;
    }
    return [
      {
        id: article.id || 'article-pin',
        name: article.placeName || article.headline,
        category: article.category || 'Câu chuyện Hà Nội',
        district: article.subTag || 'Hà Nội',
        address: article.address || 'Hà Nội',
        coords: mapCoords,
        image: article.mediaUrl || DEFAULT_FALLBACK_IMG,
        shortStory: article.sapo || '',
      },
    ];
  }, [article, mapCoords]);

  const mapRouteStops = useMemo(() => {
    if (Array.isArray(article?.storyMapPlaces) && article.storyMapPlaces.length > 1) {
      return article.storyMapPlaces;
    }
    return [];
  }, [article]);

  // Sync ambient background image with current article cover (never pass video URL to <img>)
  useEffect(() => {
    if (previewMode || !article?.mediaUrl) return;
    window.dispatchEvent(
      new CustomEvent('hp:hero-slide', {
        detail: { image: resolveCardImage(article.mediaUrl, article.category) },
      })
    );
  }, [article, previewMode]);

  const activeScaleObj = FONT_SCALES.find((s) => s.id === fontScale) || FONT_SCALES[0];

  const handleCopyLink = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const shareUrl = typeof window !== 'undefined' ? encodeURIComponent(window.location.href) : '';
  const shareTitle = encodeURIComponent(article?.headline || article?.placeName || 'Hanoi Pins');
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${mapCoords[0]},${mapCoords[1]}`
  )}`;

  if (!article) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-8 text-center">
        <div className="hp-vcb-card hsr-corners p-8 max-w-md space-y-4">
          <h1
            className="font-serif-editorial text-2xl font-extrabold"
            style={{ color: 'var(--hp-ink)' }}
          >
            Không tìm thấy bài viết
          </h1>
          <a
            href={withBase(backHref)}
            className="hsr-btn-gold inline-flex items-center gap-2 px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Về {backLabel}</span>
          </a>
        </div>
      </div>
    );
  }

  const tagsList =
    Array.isArray(article.tags) && article.tags.length > 0
      ? article.tags
      : [article.category, article.subTag, 'Hanoi Pins', 'Hà Nội'].filter(Boolean);

  const handleOpenRelated = (rel) => {
    if (onSelectArticle) {
      onSelectArticle(rel);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.location.href = withBase(`/cau-chuyen?bai=${encodeURIComponent(rel.id)}`);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`relative z-10 min-h-screen transition-colors duration-300 ${
          previewMode ? 'min-h-0' : ''
        }`}
        style={{ color: 'var(--hp-ink)' }}
      >
        {/* =================================================================
            HSR FLUSH ARCHITECTURAL HEADER (NEW LOGO + THEME TOGGLE)
           ================================================================= */}
        {!previewMode && (
          <>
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
                    {activeNav === 'explore' && onBackToList ? (
                      <button
                        type="button"
                        onClick={onBackToList}
                        aria-current="page"
                        className="relative inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer"
                        style={{ color: 'var(--hp-gold-deep)' }}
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
                    ) : (
                      <a
                        href={withBase('/kham-pha')}
                        aria-current={activeNav === 'explore' ? 'page' : undefined}
                        className="relative inline-flex items-center gap-1.5 text-sm font-semibold hover:text-[#D99B00] transition-colors"
                        style={
                          activeNav === 'explore' ? { color: 'var(--hp-gold-deep)' } : undefined
                        }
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
                        <span
                          className={`absolute bottom-0 left-0 right-0 h-[2px] bg-[#F5C438] transition-transform origin-left ${
                            activeNav === 'explore'
                              ? 'scale-x-100'
                              : 'scale-x-0 group-hover:scale-x-100'
                          }`}
                        />
                      </a>
                    )}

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

                  {activeNav === 'stories' && onBackToList ? (
                    <button
                      type="button"
                      onClick={onBackToList}
                      aria-current="page"
                      className="group relative inline-flex items-center text-sm font-semibold cursor-pointer"
                      style={{ color: 'var(--hp-gold-deep)' }}
                    >
                      <span>Câu chuyện</span>
                      <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F5C438]" />
                    </button>
                  ) : (
                    <a
                      href={withBase('/cau-chuyen')}
                      aria-current={activeNav === 'stories' ? 'page' : undefined}
                      className="group relative inline-flex items-center text-sm font-semibold hover:text-[#D99B00] transition-colors"
                      style={
                        activeNav === 'stories' ? { color: 'var(--hp-gold-deep)' } : undefined
                      }
                    >
                      <span>Câu chuyện</span>
                      <span
                        className={`absolute bottom-0 left-0 right-0 h-[2px] bg-[#F5C438] transition-transform origin-left ${
                          activeNav === 'stories'
                            ? 'scale-x-100'
                            : 'scale-x-0 group-hover:scale-x-100'
                        }`}
                      />
                    </a>
                  )}
                </nav>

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
                        <a
                          href={withBase('/kham-pha')}
                          className="block py-1.5 text-sm font-semibold"
                          style={
                            activeNav === 'explore' ? { color: 'var(--hp-gold-deep)' } : undefined
                          }
                        >
                          Khám phá (Ăn gì &amp; Chơi gì)
                        </a>
                        <a
                          href={withBase('/cau-chuyen')}
                          className="block py-1.5 text-sm font-semibold"
                          style={
                            activeNav === 'stories' ? { color: 'var(--hp-gold-deep)' } : undefined
                          }
                        >
                          Câu chuyện Hà Nội
                        </a>
                        <a
                          href={withBase('/dong-gop')}
                          className="block py-1.5 text-sm font-semibold"
                        >
                          Gửi gắm câu chuyện
                        </a>
                      </div>
                    </div>

                    <div className="pt-4 border-t" style={{ borderColor: 'var(--hp-border)' }}>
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
          </>
        )}

        {/* =================================================================
            MAIN VCB-STYLE EDITORIAL ARTICLE + RESPONSIVE MAP SIDEBAR
            Desktop (lg+): Map at Top-Right | Mobile (<lg): Map at Bottom of Article
           ================================================================= */}
        <main className={previewMode ? 'py-2' : 'pt-14 sm:pt-16'}>
          {/* VCB TOP UTILITY BAR: Breadcrumb + 100% / 120% / 150% Font Switcher */}
          <div
            className="hp-vcb-bar border-b backdrop-blur-md"
            style={{
              backgroundColor: 'var(--hp-header-bg)',
              borderColor: 'var(--hp-border)',
            }}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
              {/* Breadcrumb */}
              <div
                className="flex flex-wrap items-center gap-1.5 text-xs font-medium"
                style={{ color: 'var(--hp-ink-muted)' }}
              >
                {onBackToList ? (
                  <button
                    type="button"
                    onClick={onBackToList}
                    className="inline-flex items-center gap-1 font-bold hover:underline cursor-pointer mr-1"
                    style={{ color: 'var(--hp-gold-deep)' }}
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Quay lại {backLabel}</span>
                  </button>
                ) : (
                  <a href={withBase('/')} className="hover:underline">
                    Trang chủ
                  </a>
                )}
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                {onBackToList ? (
                  <button
                    type="button"
                    onClick={onBackToList}
                    className="hover:underline cursor-pointer"
                  >
                    {backLabel}
                  </button>
                ) : (
                  <a href={withBase(backHref)} className="hover:underline">
                    {backLabel}
                  </a>
                )}
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                <span className="font-semibold" style={{ color: 'var(--hp-gold-deep)' }}>
                  {article.category || 'Tin nổi bật'}
                </span>
              </div>

              {/* VCB Signature Font-Size Switcher (100% | 120% | 150%) */}
              <div className="inline-flex items-center gap-1.5">
                <span
                  className="inline-flex items-center gap-1 text-[11px] font-semibold mr-1"
                  style={{ color: 'var(--hp-ink-muted)' }}
                >
                  <Type className="w-3.5 h-3.5 text-[#F5C438]" />
                  <span className="hidden sm:inline">Cỡ chữ:</span>
                </span>
                {FONT_SCALES.map((s) => {
                  const active = fontScale === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setFontScale(s.id)}
                      className={`px-2.5 py-1 font-mono-tech text-[11px] font-bold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#F5C438] text-[#140F04] border-[#D49200]'
                          : 'hover:border-[#F5C438]'
                      }`}
                      style={
                        active
                          ? undefined
                          : {
                              borderColor: 'var(--hp-border)',
                              color: 'var(--hp-ink-secondary)',
                              backgroundColor: 'var(--hp-surface)',
                            }
                      }
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 12-COLUMN RESPONSIVE ARTICLE + MAP GRID */}
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
            <div
              className={
                previewMode
                  ? 'grid grid-cols-1 gap-6'
                  : 'grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start'
              }
            >
              {/* ARTICLE COLUMN (LEFT 8 COLS ON DESKTOP, TOP ON MOBILE) */}
              <motion.article
                key={article.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.38, ease: EASE_CINEMA }}
                className={previewMode ? '' : 'lg:col-span-8'}
              >
                <div className="hp-vcb-card hsr-corners p-5 sm:p-9 lg:p-11 space-y-6 sm:space-y-8">
                  {/* Article Category + H1 Title */}
                  <header className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="sp-tag font-mono-tech text-[11px] font-bold uppercase tracking-[0.14em]">
                        {article.category || 'Câu chuyện Hà Nội'}
                      </span>
                      {article.subTag && (
                        <span
                          className="px-2.5 py-1 border font-mono-tech text-[10px] font-semibold uppercase tracking-wider"
                          style={{
                            borderColor: 'var(--hp-border)',
                            color: 'var(--hp-gold-deep)',
                            backgroundColor: 'var(--hp-gold-tint)',
                          }}
                        >
                          {article.subTag}
                        </span>
                      )}
                    </div>

                    <h1
                      className="font-serif-editorial text-2xl sm:text-4xl lg:text-[2.45rem] font-extrabold leading-[1.2] tracking-[-0.025em]"
                      style={{ color: 'var(--hp-ink)' }}
                    >
                      {article.headline || article.placeName}
                    </h1>

                    {/* VCB Date / Author + Share Toolbar */}
                    <div
                      className="py-3.5 border-y flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      style={{ borderColor: 'var(--hp-border)' }}
                    >
                      <div
                        className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs"
                        style={{ color: 'var(--hp-ink-muted)' }}
                      >
                        <span
                          className="inline-flex items-center gap-1.5 font-mono-tech font-semibold"
                          style={{ color: 'var(--hp-gold-deep)' }}
                        >
                          <Calendar className="w-3.5 h-3.5" />
                          {formatDateTimeVcb(article.createdAt)}
                        </span>
                        <span
                          className="inline-flex items-center gap-1.5 font-semibold"
                          style={{ color: 'var(--hp-ink-secondary)' }}
                        >
                          <User className="w-3.5 h-3.5 text-[#F5C438]" />
                          {article.author || 'Nhóm biên tập Hanoi Pins'}
                        </span>
                        {article.readTime && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#F5C438]" />
                            {article.readTime}
                          </span>
                        )}
                      </div>

                      {/* VCB Share Action Bar */}
                      {!previewMode && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider mr-1"
                            style={{ color: 'var(--hp-ink-muted)' }}
                          >
                            <Share2 className="w-3.5 h-3.5 text-[#F5C438]" />
                            Chia sẻ:
                          </span>
                          <a
                            href={`mailto:?subject=${shareTitle}&body=${shareUrl}`}
                            aria-label="Chia sẻ qua Email"
                            title="Email"
                            className="px-2.5 py-1.5 border text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-[#F5C438] hover:text-[#140F04] transition-colors"
                            style={{
                              borderColor: 'var(--hp-border)',
                              color: 'var(--hp-ink-secondary)',
                            }}
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Email</span>
                          </a>
                          <a
                            href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Chia sẻ Facebook"
                            title="Facebook"
                            className="px-2.5 py-1.5 border text-[11px] font-semibold hover:bg-[#F5C438] hover:text-[#140F04] transition-colors"
                            style={{
                              borderColor: 'var(--hp-border)',
                              color: 'var(--hp-ink-secondary)',
                            }}
                          >
                            Facebook
                          </a>
                          <a
                            href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Chia sẻ LinkedIn"
                            title="LinkedIn"
                            className="px-2.5 py-1.5 border text-[11px] font-semibold hover:bg-[#F5C438] hover:text-[#140F04] transition-colors"
                            style={{
                              borderColor: 'var(--hp-border)',
                              color: 'var(--hp-ink-secondary)',
                            }}
                          >
                            LinkedIn
                          </a>
                          <button
                            type="button"
                            onClick={handleCopyLink}
                            className="px-2.5 py-1.5 border text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-[#F5C438] hover:text-[#140F04] transition-colors cursor-pointer"
                            style={{
                              borderColor: copied ? '#F5C438' : 'var(--hp-border)',
                              backgroundColor: copied ? '#F5C438' : 'transparent',
                              color: copied ? '#140F04' : 'var(--hp-ink-secondary)',
                            }}
                          >
                            {copied ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Link2 className="w-3.5 h-3.5" />
                            )}
                            <span>{copied ? 'Đã sao chép' : 'Sao chép'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </header>

                  {/* Dynamic Scaled Reading Body */}
                  <div style={{ fontSize: `${activeScaleObj.rem}rem` }} className="space-y-6">
                    {/* VCB Lead / Sapo Paragraph */}
                    {article.sapo && (
                      <p
                        className="font-semibold leading-[1.7] border-l-[3px] border-[#F5C438] pl-4 py-2"
                        style={{
                          backgroundColor: 'var(--hp-gold-tint)',
                          color: 'var(--hp-ink)',
                          fontSize: '1.08em',
                        }}
                      >
                        {article.sapo}
                      </p>
                    )}

                    {/* Cover Visual (real video player only inside the opened article!) */}
                    {article.mediaUrl && (
                      <figure
                        className="border overflow-hidden"
                        style={{ borderColor: 'var(--hp-border)' }}
                      >
                        {isVideoMediaUrl(article.mediaUrl) ? (
                          <video
                            src={resolveImg(article.mediaUrl)}
                            poster={resolveCardImage(article.mediaUrl, article.category)}
                            controls
                            playsInline
                            preload="metadata"
                            className="w-full max-h-[540px] bg-black object-contain"
                          />
                        ) : (
                          <img
                            src={resolveImg(article.mediaUrl)}
                            alt={article.headline || article.placeName}
                            onError={(e) => {
                              if (e.currentTarget.dataset.fallback) return;
                              e.currentTarget.dataset.fallback = 'true';
                              e.currentTarget.src = assetUrl(DEFAULT_FALLBACK_IMG);
                            }}
                            className="w-full max-h-[500px] object-cover"
                          />
                        )}
                        {(article.mediaCaption || article.address) && (
                          <figcaption
                            className="px-4 py-2.5 text-xs italic border-t flex items-center gap-2"
                            style={{
                              borderColor: 'var(--hp-border)',
                              backgroundColor: 'var(--hp-surface-soft)',
                              color: 'var(--hp-ink-muted)',
                            }}
                          >
                            <MapPin className="w-3.5 h-3.5 text-[#F5C438] shrink-0" />
                            <span>{article.mediaCaption || article.address}</span>
                          </figcaption>
                        )}
                      </figure>
                    )}

                    {/* Main Article Content (Chapters OR Standard Paragraphs) */}
                    {Array.isArray(article.chapters) && article.chapters.length > 0 ? (
                      <div className="space-y-8 pt-2">
                        {article.chapters.map((ch) => (
                          <section
                            key={ch.id}
                            className="space-y-4 pt-6 border-t"
                            style={{ borderColor: 'var(--hp-border)' }}
                          >
                            <div className="flex flex-wrap items-center gap-2.5 font-mono-tech text-xs">
                              <span className="px-2.5 py-0.5 bg-[#F5C438] text-[#140F04] font-extrabold">
                                {ch.time}
                              </span>
                              <span
                                className="uppercase tracking-wider font-bold"
                                style={{ color: 'var(--hp-gold-deep)' }}
                              >
                                {ch.label}
                              </span>
                              <span style={{ color: 'var(--hp-ink-muted)' }}>· {ch.placeName}</span>
                            </div>

                            <h2
                              className="font-serif-editorial text-xl sm:text-2xl font-extrabold leading-snug"
                              style={{ color: 'var(--hp-ink)' }}
                            >
                              {ch.title}
                            </h2>

                            {ch.image && (
                              <figure
                                className="border overflow-hidden"
                                style={{ borderColor: 'var(--hp-border)' }}
                              >
                                <img
                                  src={resolveImg(ch.image)}
                                  alt={ch.title}
                                  loading="lazy"
                                  className="w-full max-h-[420px] object-cover"
                                />
                                {ch.imageCaption && (
                                  <figcaption
                                    className="px-4 py-2 text-xs italic border-t"
                                    style={{
                                      borderColor: 'var(--hp-border)',
                                      backgroundColor: 'var(--hp-surface-soft)',
                                      color: 'var(--hp-ink-muted)',
                                    }}
                                  >
                                    {ch.imageCaption}
                                  </figcaption>
                                )}
                              </figure>
                            )}

                            <div
                              className="space-y-4 leading-[1.85]"
                              style={{ color: 'var(--hp-ink-secondary)' }}
                            >
                              {ch.paragraphs.map((para, pIdx) => (
                                <p key={pIdx}>{para}</p>
                              ))}
                            </div>
                          </section>
                        ))}
                      </div>
                    ) : (
                      <div
                        className="space-y-4 leading-[1.88]"
                        style={{ color: 'var(--hp-ink-secondary)' }}
                      >
                        {splitParagraphs(article.story).map((para, idx) => (
                          <p key={idx}>{para}</p>
                        ))}
                      </div>
                    )}

                    {/* Highlight Reason Quote */}
                    {article.reason && (
                      <blockquote
                        className="p-5 sm:p-6 border border-l-[4px] border-l-[#F5C438]"
                        style={{
                          borderColor: 'var(--hp-border)',
                          borderLeftColor: '#F5C438',
                          backgroundColor: 'var(--hp-gold-tint)',
                        }}
                      >
                        <p
                          className="font-mono-tech text-[11px] font-extrabold uppercase tracking-[0.14em] mb-1.5"
                          style={{ color: 'var(--hp-gold-deep)' }}
                        >
                          Điểm đáng nhớ của tác giả
                        </p>
                        <p
                          className="font-semibold italic leading-relaxed"
                          style={{ color: 'var(--hp-ink)' }}
                        >
                          “{article.reason}”
                        </p>
                      </blockquote>
                    )}
                  </div>

                  {/* VCB Keywords / Tags Footer Row */}
                  <div
                    className="pt-5 border-t flex flex-wrap items-center gap-2"
                    style={{ borderColor: 'var(--hp-border)' }}
                  >
                    <span
                      className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider mr-1"
                      style={{ color: 'var(--hp-ink-muted)' }}
                    >
                      <Tag className="w-3.5 h-3.5 text-[#F5C438]" />
                      Từ khóa:
                    </span>
                    {tagsList.map((tag) => (
                      <span
                        key={tag}
                        className="px-3 py-1 border text-xs font-semibold"
                        style={{
                          borderColor: 'var(--hp-border)',
                          backgroundColor: 'var(--hp-surface-soft)',
                          color: 'var(--hp-ink-secondary)',
                        }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {/* Reader Comments Section (live D1 /api/comments) */}
                  {!previewMode && article?.id && (
                    <div
                      className="pt-6 border-t"
                      style={{ borderColor: 'var(--hp-border)' }}
                    >
                      <CommentSection postId={article.id} />
                    </div>
                  )}
                </div>
              </motion.article>

              {/* INTERACTIVE MAP SIDEBAR: TOP-RIGHT ON DESKTOP (lg:col-span-4), BOTTOM OF ARTICLE ON MOBILE */}
              {!previewMode && (
                <aside
                  aria-label="Bản đồ điểm ghim"
                  className="lg:col-span-4 lg:sticky lg:top-20 space-y-4"
                >
                  <div className="hp-vcb-card hsr-corners border-t-2 border-t-[#F5C438] overflow-hidden">
                    {/* Map Card Header */}
                    <div
                      className="px-4 sm:px-5 py-3.5 border-b flex items-center justify-between gap-2"
                      style={{
                        borderColor: 'var(--hp-border)',
                        backgroundColor: 'var(--hp-surface-soft)',
                      }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-7 h-7 bg-[#F5C438] text-[#140F04] flex items-center justify-center shrink-0">
                          <MapPin className="w-4 h-4" strokeWidth={2.3} />
                        </span>
                        <div className="min-w-0">
                          <p
                            className="font-mono-tech text-[10px] font-extrabold uppercase tracking-[0.14em]"
                            style={{ color: 'var(--hp-gold-deep)' }}
                          >
                            {mapRouteStops.length > 1 ? 'Bản đồ hành trình' : 'Bản đồ điểm ghim'}
                          </p>
                          <p
                            className="text-xs font-bold truncate"
                            style={{ color: 'var(--hp-ink)' }}
                          >
                            {article.placeName || article.headline}
                          </p>
                        </div>
                      </div>
                      <span
                        className="font-mono-tech text-[10px] font-semibold shrink-0 px-2 py-0.5 border"
                        style={{
                          borderColor: 'var(--hp-border)',
                          color: 'var(--hp-ink-muted)',
                        }}
                      >
                        {mapCoords[0].toFixed(3)}, {mapCoords[1].toFixed(3)}
                      </span>
                    </div>

                    {/* Leaflet Interactive Map */}
                    <div className="p-3">
                      <div
                        className="border overflow-hidden"
                        style={{ borderColor: 'var(--hp-border)' }}
                      >
                        {HanoiMapComp ? (
                          <HanoiMapComp
                            key={`map-${article.id}`}
                            places={mapPlaces}
                            activePlaceId={mapPlaces[0]?.id}
                            focusCoords={mapCoords}
                            routeStops={mapRouteStops}
                            mode="story"
                            heightClass="h-[280px] sm:h-[320px]"
                          />
                        ) : (
                          <div
                            className="h-[280px] sm:h-[320px] flex items-center justify-center gap-2 text-xs"
                            style={{
                              backgroundColor: 'var(--hp-surface-soft)',
                              color: 'var(--hp-ink-muted)',
                            }}
                          >
                            <Loader2 className="w-4 h-4 animate-spin text-[#F5C438]" />
                            <span>Đang tải bản đồ điểm ghim...</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Concise Location Info + Google Maps CTA */}
                    <div className="px-4 sm:px-5 pb-4 pt-1 space-y-3">
                      <div className="space-y-1.5 text-xs">
                        <p
                          className="flex items-start gap-2 leading-relaxed"
                          style={{ color: 'var(--hp-ink-secondary)' }}
                        >
                          <Navigation className="w-3.5 h-3.5 text-[#F5C438] shrink-0 mt-0.5" />
                          <span>{article.address || 'Hà Nội'}</span>
                        </p>
                        {article.bestTime && (
                          <p
                            className="flex items-center gap-2"
                            style={{ color: 'var(--hp-ink-muted)' }}
                          >
                            <Clock className="w-3.5 h-3.5 text-[#F5C438] shrink-0" />
                            <span>
                              Giờ đẹp nhất:{' '}
                              <strong style={{ color: 'var(--hp-ink)' }}>
                                {article.bestTime}
                              </strong>
                            </span>
                          </p>
                        )}
                        {article.spaceOrPrice && (
                          <p
                            className="flex items-center gap-2"
                            style={{ color: 'var(--hp-ink-muted)' }}
                          >
                            <Tag className="w-3.5 h-3.5 text-[#F5C438] shrink-0" />
                            <span>{article.spaceOrPrice}</span>
                          </p>
                        )}
                      </div>

                      <a
                        href={googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-cursor="MAPS"
                        className="hsr-btn-gold hp-shimmer-btn w-full py-2.5 px-4 text-xs font-extrabold uppercase tracking-[0.08em] inline-flex items-center justify-center gap-2"
                      >
                        <span>Mở trên Google Maps</span>
                        <ExternalLink className="w-3.5 h-3.5" strokeWidth={2.4} />
                      </a>
                    </div>
                  </div>
                </aside>
              )}
            </div>
          </div>

          {/* =================================================================
              VCB SIGNATURE "TIN LIÊN QUAN" 3-COLUMN GRID BAND
             ================================================================= */}
          {!previewMode && relatedArticles.length > 0 && (
            <section
              className="hp-open-on-photo border-t py-10 sm:py-14 bg-transparent"
              style={{
                borderColor: 'rgba(245, 196, 56, 0.34)',
              }}
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-6">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p
                      className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.18em] text-[#F5C438]"
                    >
                      Đọc tiếp cùng chuyên mục
                    </p>
                    <h2
                      className="font-serif-editorial text-2xl sm:text-3xl font-extrabold mt-1 text-white"
                    >
                      Tin liên quan
                    </h2>
                    <div className="hsr-rule mt-2.5" />
                  </div>

                  {onBackToList ? (
                    <button
                      type="button"
                      onClick={onBackToList}
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#FFF3B8] hover:text-[#F5C438] hover:underline cursor-pointer"
                    >
                      <span>Xem tất cả</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <a
                      href={withBase(backHref)}
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#FFF3B8] hover:text-[#F5C438] hover:underline"
                    >
                      <span>Xem tất cả</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {relatedArticles.map((rel) => (
                    <article
                      key={rel.id}
                      className="hp-vcb-card hsr-corners group flex flex-col justify-between overflow-hidden transition-transform duration-300 hover:-translate-y-1"
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenRelated(rel)}
                        data-cursor="ĐỌC"
                        className="text-left flex-1 flex flex-col cursor-pointer"
                      >
                        <div className="relative aspect-[16/10] overflow-hidden bg-[#120E05]">
                          <img
                            src={resolveCardImage(rel.mediaUrl, rel.category)}
                            alt={rel.headline || rel.placeName}
                            loading="lazy"
                            onError={(e) => {
                              if (e.currentTarget.dataset.fallback) return;
                              e.currentTarget.dataset.fallback = 'true';
                              e.currentTarget.src = assetUrl(DEFAULT_FALLBACK_IMG);
                            }}
                            className="w-full h-full object-cover group-hover:scale-[1.06] transition-transform duration-500"
                          />
                          <span className="sp-tag absolute bottom-3 left-0 font-mono-tech text-[10px] font-bold uppercase tracking-wider">
                            {rel.category || 'Câu chuyện'}
                          </span>
                        </div>

                        <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                          <div className="space-y-2">
                            <p
                              className="font-mono-tech text-[11px] font-semibold"
                              style={{ color: 'var(--hp-ink-muted)' }}
                            >
                              {formatDateTimeVcb(rel.createdAt)}
                            </p>
                            <h3
                              className="font-serif-editorial text-base sm:text-lg font-extrabold leading-snug line-clamp-2 group-hover:text-[#D99B00] transition-colors"
                              style={{ color: 'var(--hp-ink)' }}
                            >
                              {rel.headline || rel.placeName}
                            </h3>
                          </div>

                          <div
                            className="pt-3 border-t flex items-center justify-between text-xs font-extrabold uppercase tracking-wider"
                            style={{
                              borderColor: 'var(--hp-border)',
                              color: 'var(--hp-gold-deep)',
                            }}
                          >
                            <span>Xem chi tiết</span>
                            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                          </div>
                        </div>
                      </button>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          )}
        </main>

        {/* =================================================================
            SYNCED ARCHITECTURAL FOOTER (WITH NEW LOGO)
           ================================================================= */}
        {!previewMode && (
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
                <p
                  className="text-xs leading-relaxed max-w-md"
                  style={{ color: 'var(--hp-ink-muted)' }}
                >
                  Sản phẩm báo chí - kể chuyện đa phương tiện và cẩm nang khám phá Hà Nội từ góc
                  nhìn đời thường.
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
                    <a
                      href={withBase('/kham-pha')}
                      className="hover:text-[#D99B00] transition-colors"
                    >
                      Khám phá (Ăn gì &amp; Chơi gì)
                    </a>
                  </li>
                  <li>
                    <a
                      href={withBase('/cau-chuyen')}
                      className="hover:text-[#D99B00] transition-colors"
                    >
                      Câu chuyện Hà Nội
                    </a>
                  </li>
                  <li>
                    <a
                      href={withBase('/dong-gop')}
                      className="hover:text-[#D99B00] transition-colors"
                    >
                      Gửi gắm câu chuyện
                    </a>
                  </li>
                </ul>
              </div>

              <div className="md:col-span-4 space-y-3">
                <p
                  className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.16em]"
                  style={{ color: 'var(--hp-gold-deep)' }}
                >
                  Đóng góp nội dung
                </p>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--hp-ink-muted)' }}>
                  Chia sẻ góc phố và kỷ niệm đáng nhớ của riêng bạn để cùng viết tiếp bản đồ ký ức
                  Hà Nội.
                </p>
                <a
                  href={withBase('/dong-gop')}
                  className="hsr-btn-gold inline-flex items-center gap-2 px-4 py-2 text-xs font-extrabold uppercase tracking-wider"
                >
                  <PenLine className="w-3.5 h-3.5" />
                  <span>Gửi gắm câu chuyện</span>
                </a>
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
        )}
      </div>
    </MotionConfig>
  );
}
