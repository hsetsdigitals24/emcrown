// Client navigation: share permission-filtered links between the sidebar and mobile menu.
"use client";
import { usePathname } from "next/navigation";
import { ADMIN_COPY, workspaceDestinations } from "@/config/admin";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import WorkspaceLink from "@/features/auth/WorkspaceLink";
import type { AdminRole } from "@/types/auth";

export default function WorkspaceNav({ role, id, onNavigate }: { role: AdminRole; id?: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="workspace-navigation" id={id} aria-label={ADMIN_COPY.navigation}>
      <ul>
        {workspaceDestinations(role).map(item => (
          <li key={item.href}>
            <WorkspaceLink href={item.href} title={item.label} onClick={onNavigate}
              aria-current={pathname === item.href ? "page" : undefined}>
              <WorkspaceIcon name={item.icon} />
              <span className="workspace-link-label">{item.label}</span>
            </WorkspaceLink>
          </li>
        ))}
      </ul>
      <WorkspaceLink href="/" className="workspace-public" title={ADMIN_COPY.publicSite} onClick={onNavigate}>
        <WorkspaceIcon name="external" />
        <span className="workspace-link-label">{ADMIN_COPY.publicSite}</span>
      </WorkspaceLink>
    </nav>
  );
}
