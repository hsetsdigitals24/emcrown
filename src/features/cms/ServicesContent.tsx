// Shared presentation: the Services catalog and the same editable details in CMS preview.
import GlyphIcon from "@/components/ui/GlyphIcon";
import Link from "next/link";
import type { SERVICES_SEED } from "@/config/pages/services";
import type { PracticeService } from "@/types/service";
import Container from "@/components/layout/Container";
import Reveal from "@/components/motion/Reveal";
import PageHero from "@/components/pages/PageHero";
import Button from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Typography";
import ServicePhotoCard from "@/components/pages/services/ServicePhotoCard";
import "@/components/pages/services/styles.css";

export function ServicesContent({ content, services }: {
  content: typeof SERVICES_SEED; services: PracticeService[];
}) {
  const { hero, cards } = content;
  // Keep the last pair aligned with the featured row when two cards remain.
  const pairedTail = services.length > 2 && (services.length - 2) % 3 === 2;
  return <div className="practice-services" data-practice-services>
    <PageHero image={hero.image} imageField="hero.image.src" group="hero">
      {hero.eyebrow && <Eyebrow cmsField="hero.eyebrow">{hero.eyebrow}</Eyebrow>}
      <h1 data-cms-field="hero.headline">{hero.headline}</h1>
      {hero.body && <p data-cms-field="hero.body">{hero.body}</p>}
    </PageHero>
    <div className="practice-services-body"><Container>
      <Reveal className="practice-services-grid" stagger duration={690} interval={90} distance={22}>
        {services.map((service, index) => <ServicePhotoCard key={service.slug} service={service} action={cards.actionLabel}
          wide={index < 2 || (pairedTail && index >= services.length - 2)} eager={index < 2} />)}
      </Reveal>
    </Container></div>
  </div>;
}

export function ServiceContent({ service, backLabel }: { service: PracticeService; backLabel: string }) {
  const items = service.items
    .map((text, index) => ({ text, field: `content.items.${index}` }))
    .filter(({ text }) => text.trim());
  const { label, href } = service.action;
  const showAction = label && href && !/^(?:https:\/\/[^/]+)?\/book\/?(?:[?#]|$)/i.test(href);

  return <div className="practice-services practice-service-detail" data-practice-services>
    <PageHero image={service.hero.image} imageField="content.hero.image.src" group="content.hero">
      <h1 data-cms-field="content.title">{service.title}</h1>
      {service.description && <p data-cms-field="content.description">{service.description}</p>}
    </PageHero>
    <div className="practice-services-body"><Container>
      <div className="practice-service-detail-copy">
        <Link href="/services" className="practice-service-back"><GlyphIcon name="arrowLeft" />{backLabel}</Link>
        {items.length > 0 && <Reveal className="w-full" selector=".practice-service-detail-card" duration={520} interval={70}>
          <ul id="service-options" className="practice-service-detail-grid" role="list" tabIndex={-1}>
            {items.map(({ text, field }) => <li key={field} className="practice-service-detail-card" data-cms-field={field}>{text}</li>)}
          </ul>
        </Reveal>}
        {showAction && <Button href={href} purpose="primary" cmsField="content.action.label">{label}</Button>}
      </div>
    </Container></div>
  </div>;
}
