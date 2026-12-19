import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, MessageSquare, Search } from 'lucide-react';
import { PLACE_CATEGORIES, matchesCategoryFilter, places } from '../data/places';
import { flagshipStory, communityStories } from '../data/stories';
import { EDITORIAL_EASE } from '../lib/motion';
import { usePublishedPosts, publishedPostToPlace } from '../hooks/usePublishedPosts';
import { suggestItinerary } from '../services/cmsApi';
import EditorialPostCard from '../components/EditorialPostCard';
import ItineraryResultPanel from '../components/ItineraryResultPanel';
import ScrollReveal from '../components/ScrollReveal';
import { assetUrl } from '../lib/assetUrl';

const QUICK_ITINERARY_PROMPTS = [
  'Sáng sớm quanh Hồ Hoàn Kiếm',
  'Chiều mưa trốn phố đọc sách',
  'Tối muộn ăn ấm bụng giá sinh viên',
];

export default function HomePage() {
  const navigate = useNavigate();
  const [searchMode, setSearchMode] = useState('places'); // 'places' | 'itinerary'
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('Tất cả');
  const { posts: publishedPosts } = usePublishedPosts();

  const [itinerary, setItinerary] = useState(null);
  const [itineraryLoading, setItineraryLoading] = useState(false);
  const [itineraryError, setItineraryError] = useState('');
  const itineraryAbortRef = useRef(null);
  const resultRef = useRef(null);

  const mergedPlaces = [...publishedPosts.map(publishedPostToPlace), ...places];

  const filteredPlaces =
    activeCategory === 'Tất cả'
      ? mergedPlaces.slice(0, 8)
      : mergedPlaces.filter((p) => matchesCategoryFilter(p.category, activeCategory));

  const runItinerary = async (promptText) => {
    if (itineraryAbortRef.current) itineraryAbortRef.current.abort();
    const controller = new AbortController();
    itineraryAbortRef.current = controller;

    setSearchMode('itinerary');
    setItineraryError('');
    setItineraryLoading(true);
    setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);

    try {
      const res = await suggestItinerary(promptText, { signal: controller.signal });
      setItinerary(res);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setItinerary(null);
      setItineraryError(err.message || 'Không thể tạo lộ trình lúc này.');
    } finally {
      if (!controller.signal.aborted) {
        setItineraryLoading(false);
      }
    }
  };

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (searchMode === 'itinerary') {
      runItinerary(trimmed);
      return;
    }
    navigate(trimmed ? `/ban-do?q=${encodeURIComponent(trimmed)}` : '/ban-do');
  };

  return (
    <div className="bg-white text-[#1D1D1B]">
      {/* HERO: Full-bleed viewport-height, sharp corners, touches top: 0 under transparent Header */}
      <section
        data-nav-theme="dark"
        className="relative w-full min-h-[92vh] md:min-h-screen rounded-none overflow-hidden bg-[#1D1D1B] flex flex-col justify-center pt-0"
      >
        <img
          src={assetUrl('/images/stock/hoan-kiem-lake.jpg')}
          alt="Hồ Hoàn Kiếm và hàng cây Hà Nội mùa đông"
          loading="eager"
          fetchPriority="high"
          decoding="sync"
          className="absolute inset-0 w-full h-full object-cover saturate-[0.94]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/35 to-black/65" />

        <div className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-6 pt-16 pb-12 flex flex-col items-center justify-center text-center">
          <p className="text-xs sm:text-sm font-medium uppercase tracking-[0.18em] text-white/90 mb-3">
            Mỗi điểm ghim, một câu chuyện.
          </p>
          <h1 className="font-serif-editorial font-bold text-4xl sm:text-6xl text-white tracking-tight leading-tight max-w-3xl">
            Hanoi Pins
          </h1>

          {/* Compact Search & Gemini Itinerary Bar with layoutId Tabs */}
          <div className="mt-7 w-full max-w-2xl bg-white rounded-md p-2.5 border border-[#004b3F]">
            <div
              role="tablist"
              aria-label="Chế độ tìm kiếm"
              className="flex items-center gap-5 px-2 pb-2 mb-2 border-b border-[#004b3F]"
            >
              {[
                { id: 'places', label: 'Địa điểm' },
                { id: 'itinerary', label: 'Gợi ý lộ trình' },
              ].map((tab) => {
                const isActive = searchMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSearchMode(tab.id)}
                    className={`relative text-xs font-semibold pb-1.5 transition-colors cursor-pointer ${
                      isActive ? 'text-[#D23F3D]' : 'text-[#666660] hover:text-[#1D1D1B]'
                    }`}
                  >
                    {tab.label}
                    {isActive && (
                      <motion.span
                        layoutId="hero-search-tab"
                        transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#D23F3D]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleHeroSearch} className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  strokeWidth={1.5}
                  className="w-4 h-4 text-[#666660] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    searchMode === 'places'
                      ? 'Nhập tên phố, ngõ, địa điểm tại Hà Nội'
                      : 'VD: Một buổi chiều mùa đông yên tĩnh quanh phố cổ, muốn uống cà phê và ăn nóng...'
                  }
                  className="w-full pl-9 pr-3 py-2 text-sm text-[#1D1D1B] placeholder:text-[#666660] bg-transparent focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={itineraryLoading}
                className="px-5 py-2 rounded bg-[#D23F3D] hover:bg-[#B53230] disabled:opacity-60 active:scale-[0.98] text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer shrink-0"
              >
                {searchMode === 'itinerary' ? 'Tạo lộ trình' : 'Tìm'}
              </button>
            </form>

            {searchMode === 'itinerary' && (
              <div className="mt-2.5 pt-2.5 border-t border-[#004b3F] flex flex-wrap items-center gap-1.5 px-1">
                <span className="text-[11px] text-[#666660] mr-1">Gợi ý nhanh:</span>
                {QUICK_ITINERARY_PROMPTS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setQuery(item);
                      runItinerary(item);
                    }}
                    className="px-2.5 py-1 rounded border border-[#004b3F] bg-[#F7F7F5] hover:border-[#1D1D1B] text-[11px] text-[#1D1D1B] transition-colors cursor-pointer"
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Subtle Photo Credit */}
        <span className="absolute bottom-3 right-4 z-10 text-[11px] text-white/75">
          © Ảnh minh họa
        </span>
      </section>

      {/* Itinerary Result Panel right below Hero */}
      {(itineraryLoading || itineraryError || itinerary) && (
        <section ref={resultRef} data-nav-theme="light" className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-2">
          <ItineraryResultPanel
            itinerary={itinerary}
            loading={itineraryLoading}
            error={itineraryError}
            onClose={() => {
              setItinerary(null);
              setItineraryError('');
            }}
            onReset={() => {
              setItinerary(null);
              setItineraryError('');
              setQuery('');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </section>
      )}

      {/* KHỐI 1 – "Hà Nội Qua Từng Nhịp Thở" (Editor's Picks) */}
      <section data-nav-theme="light" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 border-b border-[#004b3F]">
        <ScrollReveal className="flex items-baseline justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D23F3D]">
              Bài viết nổi bật
            </p>
            <h2 className="font-serif-editorial text-2xl sm:text-3xl font-semibold mt-1">
              Hà Nội Qua Từng Nhịp Thở
            </h2>
          </div>
          <Link
            to="/cau-chuyen"
            className="text-xs font-semibold uppercase tracking-wider text-[#1D1D1B] hover:text-[#D23F3D] inline-flex items-center gap-1.5 shrink-0"
          >
            Đọc toàn bộ <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </Link>
        </ScrollReveal>

        {/* Large Horizontal Lead Card */}
        <ScrollReveal>
          <Link
            to="/cau-chuyen"
            className="group grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pb-10 border-b border-[#004b3F]"
          >
            <div className="lg:col-span-7 aspect-[16/10] overflow-hidden rounded bg-[#F7F7F5]">
              <img
                src={assetUrl('/images/stock/long-bien-dusk.jpg')}
                alt={flagshipStory.title}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover saturate-[0.94] group-hover:scale-[1.03] transition-transform duration-500 ease-out"
              />
            </div>
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs uppercase tracking-wider text-[#666660]">
                Phóng sự đa phương tiện
              </p>
              <h3 className="font-serif-editorial text-2xl sm:text-3xl font-semibold leading-snug group-hover:underline decoration-1 underline-offset-4">
                {flagshipStory.title}
              </h3>
              <p className="text-sm sm:text-base text-[#666660] leading-relaxed">
                {flagshipStory.subtitle}
              </p>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#D23F3D] pt-2">
                Mở bài Scrollytelling <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </span>
            </div>
          </Link>
        </ScrollReveal>

        {/* 3 Short Slices */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-10">
          {flagshipStory.slices.map((slice, idx) => (
            <ScrollReveal key={slice.id} delay={Math.min(idx * 50, 240)}>
              <Link to="/cau-chuyen" className="group block">
                <div className="aspect-[16/10] overflow-hidden rounded bg-[#F7F7F5] mb-3.5">
                  <img
                    src={assetUrl(slice.image)}
                    alt={slice.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover saturate-[0.94] group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                  />
                </div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D23F3D]">
                  {slice.label}
                </p>
                <h4 className="font-serif-editorial text-lg font-semibold mt-1 leading-snug group-hover:underline decoration-1 underline-offset-4">
                  {slice.title}
                </h4>
                <p className="text-xs text-[#666660] mt-1.5 leading-relaxed">{slice.caption}</p>
              </Link>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* KHỐI 2 – "Đi Đâu Ở Hà Nội?" (Michelin Selection: 4-col clean image grid) */}
      <section data-nav-theme="light" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 border-b border-[#004b3F]">
        <ScrollReveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D23F3D]">
              Tuyển chọn địa điểm
            </p>
            <h2 className="font-serif-editorial text-2xl sm:text-3xl font-semibold mt-1">
              Đi Đâu Ở Hà Nội?
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Lọc địa điểm theo nhóm"
            className="flex flex-wrap gap-2"
          >
            {PLACE_CATEGORIES.map((cat) => {
              const isActive = cat === activeCategory;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3.5 py-1.5 rounded text-xs font-medium border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#1D1D1B] text-white border-[#1D1D1B]'
                      : 'bg-white text-[#666660] border-[#004b3F] hover:border-[#1D1D1B] hover:text-[#1D1D1B]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
          {filteredPlaces.map((place, idx) => (
            <ScrollReveal key={place.id} delay={Math.min((idx % 4) * 45, 240)}>
              <Link
                to={
                  place.isCommunityPublished
                    ? `/cau-chuyen/${encodeURIComponent(place.id)}`
                    : `/kham-pha?place=${place.slug}`
                }
                className="group block"
              >
              <div className="aspect-[4/3] overflow-hidden rounded bg-[#F7F7F5] mb-3">
                <img
                  src={assetUrl(place.image)}
                  alt={place.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover saturate-[0.94] group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                />
              </div>
              <h3 className="font-serif-editorial text-lg font-semibold text-[#1D1D1B] leading-snug group-hover:underline decoration-1 underline-offset-4">
                {place.name}
              </h3>
              <p className="text-xs text-[#666660] mt-1">{place.district}</p>
              <p className="text-xs text-[#1D1D1B] mt-1 flex items-center justify-between gap-2">
                <span>
                  {place.category} | <span className="text-[#666660]">{place.spaceOrPrice}</span>
                </span>
                {place.commentCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-[#666660] tabular-nums shrink-0">
                    <MessageSquare className="w-3 h-3" strokeWidth={1.5} />
                    {place.commentCount}
                  </span>
                )}
              </p>
              </Link>
            </ScrollReveal>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            to="/kham-pha"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded border border-[#1D1D1B] text-xs font-semibold uppercase tracking-wider text-[#1D1D1B] hover:bg-[#1D1D1B] hover:text-white transition-colors"
          >
            Xem toàn bộ {places.length} địa điểm <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </Link>
        </div>
      </section>

      {/* KHỐI 3 – "Hà Nội trong tôi" (Magazine 3-col Grid) */}
      <section data-nav-theme="light" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 border-b border-[#004b3F]">
        <ScrollReveal className="flex items-baseline justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D23F3D]">
              Góc cộng đồng
            </p>
            <h2 className="font-serif-editorial text-2xl sm:text-3xl font-semibold mt-1">
              Hà Nội trong tôi
            </h2>
          </div>
          <Link
            to="/cau-chuyen#cong-dong"
            className="text-xs font-semibold uppercase tracking-wider text-[#1D1D1B] hover:text-[#D23F3D] inline-flex items-center gap-1.5 shrink-0"
          >
            Đọc tất cả <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </Link>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {publishedPosts.slice(0, 3).map((post, idx) => (
            <ScrollReveal key={post.id} delay={Math.min(idx * 50, 240)}>
              <EditorialPostCard post={post} />
            </ScrollReveal>
          ))}
          {communityStories.slice(0, Math.max(0, 3 - publishedPosts.length)).map((story, idx) => (
            <ScrollReveal
              key={story.id}
              delay={Math.min((publishedPosts.slice(0, 3).length + idx) * 50, 240)}
            >
              <Link
                to="/cau-chuyen#cong-dong"
                className="group block"
              >
              <div className="aspect-[16/10] overflow-hidden rounded bg-[#F7F7F5] mb-4">
                <img
                  src={assetUrl(story.image)}
                  alt={story.placeName}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover saturate-[0.94] group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                />
              </div>
              <p className="text-[11px] uppercase tracking-wider text-[#666660]">
                <span className="text-[#D23F3D] font-semibold">{story.tag}</span> | {story.readTime}
              </p>
              <h3 className="font-serif-editorial text-xl font-semibold mt-1.5 leading-snug group-hover:underline decoration-1 underline-offset-4">
                {story.placeName}
              </h3>
              <p className="text-sm text-[#666660] mt-2 leading-relaxed line-clamp-2">
                {story.excerpt}
              </p>
              <p className="text-xs text-[#1D1D1B] font-medium mt-3">{story.author}</p>
              </Link>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* CTA Strip Before Footer */}
      <section data-nav-theme="light" className="max-w-4xl mx-auto px-4 sm:px-6 py-14 text-center">
        <ScrollReveal>
          <p className="font-accent-script text-lg text-[#D23F3D]">
            Hà Nội của bạn
          </p>
          <h2 className="font-serif-editorial text-2xl sm:text-3xl font-semibold mt-1.5">
            Bạn muốn chia sẻ những câu chuyện gắn liền với Hà Nội?
          </h2>
          <p className="text-sm text-[#666660] mt-2.5 max-w-xl mx-auto leading-relaxed">
            Chia sẻ địa điểm yêu thích và câu chuyện cá nhân của bạn.
          </p>
          <Link
            to="/dong-gop"
            className="inline-flex items-center gap-2 mt-6 px-6 py-2.5 rounded bg-[#D23F3D] hover:bg-[#B53230] active:scale-[0.98] text-white text-xs font-semibold uppercase tracking-wider transition-colors"
          >
            +Thêm ghim cho Hà Nội của bạn
          </Link>
        </ScrollReveal>
      </section>
    </div>
  );
}
