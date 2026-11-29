// Shared presentation: stable, responsive images with a matching CMS selection target.
import Image from "next/image";

export default function AboutPhoto({ image, field, className, sizes, eager = false }: {
  image: { src: string; alt: string };
  field: string;
  className: string;
  sizes: string;
  eager?: boolean;
}) {
  return <div className={`about-photo ${className}`} data-cms-field={field}>
    <Image src={image.src} alt={image.alt} fill sizes={sizes} loading={eager ? "eager" : "lazy"}
      unoptimized={image.src.startsWith("/media/cms/")} />
  </div>;
}
