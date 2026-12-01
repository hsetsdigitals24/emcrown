// Shared presentation: responsive service imagery used by the card and detail page.
import Image from "next/image";
import type { PracticeService } from "@/types/service";

export default function ServicePhoto({ image, sizes, eager = false }: {
  image: PracticeService["hero"]["image"]; sizes: string; eager?: boolean;
}) {
  return <div className="practice-service-photo" data-cms-field="content.hero.image.src">
    <Image src={image.src} alt={image.alt} fill sizes={sizes} loading={eager ? "eager" : "lazy"}
      unoptimized={image.src.startsWith("/media/cms/")} />
  </div>;
}
