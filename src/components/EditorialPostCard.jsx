import { Link } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import { assetUrl } from '../lib/assetUrl';

const DEFAULT_FALLBACK_IMG = assetUrl('/images/stock/hanoi-old-quarter.webp');

export default function EditorialPostCard({ post, isPreview = false }) {
  if (!post) return null;

  const title = post.headline || post.placeName || 'Chưa có tiêu đề';
  const excerpt = post.sapo || post.story || '';
  const imgSrc =
    post.mediaUrl && (post.mediaUrl.startsWith('http') || post.mediaUrl.startsWith('/'))
      ? assetUrl(post.mediaUrl)
      : DEFAULT_FALLBACK_IMG;

  const content = (
    <div className="group block">
      <div className="aspect-[16/10] overflow-hidden rounded bg-[#F7F7F5] mb-3.5 border border-[#004b3F]">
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
          className="w-full h-full object-cover saturate-[0.94] group-hover:scale-[1.03] transition-transform duration-500 ease-out"
        />
      </div>
      <p className="text-[11px] uppercase tracking-wider text-[#666660]">
        <span className="text-[#D23F3D] font-semibold">{post.category || 'Tâm sự Hà Nội'}</span> |{' '}
        {post.placeName || 'Hà Nội'}
      </p>
      <h3 className="text-lg font-semibold mt-1.5 leading-snug text-[#1D1D1B] group-hover:underline decoration-1 underline-offset-4">
        {title}
      </h3>
      <p className="text-sm text-[#666660] mt-2 leading-relaxed line-clamp-2">{excerpt}</p>
      <div className="flex items-center justify-between gap-2 text-xs text-[#1D1D1B] font-medium mt-3">
        <span>{post.author || 'Cộng tác viên'}</span>
        {post.commentCount > 0 && (
          <span className="inline-flex items-center gap-1 text-[#666660] tabular-nums">
            <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.5} />
            {post.commentCount}
          </span>
        )}
      </div>
    </div>
  );

  if (isPreview) {
    return <div className="max-w-sm mx-auto">{content}</div>;
  }

  return <Link to={`/cau-chuyen/${encodeURIComponent(post.id)}`}>{content}</Link>;
}
