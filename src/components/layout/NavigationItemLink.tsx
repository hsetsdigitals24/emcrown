// Client component: mark the current page or section as navigation changes.
"use client";
import Link from "@/components/layout/PublicLink";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type Props = {
  href: string;
  children: ReactNode;
  className?: string;
  currentPath?: string;
  label?: string;
  cmsField?: string;
  disclosure?: boolean;
};

function currentLink(href: string, pathname: string | null) {
  if (!pathname || !href.startsWith("/") || href.startsWith("//")) return;
  const linkPath = href.split(/[?#]/, 1)[0].replace(/\/$/, "") || "/";
  const activePath = pathname.replace(/\/$/, "") || "/";
  if (activePath === linkPath) return "page";
  if (linkPath !== "/" && activePath.startsWith(`${linkPath}/`)) return "location";
}

export default function NavigationItemLink({ href, children, className = "navigation-link", currentPath, label, cmsField, disclosure = false }: Props) {
  const pathname = usePathname();
  const current = currentLink(href, currentPath ?? pathname);

  return disclosure
    ? <summary className={className} aria-current={current} data-cms-field={cmsField}>{children}</summary>
    : <Link href={href} className={className} aria-label={label} aria-current={current} data-cms-field={cmsField}>{children}</Link>;
}
