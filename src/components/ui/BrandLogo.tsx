// Server-compatible brand logo: the emblem alone for tight spaces, or the full EmCrown lockup.
// Adjacent text or the parent link's label supplies the accessible brand name.
import Image from "next/image";
import { BRAND } from "@/config/brand";
export default function BrandLogo({ variant = "mark" }: { variant?: "mark" | "full" }) {
  if (variant === "mark") return <Image className="brand-logo" src={BRAND.logo} alt="" width={54} height={41} preload unoptimized />;
  // Two inks: the light wordmark is swapped in by CSS where the logo sits on a dark backdrop.
  return <span className="brand-logo-full">
    <Image className="brand-logo-full-dark" src={BRAND.logoFull} alt="" width={720} height={152} preload unoptimized />
    <Image className="brand-logo-full-light" src={BRAND.logoFullLight} alt="" width={720} height={152} preload unoptimized />
  </span>;
}
