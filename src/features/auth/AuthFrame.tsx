// Server auth frame: reuse the public consultation photo in the staff sign-in layout.
import Image from "next/image";
import { DEFAULT_PAGE_HERO_IMAGE } from "@/config/pages/helpers";
import AdminBrand from "@/features/auth/AdminBrand";
import "@/app/emcrown-admin/auth.css";

export default function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-auth-page">
      <div className="admin-auth-brand">
        <Image className="admin-auth-photo" src={DEFAULT_PAGE_HERO_IMAGE.src} alt="" fill
          sizes="(min-width: 56rem) 44vw, 1px" />
        <AdminBrand href="/" />
      </div>
      <div className="admin-auth-surface">
        <section className="admin-card admin-auth-card">{children}</section>
      </div>
    </div>
  );
}
