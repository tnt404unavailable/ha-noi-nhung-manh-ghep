import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  Table2,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { EDITORIAL_EASE } from '../lib/motion';
import { CONTRIBUTE_CATEGORIES } from '../data/places';
import {
  aiReviewPost,
  deleteAdminPost,
  fetchAdminData,
  getAdminExportCsvUrl,
  isCmsConfigured,
  mirrorAdminPostImage,
  moderateAdminComment,
  normalizeCmsPost,
  updateAdminPost,
} from '../services/cmsApi';
import { isR2MediaUrl, mirrorMediaUrlToR2 } from '../services/mediaUpload';
import { geocodeFirstHanoiMatch } from '../services/gogoduk';
import { usePublishedPosts } from '../hooks/usePublishedPosts';
import ArticleView from '../components/ArticleView';
import EditorialPostCard from '../components/EditorialPostCard';
import HanoiMap from '../components/HanoiMap';

const ADMIN_PIN_STORAGE_KEY = 'hn_admin_pin_v1';
const STATUS_FILTERS = ['Tất cả', 'Chờ duyệt', 'Đã xác minh', 'Đã lên web', 'Từ chối'];
const LOG_ACTION_FILTERS = [
  'Tất cả',
  'Tiếp nhận mới',
  'Lưu nháp',
  'Đăng bài',
  'Gỡ bài',
  'Xóa bài',
  'Ẩn bình luận',
  'Xóa bình luận',
];
const CATEGORIES = [...CONTRIBUTE_CATEGORIES, 'Ăn gì', 'Đi đâu', 'Chơi gì', 'Trốn phố', 'Góc Hà Nội'];

function toMinimalSheetEmbedUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return { embedUrl: '', openUrl: '' };
  if (trimmed.includes('pubhtml')) {
    return { embedUrl: trimmed, openUrl: trimmed };
  }
  const editIdx = trimmed.indexOf('/edit');
  if (editIdx !== -1) {
    const base = trimmed.slice(0, editIdx);
    const hashIdx = trimmed.indexOf('#');
    const hash = hashIdx !== -1 ? trimmed.slice(hashIdx) : '';
    return {
      embedUrl: `${base}/edit?rm=minimal${hash}`,
      openUrl: trimmed,
    };
  }
  return { embedUrl: trimmed, openUrl: trimmed };
}

function statusBadgeClass(status) {
  switch (status) {
    case 'Đã lên web':
      return 'bg-[#D23F3D] text-white border-[#D23F3D]';
    case 'Đã xác minh':
      return 'bg-[#1D1D1B] text-white border-[#1D1D1B]';
    case 'Từ chối':
      return 'bg-white text-[#666660] border-[#004b3F] line-through';
    default:
      return 'bg-[#F7F7F5] text-[#1D1D1B] border-[#004b3F]';
  }
}

function logActionBadgeClass(action) {
  if (action.includes('Xóa')) return 'bg-red-50 text-[#D23F3D] border-red-200';
  if (action.includes('Đăng')) return 'bg-[#D23F3D] text-white border-[#D23F3D]';
  if (action.includes('Gỡ') || action.includes('Ẩn'))
    return 'bg-[#F7F7F5] text-[#666660] border-[#004b3F]';
  if (action.includes('Lưu')) return 'bg-[#1D1D1B] text-white border-[#1D1D1B]';
  return 'bg-[#F7F7F5] text-[#1D1D1B] border-[#004b3F]';
}

