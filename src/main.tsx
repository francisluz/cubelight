import { installShortcutReveal } from './lib/shortcutReveal';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// iOS Safari only shows :active (the pressed look) once a touch listener exists.
document.addEventListener('touchstart', () => undefined, { passive: true });

installShortcutReveal();

createRoot(document.getElementById('root')!).render(<App />);

// Fade out the boot loader from index.html once the app has painted.
requestAnimationFrame(() => {
  const boot = document.getElementById('cl-boot');
  if (!boot) return;
  boot.classList.add('cl-done');
  boot.setAttribute('aria-hidden', 'true');
  window.setTimeout(() => boot.remove(), 400);
});
