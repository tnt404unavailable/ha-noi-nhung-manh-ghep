import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import { CATEGORY_META } from '../data/places';
import MapErrorBoundary from './MapErrorBoundary';
import { assetUrl } from '../lib/assetUrl';

const OPENFREEMAP_STYLE = 'https://tiles.openfreemap.org/styles/positron';
const OSM_RASTER_FALLBACK_STYLE = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '&copy; OpenStreetMap contributors',
    },
  },
  layers: [
    {
      id: 'osm-tiles',
      type: 'raster',
      source: 'osm',
      paint: {
        'raster-saturation': -0.25,
        'raster-contrast': -0.05,
        'raster-brightness-min': 0.03,
      },
    },
  ],
};
const HOAN_KIEM_LNG_LAT = [105.8542, 21.0285];

function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function createPinElement(color, isActive = false) {
  const el = document.createElement('button');
  el.type = 'button';
  const size = isActive ? 18 : 13;
  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  el.style.borderRadius = '9999px';
  el.style.backgroundColor = isActive ? '#BD2333' : color;
  el.style.border = '2px solid #FFFFFF';
  el.style.boxShadow = isActive
    ? '0 0 0 3px rgba(189, 35, 51, 0.25), 0 1px 4px rgba(0,0,0,0.2)'
    : '0 1px 3px rgba(0,0,0,0.25)';
  el.style.cursor = 'pointer';
  el.setAttribute('aria-label', 'Ghim địa điểm');
  return el;
}

function createSearchPinElement() {
  const el = document.createElement('div');
  el.style.width = '20px';
  el.style.height = '20px';
  el.style.borderRadius = '9999px';
  el.style.backgroundColor = '#BD2333';
  el.style.border = '2.5px solid #FFFFFF';
  el.style.boxShadow = '0 0 0 4px rgba(189, 35, 51, 0.25), 0 2px 6px rgba(0,0,0,0.25)';
  el.style.cursor = 'pointer';
  return el;
}

function createNumberedPinElement(num) {
  const el = document.createElement('button');
  el.type = 'button';
  el.textContent = String(num);
  el.style.width = '24px';
  el.style.height = '24px';
  el.style.borderRadius = '9999px';
  el.style.backgroundColor = '#BD2333';
  el.style.color = '#FFFFFF';
  el.style.fontFamily = "'Be Vietnam Pro', system-ui, sans-serif";
  el.style.fontSize = '11px';
  el.style.fontWeight = '700';
  el.style.border = '2px solid #FFFFFF';
  el.style.boxShadow = '0 2px 6px rgba(0,0,0,0.28)';
  el.style.display = 'flex';
  el.style.alignItems = 'center';
  el.style.justifyContent = 'center';
  el.style.cursor = 'pointer';
  return el;
}

