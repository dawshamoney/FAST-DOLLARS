import React from 'react';
import { freshUrl } from './recovery.js';

export default class ErrorBoundary extends React.Component {
  state = { failed:false };
  static getDerivedStateFromError() { return { failed:true }; }
  componentDidCatch(error, info) { console.error('The application could not render', error, info); }
  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="app-error" role="alert" dir="rtl"><div><span>رُوح</span><h1>تعذّر فتح الصفحة</h1><p>قد يكون الاتصال متقطعًا أو كانت الصفحة مفتوحة أثناء نشر تحديث. أعد تحميل النسخة الجديدة، وإذا استمرت المشكلة جرّب متصفحًا آخر.</p><button onClick={() => window.location.replace(freshUrl(window.location.href))}>إعادة تحميل الصفحة</button><a href={import.meta.env.BASE_URL}>العودة للرئيسية</a></div></main>;
  }
}
