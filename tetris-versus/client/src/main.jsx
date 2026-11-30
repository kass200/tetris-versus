import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './estilos.css';

// Único ponto de contato com a página: o React assume a partir do #root.
createRoot(document.getElementById('root')).render(<App />);
