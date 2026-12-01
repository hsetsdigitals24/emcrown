// Client navigation: share permission-filtered links between the sidebar and mobile menu.
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADMIN_COPY, workspaceDestinations } from "@/config/admin";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import type { AdminRole } from "@/types/auth";

export default function WorkspaceNav({ role, id, onNavigate }: { role: AdminRole; id?: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="workspace-navigation" id={id} aria-label={ADMIN_COPY.navigation}>
      <ul>
        {workspaceDestinations(role).map(item => (
          <li key={item.href}>
            <Link href={item.href} prefetch={false} title={item.label} onClick={onNavigate}
              aria-current={pathname === item.href ? "page" : undefined}>
              <WorkspaceIcon name={item.icon} />
              <span className="workspace-link-label">{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/" prefetch={false} className="workspace-public" title={ADMIN_COPY.publicSite} onClick={onNavigate}>
        <WorkspaceIcon name="external" />
        <span className="workspace-link-label">{ADMIN_COPY.publicSite}</span>
      </Link>
    </nav>
  );
}
