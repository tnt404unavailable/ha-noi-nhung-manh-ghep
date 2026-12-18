import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { fetchComments, submitComment } from '../services/cmsApi';
import { EDITORIAL_EASE } from '../lib/motion';

const NICKNAME_STORAGE_KEY = 'hn_reader_nickname_v1';

export default function CommentSection({ postId, onCountChange }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [sortOrder, setSortOrder] = useState('newest'); // 'newest' | 'oldest'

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
        const visible = list.filter((c) => c.status !== 'Đã ẩn');
        setComments(visible);
        if (onCountChange) onCountChange(visible.length);
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setLoadError(err.message || 'Không thể tải ý kiến.');
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [postId, onCountChange]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((c) => (c > 1 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const sortedComments = useMemo(() => {
    if (sortOrder === 'oldest') {
      return [...comments].reverse();
    }
    return comments;
  }, [comments, sortOrder]);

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
      setFormError('Nội dung ý kiến cần có từ 2 đến 600 ký tự.');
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
      setComments((prev) => {
        const next = [res.comment, ...prev];
        if (onCountChange) onCountChange(next.length);
        return next;
      });
      setContent('');
      setCooldown(15);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setFormError(err.message || 'Không thể gửi ý kiến lúc này.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="article-comments" aria-labelledby="comments-heading" className="pt-8 space-y-5">
      <div>
        <h2
          id="comments-heading"
          className="font-article-serif text-xl sm:text-2xl font-bold text-[#222222]"
        >
          Ý kiến{' '}
          <span className="font-sans font-normal text-base tabular-nums text-[#757575] ml-1">
            ({comments.length})
          </span>
        </h2>
        <p className="text-xs text-[#757575] mt-1">
          Chia sẻ ký ức hoặc góc nhìn văn minh của bạn về nơi này
        </p>
      </div>

      {/* VnExpress-style Comment Box */}
      <form
        onSubmit={handleSubmit}
        className="rounded-[2px] border border-[#E5E5E5] bg-[#F7F7F5] p-4 space-y-3"
      >
        {formError && (
          <p className="text-xs text-[#BD2333] bg-white border border-[#BD2333] rounded-[2px] px-3 py-2">
            {formError}
          </p>
        )}

        <div className="relative">
          <textarea
            id="comment-content"
            rows={3}
            maxLength={600}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Chia sẻ ý kiến của bạn..."
            className="w-full px-3.5 py-2.5 pb-7 rounded-[2px] border border-[#E5E5E5] bg-white text-sm text-[#222222] leading-relaxed focus:outline-none focus:border-[#222222]"
          />
          <span className="absolute bottom-2 right-3 text-[11px] tabular-nums text-[#757575]">
            {content.length}/600
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <input
            id="comment-nickname"
            type="text"
            maxLength={40}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="Nickname của bạn (2–40 ký tự)"
            className="w-full sm:w-64 px-3 py-2 rounded-[2px] border border-[#E5E5E5] bg-white text-sm text-[#222222] focus:outline-none focus:border-[#222222]"
          />

          <button
            type="submit"
            disabled={submitting || cooldown > 0}
            className="px-5 py-2 rounded-[2px] bg-[#BD2333] hover:bg-[#9E1C2A] disabled:opacity-55 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
            {submitting
              ? 'Đang gửi...'
              : cooldown > 0
              ? `Đợi (${cooldown}s)`
              : 'Gửi'}
          </button>
        </div>
      </form>

      {/* Sort Tabs: Mới nhất / Cũ nhất */}
      {comments.length > 0 && (
        <div
          role="tablist"
          aria-label="Sắp xếp ý kiến"
          className="flex items-center gap-6 border-b border-[#E5E5E5]"
        >
          {[
            { id: 'newest', label: 'Mới nhất' },
            { id: 'oldest', label: 'Cũ nhất' },
          ].map((tab) => {
            const isActive = sortOrder === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSortOrder(tab.id)}
                className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#BD2333] border-[#BD2333]'
                    : 'text-[#757575] border-transparent hover:text-[#222222]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Comment List */}
      {loading ? (
        <p className="text-xs text-[#757575]">Đang tải ý kiến...</p>
      ) : loadError ? (
        <p className="text-xs text-[#BD2333]">{loadError}</p>
      ) : sortedComments.length === 0 ? (
        <p className="text-sm text-[#757575] py-3">
          Chưa có ý kiến nào. Hãy chia sẻ ký ức của bạn về nơi này.
        </p>
      ) : (
        <div className="divide-y divide-[#E5E5E5]">
          <AnimatePresence initial={false}>
            {sortedComments.map((c) => {
              const initial = (c.nickname || 'Đ').trim().charAt(0).toUpperCase();
              return (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                  className="py-4 flex items-start gap-3"
                >
                  <div className="w-8 h-8 rounded-full bg-[#F2F1ED] border border-[#E5E5E5] text-[#222222] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {initial}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-sm font-bold text-[#222222]">{c.nickname}</span>
                      {c.createdAt && (
                        <span className="text-[11px] tabular-nums text-[#757575]">
                          {c.createdAt}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[15px] text-[#222222] leading-relaxed whitespace-pre-line">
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
