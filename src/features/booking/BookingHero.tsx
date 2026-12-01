// Shared server-rendered introduction for public booking and CMS preview.
import PageHero from "@/components/pages/PageHero";
import { BodyText, Eyebrow, Heading } from "@/components/ui/Typography";
import type { BookingCopy } from "@/config/booking-copy";

export default function BookingHero({ copy, showIntroduction = true }: { copy: BookingCopy; showIntroduction?: boolean }) {
  return <PageHero group="copy">
    {copy.title && <Eyebrow cmsField="copy.title">{copy.title}</Eyebrow>}
    <Heading as="h1" id="book-heading" highlightedPhrase={copy.highlightedPhrase}
      cmsFields={{ headline: "copy.headline", highlightedPhrase: "copy.highlightedPhrase" }}>{copy.headline}</Heading>
    {showIntroduction && copy.introduction && <BodyText cmsField="copy.introduction">{copy.introduction}</BodyText>}
  </PageHero>;
}
