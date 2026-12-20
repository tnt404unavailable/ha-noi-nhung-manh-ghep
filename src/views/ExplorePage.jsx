import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Clock, Loader2, MapPin, MessageSquare, Navigation, Route, Search, X } from 'lucide-react';
import HanoiMap from '../components/HanoiMap';
import {
  CATEGORY_META,
  PLACE_CATEGORIES,
  matchesCategoryFilter,
  normalizeFilterCategory,
  places,
} from '../data/places';
import { journeys } from '../data/journeys';
import { usePublishedPosts, publishedPostToPlace } from '../hooks/usePublishedPosts';
import { suggestItinerary } from '../services/cmsApi';
import { suggestHanoiAddresses, resolveGoGoDukPlace } from '../services/gogoduk';
import ItineraryResultPanel from '../components/ItineraryResultPanel';
import ScrollReveal from '../components/ScrollReveal';
import { assetUrl } from '../lib/assetUrl';

const QUICK_ITINERARY_PROMPTS = [
  'Sáng sớm quanh Hồ Hoàn Kiếm',
  'Chiều mưa trốn phố đọc sách',
  'Tối muộn ăn ấm bụng giá sinh viên',
];

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function ExplorePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeCategory, setActiveCategory] = useState('Tất cả');
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [journeyFilter, setJourneyFilter] = useState('');
  const [itineraryQuery, setItineraryQuery] = useState('');
  const [itinerary, setItinerary] = useState(null);
  const [itineraryLoading, setItineraryLoading] = useState(false);
  const [itineraryError, setItineraryError] = useState('');
  const itineraryAbortRef = useRef(null);

  // Embedded Interactive Map State (preserves full map + GoGoDuk address search)
  const mapSectionRef = useRef(null);
  const [activeMapPlaceId, setActiveMapPlaceId] = useState(null);
  const [mapQuery, setMapQuery] = useState('');
  const [mapSearching, setMapSearching] = useState(false);
  const [mapSearchError, setMapSearchError] = useState('');
  const [mapSuggestions, setMapSuggestions] = useState([]);
  const [mapSessionToken, setMapSessionToken] = useState('');
  const [mapSearchPin, setMapSearchPin] = useState(null);
  const mapAbortRef = useRef(null);

  const { posts: publishedPosts } = usePublishedPosts();

  const allPlaces = useMemo(
    () => [...publishedPosts.map(publishedPostToPlace), ...places],
    [publishedPosts]
  );

  const allMapPlaces = useMemo(
    () => allPlaces.filter((p) => Array.isArray(p.coords) && p.coords.length === 2),
    [allPlaces]
  );

  const runMapSearch = async (rawText) => {
    const trimmed = String(rawText || '').trim();
    if (!trimmed) return;
    if (mapAbortRef.current) mapAbortRef.current.abort();
    const controller = new AbortController();
    mapAbortRef.current = controller;

    setMapSearchError('');
    setMapSuggestions([]);
    setMapSearching(true);
    try {
      const data = await suggestHanoiAddresses(trimmed, { signal: controller.signal });
      setMapSuggestions(data.predictions || []);
      setMapSessionToken(data.sessionToken || '');
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setMapSearchError(err.message || 'Không thể tìm kiếm địa chỉ lúc này.');
    } finally {
      if (!controller.signal.aborted) setMapSearching(false);
    }
  };

  const scrollToMap = (placeId = null) => {
    if (placeId) setActiveMapPlaceId(placeId);
    setSelectedPlace(null);
    window.requestAnimationFrame(() => {
      mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const runExploreItinerary = async (promptText) => {
    if (itineraryAbortRef.current) itineraryAbortRef.current.abort();
    const controller = new AbortController();
    itineraryAbortRef.current = controller;
    setItineraryError('');
    setItineraryLoading(true);
    try {
      const res = await suggestItinerary(promptText, { signal: controller.signal });
      setItinerary(res);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setItinerary(null);
      setItineraryError(err.message || 'Không thể tạo lộ trình lúc này.');
    } finally {
      if (!controller.signal.aborted) setItineraryLoading(false);
    }
  };

  useEffect(() => {
    const catParam = searchParams.get('cat');
    if (catParam) {
      const norm = normalizeFilterCategory(catParam);
      if (norm) setActiveCategory(norm);
    }

    const qParam = searchParams.get('q');
    if (qParam) {
      const cleaned = qParam.trim();
      setJourneyFilter(cleaned.toLowerCase());
      setMapQuery(cleaned);
      runMapSearch(cleaned);
      window.setTimeout(() => {
        mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 160);
    }

    const slug = searchParams.get('place');
    const mapFlag = searchParams.get('map') === '1' || window.location.hash === '#ban-do-so';
    if (slug) {
      const found = allPlaces.find((p) => p.slug === slug || p.id === slug);
      if (found) {
        if (mapFlag) {
          setActiveMapPlaceId(found.id);
          window.setTimeout(() => {
            mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 160);
        } else {
          setSelectedPlace(found);
        }
      }
    }

    return () => {
      if (mapAbortRef.current) mapAbortRef.current.abort();
    };
  }, [searchParams, allPlaces]);

  const filteredPlaces =
    activeCategory === 'Tất cả'
      ? allPlaces
      : allPlaces.filter((p) => matchesCategoryFilter(p.category, activeCategory));

  const filteredMapPlaces =
    activeCategory === 'Tất cả'
      ? allMapPlaces
      : allMapPlaces.filter((p) => matchesCategoryFilter(p.category, activeCategory));

  const nearestMapPlaces = useMemo(() => {
    if (!mapSearchPin) return [];
    return [...allMapPlaces]
      .map((p) => ({
        ...p,
        distanceKm: haversineKm(mapSearchPin.lat, mapSearchPin.lon, p.coords[0], p.coords[1]),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 3);
  }, [mapSearchPin, allMapPlaces]);

  const handlePickMapSuggestion = async (item) => {
    if (mapAbortRef.current) mapAbortRef.current.abort();
    const controller = new AbortController();
    mapAbortRef.current = controller;

    setMapSearchError('');
    setMapSearching(true);
    try {
      const resolved = await resolveGoGoDukPlace(item.placeId, mapSessionToken, {
        signal: controller.signal,
      });
      setMapSearchPin(resolved);
      setMapSuggestions([]);
      setMapQuery(item.text);
      setActiveMapPlaceId(null);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setMapSearchError(err.message || 'Không thể định vị địa chỉ đã chọn.');
    } finally {
      if (!controller.signal.aborted) setMapSearching(false);
    }
  };

  const clearMapSearch = () => {
    if (mapAbortRef.current) mapAbortRef.current.abort();
    setMapQuery('');
    setMapSuggestions([]);
    setMapSearchError('');
    setMapSearchPin(null);
  };

  const filteredJourneys = journeyFilter
    ? journeys.filter(
        (j) =>
          j.title.toLowerCase().includes(journeyFilter) ||
          j.mood.toLowerCase().includes(journeyFilter) ||
          j.summary.toLowerCase().includes(journeyFilter)
      )
    : journeys;

  const closeModal = () => {
    setSelectedPlace(null);
    if (searchParams.has('place')) {
      searchParams.delete('place');
      setSearchParams(searchParams);
    }
  };

  return (
    <div className="bg-white text-[#1D1D1B]">
      {/* Page Header */}
      <section className="border-b border-[#004b3F] bg-[#F7F7F5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D23F3D]">
                Tuyển chọn địa điểm &amp; Bản đồ điểm ghim
              </p>
              <h1 className="font-serif-editorial text-3xl sm:text-5xl font-semibold mt-2">
                Đi đâu ở Hà Nội?
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[#666660] max-w-2xl leading-relaxed">
                Mỗi địa điểm đều mang một câu chuyện của riêng nó, đều có khung giờ đẹp nhất để ghé
                thăm và đều có thể định vị trực tiếp ngay trên bản đồ điểm ghim bên dưới.
              </p>
            </div>

            <button
              type="button"
              onClick={() => scrollToMap()}
              className="self-start md:self-auto inline-flex items-center gap-2 px-4 py-2.5 bg-[#1D1D1B] hover:bg-[#D23F3D] text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer shrink-0"
            >
              <Navigation className="w-3.5 h-3.5" strokeWidth={1.8} />
              Mở bản đồ điểm ghim
            </button>
          </div>

          {/* 5-Category Filter Tabs */}
          <div
            role="tablist"
            aria-label="Lọc địa điểm theo danh mục"
            className="mt-7 flex flex-wrap gap-2"
          >
            {PLACE_CATEGORIES.map((cat) => {
              const isActive = cat === activeCategory;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActiveCategory(cat);
                    setActiveMapPlaceId(null);
                  }}
                  className={`px-4 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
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
        </div>
      </section>

      {/* Clean 4-Column Selection Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
          {filteredPlaces.map((place, idx) => (
            <ScrollReveal
              key={place.id}
              as="article"
              delay={Math.min((idx % 4) * 45, 240)}
              className="group flex flex-col justify-between"
            >
              <div>
                <button
                  type="button"
                  onClick={() => setSelectedPlace(place)}
                  className="block w-full text-left cursor-pointer"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#F7F7F5] mb-3">
                    <img
                      src={assetUrl(place.image)}
                      alt={place.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover saturate-[0.94] group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                    />
                  </div>
                  <h2 className="font-serif-editorial text-lg font-semibold leading-snug group-hover:underline decoration-1 underline-offset-4">
                    {place.name}
                  </h2>
                </button>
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
                <p className="mt-2.5 text-xs text-[#666660] leading-relaxed line-clamp-2">
                  {place.shortStory}
                </p>
              </div>

              <div className="mt-3 pt-3 border-t border-[#004b3F] flex items-center justify-between text-xs">
                {place.isCommunityPublished ? (
                  <Link
                    to={`/cau-chuyen/${encodeURIComponent(place.id)}`}
                    className="font-semibold text-[#D23F3D] hover:underline"
                  >
                    Đọc câu chuyện →
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSelectedPlace(place)}
                    className="font-semibold text-[#D23F3D] hover:underline cursor-pointer"
                  >
                    Đọc câu chuyện →
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => scrollToMap(place.id)}
                  className="inline-flex items-center gap-1 text-[#666660] hover:text-[#1D1D1B] cursor-pointer"
                >
                  <Navigation className="w-3 h-3" strokeWidth={1.5} /> Bản đồ
                </button>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Embedded Interactive Map Feature (#ban-do-so) */}
      <section
        id="ban-do-so"
        ref={mapSectionRef}
        className="border-t border-[#004b3F] bg-[#FAF8F2] py-14 scroll-mt-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D23F3D]">
                Bản đồ tương tác Hà Nội
              </p>
              <h2 className="font-serif-editorial text-2xl sm:text-3xl font-semibold mt-1">
                Định vị điểm ghim &amp; Tra cứu phố, ngõ
              </h2>
              <p className="text-sm text-[#666660] mt-1">
                Tìm kiếm địa chỉ thật tại Hà Nội hoặc chọn trực tiếp từng điểm ghim để xem tọa độ và
                câu chuyện đính kèm.
              </p>
            </div>
            <span className="text-xs font-mono-tech text-[#666660]">
              Đang hiển thị {filteredMapPlaces.length} điểm ghim
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Directory Sidebar */}
            <div className="lg:col-span-4 order-2 lg:order-1 border border-[#004b3F] bg-white overflow-hidden flex flex-col max-h-[580px]">
              {mapSearchPin && nearestMapPlaces.length > 0 && (
                <div className="p-3.5 bg-[#F7F7F5] border-b border-[#004b3F]">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#D23F3D] mb-2">
                    <span>Điểm ghim gần vị trí vừa tìm</span>
                    <button
                      type="button"
                      onClick={clearMapSearch}
                      className="text-[11px] underline cursor-pointer text-[#666660]"
                    >
                      Xóa
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {nearestMapPlaces.map((np) => (
                      <button
                        key={np.id}
                        type="button"
                        onClick={() => setActiveMapPlaceId(np.id)}
                        className="w-full text-left px-2.5 py-2 bg-white border border-[#004b3F] hover:border-[#1D1D1B] flex items-center justify-between gap-2 text-xs cursor-pointer"
                      >
                        <span className="font-medium text-[#1D1D1B] truncate">{np.name}</span>
                        <span className="text-[11px] font-semibold text-[#D23F3D] shrink-0">
                          {np.distanceKm.toFixed(1)} km
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="px-4 py-3 border-b border-[#004b3F] bg-[#F7F7F5] flex items-center justify-between text-xs font-semibold">
                <span>Danh sách điểm ghim ({filteredMapPlaces.length})</span>
                <span className="text-[#666660] font-normal">Chọn để định vị</span>
              </div>
              <div className="divide-y divide-[#004b3F]/25 overflow-y-auto">
                {filteredMapPlaces.map((place) => {
                  const isSelected = place.id === activeMapPlaceId;
                  const color = CATEGORY_META[place.category]?.color || '#1D1D1B';
                  return (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => setActiveMapPlaceId(place.id)}
                      className={`w-full text-left p-3.5 transition-colors flex gap-3 items-start cursor-pointer ${
                        isSelected ? 'bg-[#FCF9EE]' : 'hover:bg-[#F7F7F5]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 mt-1.5 shrink-0 rotate-45"
                        style={{ backgroundColor: color }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#666660]">
                          <span className="font-semibold text-[#D23F3D]">{place.category}</span>
                          <span>{place.district}</span>
                        </div>
                        <p className="font-serif-editorial font-semibold text-sm text-[#1D1D1B] mt-0.5">
                          {place.name}
                        </p>
                        <p className="text-xs text-[#666660] line-clamp-2 mt-1">
                          {place.shortStory}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Map Canvas + GoGoDuk Search */}
            <div className="lg:col-span-8 order-1 lg:order-2 relative">
              <div className="mb-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runMapSearch(mapQuery);
                  }}
                  className="flex gap-2"
                >
                  <div className="relative flex-1">
                    <Search
                      strokeWidth={1.5}
                      className="w-4 h-4 text-[#666660] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      type="text"
                      value={mapQuery}
                      onChange={(e) => setMapQuery(e.target.value)}
                      placeholder="Nhập phố hoặc ngõ tại Hà Nội (vd: Ngõ 68 Cầu Giấy, Phố Hàng Mã)..."
                      className="w-full pl-10 pr-9 py-2.5 border border-[#004b3F] bg-white focus:border-[#1D1D1B] focus:outline-none text-sm"
                    />
                    {mapQuery && (
                      <button
                        type="button"
                        onClick={clearMapSearch}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#666660] hover:text-[#1D1D1B] cursor-pointer"
                        aria-label="Xóa từ khóa"
                      >
                        <X className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={mapSearching}
                    className="px-5 py-2.5 bg-[#D23F3D] hover:bg-[#B53230] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                  >
                    {mapSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                    Tìm
                  </button>
                </form>

                {mapSearchError && (
                  <p className="mt-2 text-xs text-[#D23F3D] bg-white border border-[#004b3F] px-3 py-2">
                    {mapSearchError}
                  </p>
                )}

                {mapSuggestions.length > 0 && (
                  <div className="mt-2 border border-[#004b3F] bg-white divide-y divide-[#004b3F]/25 max-h-60 overflow-y-auto z-20 relative">
                    {mapSuggestions.map((item) => (
                      <button
                        key={item.placeId}
                        type="button"
                        onClick={() => handlePickMapSuggestion(item)}
                        className="w-full text-left px-4 py-2.5 hover:bg-[#F7F7F5] transition-colors flex items-start gap-2.5 cursor-pointer"
                      >
                        <MapPin
                          className="w-4 h-4 text-[#D23F3D] shrink-0 mt-0.5"
                          strokeWidth={1.5}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#1D1D1B] truncate">
                            {item.mainText || item.text}
                          </p>
                          {item.secondaryText && (
                            <p className="text-xs text-[#666660] truncate">{item.secondaryText}</p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <HanoiMap
                places={filteredMapPlaces}
                activePlaceId={activeMapPlaceId}
                searchPin={mapSearchPin}
                mode="full"
                heightClass="h-[400px] sm:h-[510px]"
                onSelectPlace={(p) => setActiveMapPlaceId(p.id)}
                onOpenDetail={(p) => {
                  if (p.isCommunityPublished) {
                    navigate(`/cau-chuyen/${encodeURIComponent(p.id)}`);
                  } else {
                    setSelectedPlace(p);
                  }
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Small Journeys Section: Những hành trình nhỏ */}
      <section id="hanh-trinh" className="bg-[#F7F7F5] border-t border-[#004b3F] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D23F3D]">
                Gợi ý theo tâm trạng
              </p>
              <h2 className="font-serif-editorial text-2xl sm:text-3xl font-semibold mt-1">
                Những Hành Trình Nhỏ
              </h2>
              <p className="mt-2 text-sm text-[#666660]">
                Không cần đi hết mọi điểm nổi tiếng — chỉ cần chọn một nhịp điệu phù hợp với buổi
                sáng hoặc buổi chiều của bạn.
              </p>
            </div>
            {journeyFilter && (
              <button
                type="button"
                onClick={() => setJourneyFilter('')}
                className="text-xs font-semibold text-[#D23F3D] underline cursor-pointer self-start sm:self-auto"
              >
                Xóa bộ lọc "{journeyFilter}"
              </button>
            )}
          </div>

          {/* Custom Itinerary Generator on ExplorePage */}
          <div className="mb-10 border border-[#004b3F] bg-white p-4 sm:p-5 space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runExploreItinerary(itineraryQuery);
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <div className="relative flex-1">
                <Search
                  strokeWidth={1.5}
                  className="w-4 h-4 text-[#666660] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  type="text"
                  value={itineraryQuery}
                  onChange={(e) => setItineraryQuery(e.target.value)}
                  placeholder="VD: Một buổi chiều mùa đông yên tĩnh quanh phố cổ, muốn uống cà phê và ăn nóng..."
                  className="w-full pl-9 pr-3 py-2 border border-[#004b3F] bg-[#F7F7F5] focus:bg-white focus:border-[#1D1D1B] focus:outline-none text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={itineraryLoading}
                className="px-5 py-2 bg-[#D23F3D] hover:bg-[#B53230] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider shrink-0 cursor-pointer transition-colors"
              >
                Tạo lộ trình
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[#666660] mr-1">Gợi ý nhanh:</span>
              {QUICK_ITINERARY_PROMPTS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setItineraryQuery(item);
                    runExploreItinerary(item);
                  }}
                  className="px-2.5 py-1 border border-[#004b3F] bg-[#F7F7F5] hover:border-[#1D1D1B] text-[11px] text-[#1D1D1B] transition-colors cursor-pointer"
                >
                  {item}
                </button>
              ))}
            </div>

            {(itineraryLoading || itineraryError || itinerary) && (
              <div className="pt-2">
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
                    setItineraryQuery('');
                  }}
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {(filteredJourneys.length > 0 ? filteredJourneys : journeys).map((journey, idx) => (
              <ScrollReveal
                key={journey.id}
                delay={Math.min(idx * 50, 240)}
                className="border border-[#004b3F] bg-white overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/10] overflow-hidden bg-[#F7F7F5]">
                    <img
                      src={assetUrl(journey.image)}
                      alt={journey.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover saturate-[0.94]"
                    />
                  </div>
                  <div className="p-6">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold uppercase tracking-wider text-[#D23F3D]">
                        {journey.mood}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#666660]">
                        <Clock className="w-3.5 h-3.5" strokeWidth={1.5} /> {journey.duration}
                      </span>
                    </div>
                    <h3 className="font-serif-editorial text-xl font-semibold mt-3 leading-snug">
                      {journey.title}
                    </h3>
                    <p className="mt-2 text-xs text-[#666660] leading-relaxed">{journey.summary}</p>

                    <ol className="mt-5 space-y-3 border-t border-[#004b3F] pt-4">
                      {journey.stops.map((stop) => {
                        const placeObj = places.find((p) => p.id === stop.placeId);
                        return (
                          <li key={stop.order} className="flex gap-3 text-sm">
                            <span className="w-5 h-5 bg-[#1D1D1B] text-white text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                              {stop.order}
                            </span>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-[#D23F3D]">
                                  {stop.time}
                                </span>
                                {placeObj && (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedPlace(placeObj)}
                                    className="font-semibold text-xs text-[#1D1D1B] hover:underline text-left cursor-pointer"
                                  >
                                    {placeObj.name}
                                  </button>
                                )}
                              </div>
                              <p className="text-xs text-[#666660] mt-0.5">{stop.note}</p>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                </div>

                <div className="px-6 py-3.5 border-t border-[#004b3F] flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 text-[#666660]">
                    <Route className="w-3.5 h-3.5" strokeWidth={1.5} /> {journey.stops.length} điểm
                    dừng
                  </span>
                  <button
                    type="button"
                    onClick={() => scrollToMap(journey.stops[0]?.placeId)}
                    className="font-semibold text-[#D23F3D] hover:underline cursor-pointer"
                  >
                    Xem trên bản đồ →
                  </button>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Place Detail Modal */}
      {selectedPlace && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={closeModal}
        >
          <div
            className="max-w-xl w-full bg-white border border-[#004b3F] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/9] bg-[#F7F7F5]">
              <img
                src={assetUrl(selectedPlace.image)}
                alt={selectedPlace.name}
                className="w-full h-full object-cover saturate-[0.94]"
              />
              <button
                type="button"
                onClick={closeModal}
                className="absolute top-3 right-3 w-8 h-8 bg-white border border-[#004b3F] text-[#1D1D1B] flex items-center justify-center cursor-pointer"
                aria-label="Đóng chi tiết"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#D23F3D] uppercase tracking-wider">
                  {selectedPlace.category} | {selectedPlace.district}
                </span>
                <span className="text-[#666660]">Giờ đẹp nhất: {selectedPlace.bestTime}</span>
              </div>
              <h3 className="font-serif-editorial text-2xl font-semibold">{selectedPlace.name}</h3>
              <p className="text-xs text-[#666660] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#D23F3D]" strokeWidth={1.5} />{' '}
                {selectedPlace.address}
              </p>
              <p className="text-sm sm:text-base text-[#1D1D1B] leading-relaxed">
                {selectedPlace.shortStory}
              </p>
              <p className="text-sm text-[#666660] leading-relaxed">{selectedPlace.fullNote}</p>
              <div className="pt-3 border-t border-[#004b3F] flex justify-end">
                <button
                  type="button"
                  onClick={() => scrollToMap(selectedPlace.id)}
                  className="inline-flex items-center gap-2 px-5 py-2 bg-[#1D1D1B] hover:bg-[#D23F3D] text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" strokeWidth={1.5} /> Định vị trên Bản đồ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
