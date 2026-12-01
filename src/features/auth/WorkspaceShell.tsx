// Server workspace shell: shared navigation and account context for every admin feature.
import type { ReactNode } from "react";
import AdminBrand from "@/features/auth/AdminBrand";
import WorkspaceNav from "@/features/auth/WorkspaceNav";
import WorkspaceHeader from "@/features/auth/WorkspaceHeader";
import type { AdminRole } from "@/types/auth";
import WorkspaceFrame from "@/features/auth/WorkspaceFrame";

export default function WorkspaceShell({ actor, children }: {
  actor: { role: AdminRole; organisationName: string }; children: ReactNode;
}) {
  const sidebar = (
    <aside className="workspace-sidebar">
      <AdminBrand href="/emcrown-admin" />
      <WorkspaceNav role={actor.role} id="workspace-navigation-sidebar" />
    </aside>
  );
  return (
    <WorkspaceFrame sidebar={sidebar}>
      <div className="workspace-main">
        <WorkspaceHeader organisationName={actor.organisationName} role={actor.role} />
        <div className="workspace-content">{children}</div>
      </div>
    </WorkspaceFrame>
  );
}
