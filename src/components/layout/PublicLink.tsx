// Client link: crossing Contact installs the destination's document security policy.
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { CONTACT_PATH } from "@/config/contact";

export default function PublicLink({ href, prefetch, ...props }: ComponentProps<"a"> & { href: string; prefetch?: boolean }) {
  const pathname = usePathname();
  const internal = href.startsWith("/") && !href.startsWith("//");
  const destination = href.split(/[?#]/, 1)[0].replace(/\/$/, "");
  if (internal && (pathname === CONTACT_PATH) !== (destination === CONTACT_PATH)) return <a href={href} {...props} />;
  return <Link href={href} prefetch={prefetch} {...props} />;
}
