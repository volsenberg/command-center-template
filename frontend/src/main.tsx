import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/command-center.css";
import { App } from "@/App";

function ensurePortalRoot(): void {
  if (typeof document === "undefined") return;
  if (!document.getElementById("app-portal-root")) {
    const portal = document.createElement("div");
    portal.id = "app-portal-root";
    document.body.appendChild(portal);
  }
}

const container = document.getElementById("app-root");
if (container) {
  ensurePortalRoot();
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
