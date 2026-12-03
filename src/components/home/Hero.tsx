// Server component: full-viewport homepage hero with CMS-managed copy and media.
import HeroVideo from "@/components/home/HeroVideo";
import PageHero from "@/components/pages/PageHero";
import Button from "@/components/ui/Button";
import { Heading } from "@/components/ui/Typography";
import type { HeroContent } from "@/types/home";
export default function Hero({ content }: { content: HeroContent }) {
  return <section id={content.id} aria-labelledby="hero-heading">
    <PageHero image={{ src: content.media.poster, alt: content.photoLabel }} imageField="hero.media.poster" group="hero"
      video={<HeroVideo key={content.media.video} src={content.media.video} />}>
      <Heading as="h1" id="hero-heading" highlightedPhrase={content.highlightedPhrase}
        cmsFields={{ headline: "hero.headline", highlightedPhrase: "hero.highlightedPhrase" }}>{content.headline}</Heading>
      {content.subheading && <p data-cms-field="hero.subheading">{content.subheading}</p>}
      <div data-cms-field="hero.buttonLabel"><Button purpose="primary" bookingAction href={content.buttonLink}>{content.buttonLabel}<span aria-hidden="true">›</span></Button></div>
    </PageHero>
  </section>;
}
