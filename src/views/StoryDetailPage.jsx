import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { usePublishedPosts } from '../hooks/usePublishedPosts';
import { findLocalArticleById, getLocalEditorialArticles } from '../data/stories';
import ArticleView from '../components/ArticleView';

export default function StoryDetailPage() {
  const { id } = useParams();
  const { posts, loading, error, refresh } = usePublishedPosts();
  const [checkingFresh, setCheckingFresh] = useState(false);
  const [checkedId, setCheckedId] = useState('');

  const localArticle = useMemo(() => findLocalArticleById(id), [id]);

  const remotePost = useMemo(
    () => posts.find((p) => p.id.toLowerCase() === String(id || '').toLowerCase()) || null,
    [posts, id]
  );

  const post = remotePost || localArticle;

  // Combine CMS posts + local editorial stories (deduped) for "Tin liên quan"
  const relatedPosts = useMemo(() => {
    const seen = new Set();
    const merged = [];
    for (const item of [...posts, ...getLocalEditorialArticles()]) {
      const key = String(item.id || '').toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      merged.push(item);
    }
    return merged;
  }, [posts]);

  useEffect(() => {
    if (!localArticle && !loading && !remotePost && id && checkedId !== id) {
      setCheckedId(id);
      setCheckingFresh(true);
      refresh().finally(() => setCheckingFresh(false));
    }
  }, [localArticle, loading, remotePost, id, checkedId, refresh]);

  const isBusy = !localArticle && (loading || checkingFresh);

  return (
    <div className="bg-white min-h-[70vh]">
      {isBusy ? (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center text-sm text-[#666660]">
          Đang tải bài viết...
        </div>
      ) : !post && error ? (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
          <p className="text-sm text-[#D23F3D]">{error}</p>
          <Link
            to="/cau-chuyen"
            className="inline-block px-5 py-2.5 rounded-lg bg-[#004b3F] text-white text-xs font-semibold uppercase tracking-wider"
          >
            Về trang Câu chuyện
          </Link>
        </div>
      ) : !post ? (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
          <h1 className="font-serif-editorial text-2xl font-bold text-[#1D1D1B]">
            Không tìm thấy bài viết
          </h1>
          <p className="text-sm text-[#666660]">
            Câu chuyện này chưa được xuất bản hoặc không tồn tại.
          </p>
          <Link
            to="/cau-chuyen"
            className="inline-block px-5 py-2.5 rounded-lg bg-[#004b3F] text-white text-xs font-semibold uppercase tracking-wider"
          >
            Về trang Câu chuyện
          </Link>
        </div>
      ) : (
        <ArticleView post={post} relatedPosts={relatedPosts} previewMode={false} />
      )}
    </div>
  );
}
