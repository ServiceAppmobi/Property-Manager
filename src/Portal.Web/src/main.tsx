import React from "react";
import { createRoot } from "react-dom/client";
import PortalPreview from "./PortalPreview";
import "./index.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root application element");

createRoot(root).render(
  <React.StrictMode>
    <PortalPreview />
  </React.StrictMode>
);
