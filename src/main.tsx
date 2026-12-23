import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { SavedPlansProvider } from './context/SavedPlansContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <SavedPlansProvider><App /></SavedPlansProvider>
    </AuthProvider>
  </React.StrictMode>
);
