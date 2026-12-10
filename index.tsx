
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Count one visit per browser session for the owner's dashboard (no personal data is sent).
if (!sessionStorage.getItem('lingo-visit')) {
  sessionStorage.setItem('lingo-visit', '1');
  const referrer = document.referrer && new URL(document.referrer).host !== location.host ? document.referrer : '';
  navigator.sendBeacon?.('/api/visit', new Blob([JSON.stringify({ referrer })], { type: 'application/json' }));
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
