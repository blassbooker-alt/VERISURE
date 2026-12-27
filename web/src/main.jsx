import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter } from "react-router-dom";
import App from "./App.jsx";
import { initializeThemePreference } from "./themeService.js";
import { initializeAccessibilityPreferences } from "./accessibilityService.js";
import "./styles.css";
import "./design-system.css";
import "./premium-redesign.css";
import "./feed-professional.css";
import "./food-delivery.css";
import "./fortalfy-experience.css";
import "./feed-timeline.css";
import "./feed-refinement.css";
import "./public-landing.css";
import "./visual-refinements.css";
import "./global-blue-redesign.css";
import "./blue-global-theme.css";
import "./fortalshop-marketplace.css";
import "./food-marketplace-upgrade.css";
import "./ux-polish.css";

initializeThemePreference();
initializeAccessibilityPreferences();

class StartupErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <main role="alert" style={{ minHeight: "100dvh", display: "grid", placeContent: "center", justifyItems: "center", gap: 12, padding: 24, color: "#102A4C", background: "#F3F7FC", textAlign: "center", fontFamily: "system-ui, sans-serif" }}>
      <strong style={{ fontSize: 22 }}>O Fortalfy demorou para abrir</strong>
      <span style={{ maxWidth: 320, lineHeight: 1.5 }}>Confira sua conexão e tente carregar a página novamente.</span>
      <button type="button" onClick={() => window.location.reload()} style={{ minHeight: 44, marginTop: 8, padding: "0 20px", border: 0, borderRadius: 12, color: "#FFFFFF", background: "#2767D8", font: "inherit", fontWeight: 700 }}>Tentar novamente</button>
    </main>;
  }
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <HashRouter>
      <StartupErrorBoundary><App /></StartupErrorBoundary>
    </HashRouter>
  </React.StrictMode>,
);
