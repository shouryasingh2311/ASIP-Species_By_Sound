import { AudioLines, ShieldCheck, Database, FolderOpen } from "lucide-react";
export default function HeaderBar({ cloud, mode, open, reset }) {
  return (
    <header>
      <button onClick={reset} className="brand">
        <AudioLines /> ASIP
      </button>
      <span className="pill">{mode || "Acoustic review"}</span>
      <div className="grow" />
      <span className="safe">
        <ShieldCheck />
        Zero-Location Policy Active · Local Audio Only
      </span>
      <span className={cloud ? "green" : "amber"}>
        <Database />
        {cloud ? "Cloud Synced: Supabase" : "Local Storage Fallback"}
      </span>
      <button onClick={open}>
        <FolderOpen />
        Records
      </button>
    </header>
  );
}
