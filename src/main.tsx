import { createRoot } from 'react-dom/client';
import App from './App';
import './App.css';

// StrictMode не используется: в режиме разработки он монтирует компоненты дважды,
// из-за чего тяжёлая 3D-модель скачивалась и обрабатывалась бы два раза.
createRoot(document.getElementById('root')!).render(<App />);
