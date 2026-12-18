import "./global.css";

import { createRoot, hydrateRoot } from "react-dom/client";
import { App } from "./App";

const container = document.getElementById("root");
if (!container) {
  throw new Error("Root element not found");
}

if (container.dataset.prerendered === "true") {
  hydrateRoot(container, <App />);
} else {
  createRoot(container).render(<App />);
}
