import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import i18n from './i18n/config';
import { Auth0ProviderConfig } from './auth/auth0-config';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './components/Home';
import ChatBot from './components/ChatBot';
import Settings from './components/Settings';
import CheckoutReturn from './components/CheckoutReturn';
import DashBoard from './components/DashBoard';
import './styles/globals.css';
import Usage from './components/Usage';
import AllUsage from './components/AllUsage';
import Guide from './components/Guide';
import PublicUsage from './components/PublicUsage';
import TokenGenerator from './components/TokenGenerator';
import Agent from './components/Agent/AgentChat';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <I18nextProvider i18n={i18n}>
      <BrowserRouter>
        <Auth0ProviderConfig>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/chatbot" element={
              <ProtectedRoute>
                <ChatBot />
              </ProtectedRoute>
            } />
            <Route path="/agent" element={
              <ProtectedRoute>
                <Agent />
              </ProtectedRoute>
            } />
            <Route path="/settings" element={
              <ProtectedRoute>
                <Settings />
              </ProtectedRoute>
            } />
            <Route path="/guide" element={<Guide />} />
            <Route path="manage/dashboard" element={
              <ProtectedRoute>
                <DashBoard />
              </ProtectedRoute>
            } />
            <Route path="/usage" element={
              <ProtectedRoute>
                <Usage />
              </ProtectedRoute>
            } />
            <Route path="/all-usage" element={
              <ProtectedRoute>
                <AllUsage />
              </ProtectedRoute>
            } />
            <Route path="/token-generator" element={
              <ProtectedRoute>
                <TokenGenerator />
              </ProtectedRoute>
            } />
            <Route path="/return" element={<CheckoutReturn />} />
            <Route path="/token" element={<PublicUsage />} />
          </Routes>
        </Auth0ProviderConfig>
      </BrowserRouter>
    </I18nextProvider>
  </React.StrictMode>
);
