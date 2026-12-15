import React from "react";
import MiscordShell from "./MiscordShell";

export class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "Unexpected UI error"
    };
  }

  componentDidCatch(error, info) {
    console.error("Miscord UI crash:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            background: "#08090d",
            color: "#f4f5f8",
            padding: 24,
            fontFamily: "system-ui, sans-serif"
          }}
        >
          <div style={{ maxWidth: 420, display: "grid", gap: 12 }}>
            <div style={{ fontSize: 15, fontWeight: 700 }}>Render fallback</div>
            <div style={{ fontSize: 12.5, color: "#94a3b8" }}>
              {this.state.errorMessage}
            </div>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: "" })}
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                border: "1px solid rgba(255,255,255,0.14)",
                background: "rgba(255,255,255,0.06)",
                color: "#fff",
                cursor: "pointer"
              }}
            >
              Reload view
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default function AppRoot(props) {
  return (
    <AppErrorBoundary>
      <MiscordShell {...props} />
    </AppErrorBoundary>
  );
}