function HanoiMapInner({
  places = [],
  activePlaceId = null,
  focusCoords = null,
  searchPin = null,
  routeStops = [],
  mode = 'full',
  lazy = false,
  heightClass = 'h-[420px]',
  onSelectPlace,
  onOpenDetail,
}) {
  const wrapperRef = useRef(null);
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const markerByIdRef = useRef({});
  const searchMarkerRef = useRef(null);
  const routeMarkersRef = useRef([]);
  const [shouldMount, setShouldMount] = useState(!lazy);

  // Lazy-mount heavy WebGL map via IntersectionObserver when requested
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

  useEffect(() => {
    if (!shouldMount || !containerRef.current || mapRef.current) return;

    const initialCenter = focusCoords
      ? [focusCoords[1], focusCoords[0]]
      : HOAN_KIEM_LNG_LAT;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: OPENFREEMAP_STYLE,
      center: initialCenter,
      zoom: mode === 'story' ? 13.5 : mode === 'preview' ? 13 : 13.5,
      attributionControl: true,
    });

    if (mode !== 'full') {
      map.scrollZoom.disable();
    } else {
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
    }

    let switchedToFallback = false;
    map.on('load', () => {
      map.resize();
    });
    map.on('error', (e) => {
      if (switchedToFallback) return;
      const msg = String(e?.error?.message || '');
      if (
        e?.sourceId === 'openmaptiles' ||
        msg.includes('openfreemap') ||
        msg.includes('Failed to fetch') ||
        msg.includes('tile')
      ) {
        switchedToFallback = true;
        map.setStyle(OSM_RASTER_FALLBACK_STYLE);
      }
    });

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => map.resize())
        : null;
    if (resizeObserver && containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    mapRef.current = map;

    return () => {
      if (resizeObserver) resizeObserver.disconnect();
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      if (searchMarkerRef.current) {
        searchMarkerRef.current.remove();
        searchMarkerRef.current = null;
      }
      routeMarkersRef.current.forEach((m) => m.remove());
      routeMarkersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, [shouldMount]);

  // Render editorial place markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    markerByIdRef.current = {};

    places.forEach((place) => {
      const color = CATEGORY_META[place.category]?.color || '#1D1D1B';
      const isActive = place.id === activePlaceId;
      const el = createPinElement(color, isActive);

      const popupNode = document.createElement('div');
      popupNode.innerHTML = `
        <img src="${escapeHtml(assetUrl(place.image))}" alt="${escapeHtml(place.name)}" width="260" height="110" style="width:100%;height:110px;object-fit:cover;display:block;filter:saturate(0.94);" />
        <div style="padding:12px;">
          <div style="font-size:11px;font-weight:600;color:#BD2333;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:4px;">
            ${escapeHtml(place.category)} | ${escapeHtml(place.district || 'Hà Nội')}
          </div>
          <div style="font-family:'Playfair Display',Georgia,serif;font-size:16px;font-weight:600;color:#1D1D1B;margin-bottom:6px;line-height:1.3;">
            ${escapeHtml(place.name)}
          </div>
          <p style="font-size:12px;color:#666660;line-height:1.5;margin:0 0 10px 0;">
            ${escapeHtml(place.shortStory)}
          </p>
          ${
            onOpenDetail
              ? `<button type="button" data-place-detail style="width:100%;padding:7px 10px;background:#1D1D1B;color:#FFFFFF;border:none;border-radius:4px;font-size:12px;font-weight:500;cursor:pointer;">
                  Đọc chi tiết →
                </button>`
              : ''
          }
        </div>
      `;

      if (onOpenDetail) {
        const btn = popupNode.querySelector('[data-place-detail]');
        if (btn) btn.addEventListener('click', () => onOpenDetail(place));
      }

      const popup = new maplibregl.Popup({
        className: 'editorial-popup',
        maxWidth: '270px',
        offset: 12,
      }).setDOMContent(popupNode);

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([place.coords[1], place.coords[0]])
        .setPopup(popup)
        .addTo(map);

      el.addEventListener('click', () => {
        if (onSelectPlace) onSelectPlace(place);
      });

      markersRef.current.push(marker);
      markerByIdRef.current[place.id] = marker;
    });

    if (activePlaceId && markerByIdRef.current[activePlaceId]) {
      const target = places.find((p) => p.id === activePlaceId);
      const targetMarker = markerByIdRef.current[activePlaceId];
      if (target) {
        map.flyTo({
          center: [target.coords[1], target.coords[0] + 0.0025],
          zoom: 14.8,
          duration: 700,
        });
        if (!targetMarker.getPopup().isOpen()) {
          targetMarker.togglePopup();
        }
      }
    }
  }, [places, activePlaceId, onSelectPlace, onOpenDetail, shouldMount]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusCoords) return;
    map.flyTo({
      center: [focusCoords[1], focusCoords[0]],
      zoom: mode === 'story' ? 14 : 15,
      duration: 800,
    });
  }, [focusCoords, mode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (searchMarkerRef.current) {
      searchMarkerRef.current.remove();
      searchMarkerRef.current = null;
    }

    if (!searchPin || typeof searchPin.lat !== 'number' || typeof searchPin.lon !== 'number') {
      return;
    }

    const popup = new maplibregl.Popup({
      className: 'editorial-popup',
      maxWidth: '250px',
      offset: 14,
    }).setHTML(`
      <div style="padding:12px;">
        <div style="font-size:10px;font-weight:600;color:#BD2333;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:4px;">
          Vị trí vừa tìm
        </div>
        <div style="font-family:'Playfair Display',Georgia,serif;font-size:15px;font-weight:600;color:#1D1D1B;margin-bottom:4px;">
          ${escapeHtml(searchPin.name || 'Địa chỉ đã chọn')}
        </div>
        <div style="font-size:12px;color:#666660;line-height:1.45;">
          ${escapeHtml(searchPin.address || '')}
        </div>
      </div>
    `);

    const marker = new maplibregl.Marker({ element: createSearchPinElement() })
      .setLngLat([searchPin.lon, searchPin.lat])
      .setPopup(popup)
      .addTo(map);

    searchMarkerRef.current = marker;
    map.flyTo({
      center: [searchPin.lon, searchPin.lat],
      zoom: 15.5,
      duration: 900,
    });
    if (mode === 'full') {
      marker.togglePopup();
    }
  }, [searchPin, mode, shouldMount]);

  // Numbered itinerary route pins + dashed polyline
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    routeMarkersRef.current.forEach((m) => m.remove());
    routeMarkersRef.current = [];

    const validStops = (routeStops || []).filter(
      (s) => typeof s.lat === 'number' && typeof s.lng === 'number'
    );

    const drawRouteLayer = () => {
      if (!map.getStyle()) return;
      const sourceId = 'itinerary-route-src';
      const layerId = 'itinerary-route-line';
      const coords = validStops.map((s) => [s.lng, s.lat]);

      const geojson = {
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: coords,
        },
      };

      if (map.getSource(sourceId)) {
        map.getSource(sourceId).setData(geojson);
      } else if (coords.length >= 2) {
        map.addSource(sourceId, { type: 'geojson', data: geojson });
        map.addLayer({
          id: layerId,
          type: 'line',
          source: sourceId,
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#BD2333',
            'line-width': 2,
            'line-dasharray': [2.5, 2.5],
            'line-opacity': 0.85,
          },
        });
      }
    };

    if (map.isStyleLoaded()) {
      drawRouteLayer();
    } else {
      map.once('load', drawRouteLayer);
    }

    if (validStops.length === 0) return;

    const bounds = new maplibregl.LngLatBounds();
    validStops.forEach((stop, idx) => {
      const el = createNumberedPinElement(stop.order || idx + 1);
      const popup = new maplibregl.Popup({
        className: 'editorial-popup',
        maxWidth: '240px',
        offset: 12,
      }).setHTML(`
        <div style="padding:10px 12px;">
          <div style="font-size:10px;font-weight:700;color:#BD2333;text-transform:uppercase;letter-spacing:0.05em;">
            Chặng 0${escapeHtml(String(stop.order || idx + 1))} ${stop.time ? `| ${escapeHtml(stop.time)}` : ''}
          </div>
          <div style="font-family:'Playfair Display',Georgia,serif;font-size:14px;font-weight:600;color:#1D1D1B;margin-top:2px;">
            ${escapeHtml(stop.placeName)}
          </div>
          ${
            stop.address
              ? `<div style="font-size:11px;color:#666660;margin-top:2px;">${escapeHtml(stop.address)}</div>`
              : ''
          }
        </div>
      `);

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([stop.lng, stop.lat])
        .setPopup(popup)
        .addTo(map);
      routeMarkersRef.current.push(marker);
      bounds.extend([stop.lng, stop.lat]);
    });

    if (validStops.length === 1) {
      map.flyTo({ center: [validStops[0].lng, validStops[0].lat], zoom: 14.5, duration: 700 });
    } else {
      map.fitBounds(bounds, { padding: 48, maxZoom: 15, duration: 700 });
    }
  }, [routeStops, shouldMount]);

  return (
    <div ref={wrapperRef} className={`w-full ${heightClass}`}>
      {shouldMount ? (
        <div
          ref={containerRef}
          className="w-full h-full rounded border border-[#E6E6E3] bg-[#F7F7F5]"
          aria-label="Bản đồ số Hà Nội"
        />
      ) : (
        <div className="w-full h-full rounded border border-[#E6E6E3] bg-[#F7F7F5] flex items-center justify-center text-xs text-[#666660]">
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
