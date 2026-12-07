import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/figtree';
import './styles/app.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { useApp } from './state/store';

registerSW({ immediate: true });

void useApp.getState().init();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
