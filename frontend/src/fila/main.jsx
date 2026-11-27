import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import FilaApp from "./FilaApp.jsx";
import { initPwa } from "../utils/pwa.js";
import "../index.css";

initPwa();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <FilaApp />
  </StrictMode>
);
