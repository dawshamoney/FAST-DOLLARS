import React, { useEffect, useRef, useState } from 'react';
import { Globe2, MapPin, X, Navigation, RotateCw } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import { parseCoordinates } from './coordinates.js';

// Starting points for the map; the geographic scene depends on external data availability.
const PLACES = [
  { name: 'الإسكندرية', country: 'مصر · الكورنيش', lat: 31.21439, lng: 29.91943 },
  { name: 'مكتبة الإسكندرية', country: 'مصر · قرب البحر', lat: 31.20889, lng: 29.90917 },
  { name: 'قلعة قايتباي', country: 'الإسكندرية · قرب البحر', lat: 31.2135, lng: 29.8854 },
  { name: 'كوبري ستانلي', country: 'الإسكندرية · الكورنيش', lat: 31.23502, lng: 29.94852 },
  { name: 'القاهرة', country: 'مصر', lat: 30.0444, lng: 31.2357 },
  { name: 'مكة المكرمة', country: 'السعودية', lat: 21.3891, lng: 39.8579 },
  { name: 'إسطنبول', country: 'تركيا', lat: 41.0082, lng: 28.9784 },
  { name: 'طوكيو', country: 'اليابان', lat: 35.6762, lng: 139.6503 },
  { name: 'ريو دي جانيرو', country: 'البرازيل', lat: -22.9068, lng: -43.1729 },
];

function MapView({ onTravel }) {
  const container = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const markerRef = useRef(null);
  const [selected, setSelected] = useState(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let canceled = false;
    let map;
    let observer;
    (async () => {
      try {
        const leaflet = await import('leaflet');
        const L = leaflet.default || leaflet;
        if (canceled) return;
        map = L.map(container.current, { zoomControl: false, worldCopyJump: true, minZoom: 2, maxZoom: 18 }).setView([25, 22], 2);
        mapRef.current = map;
        L.control.zoom({ position: 'topleft' }).addTo(map);
        const layer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 18, keepBuffer: 1, updateWhenIdle: true, referrerPolicy: 'strict-origin-when-cross-origin',
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>',
        }).addTo(map);
        layerRef.current = layer;
        layer.on('tileerror', () => setError(true));
        layer.on('tileload', () => setError(false));
        map.on('click', e => {
          if (markerRef.current) map.removeLayer(markerRef.current);
          markerRef.current = L.circleMarker(e.latlng, { radius: 7, color: '#f8ffff', weight: 2, fillColor: '#53dce8', fillOpacity: 1 }).addTo(map);
          setSelected({ name: 'المكان الذي اخترته', lat: Math.max(-84.9, Math.min(84.9, e.latlng.lat)), lng: ((e.latlng.lng + 180) % 360 + 360) % 360 - 180 });
        });
        observer = new ResizeObserver(() => map.invalidateSize({ pan: false }));
        observer.observe(container.current);
        setReady(true);
      } catch (e) {
        console.error('Unable to open the map', e);
        if (!canceled) setError(true);
      }
    })();
    return () => { canceled = true; observer?.disconnect(); map?.remove(); mapRef.current = null; layerRef.current = null; markerRef.current = null; };
  }, []);

  const go = place => {
    const map = mapRef.current;
    if (!map) return;
    if (markerRef.current) { map.removeLayer(markerRef.current); markerRef.current = null; }
    setSelected(place);
    map.setView([place.lat, place.lng], 15);
  };

  return <div className="earth-workspace">
    <aside className="earth-sidebar">
      <div className="earth-sidebar-heading"><span>استكشف الكوكب</span><h3>من أين تبدأ؟</h3><p>اختر مدينة، أو حرّك الخريطة واضغط على أي مكان.</p></div>
      <div className="earth-places">{PLACES.map(place => <button key={place.name} onClick={() => go(place)} disabled={!ready} className={selected?.name === place.name ? 'selected' : ''}><MapPin size={17}/><span><strong>{place.name}</strong><small>{place.country}</small></span><Navigation size={14}/></button>)}</div>
      {selected && <div className="earth-coordinates"><span>المكان المحدد</span><strong>{selected.name}</strong><small dir="ltr">{selected.lat.toFixed(4)}°, {selected.lng.toFixed(4)}°</small><button className="earth-travel" onClick={() => onTravel(selected)}>اذهب للمنطقة ثلاثية الأبعاد <Navigation size={15}/></button></div>}
    </aside>
    <div className="earth-map-wrap">
      <div className="earth-map" ref={container} aria-label="خريطة الأرض التفاعلية" />
      {!ready && !error && <div className="earth-map-status">جارٍ تجهيز الخريطة…</div>}
      {error && <div className="earth-map-status error" role="status">تعذّر تحميل بعض أجزاء الخريطة. تحقّق من الاتصال أو جرّب مرة أخرى. {ready ? <button onClick={() => { setError(false); layerRef.current?.redraw(); }}><RotateCw size={14}/> إعادة المحاولة</button> : <span> أغلق الخريطة وأعد فتحها للمحاولة مرة أخرى.</span>}</div>}
    </div>
  </div>;
}

