import '@fontsource-variable/fredoka';
import '@fontsource-variable/nunito';
import './styles/index.css';
import { startApp } from './app';

startApp(document.getElementById('app')!);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js');
  });
}
