import "./index.css";
import App from "./App";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { Toaster } from "react-hot-toast";
import { store } from "./store/store";

// smooth bfcache transitions in dev
if (import.meta.env.DEV && typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {}, { passive: true });
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <App />
      {/* stays above the fullscreen map */}
      <Toaster position="top-right" containerStyle={{ zIndex: 10002 }} />
    </Provider>
  </StrictMode>,
);
