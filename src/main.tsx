import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { registerServiceWorker } from './lib/registerServiceWorker.ts';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

registerServiceWorker();
