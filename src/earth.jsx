import {tr, useLanguage} from './language.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { Globe2, MapPin, X, Navigation, RotateCw, LocateFixed } from 'lucide-react';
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

// Photon is a best-effort public demo: explicit searches only, never autocomplete.
function PlaceSearch({onTravel}) {
  const lang = useLanguage();
  const [query,setQuery] = useState(''), [results,setResults] = useState([]), [message,setMessage] = useState(''), [busy,setBusy] = useState(false);
  const en = lang === 'en';
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  const search = async e => {
    e.preventDefault(); const q=query.trim(); if(q.length < 2 || busy) return;
    setBusy(true); setMessage(''); setResults([]);
    const controller = new AbortController(), timer=setTimeout(()=>controller.abort(),10000);
    try {
      const url=new URL('https://photon.komoot.io/api/'); url.searchParams.set('q',q); url.searchParams.set('limit','5'); url.searchParams.set('lang',en?'en':'default');
      const response=await fetch(url,{signal:controller.signal}); if(!response.ok) throw Error('search unavailable');
      const data=await response.json();
      const list=(data.features||[]).filter(f=>f.geometry?.type==='Point' && parseCoordinates(f.geometry.coordinates?.[1], f.geometry.coordinates?.[0])).map(f=>({name:[f.properties?.name,f.properties?.city,f.properties?.country].filter((v,i,a)=>v && a.indexOf(v)===i).join(', '), lng:f.geometry.coordinates[0], lat:f.geometry.coordinates[1], precise:true})).filter(p=>p.name);
      setResults(list); if(!list.length)setMessage('empty');
    } catch {setMessage('failed');} finally {clearTimeout(timer);setBusy(false);}
  };
  const locate = () => {
    if (message === 'locating') return;
    if (!navigator.geolocation) {setMessage('unsupported');return;}
    setMessage('locating');
    navigator.geolocation.getCurrentPosition(position=>{
      if (!alive.current) return;
      const point=parseCoordinates(position.coords.latitude,position.coords.longitude);
      if (!point) {setMessage('coverage');return;}
      setMessage('');onTravel({name:'موقعي التقريبي',...point,precise:true});
    },error=>{if (alive.current) setMessage(error.code===1?'denied':'location-failed');},{enableHighAccuracy:false,timeout:15000,maximumAge:30000});
  };
  const messages={empty:en?'No results. Try another name or use coordinates.':'لا توجد نتائج. جرّب اسمًا آخر أو استخدم الإحداثيات.',failed:en?'Search is unavailable. Try again or use the map and coordinates.':'البحث غير متاح. حاول مجددًا أو استخدم الخريطة والإحداثيات.',locating:en?'Waiting for browser location permission…':'في انتظار إذن الموقع من المتصفح…',unsupported:en?'Location is not supported by this browser.':'المتصفح لا يدعم تحديد الموقع.',coverage:en?'Your location is outside map coverage near the poles.':'موقعك خارج نطاق تغطية الخريطة قرب القطب.',denied:en?'Location permission was denied or blocked by the embedding site.':'رُفض إذن الموقع أو حجبته الصفحة المستضيفة.', 'location-failed':en?'Could not determine your location. Try coordinates.':'تعذّر تحديد الموقع. جرّب الإحداثيات.'};
  return <div className="place-search">
    <form onSubmit={search}><label htmlFor="place-query">{en?'Search a city or place':'ابحث عن مدينة أو مكان'}</label><div><input id="place-query" value={query} onChange={e=>setQuery(e.target.value)} maxLength={160} placeholder={en?'City, address or landmark':'مدينة أو عنوان أو معلم'}/><button type="submit" disabled={busy || query.trim().length<2}>{busy?'…':en?'Search':'بحث'}</button></div></form>
    <small>{en?'Search sends your query to Photon’s public demo (no availability guarantee). Do not enter private information.':'البحث يرسل النص إلى خدمة Photon التجريبية دون ضمان التوافر. لا تكتب معلومات خاصة.'}</small>
    {results.length>0 && <ul>{results.map((place,i)=><li key={i}><button onClick={()=>onTravel(place)}>{place.name}</button></li>)}</ul>}
    <button type="button" className="locate-button" disabled={message === 'locating'} onClick={locate}><LocateFixed size={15}/>{en?'Go to my location':'انتقل إلى موقعي'}</button>
    <small>{en?'Permission is requested only when pressed. Your location is approximate; a safe nearby point may be used.':'لن يُطلب الإذن إلا عند الضغط. الموقع تقريبي وقد تبدأ من نقطة آمنة قريبة.'}</small>
    {message && <p role="status">{messages[message]}</p>}
  </div>;
}

