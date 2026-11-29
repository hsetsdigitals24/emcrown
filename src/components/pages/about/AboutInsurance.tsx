// Shared presentation: insurance verification and the supplied visit checklist.
import Container from "@/components/layout/Container";
import Button from "@/components/ui/Button";
import Reveal from "@/components/motion/Reveal";
import AboutPhoto from "@/components/pages/about/AboutPhoto";
import type { ABOUT_SEED } from "@/config/pages/about";

export default function AboutInsurance({ content }: { content: typeof ABOUT_SEED.insurance }) {
  return <section id={content.id} className="about-section about-insurance" aria-labelledby="about-insurance-title" tabIndex={-1}>
    <Container>
      <Reveal className="about-insurance-panel" duration={720} distance={20}>
        <div className="about-insurance-copy">
          <h2 id="about-insurance-title" className="about-title" data-cms-field="insurance.headline">{content.headline}</h2>
          <p data-cms-field="insurance.body">{content.body}</p>
          <div className="about-insurance-checklist">
            <h3 data-cms-field="insurance.subheading">{content.subheading}</h3>
            <ul className="about-checklist">
              {content.items.map((item, index) => <li key={index} data-cms-field={`insurance.items.${index}`}><span>{item}</span></li>)}
            </ul>
          </div>
          {content.buttonLabel && content.buttonLink && <Button href={content.buttonLink} cmsField="insurance.buttonLabel" className="about-insurance-link">
            {content.buttonLabel}<span aria-hidden="true">↗</span>
          </Button>}
        </div>
        <AboutPhoto image={content.image} field="insurance.image.src" className="about-insurance-photo" sizes="(min-width: 1200px) 490px, (min-width: 768px) 42vw, 92vw" />
      </Reveal>
    </Container>
  </section>;
}
