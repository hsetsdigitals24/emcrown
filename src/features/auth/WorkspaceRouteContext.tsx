// Client breadcrumb: follow navigation inside the persistent workspace header.
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADMIN_COPY, ADMIN_NAV } from "@/config/admin";

export default function WorkspaceRouteContext({ organisationName }: { organisationName: string }) {
  const pathname = usePathname();
  const title = pathname === "/emcrown-admin" ? undefined : ADMIN_NAV.find(item => item.href === pathname)?.label;
  return (
    <nav aria-label={ADMIN_COPY.breadcrumb} className="workspace-breadcrumb">
      <Link href="/emcrown-admin" prefetch={false} className="workspace-organisation">
        <span>{organisationName}</span>
      </Link>
      {title && <><span className="workspace-breadcrumb-separator" aria-hidden="true">/</span>
        <span className="workspace-breadcrumb-current" aria-current="page">{title}</span></>}
    </nav>
  );
}
