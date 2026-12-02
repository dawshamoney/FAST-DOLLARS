import {tr, useLanguage, LanguageProvider} from './language.jsx';
import React, { Suspense, lazy, useState } from 'react';
import { createRoot } from 'react-dom/client';
import ErrorBoundary from './error-boundary.jsx';
import { installChunkRecovery } from './recovery.js';
import { ArrowDown, ArrowLeft, ArrowUpLeft, Compass, Feather, Globe2, Heart, Menu, MoonStar, MoveUpRight, Sparkles, UsersRound, Wind, X } from 'lucide-react';
const World = lazy(() => import('./world.jsx'));
const RealWorld = lazy(() => import('./real-world.jsx'));
const EarthExplorer = lazy(() => import('./earth.jsx'));
const SKIN_COLORS = ['#e8bda2', '#b68e79', '#825d4e', '#543b31'];
const OUTFIT_COLORS = ['#526e72', '#635380', '#326b73', '#925d56'];
import './style.css';

const isStaticPreview = import.meta.env.VITE_STATIC_MODE === 'true';
const features = [
  { icon: Compass, number: '01', title: 'اكتشف بلا حدود', text: 'أماكن تحلم بها، وآفاق جديدة تنتظرك. تحرّك على مهل، واستكشف بطريقتك.', label: 'متاح الآن · وادي البداية', image: 'rooh-explore.jpg' },
  { icon: UsersRound, number: '02', title: 'التقِ بأرواح تشبهك', text: 'لحظات حقيقية مع أناس حقيقيين. شارك الطريق، أو استمتع بالهدوء وحدك.', label: 'ضمن الرؤية القادمة', image: 'rooh-neon-world.jpg' },
  { icon: MoonStar, number: '03', title: 'اقترب من السكينة', text: 'مساحة اختيارية للتأمل والهدوء، تترك فيها ضجيج العالم خلفك للحظة.', label: 'ضمن الرؤية القادمة', image: 'rooh-serenity.jpg' },
];

function Brand({ onClick }) { return <button className="brand" onClick={onClick} aria-label={tr("رُوح — الصفحة الرئيسية")}><span className="brand-mark"><Sparkles size={20}/></span><span className="brand-word">{tr("رُوح")}<span>ROOH WORLD</span></span></button> }

