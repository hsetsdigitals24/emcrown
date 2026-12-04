// Shared contract: a public practice service and its editable CMS fields.
export type PracticeService = {
  path: string;
  slug: string;
  title: string;
  description: string;
  hero: {
    status: "draft" | "published";
    isMock: boolean;
    image: { src: string; alt: string };
  };
  items: string[];
  action: { label: string; href: string };
  showExplore?: boolean;
};
