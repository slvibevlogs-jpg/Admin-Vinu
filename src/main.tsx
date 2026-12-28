import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register PWA service worker immediately so Android/Chrome/Edge show the Admin App install prompt reliably
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(<App />);
