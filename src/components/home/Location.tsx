// Server component: editable practice details, live address map and directions.
import GlyphIcon from "@/components/ui/GlyphIcon";
import PracticeMap from "@/components/ui/PracticeMap";
import Container from "@/components/layout/Container";
import BlockHeading from "@/components/home/BlockHeading";
import Button from "@/components/ui/Button";
import type { LocationContent } from "@/types/home";
export default function Location({ content }: { content: LocationContent }) {
  return <section id={content.id} aria-labelledby={`${content.id}-heading`} className="home-section location-section" data-mock={content.isMock}>
    <Container><BlockHeading content={content} cmsPrefix="location" /><div className="location-layout"><PracticeMap address={content.address} label={content.mapLabel} />
      <div className="location-details"><p className="text-eyebrow uppercase tracking-eyebrow">{content.detailsLabel}</p><address>{content.address}</address>
        <p>{content.hours}</p>
        <a className="inline-flex min-h-target items-center gap-3 text-primary" href={content.directions.href}>{content.directions.label}<GlyphIcon name="external" /></a>
        {content.buttonLabel && <Button purpose="primary" href={content.buttonLink} cmsField="location.buttonLabel">{content.buttonLabel}<GlyphIcon name="arrowRight" /></Button>}
      </div></div></Container>
  </section>;
}
