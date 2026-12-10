// Shared presentation: supplied biographies and approved portraits, with native disclosures.
import GlyphIcon from "@/components/ui/GlyphIcon";
import Image from "next/image";
import Container from "@/components/layout/Container";
import FeatureIcon from "@/components/home/FeatureIcon";
import Reveal from "@/components/motion/Reveal";
import AboutBiography from "@/components/pages/about/AboutBiography";
import Button from "@/components/ui/Button";
import type { ABOUT_SEED } from "@/config/pages/about";
import type { PublicPhysician } from "@/types/clinical";

function approvedPortrait(name: string, records: PublicPhysician[]) {
  const person = name.split(",")[0].trim().toLowerCase();
  const matches = records.filter(record => record.fullName.trim().toLowerCase() === person);
  return matches.length === 1 ? matches[0].photo : "";
}

export default function AboutTeam({ content, records }: { content: typeof ABOUT_SEED.team; records?: PublicPhysician[] | null }) {
  return <section id={content.id} className="about-section about-team" aria-labelledby="about-team-title" tabIndex={-1}>
    <Container>
      <Reveal className="about-team-intro" selector="h2, p" duration={680} interval={100} distance={20}>
        <h2 id="about-team-title" className="about-title" data-cms-field="team.headline">{content.headline}</h2>
        {content.body && <p data-cms-field="team.body">{content.body}</p>}
      </Reveal>
      <Reveal className="about-team-grid" stagger duration={700} interval={110} distance={24}>
        {content.people.map((person, index) => {
          const field = `team.people.${index}`;
          const photo = person.photo || approvedPortrait(person.name, records ?? []);
          const identity = <>
            <span className="about-team-portrait" data-cms-field={`${field}.photo`}>
              {photo ? <Image src={photo} alt="" width={188} height={251} unoptimized referrerPolicy="no-referrer" />
                : <FeatureIcon kind="person" />}
            </span>
            <span className="about-team-identity">
              <span className="about-team-name" data-cms-field={`${field}.name`}>{person.name}</span>
              {person.role && <span className="about-team-role" data-cms-field={`${field}.role`}>{person.role}</span>}
            </span>
          </>;
          if (person.bio) return <AboutBiography key={person.id}>
            <summary className="about-team-summary">{identity}<span className="about-team-toggle" aria-hidden="true" /></summary>
            <p className="about-team-bio" data-cms-field={`${field}.bio`}>{person.bio}</p>
          </AboutBiography>;
          return <article key={person.id} className="about-team-card" aria-labelledby={`${person.id}-name`}>
            <h3 className="about-team-summary" id={`${person.id}-name`}>{identity}</h3>
          </article>;
        })}
      </Reveal>
      {content.buttonLabel && content.buttonLink && <div className="mt-8 flex justify-center text-center">
        <Button purpose="primary" href={content.buttonLink} cmsField="team.buttonLabel" className="gap-2">
          {content.buttonLabel}<GlyphIcon name="chevronRight" />
        </Button>
      </div>}
    </Container>
  </section>;
}
