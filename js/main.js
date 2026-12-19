import { detectLang, setLang } from './i18n.js?v=22';
import { initApp } from './app.js?v=22';

setLang(detectLang());
initApp();

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
}
