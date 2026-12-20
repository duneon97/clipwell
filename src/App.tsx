import { Link, Route, Routes } from "react-router";
import { HomePage } from "./pages/HomePage";
import { BoardPage } from "./pages/BoardPage";
import { sentryEnabled } from "./instrument";

export default function App() {
  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true" />
          Clipwell
        </Link>
        <p className="topbar-note">Shared boards for links and notes. No account.</p>
      </header>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/b/:slug" element={<BoardPage />} />
        <Route
          path="*"
          element={
            <main className="setup">
              <h1>That page is not on a board</h1>
              <p>
                <Link to="/">Back to Clipwell</Link>
              </p>
            </main>
          }
        />
      </Routes>
      <footer className="footer">
        <span>Stored in Convex. Page text comes from Firecrawl.</span>
        <span>
          {sentryEnabled
            ? "Sentry is watching this browser."
            : "Sentry stays off until VITE_SENTRY_DSN is set."}
        </span>
      </footer>
    </div>
  );
}
