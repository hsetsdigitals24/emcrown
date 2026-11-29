// Shared presentation: server-rendered About Us sections also used by CMS preview.
import type { ABOUT_SEED } from "@/config/pages/about";
import type { PublicPhysician } from "@/types/clinical";
import Container from "@/components/layout/Container";
import FeatureIcon from "@/components/home/FeatureIcon";
import Reveal from "@/components/motion/Reveal";
import AboutPhoto from "@/components/pages/about/AboutPhoto";
import AboutTeam from "@/components/pages/about/AboutTeam";
import AboutInsurance from "@/components/pages/about/AboutInsurance";
import "@/components/pages/about/styles.css";
import "@/components/pages/about/details.css";

type Props = {
  content: typeof ABOUT_SEED;
  preview?: boolean;
  records?: PublicPhysician[] | null;
};

export default function AboutContent({ content, preview = false, records }: Props) {
  const { hero, highlights, values, team, insurance } = content;

  return <div className="about-page" data-about-page data-preview={preview ? "" : undefined}>
    <header className="about-hero">
      <AboutPhoto image={hero.image} field="hero.image.src" className="about-hero-photo" sizes="(min-width: 768px) 70vw, 100vw" eager />
      <Container>
        <div className="about-hero-copy" data-cms-group="hero">
          <h1 data-cms-field="hero.headline">{hero.headline}</h1>
          <p data-cms-field="hero.body">{hero.body}</p>
        </div>
      </Container>
    </header>
    <section id={values.id} className="about-section" aria-labelledby="about-values-title" tabIndex={-1}>
      <Container>
        <Reveal className="about-highlights-reveal" selector=".about-highlight" duration={640} interval={95} distance={18}>
          <ul className="about-highlights">
            {highlights.items.map((item, index) => <li key={item.id} className="about-highlight" data-cms-field={`highlights.items.${index}.title`}>
              <span className="about-icon"><FeatureIcon kind={item.icon} /></span>
              <span>{item.title}</span>
            </li>)}
          </ul>
        </Reveal>
        <Reveal className="about-values" selector=".about-values-copy, .about-values-visual" duration={720} interval={90} distance={24}>
          <div className="about-values-copy">
            <h2 id="about-values-title" className="about-title" data-cms-field="values.headline">{values.headline}</h2>
            <ul className="about-checklist">
              {values.items.map((item, index) => <li key={index} data-cms-field={`values.items.${index}`}><span>{item}</span></li>)}
            </ul>
          </div>
          <div className="about-values-visual">
            <AboutPhoto image={values.image} className="about-values-photo" field="values.image.src" sizes="(min-width: 1200px) 550px, (min-width: 768px) 48vw, 92vw" />
          </div>
        </Reveal>
      </Container>
    </section>
    <AboutTeam content={team} records={records} />
    <AboutInsurance content={insurance} />
  </div>;
}
