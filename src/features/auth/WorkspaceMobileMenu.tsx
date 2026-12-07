// Client menu: enhance the server-rendered mobile disclosure with a native modal.
"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ADMIN_COPY } from "@/config/admin";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import WorkspaceNav from "@/features/auth/WorkspaceNav";
import type { AdminRole, Permission } from "@/types/auth";

const subscribe = () => () => {};

export default function WorkspaceMobileMenu({ role, permissions }: { role: AdminRole; permissions: readonly Permission[] }) {
  const drawer = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const close = () => drawer.current?.close();

  useEffect(() => {
    // Match the breakpoint where the desktop sidebar becomes available.
    const desktop = window.matchMedia("(min-width: 48rem)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) close();
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <div className="workspace-mobile-menu">
      {ready ? <>
        <button type="button" className="workspace-mobile-trigger" aria-label={ADMIN_COPY.menu} aria-haspopup="dialog"
          aria-controls="workspace-mobile-drawer" aria-expanded={open}
          onClick={() => { drawer.current?.showModal(); setOpen(true); }}>
          <WorkspaceIcon name="menu" />
        </button>
        <dialog ref={drawer} id="workspace-mobile-drawer" className="workspace-mobile-drawer"
          aria-labelledby="workspace-drawer-title" onClose={() => setOpen(false)}
          onClick={event => { if (event.target === event.currentTarget) close(); }}>
          <div className="workspace-drawer-panel">
            <div className="workspace-drawer-heading">
              <h2 id="workspace-drawer-title">{ADMIN_COPY.workspace}</h2>
              <button type="button" autoFocus onClick={close} aria-label={ADMIN_COPY.closeMenu}>
                <WorkspaceIcon name="close" />
              </button>
            </div>
            <WorkspaceNav role={role} permissions={permissions} onNavigate={close} />
          </div>
        </dialog>
      </> : (
        <details className="workspace-mobile-fallback">
          <summary aria-label={ADMIN_COPY.menu}><WorkspaceIcon name="menu" /></summary>
          <WorkspaceNav role={role} permissions={permissions} />
        </details>
      )}
    </div>
  );
}