export default function AdminPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [pinInput, setPinInput] = useState('');
  const [adminKey, setAdminKey] = useState(() => {
    try {
      return sessionStorage.getItem(ADMIN_PIN_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [authError, setAuthError] = useState('');
  const [syncError, setSyncError] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState('');
  const [loadingList, setLoadingList] = useState(false);
  const { refresh: refreshPublishedPosts } = usePublishedPosts();

  // Admin datasets
  const [submissions, setSubmissions] = useState([]);
  const [comments, setComments] = useState([]);
  const [logs, setLogs] = useState([]);

  // 4-tab view ('cms' | 'logs' | 'comments' | 'sheet')
  const [activeTab, setActiveTab] = useState('cms');
  const [statusFilter, setStatusFilter] = useState('Tất cả');
  const [logActionFilter, setLogActionFilter] = useState('Tất cả');
  const [logSearch, setLogSearch] = useState('');
  const [sheetReloadKey, setSheetReloadKey] = useState(1);

  // Split View Editor state
  const [draft, setDraft] = useState(null);
  const [previewTab, setPreviewTab] = useState('article');
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [aiReviewing, setAiReviewing] = useState(false);
  const [mirroringR2, setMirroringR2] = useState(false);

  // Delete Post Modal
  const [deleteTarget, setDeleteTarget] = useState(null); // { id, title }
  const [deleteReason, setDeleteReason] = useState('');
  const [deletingPost, setDeletingPost] = useState(false);

  // Comment Moderation state
  const [moderatingId, setModeratingId] = useState('');
  const [deleteCommentTarget, setDeleteCommentTarget] = useState(null);

  const abortRef = useRef(null);

  const loadAdminData = useCallback(
    async (keyToUse, autoOpenId = true) => {
      if (!keyToUse) return;
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoadingList(true);
      setAuthError('');
      setSyncError('');
      try {
        const data = await fetchAdminData(keyToUse, { signal: controller.signal });
        setSubmissions(data.items);
        setComments(data.comments);
        setLogs(data.logs);
        setAdminKey(keyToUse);
        setLastSyncedAt(new Date().toLocaleTimeString('vi-VN'));
        try {
          sessionStorage.setItem(ADMIN_PIN_STORAGE_KEY, keyToUse);
        } catch {
          // Ignore storage error
        }

        if (autoOpenId) {
          const targetId = searchParams.get('id');
          if (targetId) {
            const found = data.items.find(
              (item) => item.id.toLowerCase() === targetId.toLowerCase()
            );
            if (found) {
              setDraft({ ...found });
            }
          }
        }
      } catch (err) {
        if (err?.name === 'AbortError') return;
        const msg = err.message || 'Không thể xác thực mã PIN.';
        if (submissions.length > 0) {
          setSyncError(msg);
        } else {
          setAuthError(msg);
          setAdminKey('');
          try {
            sessionStorage.removeItem(ADMIN_PIN_STORAGE_KEY);
          } catch {
            // Ignore
          }
        }
      } finally {
        setLoadingList(false);
      }
    },
    [searchParams, submissions.length]
  );

  useEffect(() => {
    if (adminKey) {
      loadAdminData(adminKey, true);
    }
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  // Auto-sync when admin returns to the browser tab
  useEffect(() => {
    if (!adminKey) return;
    const handleSyncOnFocus = () => {
      if (document.visibilityState === 'hidden' || loadingList || saving) return;
      loadAdminData(adminKey, false);
      refreshPublishedPosts();
    };
    window.addEventListener('focus', handleSyncOnFocus);
    document.addEventListener('visibilitychange', handleSyncOnFocus);
    return () => {
      window.removeEventListener('focus', handleSyncOnFocus);
      document.removeEventListener('visibilitychange', handleSyncOnFocus);
    };
  }, [adminKey, loadingList, saving, loadAdminData, refreshPublishedPosts]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (!pinInput.trim()) {
      setAuthError('Vui lòng nhập mã PIN quản trị.');
      return;
    }
    loadAdminData(pinInput.trim(), true);
  };

  const handleLogout = () => {
    setAdminKey('');
    setPinInput('');
    setSubmissions([]);
    setComments([]);
    setLogs([]);
    setDraft(null);
    setSaveFeedback(null);
    try {
      sessionStorage.removeItem(ADMIN_PIN_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleOpenEditor = (item) => {
    setDraft({ ...item });
    setSaveFeedback(null);
    setGeoError('');
    setSearchParams({ id: item.id });
  };

  const handleBackToList = () => {
    setDraft(null);
    setSaveFeedback(null);
    setGeoError('');
    setSearchParams({});
  };

  const handleMirrorToR2 = async () => {
    if (!draft?.mediaUrl || mirroringR2) return;
    setMirroringR2(true);
    setSaveFeedback(null);
    try {
      let r2Url = '';
      try {
        // Thử qua Worker endpoint trước (nhanh, trực tiếp)
        const wRes = await mirrorMediaUrlToR2(draft.mediaUrl);
        if (wRes?.ok && wRes?.url) r2Url = wRes.url;
      } catch {
        // Fallback qua Apps Script (hỗ trợ link Google Drive riêng tư bằng DriveApp)
      }
      if (!r2Url) {
        const sRes = await mirrorAdminPostImage(adminKey, {
          id: draft.id,
          mediaUrl: draft.mediaUrl,
        });
        if (sRes?.ok && sRes?.url) r2Url = sRes.url;
      }
      if (!r2Url) {
        throw new Error('Không thể đẩy ảnh này lên R2. Kiểm tra lại quyền xem của link Google Drive.');
      }
      setDraft((prev) => (prev ? { ...prev, mediaUrl: r2Url } : prev));
      await loadAdminData(adminKey, false);
      setSheetReloadKey((k) => k + 1);
      setSaveFeedback({
        type: 'success',
        text: `Đã đồng bộ ảnh bài ${draft.id} lên Cloudflare R2.`,
      });
    } catch (err) {
      setSaveFeedback({ type: 'error', text: err.message || 'Đẩy ảnh lên R2 thất bại.' });
    } finally {
      setMirroringR2(false);
    }
  };

  const handleAiReview = async () => {
    if (!draft?.id || aiReviewing) return;
    setAiReviewing(true);
    setSaveFeedback(null);
    try {
      const res = await aiReviewPost(adminKey, draft.id);
      if (res?.item) {
        setDraft(normalizeCmsPost(res.item));
      }
      await loadAdminData(adminKey, false);
      setSheetReloadKey((k) => k + 1);
      const sc = res?.review?.score;
      const rs = res?.review?.reason;
      setSaveFeedback({
        type: 'success',
        text: `AI đã chấm bài ${draft.id}${sc !== undefined ? `: ${sc}/100` : ''}${rs ? ` — ${rs}` : ''}.`,
      });
    } catch (err) {
      setSaveFeedback({ type: 'error', text: err.message || 'AI duyệt bài thất bại.' });
    } finally {
      setAiReviewing(false);
    }
  };

  const handleReGeocode = async () => {
    if (!draft) return;
    setGeoError('');
    setGeoLoading(true);
    try {
      const resolved = await geocodeFirstHanoiMatch(draft.address || draft.placeName);
      setDraft((prev) => ({
        ...prev,
        address: resolved.address || prev.address,
        lat: resolved.lat,
        lng: resolved.lon,
      }));
    } catch (err) {
      setGeoError(err.message || 'Không thể định vị lại địa chỉ.');
    } finally {
      setGeoLoading(false);
    }
  };

  const handleSaveStatus = async (nextStatus) => {
    if (!draft || saving) return;
    setSaving(true);
    setSaveFeedback(null);

    const payload = {
      id: draft.id,
      headline: draft.headline.trim() || draft.placeName.trim(),
      sapo: draft.sapo.trim(),
      placeName: draft.placeName.trim(),
      address: draft.address.trim(),
      category: draft.category,
      lat: draft.lat ?? '',
      lng: draft.lng ?? '',
      story: draft.story.trim(),
      mediaUrl: draft.mediaUrl.trim(),
      author: draft.author.trim(),
      editorNote: draft.editorNote.trim(),
      status: nextStatus,
    };

    try {
      await updateAdminPost(adminKey, payload);
      const updated = { ...draft, ...payload };
      setDraft(updated);
      setSubmissions((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
      setSheetReloadKey((k) => k + 1);
      setSaveFeedback({
        type: 'success',
        message:
          nextStatus === 'Đã lên web'
            ? `Đã xuất bản điểm ghim ${updated.id} lên website.`
            : `Đã cập nhật trạng thái "${nextStatus}" cho ${updated.id}.`,
        postId: nextStatus === 'Đã lên web' ? updated.id : null,
      });
      // Immediately sync both Admin data & Public PostsContext
      await Promise.all([loadAdminData(adminKey, false), refreshPublishedPosts()]);
    } catch (err) {
      setSaveFeedback({
        type: 'error',
        message: err.message || 'Không thể cập nhật bài viết.',
      });
    } finally {
      setSaving(false);
    }
  };

  const confirmDeletePost = async () => {
    if (!deleteTarget || deletingPost) return;
    setDeletingPost(true);
    try {
      await deleteAdminPost(adminKey, {
        id: deleteTarget.id,
        reason: deleteReason.trim(),
      });
      setSubmissions((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      if (draft?.id === deleteTarget.id) {
        setDraft(null);
        setSearchParams({});
      }
      setSheetReloadKey((k) => k + 1);
      setDeleteTarget(null);
      setDeleteReason('');
      await Promise.all([loadAdminData(adminKey, false), refreshPublishedPosts()]);
    } catch (err) {
      setSaveFeedback({
        type: 'error',
        message: err.message || 'Không thể xóa bài viết.',
      });
    } finally {
      setDeletingPost(false);
    }
  };

  const handleToggleComment = async (comment) => {
    if (moderatingId) return;
    setModeratingId(comment.id);
    try {
      await moderateAdminComment(adminKey, { commentId: comment.id, mode: 'toggle' });
      const nextStatus = comment.status === 'Đã ẩn' ? 'Hiển thị' : 'Đã ẩn';
      setComments((prev) =>
        prev.map((c) => (c.id === comment.id ? { ...c, status: nextStatus } : c))
      );
      setSheetReloadKey((k) => k + 1);
      loadAdminData(adminKey, false);
    } catch (err) {
      setSaveFeedback({ type: 'error', message: err.message });
    } finally {
      setModeratingId('');
    }
  };

  const confirmDeleteComment = async () => {
    if (!deleteCommentTarget || moderatingId) return;
    setModeratingId(deleteCommentTarget.id);
    try {
      await moderateAdminComment(adminKey, {
        commentId: deleteCommentTarget.id,
        mode: 'delete',
      });
      setComments((prev) => prev.filter((c) => c.id !== deleteCommentTarget.id));
      setDeleteCommentTarget(null);
      setSheetReloadKey((k) => k + 1);
      loadAdminData(adminKey, false);
    } catch (err) {
      setSaveFeedback({ type: 'error', message: err.message });
    } finally {
      setModeratingId('');
    }
  };

  const filteredSubmissions =
    statusFilter === 'Tất cả'
      ? submissions
      : submissions.filter((s) => s.status === statusFilter);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return logs.filter((log) => {
      const matchAction =
        logActionFilter === 'Tất cả' || log.action.toLowerCase() === logActionFilter.toLowerCase();
      const matchSearch =
        !q ||
        log.targetId.toLowerCase().includes(q) ||
        log.summary.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q) ||
        log.actor.toLowerCase().includes(q);
      return matchAction && matchSearch;
    });
  }, [logs, logActionFilter, logSearch]);

  // Unauthenticated PIN Screen
  if (!adminKey) {
    return (
      <div className="bg-white min-h-[70vh] flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md border border-[#004b3F] rounded-md bg-white p-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#D23F3D] mb-2">
            <Lock className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Khu vực biên tập</span>
          </div>
          <h1 className="font-serif-editorial text-2xl font-semibold text-[#1D1D1B]">
            Quản trị Hanoi Pins
          </h1>
          <p className="text-sm text-[#666660] mt-2 leading-relaxed">
            Nhập mã PIN quản trị để tải danh sách đóng góp từ Google Sheet, biên tập nội dung,
            kiểm duyệt bình luận và theo dõi nhật ký.
          </p>

          {!isCmsConfigured() && (
            <div className="mt-4 p-3 rounded bg-[#F7F7F5] border border-[#D23F3D] text-xs text-[#D23F3D]">
              Chưa cấu hình <code className="font-mono">VITE_SHEETS_WEBHOOK_URL</code> trong tệp{' '}
              <code className="font-mono">.env</code>.
            </div>
          )}

          {authError && (
            <div className="mt-4 p-3 rounded bg-[#F7F7F5] border border-[#D23F3D] text-xs text-[#D23F3D]">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-pin"
                className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-[#1D1D1B]"
              >
                Mã PIN quản trị
              </label>
              <input
                id="admin-pin"
                type="password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Nhập mã PIN..."
                className="w-full px-3.5 py-2.5 rounded border border-[#004b3F] bg-[#F7F7F5] focus:bg-white focus:border-[#1D1D1B] focus:outline-none text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loadingList}
              className="w-full px-5 py-2.5 rounded bg-[#1D1D1B] hover:bg-[#D23F3D] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {loadingList ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              {loadingList ? 'Đang xác thực...' : 'Mở trang quản trị'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white text-[#1D1D1B] min-h-[80vh]">
      {/* Top Admin Bar */}
      <div className="border-b border-[#004b3F] bg-[#F7F7F5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {draft && activeTab === 'cms' && (
              <button
                type="button"
                onClick={handleBackToList}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D1D1B] hover:text-[#D23F3D] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" strokeWidth={1.5} /> Danh sách
              </button>
            )}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D23F3D]">
                Tòa soạn thử nghiệm | Cloudflare D1 + R2 CMS
              </p>
              <h1 className="font-serif-editorial text-xl font-semibold">
                {draft && activeTab === 'cms'
                  ? `Biên tập điểm ghim ${draft.id}`
                  : 'Quản trị nội dung & cộng đồng'}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[11px] font-medium px-2.5 py-1 rounded border border-[#004b3F] bg-white text-[#1D1D1B]">
              Đã nối D1 | {submissions.length} bài
              {lastSyncedAt ? ` | ${lastSyncedAt}` : ''}
            </span>
            <a
              href={getAdminExportCsvUrl(adminKey)}
              className="px-3.5 py-1.5 rounded border border-[#004b3F] bg-white hover:border-[#1D1D1B] text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
              Xuất CSV
            </a>
            {activeTab !== 'sheet' && (
              <button
                type="button"
                onClick={() => {
                  loadAdminData(adminKey, false);
                  refreshPublishedPosts();
                }}
                disabled={loadingList}
                className="px-3.5 py-1.5 rounded border border-[#004b3F] bg-white hover:border-[#1D1D1B] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`}
                  strokeWidth={1.5}
                />
                Đồng bộ ngay
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="px-3.5 py-1.5 rounded border border-[#004b3F] bg-white hover:border-[#D23F3D] hover:text-[#D23F3D] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} /> Đăng xuất
            </button>
          </div>
        </div>

        {syncError && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-3">
            <div className="p-3 rounded border border-[#D23F3D] bg-white text-xs text-[#D23F3D]">
              {syncError}
            </div>
          </div>
        )}

        {/* 4-Tab View Switcher with Framer Motion layoutId */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-6 overflow-x-auto border-t border-[#004b3F]">
          {[
            { id: 'cms', label: 'Bảng duyệt & Giả lập UI' },
            { id: 'logs', label: `Nhật ký bài (Log) (${logs.length})` },
            { id: 'comments', label: `Bình luận độc giả (${comments.length})` },
            { id: 'sheet', label: 'Trang tính Google Sheets' },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`relative py-3 text-xs font-semibold uppercase tracking-wider whitespace-nowrap transition-colors cursor-pointer ${
                  isActive ? 'text-[#D23F3D]' : 'text-[#666660] hover:text-[#1D1D1B]'
                }`}
              >
                {tab.label}
                {isActive && (
                  <motion.span
                    layoutId="admin-view-tab"
                    transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#D23F3D]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 4: Embedded Google Sheets */}
      {activeTab === 'sheet' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-3">
          {(() => {
            const { embedUrl, openUrl } = toMinimalSheetEmbedUrl(
              import.meta.env.VITE_GOOGLE_SHEET_URL
            );
            if (!embedUrl) {
              return (
                <div className="p-8 rounded-md border border-[#004b3F] bg-[#F7F7F5] text-center text-sm text-[#666660]">
                  Chưa cấu hình <code className="font-mono text-[#D23F3D]">VITE_GOOGLE_SHEET_URL</code> trong tệp <code className="font-mono">.env</code>.
                </div>
              );
            }
            return (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#004b3F] bg-[#F7F7F5] px-4 py-2.5">
                  <p className="text-xs text-[#666660]">
                    Lưu ý: Quản trị viên cần đăng nhập tài khoản Google có quyền truy cập file nếu
                    khung hiển thị trắng hoặc yêu cầu đăng nhập.
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSheetReloadKey((k) => k + 1)}
                      className="px-3 py-1.5 rounded border border-[#004b3F] bg-white hover:border-[#1D1D1B] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
                      Tải lại khung Sheet
                    </button>
                    <a
                      href={openUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded border border-[#1D1D1B] bg-[#1D1D1B] hover:bg-[#D23F3D] hover:border-[#D23F3D] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Table2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                      Mở trên Google Sheets
                    </a>
                  </div>
                </div>

                <iframe
                  key={sheetReloadKey}
                  src={embedUrl}
                  title="Bảng tính Google Sheets Hanoi Pins"
                  className="w-full h-[calc(100vh-180px)] min-h-[520px] rounded-md border border-[#004b3F] bg-white"
                />
              </>
            );
          })()}
        </section>
      )}

      {/* TAB 2: Admin Logs */}
      {activeTab === 'logs' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-1.5">
              {LOG_ACTION_FILTERS.map((act) => {
                const isActive = act === logActionFilter;
                return (
                  <button
                    key={act}
                    type="button"
                    onClick={() => setLogActionFilter(act)}
                    className={`px-3 py-1.5 rounded text-xs font-medium border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#1D1D1B] text-white border-[#1D1D1B]'
                        : 'bg-white text-[#666660] border-[#004b3F] hover:border-[#1D1D1B] hover:text-[#1D1D1B]'
                    }`}
                  >
                    {act}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-72">
              <Search
                strokeWidth={1.5}
                className="w-3.5 h-3.5 text-[#666660] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Tìm theo mã bài (MG-...) hoặc từ khóa"
                className="w-full pl-9 pr-3 py-1.5 rounded border border-[#004b3F] bg-[#F7F7F5] focus:bg-white focus:border-[#1D1D1B] focus:outline-none text-xs"
              />
            </div>
          </div>

          {filteredLogs.length === 0 ? (
            <div className="py-16 text-center border border-[#004b3F] rounded bg-[#F7F7F5] text-sm text-[#666660]">
              Chưa có nhật ký nào phù hợp.
            </div>
          ) : (
            <div className="border border-[#004b3F] rounded overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F7F7F5] border-b border-[#004b3F] text-[11px] font-semibold uppercase tracking-wider text-[#666660]">
                    <th className="py-3 px-4">Thời gian</th>
                    <th className="py-3 px-4">Người thực hiện</th>
                    <th className="py-3 px-4">Hành động</th>
                    <th className="py-3 px-4">Mã đối tượng</th>
                    <th className="py-3 px-4">Tiêu đề tóm tắt &amp; Chi tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#004b3F]">
                  {filteredLogs.map((log, idx) => (
                    <tr key={log.id || idx} className="hover:bg-[#F7F7F5]/60">
                      <td className="py-3 px-4 text-xs tabular-nums text-[#666660] whitespace-nowrap">
                        {log.timestamp}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-[#1D1D1B] whitespace-nowrap">
                        {log.actor}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded border text-[11px] font-semibold ${logActionBadgeClass(
                            log.action
                          )}`}
                        >
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#D23F3D] whitespace-nowrap">
                        {log.targetId}
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-sm font-medium text-[#1D1D1B]">{log.summary}</p>
                        {log.details && (
                          <p className="text-xs text-[#666660] mt-0.5">{log.details}</p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: Reader Comments Moderation */}
      {activeTab === 'comments' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-editorial text-xl font-semibold">
              Kiểm duyệt bình luận độc giả ({comments.length})
            </h2>
          </div>

          {comments.length === 0 ? (
            <div className="py-16 text-center border border-[#004b3F] rounded bg-[#F7F7F5] text-sm text-[#666660]">
              Chưa có bình luận nào trong Google Sheet.
            </div>
          ) : (
            <div className="border border-[#004b3F] rounded overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F7F7F5] border-b border-[#004b3F] text-[11px] font-semibold uppercase tracking-wider text-[#666660]">
                    <th className="py-3 px-4">Mã bài</th>
                    <th className="py-3 px-4">Nickname</th>
                    <th className="py-3 px-4">Nội dung bình luận</th>
                    <th className="py-3 px-4">Thời gian</th>
                    <th className="py-3 px-4">Trạng thái</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#004b3F]">
                  {comments.map((c) => {
                    const isHidden = c.status === 'Đã ẩn';
                    const isBusy = moderatingId === c.id;
                    return (
                      <tr key={c.id} className="hover:bg-[#F7F7F5]/60">
                        <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#D23F3D] whitespace-nowrap">
                          {c.postId}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-[#1D1D1B] whitespace-nowrap">
                          {c.nickname}
                        </td>
                        <td className="py-3.5 px-4 text-sm text-[#1D1D1B] max-w-md">
                          {c.content}
                        </td>
                        <td className="py-3.5 px-4 text-xs tabular-nums text-[#666660] whitespace-nowrap">
                          {c.createdAt}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded border text-[11px] font-semibold ${
                              isHidden
                                ? 'bg-[#F7F7F5] text-[#666660] border-[#004b3F]'
                                : 'bg-[#1D1D1B] text-white border-[#1D1D1B]'
                            }`}
                          >
                            {c.status || 'Hiển thị'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleComment(c)}
                              className="px-2.5 py-1 rounded border border-[#004b3F] bg-white hover:border-[#1D1D1B] text-xs font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              {isHidden ? (
                                <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5" strokeWidth={1.5} />
                              )}
                              {isHidden ? 'Hiện' : 'Ẩn'}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setDeleteCommentTarget(c)}
                              className="px-2.5 py-1 rounded border border-[#004b3F] bg-white hover:border-[#D23F3D] hover:text-[#D23F3D] text-xs font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 1: CMS List View or Split View */}
      {activeTab === 'cms' && !draft && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div role="tablist" aria-label="Lọc theo trạng thái" className="flex flex-wrap gap-2">
              {STATUS_FILTERS.map((st) => {
                const isActive = st === statusFilter;
                return (
                  <button
                    key={st}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3.5 py-1.5 rounded text-xs font-medium border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#1D1D1B] text-white border-[#1D1D1B]'
                        : 'bg-white text-[#666660] border-[#004b3F] hover:border-[#1D1D1B] hover:text-[#1D1D1B]'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
            <span className="text-xs text-[#666660]">
              Hiển thị {filteredSubmissions.length} / {submissions.length} điểm ghim
            </span>
          </div>

          {loadingList && submissions.length === 0 ? (
            <div className="py-16 text-center text-sm text-[#666660]">
              Đang tải dữ liệu từ Google Sheet...
            </div>
          ) : filteredSubmissions.length === 0 ? (
            <div className="py-16 text-center border border-[#004b3F] rounded bg-[#F7F7F5] text-sm text-[#666660]">
              Không có điểm ghim nào ở trạng thái "{statusFilter}".
            </div>
          ) : (
            <div className="border border-[#004b3F] rounded overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F7F7F5] border-b border-[#004b3F] text-[11px] font-semibold uppercase tracking-wider text-[#666660]">
                    <th className="py-3 px-4">Mã</th>
                    <th className="py-3 px-4">Tên địa điểm</th>
                    <th className="py-3 px-4">Phân loại</th>
                    <th className="py-3 px-4">Tọa độ</th>
                    <th className="py-3 px-4">Bút danh</th>
                    <th className="py-3 px-4">Trạng thái</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#004b3F]">
                  {filteredSubmissions.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => handleOpenEditor(item)}
                      className="hover:bg-[#F7F7F5] cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#D23F3D] whitespace-nowrap">
                        {item.id}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-start gap-3">
                          {item.mediaUrl ? (
                            <img
                              src={item.mediaUrl}
                              alt=""
                              loading="lazy"
                              className="w-14 h-10 object-cover rounded border border-[#E6E6E3] bg-[#F7F7F5] shrink-0"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          ) : (
                            <div className="w-14 h-10 rounded border border-dashed border-[#E6E6E3] bg-[#F7F7F5] shrink-0 flex items-center justify-center text-[9px] text-[#666660]">
                              No img
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-[#1D1D1B]">
                              {item.headline || item.placeName}
                            </p>
                            <p className="text-xs text-[#666660] truncate max-w-md">{item.address}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              {item.mediaUrl && (
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                                    isR2MediaUrl(item.mediaUrl)
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : 'bg-amber-50 text-amber-800 border-amber-200'
                                  }`}
                                >
                                  {isR2MediaUrl(item.mediaUrl) ? 'R2' : 'Link ngoài'}
                                </span>
                              )}
                              {item.editorNote && item.editorNote.includes('[AI-REVIEWED]') && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold border bg-[#F7F7F5] text-[#1D1D1B] border-[#E6E6E3]">
                                  AI đã chấm
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#1D1D1B] whitespace-nowrap">
                        {item.category}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-[#666660] whitespace-nowrap">
                        {typeof item.lat === 'number' && typeof item.lng === 'number'
                          ? `${item.lat.toFixed(4)}, ${item.lng.toFixed(4)}`
                          : 'Chưa định vị'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#666660] whitespace-nowrap">
                        {item.author}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded border text-[11px] font-semibold ${statusBadgeClass(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget({
                              id: item.id,
                              title: item.headline || item.placeName,
                            });
                          }}
                          className="px-2.5 py-1 rounded border border-[#004b3F] bg-white hover:border-[#D23F3D] hover:text-[#D23F3D] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                          title="Xóa bài"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                          Xóa bài
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === 'cms' && draft && (
        /* Split View (45% Left Editor / 55% Right Live UI Preview) */
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
          <div className="sticky top-16 z-30 bg-white border border-[#004b3F] rounded px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <span className="font-mono font-semibold text-[#D23F3D]">{draft.id}</span>
              <span
                className={`px-2.5 py-0.5 rounded border text-[11px] font-semibold ${statusBadgeClass(
                  draft.status
                )}`}
              >
                {draft.status}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  setDeleteTarget({
                    id: draft.id,
                    title: draft.headline || draft.placeName,
                  })
                }
                className="px-3.5 py-2 rounded border border-[#004b3F] bg-white hover:border-[#D23F3D] text-[#D23F3D] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} /> Xóa bài
              </button>
              <button
                type="button"
                disabled={saving || aiReviewing}
                onClick={handleAiReview}
                className="px-3.5 py-2 rounded border border-[#004b3F] bg-[#F7F7F5] hover:bg-[#004b3F] hover:text-white text-[#004b3F] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                {aiReviewing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" strokeWidth={1.5} />
                )}
                {aiReviewing ? 'AI đang duyệt...' : 'AI chấm bài'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveStatus('Đã xác minh')}
                className="px-4 py-2 rounded border border-[#1D1D1B] bg-white hover:bg-[#F7F7F5] text-[#1D1D1B] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                Lưu nháp / Xác minh
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveStatus('Từ chối')}
                className="px-4 py-2 rounded border border-[#004b3F] bg-white hover:border-[#D23F3D] hover:text-[#D23F3D] text-[#666660] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                Gỡ bài / Từ chối
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveStatus('Đã lên web')}
                className="px-5 py-2 rounded bg-[#D23F3D] hover:bg-[#B53230] text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                Đăng bài lên web
              </button>
            </div>
          </div>

          {saveFeedback && (
            <div
              className={`p-4 rounded border flex flex-wrap items-center justify-between gap-3 text-sm ${
                saveFeedback.type === 'success'
                  ? 'bg-[#F7F7F5] border-[#1D1D1B] text-[#1D1D1B]'
                  : 'bg-[#F7F7F5] border-[#D23F3D] text-[#D23F3D]'
              }`}
            >
              <div className="flex items-center gap-2">
                {saveFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#1D1D1B]" strokeWidth={1.5} />
                ) : null}
                <span>{saveFeedback.message}</span>
              </div>
              {saveFeedback.postId && (
                <Link
                  to={`/cau-chuyen/${encodeURIComponent(saveFeedback.postId)}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#D23F3D] hover:underline"
                >
                  Xem bài vừa đăng <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                </Link>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 45%: Editorial Form */}
            <div className="lg:col-span-5 rounded border border-[#004b3F] bg-[#F7F7F5] p-5 space-y-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#666660]">
                Thông tin biên tập
              </h2>

              <div>
                <label className="block text-xs font-semibold mb-1">Tiêu đề bài đăng (Headline)</label>
                <input
                  type="text"
                  value={draft.headline}
                  onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
                  placeholder="Tiêu đề biên tập..."
                  className="w-full px-3 py-2 rounded border border-[#004b3F] bg-white text-sm focus:outline-none focus:border-[#1D1D1B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Sapo ngắn</label>
                <textarea
                  rows={2}
                  value={draft.sapo}
                  onChange={(e) => setDraft({ ...draft, sapo: e.target.value })}
                  placeholder="Đoạn mở đầu tóm tắt 1-2 câu..."
                  className="w-full px-3 py-2 rounded border border-[#004b3F] bg-white text-sm focus:outline-none focus:border-[#1D1D1B]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Tên địa điểm</label>
                  <input
                    type="text"
                    value={draft.placeName}
                    onChange={(e) => setDraft({ ...draft, placeName: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-[#004b3F] bg-white text-sm focus:outline-none focus:border-[#1D1D1B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Phân loại</label>
                  <select
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-[#004b3F] bg-white text-sm focus:outline-none focus:border-[#1D1D1B]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Địa chỉ</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={draft.address}
                    onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                    className="flex-1 px-3 py-2 rounded border border-[#004b3F] bg-white text-sm focus:outline-none focus:border-[#1D1D1B]"
                  />
                  <button
                    type="button"
                    onClick={handleReGeocode}
                    disabled={geoLoading}
                    className="px-3 py-2 rounded border border-[#1D1D1B] bg-white hover:bg-[#1D1D1B] hover:text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                  >
                    {geoLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <MapPin className="w-3.5 h-3.5" strokeWidth={1.5} />
                    )}
                    Định vị lại
                  </button>
                </div>
                {geoError && <p className="text-xs text-[#D23F3D] mt-1">{geoError}</p>}
                {typeof draft.lat === 'number' && typeof draft.lng === 'number' && (
                  <div className="mt-2 space-y-2">
                    <p className="text-[11px] font-mono text-[#666660]">
                      Tọa độ: {draft.lat.toFixed(5)}, {draft.lng.toFixed(5)} (kéo ghim hoặc bấm bản đồ để chỉnh)
                    </p>
                    <HanoiMap
                      places={[]}
                      searchPin={{
                        lat: draft.lat,
                        lon: draft.lng,
                        name: draft.placeName,
                        address: draft.address,
                      }}
                      mode="preview"
                      draggablePin={true}
                      onPinMove={({ lat, lng }) =>
                        setDraft((prev) => (prev ? { ...prev, lat, lng } : prev))
                      }
                      heightClass="h-[170px]"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block text-xs font-semibold">Link ảnh / video</label>
                    {draft.mediaUrl && (
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                          isR2MediaUrl(draft.mediaUrl)
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {isR2MediaUrl(draft.mediaUrl) ? 'Đã lưu R2' : 'Link ngoài / Drive'}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={draft.mediaUrl}
                      onChange={(e) => setDraft({ ...draft, mediaUrl: e.target.value })}
                      placeholder="https://... hoặc link Google Drive..."
                      className="flex-1 min-w-0 px-3 py-2 rounded border border-[#004b3F] bg-white text-sm focus:outline-none focus:border-[#1D1D1B]"
                    />
                    {draft.mediaUrl && !isR2MediaUrl(draft.mediaUrl) && (
                      <button
                        type="button"
                        onClick={handleMirrorToR2}
                        disabled={mirroringR2}
                        title="Đẩy ảnh từ URL/Google Drive lên Cloudflare R2"
                        className="px-2.5 py-2 rounded border border-[#1D1D1B] bg-white hover:bg-[#1D1D1B] hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-60 transition-colors"
                      >
                        {mirroringR2 ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <UploadCloud className="w-3.5 h-3.5" strokeWidth={1.5} />
                        )}
                        Đẩy R2
                      </button>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Bút danh</label>
                  <input
                    type="text"
                    value={draft.author}
                    onChange={(e) => setDraft({ ...draft, author: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-[#004b3F] bg-white text-sm focus:outline-none focus:border-[#1D1D1B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Câu chuyện chi tiết</label>
                <textarea
                  rows={6}
                  value={draft.story}
                  onChange={(e) => setDraft({ ...draft, story: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-[#004b3F] bg-white text-sm leading-relaxed focus:outline-none focus:border-[#1D1D1B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Ghi chú biên tập (nội bộ)</label>
                <input
                  type="text"
                  value={draft.editorNote}
                  onChange={(e) => setDraft({ ...draft, editorNote: e.target.value })}
                  placeholder="Ghi chú kiểm chứng, nguồn ảnh..."
                  className="w-full px-3 py-2 rounded border border-[#004b3F] bg-white text-sm focus:outline-none focus:border-[#1D1D1B]"
                />
              </div>
            </div>

            {/* Right 55%: Live UI Preview */}
            <div className="lg:col-span-7 rounded border border-[#004b3F] bg-white overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[#004b3F] bg-[#F7F7F5] flex items-center justify-between gap-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#666660]">
                  Giả lập giao diện thật
                </span>
                <div role="tablist" className="flex items-center gap-1.5">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={previewTab === 'article'}
                    onClick={() => setPreviewTab('article')}
                    className={`px-3 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                      previewTab === 'article'
                        ? 'bg-[#1D1D1B] text-white'
                        : 'bg-white text-[#666660] border border-[#004b3F]'
                    }`}
                  >
                    Xem trước Trang bài viết
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={previewTab === 'card'}
                    onClick={() => setPreviewTab('card')}
                    className={`px-3 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                      previewTab === 'card'
                        ? 'bg-[#1D1D1B] text-white'
                        : 'bg-white text-[#666660] border border-[#004b3F]'
                    }`}
                  >
                    Xem trước Thẻ bài
                  </button>
                </div>
              </div>

              {previewTab === 'article' ? (
                <ArticleView post={draft} previewMode={true} />
              ) : (
                <div className="p-8 bg-[#F7F7F5]/50">
                  <EditorialPostCard post={draft} isPreview={true} />
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Modal: Confirm Delete Post */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          onClick={() => !deletingPost && setDeleteTarget(null)}
        >
          <div
            className="max-w-md w-full rounded bg-white border border-[#004b3F] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D23F3D]">
                  Xác nhận xóa bài viết
                </p>
                <h3 className="font-serif-editorial text-xl font-semibold mt-1">
                  {deleteTarget.id} | {deleteTarget.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => !deletingPost && setDeleteTarget(null)}
                className="p-1 rounded border border-[#004b3F] text-[#666660] hover:text-[#1D1D1B] cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <p className="text-xs text-[#666660] leading-relaxed">
              Hành động này sẽ xóa vĩnh viễn bài viết khỏi Google Sheet và ghi lại vào sheet Nhật
              ký Admin.
            </p>

            <div>
              <label className="block text-xs font-semibold mb-1">Lý do xóa (tùy chọn)</label>
              <input
                type="text"
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                placeholder="Ví dụ: Trùng lặp, thông tin không chính xác..."
                className="w-full px-3 py-2 rounded border border-[#004b3F] bg-[#F7F7F5] focus:bg-white focus:border-[#1D1D1B] focus:outline-none text-sm"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deletingPost}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded border border-[#004b3F] bg-white text-xs font-medium text-[#1D1D1B] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deletingPost}
                onClick={confirmDeletePost}
                className="px-4 py-2 rounded bg-[#D23F3D] hover:bg-[#B53230] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {deletingPost ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                Xóa vĩnh viễn bài này
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirm Delete Comment */}
      {deleteCommentTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          onClick={() => !moderatingId && setDeleteCommentTarget(null)}
        >
          <div
            className="max-w-md w-full rounded bg-white border border-[#004b3F] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D23F3D]">
              Xác nhận xóa bình luận
            </p>
            <h3 className="font-serif-editorial text-lg font-semibold">
              Bình luận của {deleteCommentTarget.nickname} ({deleteCommentTarget.postId})
            </h3>
            <p className="text-xs text-[#666660] bg-[#F7F7F5] border border-[#004b3F] rounded p-3">
              "{deleteCommentTarget.content}"
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={Boolean(moderatingId)}
                onClick={() => setDeleteCommentTarget(null)}
                className="px-4 py-2 rounded border border-[#004b3F] bg-white text-xs font-medium cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={Boolean(moderatingId)}
                onClick={confirmDeleteComment}
                className="px-4 py-2 rounded bg-[#D23F3D] hover:bg-[#B53230] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {moderatingId ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                Xóa bình luận
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
