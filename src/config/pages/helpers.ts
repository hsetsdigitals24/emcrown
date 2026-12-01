// Shared internal fixture helpers: all generated sections remain editable draft content.
import type { SectionContent } from "@/types/content";
import type { PageContent } from "@/types/public";
export function mockSection(id: string, headline: string, body: string, highlightedPhrase = ""): SectionContent {
  return { id, status: "draft", isMock: true, eyebrow: "", headline,
    highlightedPhrase, subheading: "", body, buttonLabel: "", buttonLink: "" };
}
export function mockPage(path: string, title: string, headline: string, highlightedPhrase: string, body: string): PageContent {
  return { path, title, description: body,
    hero: { ...mockSection(`${path.replaceAll("/", "-").slice(1)}-hero`, headline, body, highlightedPhrase), eyebrow: title },
    notice: "", sections: [],
  };
}
// Shared editorial asset slots are discovered by the existing CMS field adapter.
export function pageImage(src: string, alt = "") { return { src, alt }; }

export const DEFAULT_PAGE_HERO_IMAGE = pageImage("/media/hero-consultation.jpg");
