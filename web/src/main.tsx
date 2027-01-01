import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import Home from "./Home.tsx";
import "./index.css";

function Site() {
  const [page, setPage] = useState(location.hash);

  useEffect(() => {
    const update = () => setPage(location.hash);
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);

  const analysis = page === "#analysis";

  return (
    <>
      <div className="topbar">
        <b>Dimuon Explorer</b>
        <a href="#home" aria-current={!analysis ? "page" : undefined}>Home</a>
        <a href="#analysis" aria-current={analysis ? "page" : undefined}>Analysis</a>
      </div>
      {!analysis && <Home />}
      {/* hidden, not removed, so a run isn't lost when you switch pages */}
      <div hidden={!analysis}><App /></div>
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode><Site /></StrictMode>,
);