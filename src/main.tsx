import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { enableGlobalDragDrop } from './utils/enableGlobalDragDrop';

enableGlobalDragDrop();

createRoot(document.getElementById('root')!).render(<App />);

if ('serviceWorker' in navigator && typeof window !== 'undefined') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Silently ignore SW registration errors in sandboxed/http previews
    });
  });
}
