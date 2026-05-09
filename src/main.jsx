import React from "react";
import ReactDOM from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import AppRouter from "./AppRouter.jsx";
import ErrorBoundary from "./components/ErrorBoundary.tsx";
import { ToastProvider } from "./components/ui/Toast.tsx";
import { SettingsProvider } from "./hooks/useSettings";

import i18n from "./i18n";
import "./index.css";

window.onerror = (msg, src, line, col, err) => {
  const el = document.getElementById("root");
  if (el) el.innerHTML = `<pre style="padding:20px;color:red;font-size:12px">${msg}\n${src}:${line}:${col}\n${err?.stack || ""}</pre>`;
};

try {
  const root = ReactDOM.createRoot(document.getElementById("root"));
  root.render(
    <React.StrictMode>
      <ErrorBoundary>
        <I18nextProvider i18n={i18n}>
          <SettingsProvider>
            <ToastProvider>
              <AppRouter />
            </ToastProvider>
          </SettingsProvider>
        </I18nextProvider>
      </ErrorBoundary>
    </React.StrictMode>
  );
} catch (e) {
  document.getElementById("root").innerHTML = `<pre style="padding:20px;color:red;font-size:12px">${e.stack || e.message}</pre>`;
}

if (import.meta.hot) {
  import.meta.hot.accept();
}
