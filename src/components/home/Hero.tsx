// Server component: homepage hero with CMS copy, service callouts and practical visit facts.
import GlyphIcon from "@/components/ui/GlyphIcon";
import HeroCallouts from "@/components/home/HeroCallouts";
import HeroFacts from "@/components/home/HeroFacts";
import HeroVideo from "@/components/home/HeroVideo";
import HeroPointer from "@/components/motion/HeroPointer";
import PageHero from "@/components/pages/PageHero";
import Button from "@/components/ui/Button";
import { Heading } from "@/components/ui/Typography";
import { HERO_ARTWORK } from "@/config/home-content";
import type { HeroContent, HomeBlock } from "@/types/home";
import "@/components/home/hero-motion.css";

export default function Hero({ content, services, hours }: { content: HeroContent; services?: HomeBlock; hours?: string }) {
  // Callout lines point at the helix, so they are omitted when staff choose other media.
  const showCallouts = services && content.media.poster === HERO_ARTWORK && !content.media.video;
  return <section id={content.id} aria-labelledby="hero-heading">
    <PageHero image={{ src: content.media.poster, alt: content.photoLabel }} imageField="hero.media.poster" group="hero"
      video={content.media.video && <HeroVideo key={content.media.video} src={content.media.video} />}
      overlay={<>
        {showCallouts && <HeroCallouts labels={services.items.map(item => item.title)} />}
        {!content.media.video && <HeroPointer />}
      </>}
      footer={<HeroFacts content={content} hours={hours} />}>
      <Heading as="h1" id="hero-heading" highlightedPhrase={content.highlightedPhrase}
        cmsFields={{ headline: "hero.headline", highlightedPhrase: "hero.highlightedPhrase" }}>{content.headline}</Heading>
      {content.subheading && <p data-cms-field="hero.subheading">{content.subheading}</p>}
      <div className="home-hero-actions">
        <Button purpose="primary" bookingAction href={content.buttonLink} cmsField="hero.buttonLabel">{content.buttonLabel}<GlyphIcon name="arrowRight" /></Button>
        {services?.buttonLabel && <Button className="home-hero-secondary" href={services.buttonLink} cmsField="services.buttonLabel">{services.buttonLabel}<GlyphIcon name="arrowRight" /></Button>}
      </div>
    </PageHero>
  </section>;
}
