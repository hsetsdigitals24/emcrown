// Shared presentation: a dark photo hero whose copy sits inside a thin outlined frame.
import Image from "next/image";
import type { ReactNode } from "react";
import { DEFAULT_PAGE_HERO_IMAGE } from "@/config/pages/helpers";
import type { SectionContent } from "@/types/content";
import "@/components/pages/page-hero.css";

type Props = {
  children: ReactNode;
  image?: SectionContent["image"];
  imageField?: string;
  group?: string;
  video?: ReactNode;
  overlay?: ReactNode;
  footer?: ReactNode;
};

export default function PageHero({ children, image = DEFAULT_PAGE_HERO_IMAGE, imageField, group, video, overlay, footer }: Props) {
  return <header className="page-hero" data-page-hero>
    <div className="page-hero-photo" data-cms-field={imageField}>
      <Image src={image.src} alt={image.alt} fill loading="eager" sizes="100vw"
        unoptimized={image.src.startsWith("/media/cms/")} />
    </div>
    {video}
    {overlay}
    <div className="page-hero-frame">
      <div className="page-hero-copy" data-cms-group={group}>{children}</div>
      {footer}
    </div>
  </header>;
}
