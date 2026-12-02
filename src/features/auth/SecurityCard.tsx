// Server presentation: consistent headings and icons for security settings.
import type { ReactNode } from "react";
import WorkspaceIcon, { type WorkspaceIconName } from "@/features/auth/WorkspaceIcon";

export default function SecurityCard({ title, description, icon, children }: {
  title: string;
  description?: string;
  icon: WorkspaceIconName;
  children?: ReactNode;
}) {
  return (
    <section className="workspace-panel security-card">
      <div className="security-card-heading">
        <span className="security-card-icon"><WorkspaceIcon name={icon} /></span>
        <h3>{title}</h3>
      </div>
      {description && <p>{description}</p>}
      {children}
    </section>
  );
}
