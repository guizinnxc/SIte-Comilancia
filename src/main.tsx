import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App";
import { startTracking } from "./lib/tracking";
import "./index.css";

startTracking();

const root = document.getElementById("root") as HTMLElement;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

// Com o HTML pré-renderizado, o React hidrata o que já está na tela; sem ele, monta do zero.
if (root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);
