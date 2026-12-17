import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { usePublishedPosts } from '../hooks/usePublishedPosts';
import EditorialPostView from '../components/EditorialPostView';

export default function StoryDetailPage() {
  const { id } = useParams();
  const { posts, loading, error, refresh } = usePublishedPosts();
  const [checkingFresh, setCheckingFresh] = useState(false);
  const [checkedId, setCheckedId] = useState('');

  const post = posts.find((p) => p.id.toLowerCase() === String(id || '').toLowerCase());

  // If not found in shared state, force-refresh once from Google Sheet before showing 404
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
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-8">
        <Link
          to="/cau-chuyen"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#666660] hover:text-[#BD2333]"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} /> Quay lại Câu chuyện
        </Link>
      </div>

      {isBusy ? (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center text-sm text-[#666660]">
          Đang tải bài viết từ Google Sheet...
        </div>
      ) : error ? (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center text-sm text-[#BD2333]">
          {error}
        </div>
      ) : !post ? (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
          <h1 className="font-serif-editorial text-2xl font-semibold text-[#1D1D1B]">
            Không tìm thấy bài viết
          </h1>
          <p className="text-sm text-[#666660]">
            Mảnh ghép này chưa được xuất bản hoặc không tồn tại.
          </p>
          <Link
            to="/cau-chuyen"
            className="inline-block px-5 py-2 rounded bg-[#1D1D1B] text-white text-xs font-semibold uppercase tracking-wider"
          >
            Về trang Câu chuyện
          </Link>
        </div>
      ) : (
        <EditorialPostView post={post} />
      )}
    </div>
  );
}
