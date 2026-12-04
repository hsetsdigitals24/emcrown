// Shared CMS starters: service wording follows the supplied Physician Services document.
import { pageImage } from "@/config/pages/helpers";
import type { PracticeService } from "@/types/service";

const INTRODUCTION = "At EmCrown Physician Services, we provide personalized, cost-effective patient-centered medical care that you deserve. From preventive check-ups to managing ongoing health concerns, our team is here to keep you and your family healthy at every stage of life.";
const HEADLINE = "Comprehensive Healthcare in Stuart, Florida";

export const SERVICES_SEED = {
  path: "/services",
  metadata: { title: "Our Services", description: INTRODUCTION },
  hero: {
    status: "draft", isMock: true, eyebrow: "Our Services", headline: HEADLINE, body: INTRODUCTION,
    image: pageImage("/media/hero-care.jpg", "A clinician speaking with a patient"),
  },
  cards: { actionLabel: "Explore" },
};

function service(slug: string, title: string, description = "", items: string[] = [], contact = false, showExplore = true): PracticeService {
  return {
    path: `/services/${slug}`,
    slug,
    title,
    description,
    hero: { status: "draft", isMock: true, image: pageImage(`/media/services-${slug}.webp`) },
    items,
    action: contact ? { label: "Contact Us", href: "/contact" } : { label: "Book appointment", href: "/book" },
    showExplore,
  };
}

export const PRACTICE_SERVICES = [
  service("primary-care-family-medicine", "Primary Care & Family Medicine", "Your first point of care for everyday health needs.", [
    "General health",
    "Urgent care visits",
    "Management of chronic conditions (high blood pressure, diabetes, asthma, high cholesterol etc)",
  ]),
  service("preventive-care", "Preventive Care", "Staying healthy is easier than getting healthy.", [
    "Immunizations and flu shots",
    "Preventive health screenings",
    "Lifestyle and nutrition counseling",
    "School, sports, and employment physicals",
  ]),
  service("womens-health", "Women's Health", "", [
    "Well-woman exams",
    "Contraceptive counseling",
    "Menopause management",
    "Pap smears and breast exams",
  ]),
  service("mens-health", "Men's Health", "", [
    "Annual men's wellness exams",
    "Prostate health screenings",
    "Heart health and blood pressure management",
    "Testosterone and wellness consultations",
  ]),
  service("chronic-disease-management", "Chronic Disease Management", "Ongoing support to help you live better, longer.", [
    "Diabetes management",
    "Hypertension management",
    "Asthma & COPD care",
    "Weight management programs",
  ]),
  service("telehealth", "Telehealth", "Can't make it to the office? See our providers from home.", [
    "Video visits for follow-ups and non-emergency concerns",
    "Prescription refills",
    "Lab result reviews",
  ], true),
  service("suboxone", "Suboxone", "", [], false, false),
  service("medical-marijuana", "Medical Marijuana", "", [], false, false),
  service("weight-management", "Weight Management", "", [], false, false),
  service("hormone-therapy", "Hormone Therapy", "", [], false, false),
  service("flu-pneumonia-immunization", "Flu/Pneumonia Immunization", "", [], false, false),
  service("drug-screening", "Drug Screening", "", [], false, false),
  service("va-screening", "VA Screening", "", [], false, false),
];
