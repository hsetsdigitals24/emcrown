// Shared presentation: stable, responsive images with a matching CMS selection target.
import Image from "next/image";

export default function AboutPhoto({ image, field, className, sizes }: {
  image: { src: string; alt: string };
  field: string;
  className: string;
  sizes: string;
}) {
  return <div className={`about-photo ${className}`} data-cms-field={field}>
    <Image src={image.src} alt={image.alt} fill sizes={sizes}
      unoptimized={image.src.startsWith("/media/cms/")} />
  </div>;
}
