import '@fontsource-variable/fredoka';
import '@fontsource-variable/nunito';
import './style.css';
import { startApp } from './ui/app';

startApp(document.getElementById('app')!);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js');
  });
}
