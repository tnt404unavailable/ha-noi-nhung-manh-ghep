import { Link } from 'react-router-dom';
import { ExternalLink, MapPin, RotateCcw, X } from 'lucide-react';
import HanoiMap from './HanoiMap';
import ScrollReveal from './ScrollReveal';

export default function ItineraryResultPanel({
  itinerary,
  loading,
  error,
  onClose,
  onReset,
}) {
  if (!loading && !error && !itinerary) return null;

  if (loading) {
    return (
      <div className="rounded-md border border-[#004b3F] bg-white p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#D23F3D]">
            Đang ghép lộ trình từ các mảnh ghép Hà Nội...
          </p>
        </div>
        <div className="space-y-3 animate-pulse">
          <div className="h-6 w-2/3 bg-[#F7F7F5] rounded" />
          <div className="h-4 w-1/2 bg-[#F7F7F5] rounded" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-3">
            <div className="lg:col-span-7 space-y-3">
              <div className="h-20 bg-[#F7F7F5] rounded border border-[#004b3F]" />
              <div className="h-20 bg-[#F7F7F5] rounded border border-[#004b3F]" />
              <div className="h-20 bg-[#F7F7F5] rounded border border-[#004b3F]" />
            </div>
            <div className="lg:col-span-5 h-[280px] bg-[#F7F7F5] rounded border border-[#004b3F]" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-md border border-[#D23F3D] bg-white p-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#D23F3D]">{error}</p>
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1.5 rounded border border-[#004b3F] text-xs font-medium text-[#1D1D1B] hover:border-[#1D1D1B] cursor-pointer"
        >
          Đóng
        </button>
      </div>
    );
  }

  const hasMapStops = itinerary.stops.some(
    (s) => typeof s.lat === 'number' && typeof s.lng === 'number'
  );

  return (
    <div className="rounded-md border border-[#004b3F] bg-white overflow-hidden">
      {/* Header */}
      <div className="p-6 sm:p-8 border-b border-[#004b3F] bg-[#F7F7F5] flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider">
            {itinerary.duration && (
              <span className="px-2.5 py-0.5 rounded bg-[#1D1D1B] text-white">
                {itinerary.duration}
              </span>
            )}
            {itinerary.vibe && (
              <span className="px-2.5 py-0.5 rounded border border-[#004b3F] bg-white text-[#D23F3D]">
                {itinerary.vibe}
              </span>
            )}
          </div>
          <h2 className="font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#1D1D1B]">
            {itinerary.title}
          </h2>
          {itinerary.summary && (
            <p className="text-sm text-[#666660] leading-relaxed">{itinerary.summary}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="px-3.5 py-1.5 rounded border border-[#004b3F] bg-white hover:border-[#1D1D1B] text-xs font-medium text-[#1D1D1B] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
              Tạo lộ trình khác
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded border border-[#004b3F] bg-white hover:border-[#D23F3D] hover:text-[#D23F3D] text-xs font-medium text-[#666660] inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" strokeWidth={1.5} />
            Đóng lộ trình
          </button>
        </div>
      </div>

      {/* Body: Timeline + Mini Map */}
      <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className={hasMapStops ? 'lg:col-span-7 space-y-6' : 'lg:col-span-12 space-y-6'}>
          {itinerary.stops.map((stop, idx) => {
            const numLabel = String(stop.order || idx + 1).padStart(2, '0');
            const mapsQuery = encodeURIComponent(
              `${stop.placeName}${stop.address ? `, ${stop.address}` : ', Hà Nội'}`
            );
            const googleMapsUrl =
              typeof stop.lat === 'number' && typeof stop.lng === 'number'
                ? `https://www.google.com/maps/search/?api=1&query=${stop.lat},${stop.lng}`
                : `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;

            return (
              <ScrollReveal
                key={`${numLabel}-${stop.placeName}`}
                delay={Math.min(idx * 50, 240)}
                className="relative pl-10 pb-6 border-b border-[#004b3F] last:border-b-0 last:pb-0"
              >
                {/* Vertical connector line */}
                {idx < itinerary.stops.length - 1 && (
                  <span className="absolute left-3 top-7 bottom-0 w-px bg-[#004b3F]" />
                )}

                {/* Order Circle */}
                <span className="absolute left-0 top-0.5 w-6 h-6 rounded-full bg-[#1D1D1B] text-white text-[11px] font-semibold tabular-nums flex items-center justify-center">
                  {numLabel}
                </span>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {stop.time && (
                      <span className="text-xs font-semibold tabular-nums text-[#D23F3D]">
                        {stop.time}
                      </span>
                    )}
                    {stop.fromSite && stop.postId ? (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#D23F3D]/10 text-[#D23F3D]">
                        Có bài trên Hanoi Pins
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#F7F7F5] border border-[#004b3F] text-[#666660]">
                        Gợi ý mở rộng
                      </span>
                    )}
                  </div>
                </div>

                <h3 className="font-serif-editorial text-lg font-semibold text-[#1D1D1B] mt-1.5">
                  {stop.placeName}
                </h3>

                {stop.address && (
                  <p className="text-xs text-[#666660] flex items-center gap-1 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-[#D23F3D] shrink-0" strokeWidth={1.5} />
                    <span>{stop.address}</span>
                  </p>
                )}

                {stop.reason && (
                  <p className="text-sm text-[#1D1D1B] mt-2 leading-relaxed">{stop.reason}</p>
                )}

                {stop.tip && (
                  <p className="text-xs text-[#666660] mt-1.5 italic">Mẹo nhỏ: {stop.tip}</p>
                )}

                <div className="mt-3">
                  {stop.fromSite && stop.postId ? (
                    <Link
                      to={`/cau-chuyen/${encodeURIComponent(stop.postId)}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#D23F3D] hover:underline"
                    >
                      Đọc bài viết →
                    </Link>
                  ) : (
                    <a
                      href={googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#666660] hover:text-[#1D1D1B]"
                    >
                      Mở Google Maps <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
                    </a>
                  )}
                </div>
              </ScrollReveal>
            );
          })}
        </div>

        {hasMapStops && (
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666660]">
              Bản đồ lộ trình gợi ý
            </p>
            <HanoiMap
              places={[]}
              routeStops={itinerary.stops}
              mode="preview"
              heightClass="h-[320px]"
            />
          </div>
        )}
      </div>
    </div>
  );
}
