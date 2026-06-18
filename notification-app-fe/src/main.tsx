import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { configureLogger } from "./middleware";
import { env } from "./config/env";

// Inject the runtime Bearer token into the logging middleware on startup.
// The token originates from validated environment config — never hardcoded.
configureLogger({ token: env.accessToken || undefined });

const container = document.getElementById("root");
if (!container) {
  throw new Error("Root container #root not found");
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
