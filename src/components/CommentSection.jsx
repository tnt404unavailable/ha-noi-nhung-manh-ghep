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
          className="font-serif-editorial text-xl sm:text-2xl font-bold"
          style={{ color: 'var(--hp-ink)' }}
        >
          Ý kiến{' '}
          <span
            className="font-normal text-base tabular-nums ml-1"
            style={{ color: 'var(--hp-ink-muted)' }}
          >
            ({comments.length})
          </span>
        </h2>
        <p className="text-xs mt-1" style={{ color: 'var(--hp-ink-muted)' }}>
          Chia sẻ ký ức hoặc góc nhìn văn minh của bạn về nơi này
        </p>
      </div>

      {/* Clean Vietcombank-style Comment Form */}
      <form
        onSubmit={handleSubmit}
        className="border p-4 sm:p-5 space-y-3"
        style={{
          borderColor: 'var(--hp-border)',
          backgroundColor: 'var(--hp-surface-soft)',
        }}
      >
        {formError && (
          <p className="text-xs text-[#D23F3D] border border-[#D23F3D] px-3 py-2" style={{ backgroundColor: 'var(--hp-surface)' }}>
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
            className="w-full px-3.5 py-2.5 pb-7 border text-sm leading-relaxed focus:outline-none focus:border-[#F5C438]"
            style={{
              borderColor: 'var(--hp-border)',
              backgroundColor: 'var(--hp-surface)',
              color: 'var(--hp-ink)',
            }}
          />
          <span
            className="absolute bottom-2 right-3 text-[11px] tabular-nums"
            style={{ color: 'var(--hp-ink-muted)' }}
          >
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
            className="w-full sm:w-64 px-3.5 py-2 border text-sm focus:outline-none focus:border-[#F5C438]"
            style={{
              borderColor: 'var(--hp-border)',
              backgroundColor: 'var(--hp-surface)',
              color: 'var(--hp-ink)',
            }}
          />

          <button
            type="submit"
            disabled={submitting || cooldown > 0}
            className="px-5 py-2.5 bg-[#F5C438] hover:bg-[#FEF08A] disabled:opacity-55 text-[#140F04] text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
            {submitting
              ? 'Đang gửi...'
              : cooldown > 0
              ? `Đợi (${cooldown}s)`
              : 'Gửi ý kiến'}
          </button>
        </div>
      </form>

      {/* Sort Tabs: Mới nhất / Cũ nhất */}
      {comments.length > 0 && (
        <div
          role="tablist"
          aria-label="Sắp xếp ý kiến"
          className="flex items-center gap-6 border-b"
          style={{ borderColor: 'var(--hp-border)' }}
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
                className={`pb-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                  isActive ? 'border-[#F5C438]' : 'border-transparent'
                }`}
                style={{ color: isActive ? 'var(--hp-gold-deep)' : 'var(--hp-ink-muted)' }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Comment List */}
      {loading ? (
        <p className="text-xs" style={{ color: 'var(--hp-ink-muted)' }}>
          Đang tải ý kiến...
        </p>
      ) : loadError ? (
        <p className="text-xs text-[#D23F3D]">{loadError}</p>
      ) : sortedComments.length === 0 ? (
        <p className="text-sm py-3" style={{ color: 'var(--hp-ink-muted)' }}>
          Chưa có ý kiến nào. Hãy chia sẻ ký ức của bạn về nơi này.
        </p>
      ) : (
        <div className="divide-y" style={{ borderColor: 'var(--hp-border)' }}>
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
                  style={{ borderColor: 'var(--hp-border)' }}
                >
                  <div
                    className="w-9 h-9 rounded-full border text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5"
                    style={{
                      backgroundColor: 'var(--hp-gold-tint)',
                      borderColor: 'var(--hp-border)',
                      color: 'var(--hp-gold-deep)',
                    }}
                  >
                    {initial}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-sm font-bold" style={{ color: 'var(--hp-ink)' }}>
                        {c.nickname}
                      </span>
                      {c.createdAt && (
                        <span
                          className="text-[11px] tabular-nums"
                          style={{ color: 'var(--hp-ink-muted)' }}
                        >
                          {c.createdAt}
                        </span>
                      )}
                    </div>
                    <p
                      className="mt-1 text-sm sm:text-[15px] leading-relaxed whitespace-pre-line"
                      style={{ color: 'var(--hp-ink-secondary)' }}
                    >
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
