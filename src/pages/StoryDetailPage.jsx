import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { usePublishedPosts } from '../hooks/usePublishedPosts';
import ArticleView from '../components/ArticleView';

export default function StoryDetailPage() {
  const { id } = useParams();
  const { posts, loading, error, refresh } = usePublishedPosts();
  const [checkingFresh, setCheckingFresh] = useState(false);
  const [checkedId, setCheckedId] = useState('');

  const post = posts.find((p) => p.id.toLowerCase() === String(id || '').toLowerCase());

  useEffect(() => {
    if (!loading && !post && id && checkedId !== id) {
      setCheckedId(id);
      setCheckingFresh(true);
      refresh().finally(() => setCheckingFresh(false));
    }
  }, [loading, post, id, checkedId, refresh]);

  const isBusy = loading || checkingFresh;

  return (
    <div className="bg-white min-h-[70vh]">
      {isBusy ? (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center text-sm text-[#757575]">
          Đang tải bài viết từ Google Sheet...
        </div>
      ) : error ? (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center text-sm text-[#D23F3D]">
          {error}
        </div>
      ) : !post ? (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
          <h1 className="font-article-serif text-2xl font-bold text-[#222222]">
            Không tìm thấy bài viết
          </h1>
          <p className="text-sm text-[#757575]">
            Câu chuyện này chưa được xuất bản hoặc không tồn tại.
          </p>
          <Link
            to="/cau-chuyen"
            className="inline-block px-5 py-2 rounded-[2px] bg-[#222222] text-white text-xs font-semibold uppercase tracking-wider"
          >
            Về trang Câu chuyện
          </Link>
        </div>
      ) : (
        <ArticleView post={post} relatedPosts={posts} previewMode={false} />
      )}
    </div>
  );
}
