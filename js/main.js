import { detectLang, setLang } from './i18n.js?v=25';
import { initApp } from './app.js?v=25';

setLang(detectLang());
initApp();

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
}
