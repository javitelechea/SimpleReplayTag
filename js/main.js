import { detectLang, setLang } from './i18n.js?v=27';
import { initApp } from './app.js?v=27';

setLang(detectLang());
initApp();

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
}
