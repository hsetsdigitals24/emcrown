// Shared native disclosure for a section of the physician editor.
import type { ReactNode } from "react";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";

export default function EditorSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="clinical-panel physician-disclosure physician-editor-section">
      <summary>{title}<WorkspaceIcon name="chevronDown" size={18} /></summary>
      <div className="physician-editor-section-body">{children}</div>
    </details>
  );
}
