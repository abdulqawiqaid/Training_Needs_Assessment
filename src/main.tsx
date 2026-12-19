import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import ParticipantSurvey from './components/ParticipantSurvey';
import './index.css';

const isParticipantRoute = window.location.pathname.replace(/\/+$/, '') === '/participant';
createRoot(document.getElementById('root')!).render(
  isParticipantRoute ? <ParticipantSurvey /> : <App />
);
