import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronRight,
  Clock,
  ExternalLink,
  Film,
  Link2,
  Mail,
  MapPin,
  PenLine,
  Quote,
  Share2,
  Tag,
  User,
} from 'lucide-react';
import HanoiMap from './HanoiMap';
import CommentSection from './CommentSection';
import ScrollReveal from './ScrollReveal';
import { assetUrl } from '../lib/assetUrl';

const DEFAULT_FALLBACK_IMG = assetUrl('/images/stock/hanoi-old-quarter.webp');
const FONT_SCALE_STORAGE_KEY = 'hn_article_font_scale_v2';
const FONT_SCALES = [
  { label: '100%', size: 16 },
  { label: '115%', size: 18 },
  { label: '130%', size: 20 },
];
const GMAPS_ORIGIN = ['https://', 'www.google.com', '/maps'].join('');
const FB_SHARE_ORIGIN = ['https://', 'www.facebook.com', '/sharer/sharer.php'].join('');

function formatVcbDateTime(rawDate) {
  if (!rawDate) return 'Hà Nội';
  const normalized = String(rawDate).trim().replace(' ', 'T');
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return String(rawDate);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

function renderInlineMarkdown(text) {
  const tokens = String(text).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return (
        <strong key={i} className="font-semibold text-[#1D1D1B]">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
      return (
        <em key={i} className="italic">
          {tok.slice(1, -1)}
        </em>
      );
    }
    return tok;
  });
}

