// Client control: switch the desktop sidebar between labels and an icon rail.
"use client";
import { useContext } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { WorkspaceContext } from "@/features/auth/workspace-context";
import { ADMIN_COPY } from "@/config/admin";
export default function WorkspaceSidebarToggle() {
  const { collapsed, toggle } = useContext(WorkspaceContext);
  const label = collapsed ? ADMIN_COPY.showSidebar : ADMIN_COPY.hideSidebar;
  return <button type="button" className="workspace-sidebar-toggle" onClick={toggle} aria-label={label} title={label}
    aria-expanded={!collapsed} aria-controls="workspace-navigation-sidebar">
    {collapsed ? <PanelLeftOpen size={20} strokeWidth={1.75} aria-hidden="true" /> : <PanelLeftClose size={20} strokeWidth={1.75} aria-hidden="true" />}
  </button>;
}
