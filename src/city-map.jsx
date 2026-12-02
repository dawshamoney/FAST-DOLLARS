import {tr, useLanguage} from './language.jsx';
import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ArrowLeft, Footprints, Globe2, RotateCcw, X } from 'lucide-react';

maplibregl.setWorkerUrl(workerUrl);

// A streamed 3D map is separate from the bounded on-foot experience; no photos of street facades.
export default function CityMap({ destination, onClose, onWalk }) {
  useLanguage();
  const container = useRef(null), mapRef = useRef(null);
  const [coords, setCoords] = useState({lat: destination.lat, lng: destination.lng});
  const [status, setStatus] = useState(tr("نحمّل خريطة المدينة…"));
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let disposed = false, loaded = false, errors = 0, timer;
    setError(''); setStatus(tr("نحمّل خريطة المدينة…"));
    try {
      const map = new maplibregl.Map({ container:container.current, style:'https://tiles.openfreemap.org/styles/liberty',
        center:[destination.lng, destination.lat], zoom:16, pitch:60, bearing:-15, maxPitch:80,
        attributionControl: {compact: false}, canvasContextAttributes:{antialias:true} });
      mapRef.current = map;
      map.addControl(new maplibregl.NavigationControl({visualizePitch:true}), 'bottom-right');
      map.on('load', () => {
        if (disposed) return;
        const layers = map.getStyle().layers;
        if (!layers.some(layer => layer.type === 'fill-extrusion')) {
          const before = layers.find(layer => layer.type === 'symbol')?.id;
          map.addLayer({ id:'rooh-buildings-3d', type:'fill-extrusion', source:'openmaptiles', 'source-layer':'building', minzoom:14,
            filter:['!=', ['get','hide_3d'], true], paint:{'fill-extrusion-color':'#cfbfa9', 'fill-extrusion-height':['coalesce',['get','render_height'],5], 'fill-extrusion-base':['coalesce',['get','render_min_height'],0], 'fill-extrusion-opacity':0.9} }, before);
        }
        loaded = true; setStatus('');
      });
      map.on('idle', () => {
        if (disposed) return;
        const layers = map.getStyle().layers.filter(layer => layer.type === 'fill-extrusion').map(layer => layer.id);
        map.getCanvas().dataset.extrusions = String(layers.length);
        map.getCanvas().dataset.buildings = String(layers.length ? map.queryRenderedFeatures({layers}).length : 0);
      });
      map.on('webglcontextlost', () => { setStatus(''); setError(tr("المتصفح أوقف رسومات الخريطة. حاول إعادة تشغيلها أو افتحها من جهاز آخر.")); });
      map.on('moveend', () => { const c = map.getCenter(); setCoords({ lat:Math.max(-85, Math.min(85,c.lat)), lng:((c.lng+180)%360+360)%360-180 }); });
      map.on('error', event => {
        console.warn('City map:', event.error?.message || event.error);
        if (!loaded || ++errors >= 3) { setError(tr("تعذّر تحميل الخريطة أو بعض أجزائها. تحقق من الاتصال أو مانع المحتوى ثم حاول مرة أخرى.")); setStatus(''); }
      });
      timer = setTimeout(() => { if (!loaded && !disposed) { setStatus(''); setError(tr("تأخر تحميل الخريطة. تحقق من الاتصال أو مانع المحتوى ثم حاول مرة أخرى.")); } }, 20000);
      return () => { disposed = true; clearTimeout(timer); map.remove(); mapRef.current = null; };
    } catch (e) {
      console.error('Unable to start map', e); setStatus(''); setError(tr("المتصفح لم يتمكن من تشغيل الخريطة ثلاثية الأبعاد. جرّب متصفحًا أحدث أو جهازًا آخر."));
      return () => { disposed = true; clearTimeout(timer); };
    }
  }, [destination, attempt]);
  return <div className="city-map-screen" dir={document.documentElement.dir} role="dialog" aria-label={tr("استعراض المدينة ثلاثية الأبعاد")}>
    <div className="city-map-canvas" ref={container}/>
    <header className="city-map-header"><div><span><Globe2 size={15}/>{" " + tr("استعراض المدينة")}</span><strong>{tr(destination.name)}</strong></div><button onClick={onClose} aria-label={tr("إغلاق استعراض المدينة")}><X size={20}/></button></header>
    <div className="city-map-instructions"><strong>{tr("خريطة تفاعلية وليست تصويرًا للشارع")}</strong><span>{tr("اسحب للتحرك، قرّب بإصبعين أو العجلة، واستخدم أزرار الخريطة للدوران والإمالة.")}</span></div>
    {(status || error) && <div className="city-map-message" role={error ? 'alert' : 'status'}>{tr(error || status)}{error && <button onClick={() => setAttempt(n => n + 1)}><RotateCcw size={15}/>{" " + tr("إعادة المحاولة")}</button>}</div>}
    <div className="city-map-bottom"><div><span>{tr("المركز المختار")}</span><b dir="ltr">{coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}</b></div><button onClick={() => onWalk({name:tr("نقطة من الخريطة"), ...coords})}><Footprints size={18}/>{" " + tr("امشِ عند مركز الخريطة") + " "}<ArrowLeft size={16}/></button></div>
  </div>;
}