function MapView({ onTravel }) {
  useLanguage();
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
          setSelected({ name: tr("المكان الذي اخترته"), lat: Math.max(-84.9, Math.min(84.9, e.latlng.lat)), lng: ((e.latlng.lng + 180) % 360 + 360) % 360 - 180 });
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
      <div className="earth-sidebar-heading"><span>{tr("استكشف الكوكب")}</span><h3>{tr("من أين تبدأ؟")}</h3><p>{tr("اختر مدينة، أو حرّك الخريطة واضغط على أي مكان.")}</p></div>
      <PlaceSearch onTravel={onTravel}/><div className="earth-places">{PLACES.map(place => <button key={place.name} onClick={() => go(place)} disabled={!ready} className={selected?.name === place.name ? 'selected' : ''}><MapPin size={17}/><span><strong>{tr(place.name)}</strong><small>{tr(place.country)}</small></span><Navigation size={14}/></button>)}</div>
      {selected && <div className="earth-coordinates"><span>{tr("المكان المحدد")}</span><strong>{tr(selected.name)}</strong><small dir="ltr">{selected.lat.toFixed(4)}°, {selected.lng.toFixed(4)}°</small><button className="earth-travel" onClick={() => onTravel(selected)}>{tr("اذهب للمنطقة ثلاثية الأبعاد") + " "}<Navigation size={15}/></button></div>}
    </aside>
    <div className="earth-map-wrap">
      <div className="earth-map" ref={container} aria-label={tr("خريطة الأرض التفاعلية")} />
      {!ready && !error && <div className="earth-map-status">{tr("جارٍ تجهيز الخريطة…")}</div>}
      {error && <div className="earth-map-status error" role="status">{tr("تعذّر تحميل بعض أجزاء الخريطة. تحقّق من الاتصال أو جرّب مرة أخرى.") + " "}{ready ? <button onClick={() => { setError(false); layerRef.current?.redraw(); }}><RotateCw size={14}/>{" " + tr("إعادة المحاولة")}</button> : <span>{" " + tr("أغلق الخريطة وأعد فتحها للمحاولة مرة أخرى.")}</span>}</div>}
    </div>
  </div>;
}

function CoordinateEntry({onTravel}) {
  useLanguage();
  const [lat, setLat] = useState(''), [lng, setLng] = useState(''), [error, setError] = useState(false);
  return <details className="coordinate-entry"><summary>{tr("أو أدخل الإحداثيات مباشرة")}</summary>
    <form onSubmit={e => { e.preventDefault(); const coordinates = parseCoordinates(lat,lng); if (!coordinates) {setError(true); return;} setError(false); onTravel({name:tr("إحداثيات مختارة"), ...coordinates}); }}>
      <label>{tr("خط العرض")}<input inputMode="decimal" dir="ltr" value={lat} onChange={e=>setLat(e.target.value)} placeholder="31.21439" /></label>
      <label>{tr("خط الطول")}<input inputMode="decimal" dir="ltr" value={lng} onChange={e=>setLng(e.target.value)} placeholder="29.91943" /></label>
      <button type="submit">{tr("اذهب إلى الإحداثيات")}</button>
      {error && <small role="alert">{tr("أدخل خط عرض بين −84.9 و84.9 وخط طول بين −180 و180.")}</small>}
    </form>
  </details>;
}

export default function EarthExplorer({ onClose, onTravel }) {
  useLanguage();
  const [consent, setConsent] = useState(false);
  useEffect(() => { const key = e => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, [onClose]);
  return <div className="earth-overlay" role="dialog" aria-modal="true" aria-labelledby="earth-title">
    <div className="earth-shell">
      <header className="earth-header"><div className="earth-heading"><span className="earth-icon"><Globe2 size={22}/></span><div><span>ROOH / EARTH EXPLORER</span><h2 id="earth-title">{tr("خريطة الأرض")}</h2></div></div><button className="earth-close" onClick={onClose} aria-label={tr("إغلاق خريطة الأرض")}><X size={20}/></button></header>
      <div className="earth-notice"><strong>{tr("اختر مكانًا وحاول زيارته ثلاثي الأبعاد.")}</strong>{" " + tr("المباني والطرق تُولّد من بيانات خرائط وقد لا تطابق الواقع أو تتوفر لكل مكان.")}</div>
      {!consent ? <div className="earth-consent"><Globe2 size={42}/><span>{tr("نافذة على العالم")}</span><h3>{tr("استكشف أماكن حقيقية")}</h3><p>{tr("عند فتح الخريطة يتصل متصفحك بخوادم OpenStreetMap لتحميل الصور، وقد يرى المزوّد عنوان الإنترنت الخاص بك وعنوان الموقع. عند الذهاب إلى منطقة تُطلب بيانات من OpenFreeMap وAWS للتضاريس. لا يُطلب موقعك الجغرافي إلا عند الضغط على زر الموقع وموافقتك.")}</p><button className="primary-button" onClick={() => onTravel(PLACES[0])} autoFocus>{tr("اذهب لكورنيش الإسكندرية") + " "}<Navigation size={17}/></button><button className="earth-open-map" onClick={() => setConsent(true)}>{tr("أو اختر مكانًا آخر من الخريطة")}</button><PlaceSearch onTravel={onTravel}/><CoordinateEntry onTravel={onTravel}/><small>{tr("الخدمة خارجية وتوافرها غير مضمون. لا توجد خرائط دون اتصال.")}</small></div> : <MapView onTravel={onTravel}/>}
    </div>
  </div>;
}
