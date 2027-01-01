import React from "react";
import ReactDOM from "react-dom/client";
import { ArrowUpRight, HeartPulse, ShieldCheck } from "lucide-react";
import OwnerWorkspace from "./components/OwnerWorkspace";
import "./index.css";
import "./admin-standalone.css";

const publicSite = import.meta.env.VITE_PUBLIC_APP_URL || "https://carepath-c63.pages.dev";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <div className="admin-standalone">
      <header className="admin-standalone-header">
        <a className="admin-standalone-brand" href="/" aria-label="CARE CONNECTED Owner Studio">
          <span><HeartPulse size={20} /></span>
          <span><strong>CARE CONNECTED</strong><small>OWNER STUDIO</small></span>
        </a>
        <div className="admin-standalone-protected"><ShieldCheck size={16} /> Protected owner access</div>
        <a className="admin-standalone-public-link" href={publicSite} target="_blank" rel="noreferrer">
          Open user website <ArrowUpRight size={15} />
        </a>
      </header>
      <main className="admin-standalone-main">
        <OwnerWorkspace />
      </main>
      <footer className="admin-standalone-footer">
        <span>Owner controls are separate from user health records.</span>
        <a href={publicSite} target="_blank" rel="noreferrer">Public CARE CONNECTED site <ArrowUpRight size={13} /></a>
      </footer>
    </div>
  </React.StrictMode>,
);
