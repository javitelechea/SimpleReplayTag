import { detectLang, setLang } from './i18n.js?v=26';
import { initApp } from './app.js?v=26';

setLang(detectLang());
initApp();

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
}