function CoordinateEntry({onTravel}) {
  const [lat, setLat] = useState(''), [lng, setLng] = useState(''), [error, setError] = useState(false);
  return <details className="coordinate-entry"><summary>أو أدخل الإحداثيات مباشرة</summary>
    <form onSubmit={e => { e.preventDefault(); const coordinates = parseCoordinates(lat,lng); if (!coordinates) {setError(true); return;} setError(false); onTravel({name:'إحداثيات مختارة', ...coordinates}); }}>
      <label>خط العرض<input inputMode="decimal" dir="ltr" value={lat} onChange={e=>setLat(e.target.value)} placeholder="31.21439" /></label>
      <label>خط الطول<input inputMode="decimal" dir="ltr" value={lng} onChange={e=>setLng(e.target.value)} placeholder="29.91943" /></label>
      <button type="submit">اذهب إلى الإحداثيات</button>
      {error && <small role="alert">أدخل خط عرض بين −84.9 و84.9 وخط طول بين −180 و180.</small>}
    </form>
  </details>;
}

export default function EarthExplorer({ onClose, onTravel }) {
  const [consent, setConsent] = useState(false);
  useEffect(() => { const key = e => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, [onClose]);
  return <div className="earth-overlay" role="dialog" aria-modal="true" aria-labelledby="earth-title">
    <div className="earth-shell">
      <header className="earth-header"><div className="earth-heading"><span className="earth-icon"><Globe2 size={22}/></span><div><span>ROOH / EARTH EXPLORER</span><h2 id="earth-title">خريطة الأرض</h2></div></div><button className="earth-close" onClick={onClose} aria-label="إغلاق خريطة الأرض"><X size={20}/></button></header>
      <div className="earth-notice"><strong>اختر مكانًا وحاول زيارته ثلاثي الأبعاد.</strong> المباني والطرق تُولّد من بيانات خرائط وقد لا تطابق الواقع أو تتوفر لكل مكان.</div>
      {!consent ? <div className="earth-consent"><Globe2 size={42}/><span>نافذة على العالم</span><h3>استكشف أماكن حقيقية</h3><p>عند فتح الخريطة يتصل متصفحك بخوادم OpenStreetMap لتحميل الصور، وقد يرى المزوّد عنوان الإنترنت الخاص بك وعنوان الموقع. عند الذهاب إلى منطقة تُطلب بيانات من OpenFreeMap وAWS للتضاريس. لا نطلب موقعك الجغرافي.</p><button className="primary-button" onClick={() => onTravel(PLACES[0])} autoFocus>اذهب لكورنيش الإسكندرية <Navigation size={17}/></button><button className="earth-open-map" onClick={() => setConsent(true)}>أو اختر مكانًا آخر من الخريطة</button><CoordinateEntry onTravel={onTravel}/><small>الخدمة خارجية وتوافرها غير مضمون. لا توجد خرائط دون اتصال.</small></div> : <MapView onTravel={onTravel}/>}
    </div>
  </div>;
}
