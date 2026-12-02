// Client link: crossing the physician route boundary applies the destination's document policy.
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { ADMIN_PHYSICIANS_PATH } from "@/config/admin";

export default function WorkspaceLink({ href, ...props }: ComponentProps<"a"> & { href: string }) {
  const pathname = usePathname();
  // The physician page allows linked HTTPS portraits through its document's CSP.
  if ((pathname === ADMIN_PHYSICIANS_PATH) !== (href === ADMIN_PHYSICIANS_PATH)) {
    return <a href={href} {...props} />;
  }
  return <Link href={href} prefetch={false} {...props} />;
}
