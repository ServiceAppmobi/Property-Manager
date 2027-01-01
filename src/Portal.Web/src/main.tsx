import React from "react";
import { createRoot } from "react-dom/client";
import PortalGate from "./auth/PortalGate";
import "./index.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root application element");

createRoot(root).render(
  <React.StrictMode>
    <PortalGate />
  </React.StrictMode>
);
