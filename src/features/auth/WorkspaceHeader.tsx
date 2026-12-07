// Server header: organisation context, responsive navigation and the sign-out action.
import { AUTH_COPY } from "@/config/auth";
import { logoutAction } from "@/features/auth/actions";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import WorkspaceMobileMenu from "@/features/auth/WorkspaceMobileMenu";
import WorkspaceRouteContext from "@/features/auth/WorkspaceRouteContext";
import WorkspaceSidebarToggle from "@/features/auth/WorkspaceSidebarToggle";
import type { AdminRole, Permission } from "@/types/auth";

export default function WorkspaceHeader({ organisationName, role, permissions }: {
  organisationName: string; role: AdminRole; permissions: readonly Permission[];
}) {
  return (
    <header className="workspace-header">
      <div className="workspace-header-leading">
        <WorkspaceSidebarToggle />
        <WorkspaceMobileMenu role={role} permissions={permissions} />
        <WorkspaceRouteContext organisationName={organisationName} />
      </div>
      <div className="workspace-header-actions">
        <span className="workspace-session"><WorkspaceIcon name="shield" size={16} />{role.replaceAll("_", " ")}</span>
        <form action={logoutAction}>
          <button data-intent="secondary" className="admin-button admin-signout" type="submit">
            <WorkspaceIcon name="signOut" size={17} />{AUTH_COPY.logout}
          </button>
        </form>
      </div>
    </header>
  );
}
