import React from 'react';
import {tr, LanguageContext} from './language.jsx';
import { freshUrl } from './recovery.js';

export default class ErrorBoundary extends React.Component {
  static contextType = LanguageContext;
  state = { failed:false };
  static getDerivedStateFromError() { return { failed:true }; }
  componentDidCatch(error, info) { console.error('The application could not render', error, info); }
  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="app-error" role="alert" dir={document.documentElement.dir}><div><span>{tr("رُوح")}</span><h1>{tr("تعذّر فتح الصفحة")}</h1><p>{tr("قد يكون الاتصال متقطعًا أو كانت الصفحة مفتوحة أثناء نشر تحديث. أعد تحميل النسخة الجديدة، وإذا استمرت المشكلة جرّب متصفحًا آخر.")}</p><button onClick={() => window.location.replace(freshUrl(window.location.href))}>{tr("إعادة تحميل الصفحة")}</button><a href={import.meta.env.BASE_URL}>{tr("العودة للرئيسية")}</a></div></main>;
  }
}
