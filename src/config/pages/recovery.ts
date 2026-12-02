// Shared plain recovery copy for accessible fallback screens and local page search.
export const RECOVERY_COPY = {
  notFound: { headline: "We couldn’t find that page", body: "Check the address or search for a public page below." },
  error: { headline: "This page couldn’t load", body: "Please try again in a moment." },
  bookingError: { headline: "We couldn’t load appointment times", body: "You can call the practice to arrange a visit." },
  loading: "Loading this page…", retry: "Try again", home: "Return home", booking: "Book appointment", call: "Call the practice",
  searchLabel: "Search by page name", searchPlaceholder: "For example, insurance", searchEmpty: "No public pages matched. Try another search.", searchHeading: "Find a page",
};
export const PUBLIC_PAGES = [
  { label: "Book appointment", href: "/book" },
  { label: "About", href: "/about" }, { label: "Services", href: "/services" }, { label: "Physicians", href: "/physicians" },
  { label: "Resources and blog", href: "/resources" }, { label: "Insurance", href: "/insurance" }, { label: "Contact", href: "/contact" },
  { label: "Frequently asked questions", href: "/faq" }, { label: "Legal and accessibility", href: "/legal" },
];
