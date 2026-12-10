// Shared presentation: one destination and an accessible focus target per service.
import GlyphIcon from "@/components/ui/GlyphIcon";
import Link from "next/link";
import ServicePhoto from "@/components/pages/services/ServicePhoto";
import type { PracticeService } from "@/types/service";

export default function ServicePhotoCard({ service, action, wide, eager = false }: {
  service: PracticeService; action: string; wide: boolean; eager?: boolean;
}) {
  const heading = `${service.slug}-title`;
  const sizes = wide
    ? "(min-width: 1200px) 560px, (min-width: 640px) 46vw, calc(100vw - 48px)"
    : "(min-width: 1200px) 370px, (min-width: 1024px) 31vw, (min-width: 640px) 46vw, calc(100vw - 48px)";

  return <article className="practice-service-card" data-wide={wide ? "" : undefined}>
    <Link className="practice-service-card-link" href={service.path} aria-labelledby={heading} prefetch={false}>
      <ServicePhoto image={service.hero.image} sizes={sizes} eager={eager} />
      <div className="practice-service-card-copy">
        <h2 id={heading}>{service.title}</h2>
        {service.description && <p>{service.description}</p>}
        {service.showExplore !== false && <span className="practice-service-card-action" data-cms-field="cards.actionLabel">{action}<GlyphIcon name="external" /></span>}
      </div>
    </Link>
  </article>;
}
