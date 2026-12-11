import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './styles.css';
import { loadSite } from './site.js';

// Clean URLs (/contact). Hosts must serve index.html for unknown paths – see vercel.json / public/_redirects.
const render = () => createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);

// The admin area loads its own data; public pages wait for the saved content first.
if (window.location.pathname.startsWith('/admin')) render();
else loadSite().then(render);
