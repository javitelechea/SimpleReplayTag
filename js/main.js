import { detectLang, setLang } from './i18n.js?v=24';
import { initApp } from './app.js?v=24';

setLang(detectLang());
initApp();

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
}
