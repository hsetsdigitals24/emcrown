// Server component: shared editable informational hero and content blocks.
import type { ReactNode } from "react";
import type { PageContent } from "@/types/public";
import Container from "@/components/layout/Container";
import { Heading, Eyebrow, BodyText } from "@/components/ui/Typography";
import Button from "@/components/ui/Button";
import PageHero from "@/components/pages/PageHero";
import PageStories from "@/components/pages/PageStories";
import PhotoPlaceholder from "@/components/home/PhotoPlaceholder";
export default function PageFrame({ content, children, showHeroButton = true }: {
  content: PageContent; children?: ReactNode; showHeroButton?: boolean;
}) {
  const { hero } = content;
  return <>
    <PageHero image={hero.image} imageField={hero.image ? "content.hero.image.src" : undefined} group="content.hero">
      {hero.eyebrow && <Eyebrow cmsField="content.hero.eyebrow">{hero.eyebrow}</Eyebrow>}
      <Heading as="h1" highlightedPhrase={hero.highlightedPhrase} cmsFields={{ headline: "content.hero.headline", highlightedPhrase: "content.hero.highlightedPhrase" }}>{hero.headline}</Heading>
      {hero.subheading && <BodyText cmsField="content.hero.subheading">{hero.subheading}</BodyText>}
      {hero.body && <BodyText cmsField="content.hero.body">{hero.body}</BodyText>}
      {showHeroButton && hero.buttonLabel && hero.buttonLink && <div><Button purpose="primary" href={hero.buttonLink} cmsField="content.hero.buttonLabel">{hero.buttonLabel}</Button></div>}
      {content.notice && <p className="preview-notice" data-cms-field="content.notice">{content.notice}</p>}
    </PageHero>
    {content.photoLabel && <Container><div className="public-photo"><PhotoPlaceholder label={content.photoLabel} /></div></Container>}
    {children}
    <PageStories sections={content.sections} />
  </>;
}
