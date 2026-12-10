// Server component: image-led, editable guide with small interactive and scroll-reveal islands.
import GlyphIcon from "@/components/ui/GlyphIcon";
import Link from "@/components/layout/PublicLink";
import Container from "@/components/layout/Container";
import Reveal from "@/components/motion/Reveal";
import GuideNavigation from "@/components/pages/GuideNavigation";
import GuideAnswer from "@/components/pages/GuideAnswer";
import GuideChecklist from "@/components/pages/GuideChecklist";
import PageHero from "@/components/pages/PageHero";
import { Heading, Eyebrow, BodyText } from "@/components/ui/Typography";
import { GUIDE_EXPERIENCE_COPY as copy } from "@/config/pages/guide-experience";
import type { ServiceEntry } from "@/types/public";
export default function ServiceGuide({ entry }: { entry: ServiceEntry }) {
  return <>
    <PageHero image={{ src: entry.image, alt: "" }} imageField="content.image" group="content.hero">
      <Eyebrow cmsField="content.category">{entry.category}</Eyebrow>
      <Heading as="h1" highlightedPhrase={entry.hero.highlightedPhrase} cmsFields={{ headline: "content.hero.headline", highlightedPhrase: "content.hero.highlightedPhrase" }}>{entry.hero.headline}</Heading>
      <BodyText cmsField="content.hero.body">{entry.hero.body}</BodyText>
      <a className="guide-anchor" href="#guide-checklist">{copy.checklist} <GlyphIcon name="arrowDown" /></a>
    </PageHero>
    <Container><div className="guide-body-layout">
      <aside className="guide-sidebar"><GuideNavigation label={copy.onPage} links={[
        ...entry.sections.map((section, index) => ({ id: `guide-step-${index + 1}`, label: section.headline, number: `0${index + 1}` })),
        { id: "guide-checklist", label: copy.checklist }, { id: "guide-answers", label: copy.faq },
      ]} /></aside>
      <div className="guide-main">
        <Link href="/services" className="guide-back-link"><GlyphIcon name="arrowLeft" />{copy.back}</Link>
        <Reveal><section className="guide-intro"><Eyebrow>{copy.overview}</Eyebrow><p>{entry.guide.intro}</p></section></Reveal>
        <div className="guide-steps">{entry.sections.map((section, index) => <Reveal key={section.id} distance={24} duration={650}>
          <section id={`guide-step-${index + 1}`} className="guide-step"><span className="guide-step-number" aria-hidden="true">0{index + 1}</span><div><Eyebrow>{copy.step} {index + 1}</Eyebrow><h2 className="font-heading">{section.headline}</h2><BodyText>{section.body}</BodyText><blockquote>{entry.guide.prompts[index]}</blockquote></div></section>
        </Reveal>)}</div>
        <Reveal><section id="guide-checklist" className="guide-check-panel"><Eyebrow>{copy.steps}</Eyebrow><h2 className="font-heading">{copy.checklist}</h2><p>{copy.checklistHint}</p><GuideChecklist items={entry.guide.checklist} completedLabel={copy.completed} resetLabel={copy.reset} /></section></Reveal>
        <Reveal><section id="guide-answers" className="guide-answers"><Eyebrow>{copy.prompts}</Eyebrow><h2 className="font-heading">{copy.faq}</h2>{entry.guide.questions.map(question => <GuideAnswer key={question.title}><summary>{question.title}<GlyphIcon name="plus" /></summary><div className="guide-answer-body"><p>{question.body}</p></div></GuideAnswer>)}<Link className="guide-anchor" href={copy.contactLink}>{copy.contact} <GlyphIcon name="external" /></Link></section></Reveal>
        <nav className="guide-footer-nav" aria-label={copy.next}><Link href="/services"><GlyphIcon name="arrowLeft" /> {copy.back}</Link></nav>
      </div>
    </div></Container>
  </>;
}
