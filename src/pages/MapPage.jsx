import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, MapPin, Search, X } from 'lucide-react';
import HanoiMap from '../components/HanoiMap';
import { PLACE_CATEGORIES, CATEGORY_META, matchesCategoryFilter, places } from '../data/places';
import { suggestHanoiAddresses, resolveGoGoDukPlace } from '../services/gogoduk';
import { usePublishedPosts, publishedPostToPlace } from '../hooks/usePublishedPosts';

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

export default function MapPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [activeCategory, setActiveCategory] = useState('Tất cả');
  const [activePlaceId, setActivePlaceId] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [sessionToken, setSessionToken] = useState('');
  const [searchPin, setSearchPin] = useState(null);
  const abortRef = useRef(null);
  const { posts: publishedPosts } = usePublishedPosts();

  const allMapPlaces = useMemo(() => {
    const publishedWithCoords = publishedPosts
      .map(publishedPostToPlace)
      .filter((p) => Array.isArray(p.coords) && p.coords.length === 2);
    return [...publishedWithCoords, ...places];
  }, [publishedPosts]);

  const runSearch = async (rawText) => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setSearchError('');
    setSuggestions([]);
    setSearching(true);
    try {
      const data = await suggestHanoiAddresses(rawText, { signal: controller.signal });
      setSuggestions(data.predictions);
      setSessionToken(data.sessionToken);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setSearchError(err.message || 'Không thể tìm kiếm địa chỉ lúc này.');
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    const placeParam = searchParams.get('place');
    if (placeParam) {
      const target = allMapPlaces.find((p) => p.id === placeParam || p.slug === placeParam);
      if (target) setActivePlaceId(target.id);
    }

    const qParam = searchParams.get('q');
    if (qParam) {
      setSearchQuery(qParam);
      runSearch(qParam);
    }

    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, [searchParams, allMapPlaces]);

  const filteredPlaces =
    activeCategory === 'Tất cả'
      ? allMapPlaces
      : allMapPlaces.filter((p) => matchesCategoryFilter(p.category, activeCategory));

  const nearestPlaces = useMemo(() => {
    if (!searchPin) return [];
    return [...allMapPlaces]
      .map((p) => ({
        ...p,
        distanceKm: haversineKm(searchPin.lat, searchPin.lon, p.coords[0], p.coords[1]),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 3);
  }, [searchPin]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    runSearch(searchQuery);
  };

  const handlePickSuggestion = async (item) => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setSearchError('');
    setSearching(true);
    try {
      const resolved = await resolveGoGoDukPlace(item.placeId, sessionToken, {
        signal: controller.signal,
      });
      setSearchPin(resolved);
      setSuggestions([]);
      setSearchQuery(item.text);
      setActivePlaceId(null);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setSearchError(err.message || 'Không thể định vị địa chỉ đã chọn.');
    } finally {
      setSearching(false);
    }
  };

  const clearSearch = () => {
    if (abortRef.current) abortRef.current.abort();
    setSearchQuery('');
    setSuggestions([]);
    setSearchError('');
    setSearchPin(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 bg-white text-[#1D1D1B]">
      {/* Header & Category Filter */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 pb-5 border-b border-[#004b3F]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D23F3D]">
            Bản đồ số Hà Nội
          </p>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-semibold mt-1">
            Bản đồ điểm ghim Hanoi Pins
          </h1>
          <p className="text-sm text-[#666660] mt-1">
            Tìm kiếm phố, ngõ Hà Nội hoặc bấm vào ghim trên bản đồ để xem câu chuyện địa điểm.
          </p>
        </div>

        <div role="tablist" aria-label="Lọc ghim trên bản đồ" className="flex flex-wrap gap-1.5">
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
                  setActivePlaceId(null);
                }}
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
      </div>

      {/* Map + Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-4 order-2 lg:order-1 rounded border border-[#004b3F] bg-white overflow-hidden flex flex-col max-h-[620px]">
          {searchPin && nearestPlaces.length > 0 && (
            <div className="p-3.5 bg-[#F7F7F5] border-b border-[#004b3F]">
              <div className="flex items-center justify-between text-xs font-semibold text-[#D23F3D] mb-2">
                <span>Mảnh ghép gần vị trí vừa tìm</span>
                <button
                  type="button"
                  onClick={clearSearch}
                  className="text-[11px] underline cursor-pointer text-[#666660]"
                >
                  Xóa
                </button>
              </div>
              <div className="space-y-1.5">
                {nearestPlaces.map((np) => (
                  <button
                    key={np.id}
                    type="button"
                    onClick={() => setActivePlaceId(np.id)}
                    className="w-full text-left px-2.5 py-2 rounded bg-white border border-[#004b3F] hover:border-[#1D1D1B] flex items-center justify-between gap-2 text-xs cursor-pointer"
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
            <span>Danh sách địa điểm ({filteredPlaces.length})</span>
            <span className="text-[#666660] font-normal">Chọn để định vị</span>
          </div>
          <div className="divide-y divide-[#004b3F] overflow-y-auto">
            {filteredPlaces.map((place) => {
              const isSelected = place.id === activePlaceId;
              const color = CATEGORY_META[place.category]?.color || '#1D1D1B';
              return (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => setActivePlaceId(place.id)}
                  className={`w-full text-left p-3.5 transition-colors flex gap-3 items-start cursor-pointer ${
                    isSelected ? 'bg-[#F7F7F5]' : 'hover:bg-[#F7F7F5]'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0"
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

        {/* Map + GoGoDuk Search Bar */}
        <div className="lg:col-span-8 order-1 lg:order-2 relative">
          <div className="mb-3">
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Search
                  strokeWidth={1.5}
                  className="w-4 h-4 text-[#666660] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Nhập phố hoặc ngõ tại Hà Nội (vd: Ngõ 68 Cầu Giấy, Phố Hàng Mã)..."
                  className="w-full pl-10 pr-9 py-2.5 rounded border border-[#004b3F] bg-[#F7F7F5] focus:bg-white focus:border-[#1D1D1B] focus:outline-none text-sm"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={clearSearch}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#666660] hover:text-[#1D1D1B] cursor-pointer"
                    aria-label="Xóa từ khóa"
                  >
                    <X className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={searching}
                className="px-5 py-2.5 rounded bg-[#D23F3D] hover:bg-[#B53230] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
              >
                {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                Tìm
              </button>
            </form>

            {searchError && (
              <p className="mt-2 text-xs text-[#D23F3D] bg-[#F7F7F5] border border-[#004b3F] rounded px-3 py-2">
                {searchError}
              </p>
            )}

            {suggestions.length > 0 && (
              <div className="mt-2 rounded border border-[#004b3F] bg-white divide-y divide-[#004b3F] max-h-60 overflow-y-auto z-20 relative">
                {suggestions.map((item) => (
                  <button
                    key={item.placeId}
                    type="button"
                    onClick={() => handlePickSuggestion(item)}
                    className="w-full text-left px-4 py-2.5 hover:bg-[#F7F7F5] transition-colors flex items-start gap-2.5 cursor-pointer"
                  >
                    <MapPin className="w-4 h-4 text-[#D23F3D] shrink-0 mt-0.5" strokeWidth={1.5} />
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
            places={filteredPlaces}
            activePlaceId={activePlaceId}
            searchPin={searchPin}
            mode="full"
            heightClass="h-[420px] sm:h-[540px]"
            onSelectPlace={(p) => setActivePlaceId(p.id)}
            onOpenDetail={(p) =>
              navigate(
                p.isCommunityPublished
                  ? `/cau-chuyen/${encodeURIComponent(p.id)}`
                  : `/kham-pha?place=${p.slug}`
              )
            }
          />
        </div>
      </div>
    </div>
  );
}
