import { MapPin } from 'lucide-react';
import HanoiMap from './HanoiMap';
import CommentSection from './CommentSection';
import { assetUrl } from '../lib/assetUrl';

const DEFAULT_FALLBACK_IMG = assetUrl('/images/stock/hanoi-old-quarter.jpg');

export default function EditorialPostView({ post, isPreview = false }) {
  if (!post) return null;

  const title = post.headline || post.placeName || 'Chưa có tiêu đề';
  const sapo = post.sapo || '';
  const paragraphs = String(post.story || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const hasValidCoords =
    typeof post.lat === 'number' &&
    !Number.isNaN(post.lat) &&
    typeof post.lng === 'number' &&
    !Number.isNaN(post.lng);

  const imgSrc =
    post.mediaUrl && (post.mediaUrl.startsWith('http') || post.mediaUrl.startsWith('/'))
      ? assetUrl(post.mediaUrl)
      : DEFAULT_FALLBACK_IMG;

  const previewPin = hasValidCoords
    ? {
        lat: post.lat,
        lon: post.lng,
        name: post.placeName || title,
        address: post.address || '',
      }
    : null;

  return (
    <article className="bg-white text-[#1D1D1B]">
      <div className={isPreview ? 'p-6 sm:p-8 space-y-6' : 'max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8'}>
        {/* Category & Byline */}
        <header className="space-y-4 pb-6 border-b border-[#E6E6E3]">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#BD2333]">
            <span>{post.category || 'Góc Hà Nội'}</span>
            {post.id ? <span className="text-[#666660]">| {post.id}</span> : null}
          </div>

          <h1 className="text-2xl sm:text-4xl font-semibold leading-tight text-[#1D1D1B]">
            {title}
          </h1>

          {sapo && (
            <p className="text-base sm:text-lg text-[#666660] leading-relaxed">{sapo}</p>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#666660] pt-1">
            <span>
              Tác giả: <strong className="text-[#1D1D1B]">{post.author || 'Cộng tác viên'}</strong>
            </span>
            {post.placeName && (
              <span>
                Địa điểm: <strong className="text-[#1D1D1B]">{post.placeName}</strong>
              </span>
            )}
            {post.address && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#BD2333]" strokeWidth={1.5} />
                {post.address}
              </span>
            )}
          </div>
        </header>

        {/* Main Image */}
        <figure>
          <div className="aspect-[16/10] overflow-hidden rounded bg-[#F7F7F5] border border-[#E6E6E3]">
            <img
              src={imgSrc}
              alt={title}
              onError={(e) => {
                if (e.currentTarget.dataset.fallback) return;
                e.currentTarget.dataset.fallback = 'true';
                e.currentTarget.src = DEFAULT_FALLBACK_IMG;
              }}
              className="w-full h-full object-cover saturate-[0.94]"
            />
          </div>
          {post.placeName && (
            <figcaption className="mt-2 text-xs text-[#666660]">
              {post.placeName}
              {post.address ? ` — ${post.address}` : ''}
            </figcaption>
          )}
        </figure>

        {/* Story Paragraphs */}
        <div className="space-y-4 text-base text-[#1D1D1B] leading-[1.8]">
          {paragraphs.length > 0 ? (
            paragraphs.map((p, idx) => <p key={idx}>{p}</p>)
          ) : (
            <p className="text-[#666660] italic">Chưa có nội dung câu chuyện.</p>
          )}
        </div>

        {/* Mini Map */}
        {previewPin && (
          <section className="pt-6 border-t border-[#E6E6E3] space-y-3">
            <div className="flex items-center justify-between text-xs">
              <h2 className="font-semibold uppercase tracking-wider text-[#1D1D1B]">
                Vị trí trên bản đồ Hà Nội
              </h2>
              <span className="font-mono text-[#666660]">
                {post.lat.toFixed(5)}, {post.lng.toFixed(5)}
              </span>
            </div>
            <HanoiMap
              places={[]}
              searchPin={previewPin}
              mode="preview"
              lazy={!isPreview}
              heightClass="h-[240px]"
            />
          </section>
        )}

        {/* Reader Comments (real view) or subtle preview note */}
        {isPreview ? (
          <div className="pt-6 border-t border-[#E6E6E3] text-xs text-[#666660] italic">
            Khu vực bình luận độc giả sẽ hiển thị sau khi bài được xuất bản.
          </div>
        ) : post.id ? (
          <CommentSection postId={post.id} />
        ) : null}
      </div>
    </article>
  );
}
