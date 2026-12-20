import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CATEGORY_META } from '../data/places';
import { assetUrl } from '../lib/assetUrl';
import MapErrorBoundary from './MapErrorBoundary';

const HOAN_KIEM_LAT_LNG = [21.0285, 105.8542];
const HANOI_MAX_BOUNDS = [
  [20.85, 105.65],
  [21.2, 106.05],
];

function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function createEditorialPinIcon(color, isActive = false) {
  const size = isActive ? 18 : 13;
  const bg = isActive ? '#D23F3D' : color;
  const ring = isActive
    ? 'box-shadow:0 0 0 4px rgba(210,63,61,0.25),0 1px 4px rgba(0,0,0,0.25);'
    : 'box-shadow:0 1px 3px rgba(0,0,0,0.25);';
  return L.divIcon({
    className: 'hanoi-div-pin',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};border:2px solid #FFFFFF;${ring}"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2 - 4],
  });
}

function createSearchPinIcon() {
  return L.divIcon({
    className: 'hanoi-search-pin',
    html: `<div style="width:20px;height:20px;border-radius:9999px;background:#D23F3D;border:2.5px solid #FFFFFF;box-shadow:0 0 0 4px rgba(210,63,61,0.25),0 2px 6px rgba(0,0,0,0.25);"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
    popupAnchor: [0, -14],
  });
}

function createNumberedPinIcon(num) {
  const label = String(num).padStart(2, '0');
  return L.divIcon({
    className: 'hanoi-route-pin',
    html: `<div style="width:24px;height:24px;border-radius:9999px;background:#D23F3D;color:#FFFFFF;font-family:'Be Vietnam Pro',system-ui,sans-serif;font-size:10px;font-weight:700;border:2px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;">${escapeHtml(label)}</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -14],
  });
}