function App() {
  useLanguage();
  const [world, setWorld] = useState(false);
  const [destination, setDestination] = useState(null);
  const [menu, setMenu] = useState(false);
  const [join, setJoin] = useState(false);
  const [name, setName] = useState('');
  const [appearance, setAppearance] = useState({ skin: SKIN_COLORS[1], outfit: OUTFIT_COLORS[0] });
  const [earth, setEarth] = useState(false);
  const enter = (e) => { e?.preventDefault(); setJoin(false); setWorld(true); };
  const closeMenu = () => setMenu(false);
  if (world && destination) return <Suspense fallback={<div className="loading-world">{tr("جارٍ تجهيز المكان…")}</div>}><RealWorld destination={destination} appearance={appearance} onExit={() => setDestination(null)} onTravel={setDestination}/></Suspense>;
  if (world) return <Suspense fallback={<div className="loading-world">{tr("لحظة واحدة... عالم رُوح يستعد لك ✦")}</div>}><World name={name.trim() || 'زائر'} appearance={appearance} onTravel={setDestination} onExit={() => setWorld(false)} /></Suspense>;
  return <div className="app-shell">
    <div className="hero-wrap" id="top">
      <header className="header container">
        <Brand onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}/>
        <nav className={`nav ${menu ? 'nav-open' : ''}`} aria-label={tr("القائمة الرئيسية")}>
          <a href="#top" onClick={closeMenu} className="active">{tr("الرئيسية")}</a>
          <a href="#about" onClick={closeMenu}>{tr("عن رُوح")}</a>
          <a href="#experience" onClick={closeMenu}>{tr("التجربة")}</a>
          <button className="nav-earth" onClick={() => { closeMenu(); setEarth(true); }}>{tr("خريطة الأرض")}</button>
          <a href="#vision" onClick={closeMenu}>{tr("رؤيتنا")}</a>
        </nav>
        <button className="header-cta" onClick={() => setJoin(true)}>{tr("ادخل العالم") + " "}<ArrowUpLeft size={15}/></button>
        <button className="menu-toggle" onClick={() => setMenu(!menu)} aria-label={menu ? tr("إغلاق القائمة") : tr("فتح القائمة")}>{menu ? <X/> : <Menu/>}</button>
      </header>
      <main className="hero container">
        <div className="hero-content">
          <div className="eyebrow"><span className="eyebrow-dot"/>{" " + tr("بوابتك إلى عالم جديد") + " "}<span className="eyebrow-line"/></div>
          <h1>{tr("عالمٌ يشبه")}<br/><span>{tr("ما تتخيله.")}</span></h1>
          <p className="hero-description">{tr("جرّب المشي قرب كورنيش الإسكندرية، أو اختر مكانًا من الخريطة. العالم مولّد من بيانات خرائط، وليس صورًا حقيقية للشارع.")}</p>
          <div className="hero-buttons"><button className="primary-button" onClick={() => setEarth(true)}>{tr("استكشف الإسكندرية") + " "}<ArrowLeft size={18}/></button><a className="text-button" href="#about"><span className="circle-arrow"><ArrowDown size={15}/></span>{" " + tr("اكتشف عالم رُوح")}</a></div>
          <button className="earth-hero-link" onClick={() => setEarth(true)}><Globe2 size={17}/>{" " + tr("استكشف خريطة الأرض") + " "}<span>{tr("اختر مكانًا لزيارته تجريبيًا")}</span></button>
          <div className="hero-caption"><span className="caption-spark">✦</span>{" " + tr("مشهد تفاعلي تجريبي · وليس صورة فوتوغرافية") + " "}<span className="caption-line"/></div>
        </div>
        <div className="hero-side" aria-hidden="true"><span>{tr("عَالَمٌ أَقْرَبُ إِلَيْكَ")}</span><div/><span>01 / 03</span></div>
        <div className="hero-bottom"><span>ROOH WORLD  /  AN OPEN BEGINNING</span><span className="scroll-cue">{tr("تَمَهَّل وَاسْتَكْشِف") + " "}<ArrowDown size={14}/></span></div>
      </main>
    </div>
    <section className="intro-section" id="about">
      <div className="container intro-grid">
        <div className="section-label"><span>01</span><i/>{" " + tr("عن العالم")}</div>
        <div className="intro-copy"><span className="small-gold">{tr("مَسَاحَةٌ لِكُلِّ مَا أَنْتَ عَلَيْهِ")}</span><h2>{tr("ليس مجرد عالم آخر،")}<br/><em>{tr("بل مساحة لتكون أنت.")}</em></h2><p>{tr("وسط عالم لا يتوقف، خلقنا فكرة رُوح: مكان يجمع حرية الاكتشاف، ودفء اللقاء، وهدوء اللحظة. عالم افتراضي رمزي، نصنعه خطوة بخطوة لنقترب فيه من أنفسنا ومن بعضنا.")}</p></div>
        <div className="intro-orbit" aria-hidden="true"><div className="orbit-ring ring-one"/><div className="orbit-ring ring-two"/><div className="orbit-core"><Sparkles size={30}/></div><span className="orbit-dot dot-one"/><span className="orbit-dot dot-two"/><small>SPACE TO JUST BE</small></div>
      </div>
    </section>
    <section className="features-section" id="experience">
      <div className="container"><div className="section-top"><div><div className="section-label"><span>02</span><i/>{" " + tr("استكشف التجربة")}</div><h2>{tr("عالمٌ على") + " "}<em>{tr("مقاس روحك.")}</em></h2><p>{tr("استكشف ما بدأناه، وتعرّف على ما نحلم ببنائه معًا.")}</p></div><span className="top-decoration">✳</span></div>
      <div className="feature-grid">{features.map(({ icon: Icon, number, title, text, label, image }) => <article className="feature-card" key={number} style={{ "--card-image": `url("${new URL(`${import.meta.env.BASE_URL}images/${image}`, document.baseURI).href}")` }}><div className="feature-top"><span className="feature-icon"><Icon size={22} strokeWidth={1.3}/></span><span className="feature-number">{number} / 03</span></div><div><h3>{tr(title)}</h3><p>{tr(text)}</p></div><div className="feature-bottom"><span>{tr(label)}</span><ArrowUpLeft size={16}/></div></article>)}</div>
      <div className="prototype-note"><Sparkles size={16}/><span>{tr("الصور تصوّر رؤيتنا وليست لقطات من العالم الحالي.") + " "}{isStaticPreview ? tr("نسخة تجريبية فردية للحركة والطيران. اللقاء والمحادثة سيعودان بعد ربط السيرفر.") : tr("نبدأ بخطوة صغيرة: النسخة الحالية تجربة أولية للحركة والطيران واللقاء، والعالم ما زال قيد البناء.")}</span></div>
      </div>
    </section>
    <section className="vision-section" id="vision"><div className="container vision-grid"><div className="vision-image"><div className="vision-image-inner"/><div className="vision-image-note"><span>{tr("رُوح")}</span><small>{tr("بداية شيء أجمل")}</small></div></div><div className="vision-copy"><div className="section-label light-label"><span>03</span><i/>{" " + tr("رؤيتنا")}</div><h2>{tr("نؤمن أن لكل روح")}<br/><em>{tr("مكانًا تنتمي إليه.")}</em></h2><p>{tr("نتخيّل عالمًا تمنحك فيه الرحلة حرية الاكتشاف والتواصل والتأمل، ومساحة اختيارية للسكينة والتذكّر. هذه بداية رمزية، لا تصوير للغيب ولا بديل عن العبادة.")}</p><button className="outline-button" onClick={() => setJoin(true)}>{tr("كن جزءًا من البداية") + " "}<ArrowUpLeft size={17}/></button></div></div></section>
    <section className="invitation"><div className="container invitation-inner"><div className="invitation-star">✳</div><div><span className="small-gold">{tr("خُطْوَةٌ وَاحِدَةٌ تَفْصِلُكَ")}</span><h2>{tr("مستعد تبدأ حكايتك؟")}</h2><p>{tr("عالم جديد، وبداية جديدة. تعال كما أنت.")}</p></div><button className="primary-button" onClick={() => setJoin(true)}>{tr("ادخل عالم رُوح") + " "}<ArrowLeft size={18}/></button></div></section>
    <footer className="footer"><div className="container footer-inner"><Brand onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}/><p>{tr("عالم افتراضي رمزي، ومساحة تتسع للجميع.")}</p><span>{tr("صُنِعَ بِهُدُوءٍ") + " "}<Heart size={13}/></span></div></footer>
    {join && <div className="modal-backdrop" onClick={() => setJoin(false)}><div className="join-modal" role="dialog" aria-modal="true" aria-labelledby="join-title" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setJoin(false)} aria-label={tr("إغلاق")}><X size={20}/></button><span className="join-icon"><Sparkles size={24}/></span><span className="small-gold">{tr("أَهْلًا بِكَ فِي رُوح")}</span><h2 id="join-title">{tr("كيف نناديك؟")}</h2><p>{isStaticPreview ? tr("اختر اسمًا لنفسك في التجربة الفردية.") : tr("اختر اسمًا تظهر به للآخرين في التجربة الأولية.")}</p><form onSubmit={enter}><label htmlFor="visitor-name">{tr("اسمك في العالم")}</label><input autoFocus id="visitor-name" maxLength="20" placeholder={tr("اكتب اسمك أو ادخل كزائر")} value={name} onChange={e => setName(e.target.value)}/><div className="appearance-options"><fieldset><legend>{tr("لون البشرة")}</legend><div className="color-options">{SKIN_COLORS.map((color, i) => <button key={color} type="button" className={`color-choice ${appearance.skin === color ? 'chosen' : ''}`} style={{background:color}} onClick={() => setAppearance(current => ({...current, skin:color}))} aria-label={`${tr("لون البشرة")} ${i+1}`} aria-pressed={appearance.skin === color}/>)}</div></fieldset><fieldset><legend>{tr("لون الملابس")}</legend><div className="color-options">{OUTFIT_COLORS.map((color, i) => <button key={color} type="button" className={`color-choice ${appearance.outfit === color ? 'chosen' : ''}`} style={{background:color}} onClick={() => setAppearance(current => ({...current, outfit:color}))} aria-label={`${tr("لون الملابس")} ${i+1}`} aria-pressed={appearance.outfit === color}/>)}</div></fieldset></div><p className="appearance-note">{tr("تخصيص أولي للألوان فقط، وليس إنشاء شخصية من صورتك. الاختيارات لهذه الجلسة وتظهر لك فقط.")}</p><p className="privacy-note">{isStaticPreview ? tr("هذه نسخة فردية مؤقتًا. الاسم يبقى في جلستك فقط، والتواصل مع الآخرين يحتاج ربط السيرفر لاحقًا.") : tr("الاسم والحركة والرسائل ظاهرة للموجودين في نفس العالم، ولا تُحفظ بعد انتهاء الجلسة. لا تشارك بيانات شخصية.")}</p><button className="primary-button full" type="submit">{tr("ادخل التجربة") + " "}<ArrowLeft size={17}/></button></form></div></div>}
    {earth && <Suspense fallback={<div className="earth-loading">{tr("جارٍ تجهيز مستكشف الأرض…")}</div>}><EarthExplorer onClose={() => setEarth(false)} onTravel={place => {setEarth(false);setDestination(place);setWorld(true);}}/></Suspense>}
  </div>;
}

installChunkRecovery();
createRoot(document.getElementById('root')).render(<LanguageProvider><ErrorBoundary><App/></ErrorBoundary></LanguageProvider>);
