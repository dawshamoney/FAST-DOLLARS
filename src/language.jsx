import React, {createContext, useContext, useState} from 'react';
import {en} from './translations.js';
let language = 'ar';
const reverse = Object.fromEntries(Object.entries(en).map(([ar, english]) => [english, ar]));
export function tr(value) {
  if (typeof value !== 'string') return value;
  return language === 'en' ? (en[value] || value) : (reverse[value] || value);
}
export const LanguageContext = createContext('ar');
export function useLanguage() { return useContext(LanguageContext); }
export function LanguageProvider({children}) {
  const [lang, setLang] = useState(() => { try { return localStorage.getItem('rooh-language') === 'en' ? 'en' : 'ar'; } catch { return 'ar'; } });
  language = lang;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  const toggle = () => setLang(current => { const next = current === 'ar' ? 'en' : 'ar'; try { localStorage.setItem('rooh-language', next); } catch {} return next; });
  return <LanguageContext.Provider value={lang}>{children}<button className="language-switch" onClick={toggle} aria-label={lang === 'ar' ? 'Switch language to English' : 'التبديل إلى العربية'}>{lang === 'ar' ? 'English' : 'العربية'}</button></LanguageContext.Provider>;
}
