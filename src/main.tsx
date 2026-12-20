import "./instrument";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import * as Sentry from "@sentry/react";
import App from "./App";
import { sentryEnabled } from "./instrument";
import "./index.css";

const convexUrl = import.meta.env.VITE_CONVEX_URL;
const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Clipwell could not find the page root.");
}

const root = createRoot(rootElement, {
  onUncaughtError: sentryEnabled ? Sentry.reactErrorHandler() : undefined,
  onCaughtError: sentryEnabled ? Sentry.reactErrorHandler() : undefined,
  onRecoverableError: sentryEnabled ? Sentry.reactErrorHandler() : undefined,
});

if (!convexUrl) {
  root.render(
    <main className="setup">
      <h1>Clipwell needs a Convex URL</h1>
      <p>
        Set <code>VITE_CONVEX_URL</code> and reload. Local development writes that
        value when <code>npx convex dev</code> starts.
      </p>
    </main>,
  );
} else {
  const convex = new ConvexReactClient(convexUrl);
  root.render(
    <StrictMode>
      <ConvexProvider client={convex}>
        <BrowserRouter>
          <Sentry.ErrorBoundary
            fallback={
              <main className="setup">
                <h1>Something broke on this page</h1>
                <p>Reload Clipwell and try the last action again.</p>
              </main>
            }
          >
            <App />
          </Sentry.ErrorBoundary>
        </BrowserRouter>
      </ConvexProvider>
    </StrictMode>,
  );
}
