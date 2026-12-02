// Shared CMS seed: the About Us copy supplied in Physician Services Web Content.
import { pageImage } from "@/config/pages/helpers";
import type { FeatureIconKind } from "@/components/home/FeatureIcon";

const INTRODUCTION = "We are a community-based patient-centered primary care clinic focused on ensuring every patient receives prioritized quality, safe, compassionate and expert care from medical personnel that appreciate their needs.";

export const ABOUT_SEED = {
  path: "/about",
  metadata: {
    title: "About Us",
    description: INTRODUCTION,
  },
  hero: {
    status: "draft",
    isMock: true,
    headline: "About Us",
    body: INTRODUCTION,
    image: pageImage("/media/hero-consultation.jpg", "A consultation around a table"),
  },
  highlights: {
    items: [
      { id: "listening", icon: "heart", title: "Physicians that listen and care" },
      { id: "support", icon: "medical", title: "24/7 doctor support" },
      { id: "adult-care", icon: "person", title: "Comprehensive care for adults" },
    ] satisfies { id: string; icon: FeatureIconKind; title: string }[],
  },
  values: {
    id: "our-values",
    headline: "Our Values",
    image: pageImage("/media/hero-care.jpg", "A clinician speaking with a patient"),
    items: ["Respect for every patient", "High standard of care", "Effective service delivery"],
  },
  team: {
    id: "our-team",
    headline: "Our Team",
    body: "The EmCrown Physician Services is led by Board certified medical personnel with extensive clinical practice experience and provide you with high quality, cost-efficient comprehensive medical and acute care services.",
    buttonLabel: "View all physicians",
    buttonLink: "/physicians",
    people: [
      {
        id: "lead-physician",
        name: "Margaret Mgbemena, MPH, MD",
        role: "Lead Physician",
        bio: "Dr. Margaret Mgbemena obtained her MBBS in ABU Zaria Nigeria and practiced in Nigeria, Kenya and Ethiopia before moving to the United States. She completed her residency in Internal Medicine at Columbia University Harlem Hospital Center, New York from 2013-2016. She is Board Certified in Internal Medicine and has practiced as a Hospitalist in several hospitals in Florida before starting a private Practice. Dr. Margaret is also the Chief Medical Director of EmCrown Clinical Research in Stuart, Florida.",
        photo: "/media/dr-margaret-mgbemena.jpg",
      },
      { id: "team-member", name: "Susan Thyme", role: "", bio: "", photo: "" },
    ],
  },
  insurance: {
    id: "insurance",
    headline: "Insurance",
    body: "We work with a wide range of insurance providers to make care more accessible. Please contact us ahead of your appointment to verify your plan.",
    buttonLabel: "Verify your insurance",
    buttonLink: "/insurance",
    subheading: "Please bring",
    items: ["Your Insurance card", "A valid photo ID for each appointment"],
    image: pageImage("/media/visit-guide-3.webp", "A notebook and paperwork on a table"),
  },
};