function HanoiMapInner({
  places = [],
  activePlaceId = null,
  focusCoords = null, // [lat, lng]
  searchPin = null, // { lat, lon|lng, name, address }
  routeStops = [],
  mode = 'full', // 'preview' | 'story' | 'full'
  lazy = false,
  draggablePin = false,
  heightClass = 'h-[420px]',
  onSelectPlace,
  onOpenDetail,
  onPinMove,
}) {
  const wrapperRef = useRef(null);
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const placesLayerRef = useRef(null);
  const markerByIdRef = useRef({});
  const searchLayerRef = useRef(null);
  const routeLayerRef = useRef(null);
  const [shouldMount, setShouldMount] = useState(!lazy);

  useEffect(() => {
    if (!lazy || shouldMount) return;
    const target = wrapperRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') {
      setShouldMount(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldMount(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px 0px' }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [lazy, shouldMount]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!shouldMount || !containerRef.current || mapRef.current) return;

    const initialCenter =
      Array.isArray(focusCoords) && focusCoords.length === 2
        ? [Number(focusCoords[0]), Number(focusCoords[1])]
        : HOAN_KIEM_LAT_LNG;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: mode === 'story' ? 14 : mode === 'preview' ? 14 : 13.5,
      maxBounds: HANOI_MAX_BOUNDS,
      maxBoundsViscosity: 0.8,
      scrollWheelZoom: mode === 'full',
      attributionControl: true,
    });

    map.attributionControl.setPrefix(false);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    placesLayerRef.current = L.layerGroup().addTo(map);
    searchLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => map.invalidateSize())
        : null;
    if (resizeObserver && containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      clearTimeout(timer);
      if (resizeObserver) resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      placesLayerRef.current = null;
      searchLayerRef.current = null;
      routeLayerRef.current = null;
    };
  }, [shouldMount]);

  // Allow clicking on map to adjust pin when draggablePin is enabled
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !draggablePin || !onPinMove) return;

    const handleClick = (e) => {
      onPinMove({ lat: e.latlng.lat, lng: e.latlng.lng });
    };
    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [draggablePin, onPinMove, shouldMount]);

  // Render editorial place markers
  useEffect(() => {
    const map = mapRef.current;
    const layer = placesLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    markerByIdRef.current = {};

    places.forEach((place) => {
      if (!Array.isArray(place.coords) || place.coords.length !== 2) return;
      const lat = Number(place.coords[0]);
      const lng = Number(place.coords[1]);
      if (Number.isNaN(lat) || Number.isNaN(lng)) return;

      const color = CATEGORY_META[place.category]?.color || '#1D1D1B';
      const isActive = place.id === activePlaceId;
      const marker = L.marker([lat, lng], {
        icon: createEditorialPinIcon(color, isActive),
      });

      const imgSrc = assetUrl(place.image || '/images/stock/hanoi-old-quarter.webp');
      const gmapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

      const popupHtml = `
        <div>
          <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(place.name)}" width="260" height="110" style="width:100%;height:110px;object-fit:cover;display:block;filter:saturate(0.94);" />
          <div style="padding:12px;">
            <div style="font-size:11px;font-weight:600;color:#D23F3D;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:4px;">
              ${escapeHtml(place.category)} | ${escapeHtml(place.district || 'Hà Nội')}
            </div>
            <div style="font-family:'Be Vietnam Pro',system-ui,sans-serif;font-size:15px;font-weight:700;color:#1D1D1B;margin-bottom:6px;line-height:1.3;">
              ${escapeHtml(place.name)}
            </div>
            <p style="font-size:12px;color:#666660;line-height:1.5;margin:0 0 10px 0;">
              ${escapeHtml(place.shortStory)}
            </p>
            <div style="display:flex;flex-direction:column;gap:6px;">
              ${
                onOpenDetail
                  ? `<button type="button" data-place-detail style="width:100%;padding:7px 10px;background:#1D1D1B;color:#FFFFFF;border:none;border-radius:4px;font-size:12px;font-weight:500;cursor:pointer;">
                      Đọc bài viết →
                    </button>`
                  : ''
              }
              <a href="${escapeHtml(gmapsUrl)}" target="_blank" rel="noopener noreferrer" style="display:block;text-align:center;width:100%;padding:6px 10px;background:#F7F7F5;color:#1D1D1B;border:1px solid #004b3F;border-radius:4px;font-size:11px;font-weight:500;text-decoration:none;">
                Chỉ đường Google Maps
              </a>
            </div>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml, {
        className: 'editorial-popup',
        maxWidth: 270,
        autoPanPaddingTopLeft: [30, 36],
        autoPanPaddingBottomRight: [30, 24],
      });

      marker.on('click', () => {
        if (onSelectPlace) onSelectPlace(place);
      });

      marker.on('popupopen', (e) => {
        const popupEl = e.popup.getElement();
        if (!popupEl || !onOpenDetail) return;
        const btn = popupEl.querySelector('[data-place-detail]');
        if (btn) {
          btn.onclick = () => onOpenDetail(place);
        }
      });

      marker.addTo(layer);
      markerByIdRef.current[place.id] = marker;
    });

    if (activePlaceId && markerByIdRef.current[activePlaceId]) {
      const target = places.find((p) => p.id === activePlaceId);
      const targetMarker = markerByIdRef.current[activePlaceId];
      if (target && Array.isArray(target.coords)) {
        map.stop();
        map.setView([Number(target.coords[0]) + 0.0032, Number(target.coords[1])], 15, {
          animate: true,
        });
        targetMarker.openPopup();
      }
    }
  }, [places, activePlaceId, onSelectPlace, onOpenDetail, shouldMount]);

  // Smooth flyTo for Scrollytelling focusCoords
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !Array.isArray(focusCoords) || focusCoords.length !== 2) return;
    map.flyTo([Number(focusCoords[0]), Number(focusCoords[1])], mode === 'story' ? 14 : 15, {
      duration: 0.8,
    });
  }, [focusCoords, mode, shouldMount]);

  // GoGoDuk search pin / draggable admin-contribute pin
  useEffect(() => {
    const map = mapRef.current;
    const layer = searchLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    if (!searchPin) return;

    const lat = Number(searchPin.lat);
    const lng = Number(searchPin.lon ?? searchPin.lng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return;

    const marker = L.marker([lat, lng], {
      icon: createSearchPinIcon(),
      draggable: Boolean(draggablePin),
    });

    if (draggablePin && onPinMove) {
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onPinMove({ lat: pos.lat, lng: pos.lng });
      });
    }

    const popupHtml = `
      <div style="padding:12px;">
        <div style="font-size:10px;font-weight:600;color:#D23F3D;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:4px;">
          Vị trí vừa tìm
        </div>
        <div style="font-family:'Be Vietnam Pro',system-ui,sans-serif;font-size:15px;font-weight:700;color:#1D1D1B;margin-bottom:4px;">
          ${escapeHtml(searchPin.name || 'Địa chỉ đã chọn')}
        </div>
        <div style="font-size:12px;color:#666660;line-height:1.45;">
          ${escapeHtml(searchPin.address || '')}
        </div>
      </div>
    `;

    marker.bindPopup(popupHtml, {
      className: 'editorial-popup',
      maxWidth: 250,
    });
    marker.addTo(layer);

    if (mode === 'full') {
      map.flyTo([lat, lng], 16, { duration: 0.8 });
      marker.openPopup();
    } else {
      map.setView([lat, lng], 16);
    }
  }, [searchPin, mode, draggablePin, onPinMove, shouldMount]);

  // Gemini Itinerary routeStops (numbered 01, 02, 03 + dashed polyline)
  useEffect(() => {
    const map = mapRef.current;
    const layer = routeLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    const validStops = (routeStops || [])
      .map((s, idx) => ({
        ...s,
        orderNum: s.order || idx + 1,
        latNum: Number(s.lat),
        lngNum: Number(s.lng ?? s.lon),
      }))
      .filter((s) => !Number.isNaN(s.latNum) && !Number.isNaN(s.lngNum) && s.latNum !== 0 && s.lngNum !== 0);

    if (validStops.length === 0) return;

    const coords = validStops.map((s) => [s.latNum, s.lngNum]);

    if (coords.length >= 2) {
      L.polyline(coords, {
        color: '#D23F3D',
        weight: 2,
        dashArray: '6, 6',
        opacity: 0.85,
      }).addTo(layer);
    }

    validStops.forEach((stop) => {
      const marker = L.marker([stop.latNum, stop.lngNum], {
        icon: createNumberedPinIcon(stop.orderNum),
      });
      marker.bindPopup(
        `<div style="padding:10px 12px;">
          <div style="font-size:10px;font-weight:700;color:#D23F3D;text-transform:uppercase;letter-spacing:0.05em;">
            Chặng ${String(stop.orderNum).padStart(2, '0')} ${stop.time ? `| ${escapeHtml(stop.time)}` : ''}
          </div>
          <div style="font-family:'Be Vietnam Pro',system-ui,sans-serif;font-size:14px;font-weight:700;color:#1D1D1B;margin-top:2px;">
            ${escapeHtml(stop.placeName)}
          </div>
          ${
            stop.address
              ? `<div style="font-size:11px;color:#666660;margin-top:2px;">${escapeHtml(stop.address)}</div>`
              : ''
          }
        </div>`,
        { className: 'editorial-popup', maxWidth: 240 }
      );
      marker.addTo(layer);
    });

    if (coords.length === 1) {
      map.setView(coords[0], 15);
    } else {
      map.fitBounds(L.latLngBounds(coords), { padding: [40, 40], maxZoom: 15 });
    }
  }, [routeStops, shouldMount]);

  return (
    <div ref={wrapperRef} className={`w-full ${heightClass}`}>
      {shouldMount ? (
        <div
          ref={containerRef}
          className="hanoi-editorial-map w-full h-full rounded border border-[#004b3F] bg-[#F7F7F5] z-0"
          aria-label="Bản đồ số Hà Nội"
        />
      ) : (
        <div className="w-full h-full rounded border border-[#004b3F] bg-[#F7F7F5] flex items-center justify-center text-xs text-[#666660]">
          Đang chuẩn bị bản đồ Hà Nội...
        </div>
      )}
    </div>
  );
}

export default function HanoiMap(props) {
  return (
    <MapErrorBoundary heightClass={props.heightClass}>
      <HanoiMapInner {...props} />
    </MapErrorBoundary>
  );
}
