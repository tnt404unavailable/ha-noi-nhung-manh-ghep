import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Link2, MapPin, MessageSquare } from 'lucide-react';
import HanoiMap from './HanoiMap';
import CommentSection from './CommentSection';
import ScrollReveal from './ScrollReveal';
import { assetUrl } from '../lib/assetUrl';

const DEFAULT_FALLBACK_IMG = assetUrl('/images/stock/hanoi-old-quarter.jpg');
const FONT_SIZE_STORAGE_KEY = 'hn_article_font_size_v1';
const FONT_SIZES = [16, 18, 20];

const WEEKDAYS_VI = [
  'Chủ nhật',
  'Thứ hai',
  'Thứ ba',
  'Thứ tư',
  'Thứ năm',
  'Thứ sáu',
  'Thứ bảy',
];

function formatVnExpressDate(rawDate) {
  if (!rawDate) return 'Hà Nội, GMT+7';
  const normalized = String(rawDate).trim().replace(' ', 'T');
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return String(rawDate);
  const weekday = WEEKDAYS_VI[d.getDay()];
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${weekday}, ${dd}/${mm}/${yyyy}, ${hh}:${min} (GMT+7)`;
}

function extractDistrictPrefix(address = '') {
  const cleaned = String(address || '').trim();
  if (!cleaned) return 'HÀ NỘI';
  const match = cleaned.match(/(?:Quận|Phường|Huyện|Thị xã)\s+([^,]+)/i);
  if (match && match[1]) return match[1].trim();
  const parts = cleaned
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    const candidate = parts[parts.length - 2];
    if (!/^hà nội$/i.test(candidate) && !/^việt nam$/i.test(candidate)) {
      return candidate;
    }
  }
  return 'HÀ NỘI';
}

function renderInlineMarkdown(text) {
  const tokens = String(text).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return (
        <strong key={i} className="font-semibold text-[#222222]">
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
    return <p className="text-[#757575] italic">Chưa có nội dung câu chuyện.</p>;
  }

  return blocks.map((block, idx) => {
    if (block.startsWith('### ')) {
      return (
        <h3
          key={idx}
          className="font-article-serif text-xl font-bold text-[#222222] pt-2 leading-snug"
        >
          {renderInlineMarkdown(block.slice(4))}
        </h3>
      );
    }
    if (block.startsWith('## ')) {
      return (
        <h2
          key={idx}
          className="font-article-serif text-2xl font-bold text-[#222222] pt-3 leading-snug"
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
            className="border-l-[3px] border-[#D23F3D] bg-[#F7F7F5] px-4 py-3 italic text-[#222222] leading-[1.7]"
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
        className="text-[#222222] leading-[1.7] transition-[font-size] duration-150"
      >
        {renderInlineMarkdown(block)}
      </p>
    );
  });
}

export default function ArticleView({ post, relatedPosts = [], previewMode = false }) {
  const navigate = useNavigate();
  const [fontSize, setFontSize] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(FONT_SIZE_STORAGE_KEY));
      return FONT_SIZES.includes(saved) ? saved : 18;
    } catch {
      return 18;
    }
  });
  const [copiedToast, setCopiedToast] = useState(false);
  const [liveCommentCount, setLiveCommentCount] = useState(post?.commentCount || 0);
  const progressBarRef = useRef(null);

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

  const handleSetFontSize = useCallback((delta) => {
    setFontSize((curr) => {
      const idx = FONT_SIZES.indexOf(curr);
      const nextIdx = Math.min(FONT_SIZES.length - 1, Math.max(0, idx + delta));
      const next = FONT_SIZES[nextIdx];
      try {
        localStorage.setItem(FONT_SIZE_STORAGE_KEY, String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2000);
    } catch {
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2000);
    }
  }, []);

  const scrollToComments = useCallback(() => {
    const el = document.getElementById('article-comments');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const sidebarRelated = useMemo(() => {
    if (!post) return [];
    const others = (relatedPosts || []).filter((p) => p.id !== post.id);
    const sameCat = others.filter((p) => p.category === post.category);
    const diffCat = others.filter((p) => p.category !== post.category);
    return [...sameCat, ...diffCat].slice(0, 5);
  }, [relatedPosts, post]);

  if (!post) return null;

  const title = post.headline || post.placeName || 'Chưa có tiêu đề';
  const sapo = post.sapo || '';
  const districtPrefix = extractDistrictPrefix(post.address);
  const hasValidCoords =
    typeof post.lat === 'number' &&
    !Number.isNaN(post.lat) &&
    typeof post.lng === 'number' &&
    !Number.isNaN(post.lng);

  const imgSrc =
    post.mediaUrl && (post.mediaUrl.startsWith('http') || post.mediaUrl.startsWith('/'))
      ? assetUrl(post.mediaUrl)
      : DEFAULT_FALLBACK_IMG;

  const mapPin = hasValidCoords
    ? {
        lat: post.lat,
        lon: post.lng,
        name: post.placeName || title,
        address: post.address || '',
      }
    : null;

  const gmapsUrl = hasValidCoords
    ? `https://www.google.com/maps/dir/?api=1&destination=${post.lat},${post.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${post.placeName || ''} ${post.address || 'Hà Nội'}`
      )}`;

  const tags = [
    post.category,
    post.placeName,
    districtPrefix !== 'HÀ NỘI' ? districtPrefix : 'Hà Nội',
  ].filter((t, i, arr) => t && arr.indexOf(t) === i);

  return (
    <div className="bg-white text-[#222222]">
      {/* 2px Crimson Reading Progress Bar under fixed Header (GPU scaleX via rAF) */}
      {!previewMode && (
        <div
          aria-hidden="true"
          className="fixed top-16 left-0 right-0 h-[2px] z-40 pointer-events-none"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full bg-[#D23F3D] origin-left"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>
      )}

      {/* Subtle Copy Toast */}
      {copiedToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-[2px] bg-[#222222] text-white text-xs font-medium"
        >
          Đã sao chép liên kết
        </div>
      )}

      <div
        className={
          previewMode
            ? 'max-w-[680px] mx-auto px-5 py-6'
            : 'max-w-[1140px] mx-auto px-4 py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-[48px_minmax(0,680px)_300px] gap-8 lg:gap-10 justify-center items-start'
        }
      >
        {/* LEFT COLUMN: Sticky Utility Rail (Desktop only, hidden in previewMode) */}
        {!previewMode && (
          <aside className="hidden lg:flex flex-col items-center gap-3 sticky top-24 pt-1">
            <button
              type="button"
              onClick={() => navigate('/cau-chuyen')}
              title="Quay lại"
              aria-label="Quay lại"
              className="w-9 h-9 rounded-full border border-[#E5E5E5] hover:border-[#D23F3D] hover:text-[#D23F3D] text-[#4F4F4F] flex items-center justify-center transition-colors cursor-pointer bg-white"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              title="Sao chép liên kết"
              aria-label="Sao chép liên kết"
              className="w-9 h-9 rounded-full border border-[#E5E5E5] hover:border-[#D23F3D] hover:text-[#D23F3D] text-[#4F4F4F] flex items-center justify-center transition-colors cursor-pointer bg-white"
            >
              <Link2 className="w-4 h-4" strokeWidth={1.5} />
            </button>

            <button
              type="button"
              onClick={scrollToComments}
              title="Cuộn tới phần Ý kiến"
              aria-label="Cuộn tới phần Ý kiến"
              className="relative w-9 h-9 rounded-full border border-[#E5E5E5] hover:border-[#D23F3D] hover:text-[#D23F3D] text-[#4F4F4F] flex items-center justify-center transition-colors cursor-pointer bg-white"
            >
              <MessageSquare className="w-4 h-4" strokeWidth={1.5} />
              {liveCommentCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#D23F3D] text-white text-[10px] font-semibold tabular-nums flex items-center justify-center">
                  {liveCommentCount}
                </span>
              )}
            </button>

            <div className="pt-2 border-t border-[#E5E5E5] flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleSetFontSize(-1)}
                disabled={fontSize <= FONT_SIZES[0]}
                title="Giảm cỡ chữ"
                aria-label="Giảm cỡ chữ"
                className="w-9 h-9 rounded-full border border-[#E5E5E5] hover:border-[#D23F3D] disabled:opacity-40 text-[11px] font-bold text-[#4F4F4F] flex items-center justify-center transition-colors cursor-pointer bg-white"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => handleSetFontSize(1)}
                disabled={fontSize >= FONT_SIZES[FONT_SIZES.length - 1]}
                title="Tăng cỡ chữ"
                aria-label="Tăng cỡ chữ"
                className="w-9 h-9 rounded-full border border-[#E5E5E5] hover:border-[#D23F3D] disabled:opacity-40 text-[11px] font-bold text-[#4F4F4F] flex items-center justify-center transition-colors cursor-pointer bg-white"
              >
                A+
              </button>
            </div>
          </aside>
        )}

        {/* CENTER COLUMN: Main Journalism Article (~680px) */}
        <article className="min-w-0 w-full">
          {/* 1. Top Meta Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#757575]">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5">
              <Link to="/cau-chuyen#cong-dong" className="hover:text-[#222222]">
                Hà Nội trong tôi
              </Link>
              <span>›</span>
              <Link
                to={`/kham-pha?cat=${encodeURIComponent(post.category || 'Tâm sự Hà Nội')}`}
                className="font-semibold text-[#D23F3D] hover:underline"
              >
                {post.category || 'Tâm sự Hà Nội'}
              </Link>
            </nav>
            <time className="tabular-nums">{formatVnExpressDate(post.createdAt)}</time>
          </div>

          {/* 2. Headline */}
          <h1 className="font-article-serif text-[26px] sm:text-[32px] font-bold leading-[1.3] text-[#222222] mt-[14px]">
            {title}
          </h1>

          {/* 3. Sapo with District Prefix */}
          {sapo && (
            <p className="mt-4 text-[18px] leading-[1.6] text-[#222222]">
              <strong className="font-semibold uppercase tracking-wide text-[15px] text-[#222222]">
                {districtPrefix}
              </strong>
              {' — '}
              <span>{sapo}</span>
            </p>
          )}

          {/* 4. Illustration Photo & Journalism Caption Box */}
          <ScrollReveal>
            <figure className="mt-6">
              <div className="w-full overflow-hidden rounded-[2px] bg-[#F7F7F5]">
                <img
                  src={imgSrc}
                  alt={title}
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    if (e.currentTarget.dataset.fallback) return;
                    e.currentTarget.dataset.fallback = 'true';
                    e.currentTarget.src = DEFAULT_FALLBACK_IMG;
                  }}
                  className="w-full aspect-[16/10] object-cover saturate-[0.94] block"
                />
              </div>
              <figcaption className="bg-[#F7F7F5] px-3.5 py-2.5 text-[14px] text-[#4F4F4F] leading-relaxed border-b border-[#E5E5E5]">
                {post.placeName || title}
                {post.address ? ` (${post.address})` : ''}.{' '}
                <span className="text-[#222222] font-medium">
                  Ảnh: {post.author || 'Cộng tác viên'}
                </span>
              </figcaption>
            </figure>
          </ScrollReveal>

          {/* 5. Story Body */}
          <div className="mt-6 space-y-5">{renderStoryBlocks(post.story, fontSize)}</div>

          {/* 6. Right-aligned Bold Author Byline */}
          <p className="text-right font-bold text-[16px] text-[#222222] mt-6">
            {post.author || 'Cộng tác viên'}
          </p>

          {/* 7. Bottom Action Bar & Tags */}
          <div className="mt-6 py-3.5 border-y border-[#E5E5E5] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {!previewMode && (
                <button
                  type="button"
                  onClick={() => navigate('/cau-chuyen')}
                  className="px-3 py-1.5 rounded-[2px] border border-[#E5E5E5] hover:border-[#D23F3D] text-xs font-medium text-[#4F4F4F] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} /> Quay lại
                </button>
              )}
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-3 py-1.5 rounded-[2px] border border-[#E5E5E5] hover:border-[#D23F3D] text-xs font-medium text-[#4F4F4F] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" strokeWidth={1.5} /> Sao chép liên kết
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleSetFontSize(-1)}
                disabled={fontSize <= FONT_SIZES[0]}
                className="px-2.5 py-1 rounded-[2px] border border-[#E5E5E5] disabled:opacity-40 text-xs font-semibold text-[#4F4F4F] cursor-pointer"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => handleSetFontSize(1)}
                disabled={fontSize >= FONT_SIZES[FONT_SIZES.length - 1]}
                className="px-2.5 py-1 rounded-[2px] border border-[#E5E5E5] disabled:opacity-40 text-xs font-semibold text-[#4F4F4F] cursor-pointer"
              >
                A+
              </button>
            </div>
          </div>

          {/* Tags Row */}
          <div className="py-3.5 border-b border-[#E5E5E5] flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[#757575]">Tags:</span>
            {tags.map((tag) => (
              <span
                key={tag}
                className="px-2.5 py-1 rounded-[2px] bg-[#F7F7F5] text-[#4F4F4F] border border-[#E5E5E5]"
              >
                {tag}
              </span>
            ))}
          </div>

          {/* 8. Reader Comments ("Ý kiến") */}
          {previewMode ? (
            <div className="pt-6 text-xs text-[#757575] italic">
              Khu vực bình luận độc giả sẽ hiển thị sau khi bài được xuất bản.
            </div>
          ) : post.id ? (
            <CommentSection postId={post.id} onCountChange={setLiveCommentCount} />
          ) : null}

          {/* Inline Map in previewMode so Admin/Contribute preview still shows coordinates */}
          {previewMode && mapPin && (
            <div className="mt-6 pt-6 border-t border-[#E5E5E5] space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#757575]">
                Địa điểm trong bài: {post.placeName}
              </p>
              <HanoiMap places={[]} searchPin={mapPin} mode="preview" heightClass="h-[200px]" />
            </div>
          )}
        </article>

        {/* RIGHT COLUMN: Sticky Editorial Sidebar (~300px, hidden in previewMode) */}
        {!previewMode && (
          <aside className="w-full space-y-6 lg:sticky lg:top-24">
            {/* 1. Location & Mini Leaflet Map */}
            <ScrollReveal className="border border-[#E5E5E5] bg-white p-4 space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D23F3D]">
                Địa điểm trong bài
              </p>
              <div>
                <h3 className="font-article-serif text-base font-bold text-[#222222]">
                  {post.placeName || title}
                </h3>
                {post.address && (
                  <p className="text-xs text-[#757575] flex items-start gap-1 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-[#D23F3D] shrink-0 mt-0.5" strokeWidth={1.5} />
                    <span>{post.address}</span>
                  </p>
                )}
              </div>

              {mapPin && (
                <HanoiMap
                  places={[]}
                  searchPin={mapPin}
                  mode="preview"
                  lazy={true}
                  heightClass="h-[200px]"
                />
              )}

              <a
                href={gmapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2 px-3 rounded-[2px] border border-[#E5E5E5] hover:border-[#D23F3D] hover:text-[#D23F3D] text-xs font-medium text-[#222222] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                Chỉ đường trên Google Maps
                <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
              </a>
            </ScrollReveal>

            {/* 2. "Những câu chuyện khác" (Other Published Posts) */}
            {sidebarRelated.length > 0 && (
              <ScrollReveal delay={60} className="border border-[#E5E5E5] bg-white p-4">
                <h3 className="font-article-serif text-lg font-bold text-[#222222] pb-2 border-b border-[#D23F3D] inline-block">
                  Những câu chuyện khác
                </h3>
                <div className="divide-y divide-[#E5E5E5] mt-2">
                  {sidebarRelated.map((item) => {
                    const thumb =
                      item.mediaUrl &&
                      (item.mediaUrl.startsWith('http') || item.mediaUrl.startsWith('/'))
                        ? assetUrl(item.mediaUrl)
                        : DEFAULT_FALLBACK_IMG;
                    return (
                      <Link
                        key={item.id}
                        to={`/cau-chuyen/${encodeURIComponent(item.id)}`}
                        className="group py-3 flex gap-3 items-start"
                      >
                        <div className="w-24 aspect-[3/2] overflow-hidden rounded-[2px] bg-[#F7F7F5] shrink-0">
                          <img
                            src={thumb}
                            alt={item.headline || item.placeName}
                            loading="lazy"
                            decoding="async"
                            onError={(e) => {
                              if (e.currentTarget.dataset.fallback) return;
                              e.currentTarget.dataset.fallback = 'true';
                              e.currentTarget.src = DEFAULT_FALLBACK_IMG;
                            }}
                            className="w-full h-full object-cover saturate-[0.94] group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="text-[13px] font-semibold text-[#222222] leading-snug line-clamp-3 group-hover:text-[#D23F3D] transition-colors">
                            {item.headline || item.placeName}
                          </h4>
                          {item.commentCount > 0 && (
                            <span className="mt-1 inline-flex items-center gap-1 text-[11px] tabular-nums text-[#757575]">
                              <MessageSquare className="w-3 h-3" strokeWidth={1.5} />
                              {item.commentCount}
                            </span>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </ScrollReveal>
            )}

            {/* 3. Editorial Contribution Box */}
            <div className="bg-[#F7F7F5] border border-[#E5E5E5] p-4 space-y-2">
              <p className="text-sm font-semibold text-[#222222]">
                Bạn cũng có một điểm ghim cho Hanoi Pins?
              </p>
              <p className="text-xs text-[#4F4F4F] leading-relaxed">
                Hãy gửi câu chuyện và địa điểm quen thuộc của riêng bạn để tòa soạn biên tập và
                lan tỏa.
              </p>
              <Link
                to="/dong-gop"
                className="inline-block text-xs font-semibold text-[#D23F3D] hover:underline pt-1"
              >
                Gửi câu chuyện ngay →
              </Link>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
