import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  ChevronRight,
  MapPin,
  PenLine,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import ScrollReveal from '../components/ScrollReveal';
import { getLocalEditorialArticles } from '../data/stories';
import { usePublishedPosts } from '../hooks/usePublishedPosts';
import { assetUrl } from '../lib/assetUrl';

const DEFAULT_FALLBACK_IMG = assetUrl('/images/stock/hanoi-old-quarter.webp');

const STORY_SUBCATEGORIES = [
  'Tất cả',
  'Phóng sự nổi bật',
  'Tâm sự Hà Nội',
  'Đi đâu ăn gì',
  'Đi đâu chơi gì',
];

function parseDateTimestamp(rawDate) {
  if (!rawDate) return 0;
  const normalized = String(rawDate).trim().replace(' ', 'T');
  const t = Date.parse(normalized);
  return Number.isNaN(t) ? 0 : t;
}

function formatVcbDateTime(rawDate) {
  if (!rawDate) return 'Hà Nội';
  const normalized = String(rawDate).trim().replace(' ', 'T');
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return String(rawDate);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

function normalizeStorySubCategory(cat = '') {
  const c = String(cat || '').trim().toLowerCase();
  if (!c) return 'Tâm sự Hà Nội';
  if (c.includes('phóng sự')) return 'Phóng sự nổi bật';
  if (c.includes('ăn')) return 'Đi đâu ăn gì';
  if (c.includes('chơi') || c.includes('đi đâu')) return 'Đi đâu chơi gì';
  return 'Tâm sự Hà Nội';
}

function resolveThumb(url) {
  if (url && (url.startsWith('http') || url.startsWith('/'))) {
    return assetUrl(url);
  }
  return DEFAULT_FALLBACK_IMG;
}

function buildExcerpt(post) {
  if (post.sapo) return post.sapo;
  const raw = String(post.story || '').replace(/\s+/g, ' ').trim();
  if (raw.length <= 160) return raw;
  return `${raw.slice(0, 160).trim()}...`;
}

export default function StoriesPage() {
  const { posts: publishedPosts, loading } = usePublishedPosts();
  const [activeSubCat, setActiveSubCat] = useState('Tất cả');
  const [sortOrder, setSortOrder] = useState('newest'); // 'newest' | 'oldest'
  const [searchQuery, setSearchQuery] = useState('');

  // Merge Google Sheets CMS published articles + local editorial stories (flagship + 5 community stories)
  const allArticles = useMemo(() => {
    const localArticles = getLocalEditorialArticles();
    const seen = new Set();
    const merged = [];

    const ordered = [
      ...(publishedPosts || []).map((p) => ({
        ...p,
        headline: p.headline || p.placeName,
        sapo: buildExcerpt(p),
        subTag: p.category || 'Tâm sự Hà Nội',
      })),
      ...localArticles,
    ];

    for (const item of ordered) {
      const key = String(item.id || '').toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      merged.push(item);
    }
    return merged;
  }, [publishedPosts]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allArticles.filter((article) => {
      if (activeSubCat !== 'Tất cả') {
        if (normalizeStorySubCategory(article.category) !== activeSubCat) return false;
      }
      if (!q) return true;
      const haystack = [
        article.headline,
        article.placeName,
        article.sapo,
        article.address,
        article.author,
        article.category,
        article.subTag,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    const sorted = [...list].sort((a, b) => {
      const diff = parseDateTimestamp(b.createdAt) - parseDateTimestamp(a.createdAt);
      return sortOrder === 'oldest' ? -diff : diff;
    });

    // Keep flagship story pinned first only on default "Tất cả" + "Mới nhất" without search
    if (activeSubCat === 'Tất cả' && sortOrder === 'newest' && !q) {
      const flagshipIdx = sorted.findIndex((item) => item.isFlagship);
      if (flagshipIdx > 0) {
        const [flagship] = sorted.splice(flagshipIdx, 1);
        sorted.unshift(flagship);
      }
    }

    return sorted;
  }, [allArticles, activeSubCat, sortOrder, searchQuery]);

  const showFeaturedBanner =
    activeSubCat === 'Tất cả' && sortOrder === 'newest' && !searchQuery.trim() && filteredArticles.length > 0;
  const featuredArticle = showFeaturedBanner ? filteredArticles[0] : null;
  const gridArticles = showFeaturedBanner ? filteredArticles.slice(1) : filteredArticles;

  return (
    <div className="bg-white text-[#1D1D1B] min-h-screen">
      {/* Vietcombank-inspired Clean Top Hero Banner */}
      <section className="relative bg-gradient-to-br from-[#004b3F] via-[#005A4B] to-[#00382F] text-white overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 85% 20%, rgba(255,255,255,0.45) 0%, transparent 45%), radial-gradient(circle at 12% 85%, rgba(210,63,61,0.35) 0%, transparent 40%)',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-white/75 mb-4"
          >
            <Link to="/" className="hover:text-white transition-colors">
              Trang chủ
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-white/50" strokeWidth={1.6} />
            <span className="text-white font-medium">Câu chuyện</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/80 mb-2">
                Tin nổi bật &amp; Góc cộng đồng
              </p>
              <h1 className="font-serif-editorial text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-tight text-white">
                Câu chuyện Hà Nội
              </h1>
              <p className="mt-3 text-sm sm:text-base text-white/85 leading-relaxed">
                Tổng hợp phóng sự đa phương tiện và những câu chuyện đời thường gắn liền với từng
                con phố, góc ngõ và điểm ghim trên bản đồ Hanoi Pins.
              </p>
            </div>

            <Link
              to="/dong-gop"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-white text-[#004b3F] hover:bg-[#F4F7F5] text-xs font-semibold uppercase tracking-wider shadow-sm transition-colors shrink-0 self-start md:self-auto"
            >
              <PenLine className="w-3.5 h-3.5" strokeWidth={1.8} />
              Gửi gắm câu chuyện
            </Link>
          </div>
        </div>
      </section>

      {/* Vietcombank-inspired Category Tabs + Search + Sort Toolbar */}
      <section className="sticky top-16 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E2E8E5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 py-3 lg:py-0">
            {/* SubCategory Tabs (matching Vietcombank Tin nổi bật tabs) */}
            <div
              role="tablist"
              aria-label="Phân loại câu chuyện"
              className="flex items-center gap-1 sm:gap-2 overflow-x-auto"
            >
              {STORY_SUBCATEGORIES.map((cat) => {
                const isActive = cat === activeSubCat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveSubCat(cat)}
                    className={`relative px-3.5 py-3.5 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'text-[#004b3F]'
                        : 'text-[#666660] hover:text-[#004b3F]'
                    }`}
                  >
                    {cat}
                    {isActive && (
                      <span className="absolute bottom-0 left-3.5 right-3.5 h-[3px] rounded-t-full bg-[#004b3F]" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Right Controls: Search + Sort (Mới nhất / Cũ nhất) */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 pb-1 lg:pb-0">
              <div className="relative flex-1 sm:w-64">
                <Search
                  strokeWidth={1.6}
                  className="w-4 h-4 text-[#666660] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm kiếm câu chuyện..."
                  className="w-full pl-9 pr-8 py-2 rounded-lg border border-[#E2E8E5] bg-[#F4F7F5] focus:bg-white focus:border-[#004b3F] focus:outline-none text-xs sm:text-sm text-[#1D1D1B] placeholder:text-[#666660] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Xóa từ khóa"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#666660] hover:text-[#1D1D1B] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Vietcombank Sort Toggle: Mới nhất / Cũ nhất */}
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8E5] bg-[#F4F7F5] p-1 shrink-0">
                <SlidersHorizontal
                  className="w-3.5 h-3.5 text-[#004b3F] ml-1.5 hidden sm:block"
                  strokeWidth={1.7}
                />
                {[
                  { id: 'newest', label: 'Mới nhất' },
                  { id: 'oldest', label: 'Cũ nhất' },
                ].map((opt) => {
                  const active = sortOrder === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSortOrder(opt.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#004b3F] text-white shadow-xs'
                          : 'text-[#666660] hover:text-[#1D1D1B]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT AREA */}
      <div id="cong-dong" className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-10">
        {/* Status line */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#666660]">
          <span>
            Hiển thị <strong className="text-[#1D1D1B]">{filteredArticles.length}</strong> câu
            chuyện
            {activeSubCat !== 'Tất cả' ? (
              <>
                {' '}
                trong chuyên mục <strong className="text-[#004b3F]">{activeSubCat}</strong>
              </>
            ) : null}
          </span>
          {loading && <span className="text-[#004b3F]">Đang đồng bộ bài mới từ tòa soạn...</span>}
        </div>

        {/* FEATURED LEAD STORY CARD (Vietcombank Highlight Banner Card) */}
        {featuredArticle && (
          <ScrollReveal>
            <article className="group rounded-2xl border border-[#E2E8E5] bg-white overflow-hidden shadow-xs hover:shadow-lg hover:border-[#004b3F]/35 transition-all duration-300">
              <Link
                to={`/cau-chuyen/${encodeURIComponent(featuredArticle.id)}`}
                className="grid grid-cols-1 lg:grid-cols-12 items-stretch"
              >
                <div className="lg:col-span-7 aspect-[16/10] lg:aspect-auto lg:min-h-[360px] overflow-hidden bg-[#F4F7F5] relative">
                  <img
                    src={resolveThumb(featuredArticle.mediaUrl)}
                    alt={featuredArticle.headline}
                    loading="eager"
                    decoding="async"
                    onError={(e) => {
                      if (e.currentTarget.dataset.fallback) return;
                      e.currentTarget.dataset.fallback = 'true';
                      e.currentTarget.src = DEFAULT_FALLBACK_IMG;
                    }}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                  />
                  <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#004b3F] text-white text-[11px] font-semibold uppercase tracking-wider shadow-xs">
                    {featuredArticle.category || 'Phóng sự nổi bật'}
                  </span>
                </div>

                <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between bg-white">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#666660] mb-3">
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Calendar className="w-3.5 h-3.5 text-[#004b3F]" strokeWidth={1.6} />
                        {formatVcbDateTime(featuredArticle.createdAt)}
                      </span>
                      {featuredArticle.address && (
                        <>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1 truncate">
                            <MapPin className="w-3.5 h-3.5 text-[#D23F3D] shrink-0" strokeWidth={1.6} />
                            <span className="truncate">{featuredArticle.address}</span>
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="font-serif-editorial text-2xl sm:text-[28px] font-bold text-[#1D1D1B] leading-snug group-hover:text-[#004b3F] transition-colors">
                      {featuredArticle.headline}
                    </h2>

                    <p className="mt-3.5 text-sm sm:text-base text-[#666660] leading-relaxed line-clamp-4">
                      {buildExcerpt(featuredArticle)}
                    </p>
                  </div>

                  <div className="mt-6 pt-5 border-t border-[#E2E8E5] flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[#1D1D1B] truncate">
                      {featuredArticle.author || 'Nhóm biên tập Hanoi Pins'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#004b3F] group-hover:translate-x-0.5 transition-transform shrink-0">
                      Xem chi tiết
                      <ArrowRight className="w-4 h-4" strokeWidth={1.8} />
                    </span>
                  </div>
                </div>
              </Link>
            </article>
          </ScrollReveal>
        )}

        {/* VIETCOMBANK 3-COLUMN ARTICLE CARD GRID */}
        {filteredArticles.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8E5] bg-[#F4F7F5] py-16 px-6 text-center space-y-3">
            <p className="text-base font-semibold text-[#1D1D1B]">
              Không tìm thấy bài viết phù hợp
            </p>
            <p className="text-sm text-[#666660]">
              Thử đổi từ khóa hoặc chọn lại chuyên mục khác để xem toàn bộ kho bài viết.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveSubCat('Tất cả');
                setSearchQuery('');
                setSortOrder('newest');
              }}
              className="mt-2 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#004b3F] hover:bg-[#00382F] text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
            >
              Xem tất cả câu chuyện
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {gridArticles.map((article, idx) => (
              <ScrollReveal
                key={article.id}
                delay={Math.min((idx % 3) * 45, 180)}
                className="h-full"
              >
                <article className="group h-full rounded-xl border border-[#E2E8E5] bg-white overflow-hidden shadow-2xs hover:shadow-md hover:border-[#004b3F]/40 transition-all duration-300 flex flex-col">
                  <Link
                    to={`/cau-chuyen/${encodeURIComponent(article.id)}`}
                    className="flex flex-col h-full"
                  >
                    {/* Card Image */}
                    <div className="aspect-[16/10] overflow-hidden bg-[#F4F7F5] relative">
                      <img
                        src={resolveThumb(article.mediaUrl)}
                        alt={article.headline || article.placeName}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          if (e.currentTarget.dataset.fallback) return;
                          e.currentTarget.dataset.fallback = 'true';
                          e.currentTarget.src = DEFAULT_FALLBACK_IMG;
                        }}
                        className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500 ease-out"
                      />
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[#004b3F] text-[11px] font-semibold shadow-xs">
                        {article.subTag || article.category || 'Tâm sự Hà Nội'}
                      </span>
                    </div>

                    {/* Card Body */}
                    <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="font-serif-editorial text-lg font-bold text-[#1D1D1B] leading-snug line-clamp-3 group-hover:text-[#004b3F] transition-colors">
                          {article.headline || article.placeName}
                        </h3>
                        <p className="mt-2.5 text-sm text-[#666660] leading-relaxed line-clamp-2">
                          {buildExcerpt(article)}
                        </p>
                      </div>

                      {/* Vietcombank Card Footer: Date/Time left + "Xem chi tiết →" right */}
                      <div className="mt-5 pt-4 border-t border-[#E2E8E5] flex items-center justify-between gap-2 text-xs">
                        <span className="text-[#666660] tabular-nums">
                          {formatVcbDateTime(article.createdAt)}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#004b3F] group-hover:translate-x-0.5 transition-transform shrink-0">
                          Xem chi tiết
                          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.8} />
                        </span>
                      </div>
                    </div>
                  </Link>
                </article>
              </ScrollReveal>
            ))}
          </div>
        )}

        {/* Bottom Editorial Callout (Vietcombank clean light-emerald strip) */}
        <section className="rounded-2xl bg-[#F4F7F5] border border-[#004b3F]/15 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#004b3F]">
              Cộng đồng cùng kể chuyện
            </p>
            <h2 className="font-serif-editorial text-xl sm:text-2xl font-bold text-[#1D1D1B] mt-1">
              Bạn có một điểm ghim và câu chuyện riêng ở Hà Nội?
            </h2>
            <p className="text-sm text-[#666660] mt-1.5 leading-relaxed">
              Gửi địa điểm yêu thích cùng ký ức của bạn. Tòa soạn Hanoi Pins sẽ biên tập, định vị
              lên bản đồ và lan tỏa tới cộng đồng.
            </p>
          </div>
          <Link
            to="/dong-gop"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#004b3F] hover:bg-[#00382F] text-white text-xs font-semibold uppercase tracking-wider transition-colors shrink-0 self-start md:self-auto"
          >
            +Thêm ghim cho Hà Nội của bạn
            <ArrowRight className="w-4 h-4" strokeWidth={1.8} />
          </Link>
        </section>
      </div>
    </div>
  );
}
