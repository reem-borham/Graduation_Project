import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

// Preload Membra circuit typeface immediately so header circuit->normal transitions
// render with the real circuit glyphs from frame 0.
if (typeof document !== 'undefined' && 'fonts' in document) {
  void document.fonts.load('400 24px "Membra"');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
