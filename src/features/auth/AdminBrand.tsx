// Shared presentation: Emcrown's workspace identity on sign-in and in the sidebar.
import Link from "next/link";
import BrandLogo from "@/components/ui/BrandLogo";
import { ADMIN_COPY } from "@/config/admin";
import { AUTH_COPY } from "@/config/auth";

export default function AdminBrand({ href }: { href: string }) {
  return (
    <Link href={href} className="admin-brand" prefetch={false}>
      <span className="admin-brand-mark"><BrandLogo /></span>
      <span className="admin-brand-text"><strong>{AUTH_COPY.brand}</strong><span>{ADMIN_COPY.workspace}</span></span>
    </Link>
  );
}
