import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { fetchComments, submitComment } from '../services/cmsApi';
import { EDITORIAL_EASE } from '../lib/motion';

const NICKNAME_STORAGE_KEY = 'hn_reader_nickname_v1';

export default function CommentSection({ postId }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [nickname, setNickname] = useState(() => {
    try {
      return localStorage.getItem(NICKNAME_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [content, setContent] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const submitAbortRef = useRef(null);

  useEffect(() => {
    if (!postId) return;
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');

    fetchComments(postId, { signal: controller.signal })
      .then((list) => {
        setComments(list.filter((c) => c.status !== 'Đã ẩn'));
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setLoadError(err.message || 'Không thể tải bình luận.');
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [postId]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((c) => (c > 1 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || cooldown > 0) return;

    const cleanNick = nickname.trim();
    const cleanContent = content.trim();

    if (cleanNick.length < 2 || cleanNick.length > 40) {
      setFormError('Nickname cần có từ 2 đến 40 ký tự.');
      return;
    }
    if (cleanContent.length < 2 || cleanContent.length > 600) {
      setFormError('Nội dung bình luận cần có từ 2 đến 600 ký tự.');
      return;
    }

    if (submitAbortRef.current) submitAbortRef.current.abort();
    const controller = new AbortController();
    submitAbortRef.current = controller;

    setFormError('');
    setSubmitting(true);

    try {
      const res = await submitComment(
        { postId, nickname: cleanNick, content: cleanContent },
        { signal: controller.signal }
      );
      try {
        localStorage.setItem(NICKNAME_STORAGE_KEY, cleanNick);
      } catch {
        // Ignore storage errors
      }
      setComments((prev) => [res.comment, ...prev]);
      setContent('');
      setCooldown(15);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setFormError(err.message || 'Không thể gửi bình luận lúc này.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="comments-heading"
      className="pt-8 border-t border-[#E6E6E3] space-y-6"
    >
      <div className="flex items-baseline justify-between">
        <h2
          id="comments-heading"
          className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1D1D1B]"
        >
          Bình luận{' '}
          <span className="text-sm font-normal tabular-nums text-[#666660] ml-1">
            ({comments.length})
          </span>
        </h2>
      </div>

      {/* Comment Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded border border-[#E6E6E3] bg-[#F7F7F5] p-5 space-y-4"
      >
        {formError && (
          <p className="text-xs text-[#BD2333] bg-white border border-[#BD2333] rounded px-3 py-2">
            {formError}
          </p>
        )}

        <div>
          <label
            htmlFor="comment-nickname"
            className="block text-xs font-semibold uppercase tracking-wider text-[#1D1D1B] mb-1.5"
          >
            Nickname
          </label>
          <input
            id="comment-nickname"
            type="text"
            maxLength={40}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="Tên hoặc biệt danh của bạn (2–40 ký tự)"
            className="w-full sm:max-w-xs px-3.5 py-2 rounded border border-[#E6E6E3] bg-white text-sm text-[#1D1D1B] focus:outline-none focus:border-[#1D1D1B]"
          />
        </div>

        <div>
          <label
            htmlFor="comment-content"
            className="block text-xs font-semibold uppercase tracking-wider text-[#1D1D1B] mb-1.5"
          >
            Chia sẻ ký ức hoặc cảm nhận của bạn
          </label>
          <div className="relative">
            <textarea
              id="comment-content"
              rows={3}
              maxLength={600}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Viết bình luận của bạn về địa điểm này..."
              className="w-full px-3.5 py-2.5 pb-7 rounded border border-[#E6E6E3] bg-white text-sm text-[#1D1D1B] leading-relaxed focus:outline-none focus:border-[#1D1D1B]"
            />
            <span className="absolute bottom-2 right-3 text-[11px] tabular-nums text-[#666660]">
              {content.length}/600
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={submitting || cooldown > 0}
            className="px-5 py-2 rounded bg-[#1D1D1B] hover:bg-[#BD2333] disabled:opacity-55 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
            {submitting
              ? 'Đang gửi...'
              : cooldown > 0
              ? `Vui lòng đợi (${cooldown}s)`
              : 'Gửi bình luận'}
          </button>
        </div>
      </form>

      {/* Comment List */}
      {loading ? (
        <p className="text-xs text-[#666660]">Đang tải bình luận...</p>
      ) : loadError ? (
        <p className="text-xs text-[#BD2333]">{loadError}</p>
      ) : comments.length === 0 ? (
        <p className="text-sm text-[#666660] py-4">
          Chưa có bình luận nào. Hãy chia sẻ ký ức của bạn về nơi này.
        </p>
      ) : (
        <div className="divide-y divide-[#E6E6E3]">
          <AnimatePresence initial={false}>
            {comments.map((c) => {
              const initial = (c.nickname || 'Đ').trim().charAt(0).toUpperCase();
              return (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                  className="py-4 flex items-start gap-3.5"
                >
                  <div className="w-8 h-8 rounded-full bg-[#F2F1ED] border border-[#E6E6E3] text-[#1D1D1B] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                    {initial}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-sm font-semibold text-[#1D1D1B]">{c.nickname}</span>
                      {c.createdAt && (
                        <span className="text-[11px] tabular-nums text-[#666660]">
                          {c.createdAt}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-[#1D1D1B] leading-relaxed whitespace-pre-line">
                      {c.content}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
