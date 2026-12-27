import { useEffect, useState } from "react";
import { Check, ChevronRight, LayoutDashboard, LockKeyhole, Save, Settings2, ShieldCheck, Wrench } from "lucide-react";
import AdminConsole from "./AdminConsole";
import "./OwnerWorkspace.css";

type OwnerAppConfig = { homeTitle: string; homeSubtitle: string; hiddenTools: string[] };
const DEFAULT_CONFIG: OwnerAppConfig = { homeTitle: "", homeSubtitle: "", hiddenTools: [] };
const TOOLS = [
  "Care Threads", "ASK CARE CONNECTED", "Care Guide", "Symptom Guide", "Official Sources",
  "My Medicines", "Medicine Passport", "Scan & Upload", "Safety Check", "Medication Changes",
  "Health Tracker", "Health Timeline", "Health Calendar", "Health Map", "Tests & Reports",
  "Visit Prep", "Care Circle", "Safety Alerts", "Learn",
];

export default function OwnerWorkspace() {
  const [config, setConfig] = useState<OwnerAppConfig>(DEFAULT_CONFIG);
  const [tab, setTab] = useState<"interface" | "content">("interface");
  const [status, setStatus] = useState("Checking owner access…");
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/config", { credentials: "same-origin", headers: { accept: "application/json" } })
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.error || "owner_settings_unavailable");
        if (!active) return;
        const value = body.config || DEFAULT_CONFIG;
        setConfig({
          homeTitle: typeof value.homeTitle === "string" ? value.homeTitle : "",
          homeSubtitle: typeof value.homeSubtitle === "string" ? value.homeSubtitle : "",
          hiddenTools: Array.isArray(value.hiddenTools) ? value.hiddenTools.filter((name: unknown): name is string => typeof name === "string" && TOOLS.includes(name)) : [],
        });
        setReady(body.user?.role === "owner");
        setStatus(body.user?.role === "owner" ? "Owner access verified" : "Reviewer access is read-only");
      })
      .catch((error: unknown) => {
        if (active) {
          setReady(false);
          setStatus(error instanceof Error && error.message === "access_required"
            ? "Sign in with the owner account through Cloudflare Access."
            : "Owner controls are locked until Cloudflare Access and D1 are configured.");
        }
      });
    return () => { active = false; };
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const response = await fetch("/api/admin/config", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify(config),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "save_failed");
      setStatus("Your interface and tool settings are saved for all users.");
      window.dispatchEvent(new Event("carepath:owner-config-updated"));
    } catch {
      setStatus("Could not save these settings. Check owner access and the database binding.");
    } finally {
      setSaving(false);
    }
  };

  const toggleTool = (name: string) => setConfig((current) => ({
    ...current,
    hiddenTools: current.hiddenTools.includes(name)
      ? current.hiddenTools.filter((tool) => tool !== name)
      : [...current.hiddenTools, name],
  }));

  return <div className="cp-admin-page cp-owner-workspace">
    <header className="cp-admin-hero"><span className="cp-admin-mark"><LayoutDashboard size={24} /></span><div><span className="cp-eyebrow">OWNER ONLY · APP CONTROL</span><h1>CARE CONNECTED Owner Workspace</h1><p>Manage the welcome screen and choose which built-in tools users see.</p></div><span className={ready ? "cc-admin-ready" : "cc-admin-not-ready"}><i /> <LockKeyhole size={14} /> {status}</span></header>
    <nav className="cp-owner-tabs" aria-label="Owner workspace sections">
      <button className={tab === "interface" ? "active" : ""} onClick={() => setTab("interface")}><Settings2 size={16} /> Interface & tools</button>
      <button className={tab === "content" ? "active" : ""} onClick={() => setTab("content")}><ShieldCheck size={16} /> Learning content <ChevronRight size={14} /></button>
    </nav>
    {tab === "interface" ? <section className="cp-admin-editor cp-owner-settings">
      <div className="cp-admin-section-heading"><div><span className="cp-eyebrow">PUBLIC APP SETTINGS</span><h2>Make the workspace yours</h2></div><span className="cc-admin-release-badge"><Wrench size={14} /> Changes affect every visitor</span></div>
      <div className="cp-owner-brand-fields">
        <label>Home page heading (English)<input maxLength={100} value={config.homeTitle} disabled={!ready} placeholder="What can I help you understand today?" onChange={(event) => setConfig((current) => ({ ...current, homeTitle: event.target.value }))} /></label>
        <label>Home page introduction (English)<textarea maxLength={220} rows={3} value={config.homeSubtitle} disabled={!ready} placeholder="Ask a question, explore an idea, speak naturally, or share a document." onChange={(event) => setConfig((current) => ({ ...current, homeSubtitle: event.target.value }))} /></label>
      </div>
      <div className="cp-owner-tools-head"><div><span className="cp-eyebrow">BUILT-IN TOOLS</span><h2>Choose what users can see</h2><p>Turn a tool off to remove it from the app navigation. The tool remains in the project and can be turned back on.</p></div><strong>{TOOLS.length - config.hiddenTools.length} of {TOOLS.length} visible</strong></div>
      <div className="cp-owner-tool-list">{TOOLS.map((name) => {
        const visible = !config.hiddenTools.includes(name);
        return <label key={name} className="cp-owner-tool-row"><span><Wrench size={16} /><strong>{name}</strong></span><input type="checkbox" checked={visible} disabled={!ready} onChange={() => toggleTool(name)} aria-label={`${visible ? "Show" : "Hide"} ${name}`} /></label>;
      })}</div>
      <div className="cp-admin-form-actions"><button className="cp-button primary" disabled={!ready || saving} onClick={() => void save()}><Save size={16} /> {saving ? "Saving…" : "Save for all users"}</button><span className="cp-owner-status" role="status"><Check size={15} /> {status}</span></div>
      <p className="cp-owner-boundary"><LockKeyhole size={15} /> Only the owner can save these settings. Turning tools on or off changes navigation; adding a completely new tool still requires building and deploying its code.</p>
    </section> : <AdminConsole />}
  </div>;
}