function renderStoryBlocks(storyText, fontSize) {
  const blocks = String(storyText || '')
    .split(/\n{2,}|\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  if (blocks.length === 0) {
    return <p className="text-[#666660] italic">Chưa có nội dung câu chuyện.</p>;
  }

  return blocks.map((block, idx) => {
    if (block.startsWith('### ')) {
      return (
        <h3
          key={idx}
          className="font-serif-editorial text-xl font-bold text-[#004b3F] pt-3 leading-snug"
        >
          {renderInlineMarkdown(block.slice(4))}
        </h3>
      );
    }
    if (block.startsWith('## ')) {
      return (
        <h2
          key={idx}
          className="font-serif-editorial text-2xl font-bold text-[#004b3F] pt-4 leading-snug"
        >
          {renderInlineMarkdown(block.slice(3))}
        </h2>
      );
    }
    if (block.startsWith('> ')) {
      return (
        <ScrollReveal key={idx}>
          <blockquote
            style={{ fontSize: `${fontSize}px` }}
            className="border-l-4 border-[#004b3F] bg-[#F4F7F5] rounded-r-lg px-5 py-4 italic text-[#1D1D1B] leading-[1.75]"
          >
            {renderInlineMarkdown(block.slice(2))}
          </blockquote>
        </ScrollReveal>
      );
    }
    return (
      <p
        key={idx}
        style={{ fontSize: `${fontSize}px` }}
        className="text-[#222222] leading-[1.8] transition-[font-size] duration-150"
      >
        {renderInlineMarkdown(block)}
      </p>
    );
  });
}

function resolveImg(url) {
  if (url && (url.startsWith('http') || url.startsWith('/'))) {
    return assetUrl(url);
  }
  return DEFAULT_FALLBACK_IMG;
}

export default function ArticleView({ post, relatedPosts = [], previewMode = false }) {
  const navigate = useNavigate();
  const [fontSize, setFontSize] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(FONT_SCALE_STORAGE_KEY));
      return FONT_SCALES.some((s) => s.size === saved) ? saved : 16;
    } catch {
      return 16;
    }
  });
  const [copiedToast, setCopiedToast] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [, setLiveCommentCount] = useState(post?.commentCount || 0);
  const progressBarRef = useRef(null);

  useEffect(() => {
    setLiveCommentCount(post?.commentCount || 0);
    setVideoPlaying(false);
  }, [post?.id, post?.commentCount]);

  useEffect(() => {
    if (previewMode) return;
    let rafId = null;

    const updateProgress = () => {
      rafId = null;
      const bar = progressBarRef.current;
      if (!bar) return;
      const docEl = document.documentElement;
      const scrollable = docEl.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      bar.style.transform = `scaleX(${ratio})`;
    };

    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [previewMode, post?.id]);

  const handleSelectFontSize = useCallback((size) => {
    setFontSize(size);
    try {
      localStorage.setItem(FONT_SCALE_STORAGE_KEY, String(size));
    } catch {
      // Ignore
    }
  }, []);

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // Ignore clipboard errors in non-HTTPS contexts
    }
    setCopiedToast(true);
    setTimeout(() => setCopiedToast(false), 2200);
  }, []);

  const relatedCards = useMemo(() => {
    if (!post) return [];
    const others = (relatedPosts || []).filter((p) => p.id !== post.id);
    const sameCat = others.filter((p) => p.category === post.category);
    const diffCat = others.filter((p) => p.category !== post.category);
    return [...sameCat, ...diffCat].slice(0, 3);
  }, [relatedPosts, post]);

  if (!post) return null;

  const title = post.headline || post.placeName || 'Chưa có tiêu đề';
  const sapo = post.sapo || '';
  const hasChapters = Array.isArray(post.chapters) && post.chapters.length > 0;
  const hasValidCoords =
    typeof post.lat === 'number' &&
    !Number.isNaN(post.lat) &&
    typeof post.lng === 'number' &&
    !Number.isNaN(post.lng);

  const imgSrc = resolveImg(post.mediaUrl);

  const mapPin = hasValidCoords
    ? {
        lat: post.lat,
        lon: post.lng,
        name: post.placeName || title,
        address: post.address || '',
      }
    : null;

  const hasMap = Boolean(mapPin || (post.storyMapPlaces && post.storyMapPlaces.length > 0));

  const gmapsUrl = hasValidCoords
    ? `${GMAPS_ORIGIN}/dir/?api=1&destination=${post.lat},${post.lng}`
    : `${GMAPS_ORIGIN}/search/?api=1&query=${encodeURIComponent(
        `${post.placeName || ''} ${post.address || 'Hà Nội'}`
      )}`;

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const mailShareHref = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(
    `${title}\n${currentUrl}`
  )}`;
  const fbShareHref = `${FB_SHARE_ORIGIN}?u=${encodeURIComponent(currentUrl)}`;

  const tags =
    Array.isArray(post.tags) && post.tags.length > 0
      ? post.tags
      : [post.category, post.subTag, post.placeName, 'Hanoi Pins'].filter(
          (t, i, arr) => t && arr.indexOf(t) === i
        );

  // Reusable Map Card placed strictly at TOP RIGHT (never at the bottom)
  const renderTopRightMapCard = () => {
    if (!hasMap) return null;
    return (
      <div className="rounded-xl border border-[#E2E8E5] bg-white shadow-sm overflow-hidden">
        <div className="bg-[#004b3F] px-4 py-3 flex items-center justify-between gap-2 text-white">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
            <MapPin className="w-4 h-4 text-white" strokeWidth={1.8} />
            {post.storyMapPlaces?.length
              ? `Bản đồ hành trình (${post.storyMapPlaces.length} điểm)`
              : 'Vị trí trên bản đồ'}
          </span>
          <span className="text-[11px] text-white/80">Hà Nội</span>
        </div>

        <div className="p-3.5 space-y-3">
          {post.storyMapPlaces?.length ? (
            <HanoiMap
              places={post.storyMapPlaces}
              mode="story"
              lazy={false}
              heightClass="h-[260px]"
            />
          ) : (
            <HanoiMap
              places={[]}
              searchPin={mapPin}
              mode="preview"
              lazy={false}
              heightClass="h-[260px]"
            />
          )}

          <div className="px-0.5 space-y-1">
            <h3 className="font-serif-editorial text-base font-bold text-[#1D1D1B] leading-snug">
              {post.placeName || title}
            </h3>
            {post.address && (
              <p className="text-xs text-[#666660] flex items-start gap-1.5 leading-relaxed">
                <MapPin className="w-3.5 h-3.5 text-[#004b3F] shrink-0 mt-0.5" strokeWidth={1.6} />
                <span>{post.address}</span>
              </p>
            )}
          </div>

          <a
            href={gmapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 px-4 rounded-lg bg-[#004b3F] hover:bg-[#00382F] text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            Chỉ đường trên Google Maps
            <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.8} />
          </a>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white text-[#1D1D1B]">
      {/* 2px Vietcombank Emerald Reading Progress Bar */}
      {!previewMode && (
        <div
          aria-hidden="true"
          className="fixed top-16 left-0 right-0 h-[3px] z-40 pointer-events-none bg-transparent"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full bg-[#004b3F] origin-left"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>
      )}

      {/* Copy Link Toast */}
      {copiedToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg bg-[#004b3F] text-white text-xs font-medium shadow-lg"
        >
          Đã sao chép liên kết bài viết
        </div>
      )}

      {/* Vietcombank Clean Breadcrumb Bar */}
      {!previewMode && (
        <div className="bg-[#F4F7F5] border-b border-[#E2E8E5]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#666660]">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5">
              <Link to="/" className="hover:text-[#004b3F] transition-colors">
                Trang chủ
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-[#9E9E96]" strokeWidth={1.6} />
              <Link to="/cau-chuyen" className="hover:text-[#004b3F] transition-colors">
                Câu chuyện
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-[#9E9E96]" strokeWidth={1.6} />
              <span className="font-semibold text-[#004b3F]">
                {post.category || 'Tâm sự Hà Nội'}
              </span>
            </nav>

            <button
              type="button"
              onClick={() => navigate('/cau-chuyen')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#004b3F] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.8} />
              Danh sách bài viết
            </button>
          </div>
        </div>
      )}

      {/* MAIN 2-COLUMN VIETCOMBANK ARTICLE LAYOUT (Map starts at TOP RIGHT aligned with article top) */}
      <div
        className={
          previewMode
            ? 'max-w-4xl mx-auto px-5 py-6'
            : 'max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-8 lg:gap-12 items-start'
        }
      >
        {/* LEFT COLUMN: Vietcombank Clean Editorial Article */}
        <article className="min-w-0 w-full">
          {/* Category Pill */}
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#004b3F]/10 text-[#004b3F] text-xs font-semibold">
              {post.category || 'Tâm sự Hà Nội'}
            </span>
            {post.subTag && post.subTag !== post.category && (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F4F7F5] text-[#666660] text-xs font-medium">
                {post.subTag}
              </span>
            )}
          </div>

          {/* 1. Headline (Vietcombank crisp bold sans-serif) */}
          <h1 className="font-serif-editorial text-2xl sm:text-3xl lg:text-[34px] font-bold leading-[1.3] text-[#1D1D1B]">
            {title}
          </h1>

          {/* 2. Vietcombank Date + Share + Text Size Bar */}
          <div className="mt-4 pb-5 border-b border-[#E2E8E5] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-[#666660]">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-4 h-4 text-[#004b3F]" strokeWidth={1.6} />
                {formatVcbDateTime(post.createdAt)}
              </span>
              {post.readTime && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#004b3F]" strokeWidth={1.6} />
                  {post.readTime}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Vietcombank 100% / 115% / 130% Font Scale */}
              <div className="inline-flex items-center rounded-lg border border-[#E2E8E5] bg-[#F4F7F5] p-0.5 text-[11px]">
                {FONT_SCALES.map((scale) => {
                  const active = fontSize === scale.size;
                  return (
                    <button
                      key={scale.label}
                      type="button"
                      onClick={() => handleSelectFontSize(scale.size)}
                      className={`px-2 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#004b3F] text-white'
                          : 'text-[#666660] hover:text-[#1D1D1B]'
                      }`}
                    >
                      {scale.label}
                    </button>
                  );
                })}
              </div>

              {/* Vietcombank Share Actions: Email / Facebook / Sao chép liên kết */}
              {!previewMode && (
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-[#666660] hidden sm:inline-flex items-center gap-1 mr-0.5">
                    <Share2 className="w-3.5 h-3.5" strokeWidth={1.6} />
                    Chia sẻ:
                  </span>
                  <a
                    href={mailShareHref}
                    title="Chia sẻ qua Email"
                    aria-label="Chia sẻ qua Email"
                    className="w-8 h-8 rounded-full border border-[#E2E8E5] hover:border-[#004b3F] hover:text-[#004b3F] text-[#666660] flex items-center justify-center transition-colors bg-white"
                  >
                    <Mail className="w-3.5 h-3.5" strokeWidth={1.6} />
                  </a>
                  <a
                    href={fbShareHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Chia sẻ lên Facebook"
                    aria-label="Chia sẻ lên Facebook"
                    className="w-8 h-8 rounded-full border border-[#E2E8E5] hover:border-[#004b3F] hover:text-[#004b3F] text-[#666660] flex items-center justify-center transition-colors bg-white text-xs font-bold"
                  >
                    f
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    title="Sao chép liên kết"
                    aria-label="Sao chép liên kết"
                    className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-full border border-[#E2E8E5] hover:border-[#004b3F] hover:text-[#004b3F] text-[#666660] text-xs font-medium transition-colors cursor-pointer bg-white"
                  >
                    <Link2 className="w-3.5 h-3.5" strokeWidth={1.6} />
                    <span className="hidden sm:inline">Sao chép</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Preview-mode map placed right at top under header (never at bottom) */}
          {previewMode && hasMap && <div className="mt-6">{renderTopRightMapCard()}</div>}

          {/* 3. Sapo / Intro Lead (Vietcombank Bold Lead Paragraph) */}
          {sapo && (
            <p
              style={{ fontSize: `${fontSize + 1}px` }}
              className="mt-6 font-semibold text-[#1D1D1B] leading-[1.7] transition-[font-size] duration-150"
            >
              {sapo}
            </p>
          )}

          {/* 4. Body Content: Multi-chapter Flagship OR Standard Community Article (NO AudioPlayer, NO bottom map) */}
          {hasChapters ? (
            <div className="mt-6 space-y-8">
              <figure>
                <div className="w-full overflow-hidden rounded-xl bg-[#F4F7F5] border border-[#E2E8E5]">
                  <img
                    src={imgSrc}
                    alt={title}
                    loading="eager"
                    decoding="async"
                    onError={(e) => {
                      if (e.currentTarget.dataset.fallback) return;
                      e.currentTarget.dataset.fallback = 'true';
                      e.currentTarget.src = DEFAULT_FALLBACK_IMG;
                    }}
                    className="w-full aspect-[16/10] object-cover block"
                  />
                </div>
                <figcaption className="mt-2.5 text-xs sm:text-sm text-[#666660] text-center">
                  {post.mediaCaption || post.placeName || title} —{' '}
                  <span className="text-[#1D1D1B] font-medium">
                    Ảnh: {post.author || 'Hanoi Pins'}
                  </span>
                </figcaption>
              </figure>

              {post.chapters.map((chapter) => (
                <section
                  key={chapter.id}
                  className="space-y-4 pt-5 border-t border-[#E2E8E5]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#004b3F]/10 text-[#004b3F] font-semibold">
                      {chapter.label}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#666660]">
                      <MapPin className="w-3.5 h-3.5 text-[#004b3F]" strokeWidth={1.6} />
                      {chapter.placeName}
                    </span>
                  </div>

                  <h2 className="font-serif-editorial text-xl sm:text-2xl font-bold text-[#004b3F] leading-snug">
                    {chapter.title}
                  </h2>

                  <div className="space-y-4">
                    {chapter.paragraphs.map((p, pIdx) => (
                      <p
                        key={pIdx}
                        style={{ fontSize: `${fontSize}px` }}
                        className="text-[#222222] leading-[1.8] transition-[font-size] duration-150"
                      >
                        {p}
                      </p>
                    ))}
                  </div>

                  {chapter.image && (
                    <ScrollReveal>
                      <figure className="pt-1">
                        <div className="w-full overflow-hidden rounded-xl bg-[#F4F7F5] border border-[#E2E8E5]">
                          <img
                            src={resolveImg(chapter.image)}
                            alt={chapter.imageCaption || chapter.title}
                            loading="lazy"
                            decoding="async"
                            className="w-full aspect-[16/10] object-cover block"
                          />
                        </div>
                        <figcaption className="mt-2.5 text-xs sm:text-sm text-[#666660] text-center">
                          {chapter.imageCaption}
                        </figcaption>
                      </figure>
                    </ScrollReveal>
                  )}
                </section>
              ))}

              {/* Short Video Clip Preview */}
              {post.videoClip && (
                <section className="pt-4">
                  <div className="rounded-xl border border-[#E2E8E5] bg-[#1D1D1B] text-white overflow-hidden">
                    <div className="relative aspect-[16/9] overflow-hidden">
                      <img
                        src={resolveImg(post.videoClip.poster)}
                        alt={post.videoClip.title}
                        loading="lazy"
                        decoding="async"
                        className={`w-full h-full object-cover transition-transform duration-[4000ms] ${
                          videoPlaying ? 'scale-105 opacity-90' : 'opacity-75'
                        }`}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-between p-5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full bg-black/60">
                            <Film className="w-3.5 h-3.5" strokeWidth={1.6} /> Video ngắn (
                            {post.videoClip.duration})
                          </span>
                          <button
                            type="button"
                            onClick={() => setVideoPlaying((v) => !v)}
                            className="px-4 py-1.5 rounded-lg bg-[#004b3F] hover:bg-[#00382F] text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            {videoPlaying ? 'Tạm dừng' : 'Phát thử khung hình'}
                          </button>
                        </div>
                        <div>
                          <h3 className="font-serif-editorial text-lg font-bold">
                            {post.videoClip.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-white/80 mt-1">
                            {post.videoClip.caption}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              )}
            </div>
          ) : (
            <>
              <ScrollReveal>
                <figure className="mt-6">
                  <div className="w-full overflow-hidden rounded-xl bg-[#F4F7F5] border border-[#E2E8E5]">
                    <img
                      src={imgSrc}
                      alt={title}
                      loading="eager"
                      decoding="async"
                      onError={(e) => {
                        if (e.currentTarget.dataset.fallback) return;
                        e.currentTarget.dataset.fallback = 'true';
                        e.currentTarget.src = DEFAULT_FALLBACK_IMG;
                      }}
                      className="w-full aspect-[16/10] object-cover block"
                    />
                  </div>
                  <figcaption className="mt-2.5 text-xs sm:text-sm text-[#666660] text-center">
                    {post.mediaCaption || post.placeName || title}
                    {post.address && !post.mediaCaption ? ` (${post.address})` : ''} —{' '}
                    <span className="text-[#1D1D1B] font-medium">
                      Ảnh: {post.author || 'Cộng tác viên'}
                    </span>
                  </figcaption>
                </figure>
              </ScrollReveal>

              <div className="mt-6 space-y-5">{renderStoryBlocks(post.story, fontSize)}</div>

              {post.reason && (
                <div className="mt-7 rounded-xl bg-[#F4F7F5] border border-[#004b3F]/20 p-5 flex gap-3.5 items-start">
                  <Quote className="w-5 h-5 text-[#004b3F] shrink-0 mt-0.5" strokeWidth={1.7} />
                  <p className="text-sm text-[#222222] leading-relaxed">
                    <strong className="text-[#004b3F]">Lý do giới thiệu: </strong>
                    {post.reason}
                  </p>
                </div>
              )}
            </>
          )}

          {/* Author Sign-off */}
          <div className="mt-8 pt-5 border-t border-[#E2E8E5] flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 text-sm text-[#666660]">
              <User className="w-4 h-4 text-[#004b3F]" strokeWidth={1.6} />
              Tác giả: <strong className="text-[#1D1D1B]">{post.author || 'Cộng tác viên'}</strong>
            </span>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#004b3F] hover:underline cursor-pointer"
            >
              <Link2 className="w-3.5 h-3.5" strokeWidth={1.7} />
              Sao chép liên kết bài viết
            </button>
          </div>

          {/* Vietcombank "Từ khóa:" Row */}
          <div className="mt-5 py-4 border-y border-[#E2E8E5] flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-[#1D1D1B] mr-1">
              <Tag className="w-3.5 h-3.5 text-[#004b3F]" strokeWidth={1.7} />
              Từ khóa:
            </span>
            {tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 rounded-full bg-[#F4F7F5] text-[#004b3F] border border-[#004b3F]/15 font-medium"
              >
                {tag}
              </span>
            ))}
          </div>

          {/* Reader Comments */}
          {previewMode ? (
            <div className="pt-6 text-xs text-[#666660] italic">
              Khu vực bình luận độc giả sẽ hiển thị sau khi bài được xuất bản.
            </div>
          ) : post.id ? (
            <CommentSection postId={post.id} onCountChange={setLiveCommentCount} />
          ) : null}
        </article>

        {/* RIGHT COLUMN: Sticky Sidebar — MAP IS ALWAYS TOP-MOST ON THE RIGHT */}
        {!previewMode && (
          <aside className="w-full space-y-6 lg:sticky lg:top-24">
            {/* 1. TOP-MOST RIGHT BLOCK: Interactive Map Card */}
            {renderTopRightMapCard()}

            {/* 2. Quick Contribution / Editorial Info Card */}
            <div className="rounded-xl border border-[#004b3F]/15 bg-[#F4F7F5] p-5 space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#004b3F]">
                Tòa soạn mở Hanoi Pins
              </p>
              <h3 className="font-serif-editorial text-base font-bold text-[#1D1D1B] leading-snug">
                Bạn cũng có một điểm ghim muốn kể lại?
              </h3>
              <p className="text-xs text-[#666660] leading-relaxed">
                Chia sẻ địa điểm quen thuộc và câu chuyện cá nhân của bạn để nhóm biên tập xác
                minh, gắn ghim lên bản đồ và xuất bản trên chuyên mục Câu chuyện.
              </p>
              <Link
                to="/dong-gop"
                className="w-full py-2.5 px-4 rounded-lg border border-[#004b3F] text-[#004b3F] hover:bg-[#004b3F] hover:text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <PenLine className="w-3.5 h-3.5" strokeWidth={1.7} />
                Gửi gắm câu chuyện
              </Link>
            </div>
          </aside>
        )}
      </div>

      {/* VIETCOMBANK BOTTOM "TIN LIÊN QUAN" 3-COLUMN CARD SECTION */}
      {!previewMode && relatedCards.length > 0 && (
        <section className="bg-[#F4F7F5] border-t border-[#E2E8E5] py-12 sm:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex items-baseline justify-between gap-4 mb-7">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#004b3F]">
                  Đọc tiếp
                </p>
                <h2 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#1D1D1B] mt-1">
                  Tin liên quan
                </h2>
              </div>
              <Link
                to="/cau-chuyen"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#004b3F] hover:underline shrink-0"
              >
                Xem tất cả
                <ArrowRight className="w-4 h-4" strokeWidth={1.8} />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedCards.map((item) => (
                <article
                  key={item.id}
                  className="group rounded-xl border border-[#E2E8E5] bg-white overflow-hidden shadow-2xs hover:shadow-md hover:border-[#004b3F]/40 transition-all duration-300 flex flex-col"
                >
                  <Link
                    to={`/cau-chuyen/${encodeURIComponent(item.id)}`}
                    className="flex flex-col h-full"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-[#ECEAE4]">
                      <img
                        src={resolveImg(item.mediaUrl)}
                        alt={item.headline || item.placeName}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          if (e.currentTarget.dataset.fallback) return;
                          e.currentTarget.dataset.fallback = 'true';
                          e.currentTarget.src = DEFAULT_FALLBACK_IMG;
                        }}
                        className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500 ease-out"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <h3 className="font-serif-editorial text-base font-bold text-[#1D1D1B] leading-snug line-clamp-3 group-hover:text-[#004b3F] transition-colors">
                        {item.headline || item.placeName}
                      </h3>
                      <div className="mt-4 pt-3.5 border-t border-[#E2E8E5] flex items-center justify-between gap-2 text-xs">
                        <span className="text-[#666660] tabular-nums">
                          {formatVcbDateTime(item.createdAt)}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#004b3F] shrink-0">
                          Xem chi tiết
                          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.8} />
                        </span>
                      </div>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
