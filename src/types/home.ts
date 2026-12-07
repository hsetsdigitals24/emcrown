// Shared contracts: editable homepage blocks and published physician presentation.
import type { ContentLink, SectionContent } from "@/types/content";
export type HomeItem = {
  id: string; title: string; description: string; label?: string;
  tags?: string[]; link?: ContentLink;
  image?: { src: string; label: string };
};
export type HomeBlock = SectionContent & { items: HomeItem[] };
export type InsuranceContent = Pick<SectionContent, "id" | "status" | "isMock" | "eyebrow" | "headline" | "highlightedPhrase" | "body">;
export type HeroContent = HomeBlock & {
  photoLabel: string; chip: string;
  notice: string; imageCaption: string; hoursLabel: string;
  facts: Array<{ id: string; icon: "calendar" | "location"; label: string; value: string; note: string }>;
  media: { poster: string; photo: string; video: string; label: string };
};
export type BookingStepsContent = HomeBlock & { background: { images: string[]; label: string } };
export type AboutContent = HomeBlock & { image: { src: string; alt: string } };
export type PhysicianContent = HomeBlock & {
  labels: { profile: string; book: string; unavailable: string; contact: ContentLink };
  physicians: Array<{ id: string; name: string; specialty: string; photoLabel: string; photo?: string; link: ContentLink; booking?: ContentLink }>;
};
export type TestimonialsContent = HomeBlock & {
  controls: { autoplayMs: number; pause: string; play: string; label: string; roleDescription: string; previous: string; next: string; goTo: string; slide: string; of: string };
  testimonials: Array<{ id: string; quote: string; attribution: string; label: string }>;
};
export type LocationContent = HomeBlock & {
  mapLabel: string; address: string; phone: ContentLink; hours: string;
  detailsLabel: string; directions: ContentLink;
};
export type FaqContent = HomeBlock & { questions: Array<{ id: string; question: string; answer: string }> };
