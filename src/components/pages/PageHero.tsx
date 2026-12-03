// Shared presentation: a server-rendered hero with a background image and optional video.
import Image from "next/image";
import type { ReactNode } from "react";
import Container from "@/components/layout/Container";
import { DEFAULT_PAGE_HERO_IMAGE } from "@/config/pages/helpers";
import type { SectionContent } from "@/types/content";
import "@/components/pages/page-hero.css";

type Props = {
  children: ReactNode;
  image?: SectionContent["image"];
  imageField?: string;
  group?: string;
  video?: ReactNode;
};

export default function PageHero({ children, image = DEFAULT_PAGE_HERO_IMAGE, imageField, group, video }: Props) {
  return <header className="page-hero" data-page-hero>
    <div className="page-hero-photo" data-cms-field={imageField}>
      <Image src={image.src} alt={image.alt} fill loading="eager" sizes={video ? "100vw" : "(min-width: 768px) 70vw, 100vw"}
        unoptimized={image.src.startsWith("/media/cms/")} />
    </div>
    <Container>
      <div className="page-hero-copy" data-cms-group={group}>{children}</div>
    </Container>
    {video}
  </header>;
}
