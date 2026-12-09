import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./general-sans.css";
import App from "./App.jsx";
import "./apiCalls/axiosSetup";

// The PWA service worker is registered by vite-plugin-pwa (registerSW.js)
// and updates itself on each deploy (autoUpdate + skipWaiting), so it is no
// longer torn down on every load. Older builds kept per-user API responses in
// an "api-cache"; remove it so a shared device never shows someone else's data.
if (typeof caches !== "undefined") {
  caches.delete("api-cache").catch(() => {});
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
