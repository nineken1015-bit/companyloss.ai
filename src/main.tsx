import { Component, StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="card mx-auto mt-16 max-w-md text-center">
        <h1 className="text-xl font-extrabold">Алдаа гарлаа</h1>
        <p className="mt-2 text-muted">Хуудсыг дахин ачаална уу. Давтагдвал хадгалсан өгөгдөл эвдэрсэн байж болзошгүй.</p>
        <button type="button" className="btn-primary mt-4" onClick={() => location.reload()}>Дахин ачаалах</button>
        <button type="button" className="btn-danger ml-2 mt-4" onClick={() => { localStorage.removeItem("companyloss-ai:v1"); location.reload(); }}>Өгөгдөл цэвэрлэх</button>
      </div>
    );
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
