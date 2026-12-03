// Shared CMS defaults for the contact page, visitor form and FAQs.
import { mockPage, pageImage } from "@/config/pages/helpers";
import { FAQ } from "@/config/home-content";
import type { FaqGroup } from "@/types/public";
export const CONTACT_PAGE = mockPage("/contact", "Contact", "Let’s start with", "a conversation.", "Have a question about visiting Emcrown Physician Services? Call to discuss appointments, directions or practical arrangements. Please confirm your appointment location before you travel.");
export const CONTACT_COPY = {
  phone: "Call the practice", fax: "Fax", email: "Email the practice", emailPending: "Please call the practice for the right contact route. Do not send personal medical information through general email.",
  location: "Practice location", locationSelector: "Explore the locations below. Please confirm which location applies to your appointment.", hours: "Hours",
  messageHeading: "Message the practice", messageLink: "Go to the contact form",
  formHeading: "Send us a message", formIntro: "Ask our team about visiting the practice or making an appointment.",
  formUnavailable: "Online enquiries are not available yet. Please call the practice.",
  name: "Your name", emailField: "Email address", message: "Your message",
  messageHint: "Please leave out medical details and other sensitive information.",
  submit: "Send message", sending: "Sending…", sent: "Your message was sent",
  sentBody: "The practice can reply using the email address you provided.", sendAnother: "Send another message",
  invalid: "Check your name, email address and message, then try again.",
  limited: "Too many attempts. Please wait a few minutes or call the practice.",
  unavailable: "Your message could not be sent. Please try again or call the practice.",
  noScript: "Enable JavaScript to send a message, or call the practice.",
  securityCheck: {
    checking: "Checking for spam…",
    failed: "The security check couldn’t load. Please try again.",
    expired: "The security check expired. Please try again.",
    rejected: "The security check couldn’t be verified. Please try again.",
    retry: "Retry security check",
  },
};
export const FAQ_PAGE = mockPage("/faq", "Frequently asked questions", "Questions before", "your visit?", "Find practical answers about appointments, preparing for a visit, insurance and getting here. If your question is not covered, call the practice before you travel.");
export const FAQ_GROUPS: FaqGroup[] = [
  { id: "appointments", title: "Appointments", items: [FAQ.questions[0], FAQ.questions[4]] },
  { id: "visiting", title: "Your visit", items: [FAQ.questions[2], FAQ.questions[3]] },
  { id: "coverage", title: "Insurance and coverage", items: [FAQ.questions[1]] },
];

CONTACT_PAGE.hero.image = pageImage("/media/visit-guide-6.webp");
CONTACT_PAGE.hero.buttonLabel = "View location & directions";
CONTACT_PAGE.hero.buttonLink = "#contact-details";
