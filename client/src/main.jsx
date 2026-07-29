import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.js';
import { injectAuthInterceptors } from '@/api/authInterceptors';
import '@/styles/globals.css';

injectAuthInterceptors();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
