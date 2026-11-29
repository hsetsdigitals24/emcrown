// Shared editorial drafts: patient-facing copy without unverified practice claims.
import { mockPage, mockSection, pageImage } from "@/config/pages/helpers";
import type { InsuranceConfig } from "@/types/public";
export const SERVICES_PAGE = mockPage("/services", "Services and visit guidance", "Find your", "next step in care.", "Not sure where to start? These guides help you discuss your needs, prepare for an appointment and plan what comes afterward. Contact the practice to confirm which clinical services and visit types are available for you.");
export const PHYSICIANS_PAGE = { ...mockPage("/physicians", "Our physicians", "Get to know the people", "behind your care.", "Choosing a physician starts with getting to know them. Explore each profile to learn about their background, areas of care and the languages they speak. When you’re ready, start an appointment request from their profile."), notice: "" };
export const RESOURCES_PAGE = mockPage("/resources", "Patient resources", "Feel more prepared.", "Ask with confidence.", "Practical reading for the moments before and after an appointment. Start with simple ways to organise your questions, discuss your visit and check your coverage. These guides support a conversation with your physician; they do not provide a diagnosis or individual treatment advice.");
export const INSURANCE_PAGE = {
  ...mockPage("/insurance", "Insurance and payment questions", "Fewer surprises.", "More clarity.", "Before you book, check how your insurance applies to the physician, location and visit you have in mind. An accepted-plan list is not yet available here, so please verify directly with the practice and your insurer."),
  sections: [
    mockSection("insurance-verification", "Ask about your specific plan", "Plan names can look similar while offering different networks and benefits. Ask the practice whether your exact plan is accepted for the physician and location you want to visit. Then ask your insurer about network status, referral requirements and any authorisation needed for that visit."),
    mockSection("insurance-costs", "Understand what you may need to pay", "Ask your insurer about your deductible, copayment and coinsurance. If you plan to pay yourself, ask the practice about charges and payment arrangements before the appointment. Keep a note of the answers you receive; this website does not confirm coverage or quote a visit price."),
  ],
};
export const INSURANCE_SETTINGS: InsuranceConfig = { state: "comingSoon", plans: [], comingSoonLabel: "Please contact the practice to check your plan. An accepted-plan list is not yet published.", availableLabel: "Accepted insurance plans" };
export const CATALOG_COPY = { serviceLink: "Explore this guide", physicianLink: "View biography", articleLink: "Read the guide", categories: "Browse by topic", all: "All resources", biographyBooking: "Request an appointment", biographyBookingLink: "/book", back: "Back to index" };

SERVICES_PAGE.hero.image = pageImage("/media/visit-guide-1.webp", "Planning an appointment on a calendar");
SERVICES_PAGE.hero.buttonLabel = "Explore visit guides";
SERVICES_PAGE.hero.buttonLink = "#page-catalog";
RESOURCES_PAGE.hero.image = pageImage("/media/visit-guide-3.webp");
RESOURCES_PAGE.hero.buttonLabel = "Browse resources";
RESOURCES_PAGE.hero.buttonLink = "#page-catalog";
INSURANCE_PAGE.hero.image = pageImage("/media/visit-guide-5.webp", "Checking appointment details on a phone");
INSURANCE_PAGE.hero.buttonLabel = "Contact the practice";
INSURANCE_PAGE.hero.buttonLink = "/contact";
