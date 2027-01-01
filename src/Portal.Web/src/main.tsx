import React from "react";
import { createRoot } from "react-dom/client";
import PortalAuthShell from "./auth/PortalAuthShell";
import "./index.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root application element");

createRoot(root).render(
  <React.StrictMode>
    <PortalAuthShell />
  </React.StrictMode>
);
