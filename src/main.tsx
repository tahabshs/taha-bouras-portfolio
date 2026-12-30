import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App';
import './styles/index.css';

const root = document.getElementById('root')!;
// The production page already contains the HTML (see scripts/prerender.mjs).
if (root.firstElementChild) hydrateRoot(root, <App />);
else createRoot(root).render(<App />);
