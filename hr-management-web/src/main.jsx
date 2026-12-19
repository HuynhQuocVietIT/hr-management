import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import './theme.css';
import App from './App';
import ThongBaoHost from './components/ThongBaoHost';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <ThongBaoHost />
    </BrowserRouter>
  </React.StrictMode>
);