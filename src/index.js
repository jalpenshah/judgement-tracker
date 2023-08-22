import React from 'react';
import ReactDOM from 'react-dom/client';
import Application from './Application';
import "./assets/styles/normalize.css";
import "./assets/styles/global.css";

const root = ReactDOM.createRoot(document.getElementById('application'));
root.render(
  <React.StrictMode>
    <Application />
  </React.StrictMode>
);
