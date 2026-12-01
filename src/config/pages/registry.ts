// Shared page registry for discovery, always gated by approval and indexing settings.
import { ABOUT_SEED } from "@/config/pages/about";
import { PHYSICIANS_PAGE, RESOURCES_PAGE, INSURANCE_PAGE } from "@/config/pages/information";
import { SERVICES_SEED } from "@/config/pages/services";
import { CONTACT_PAGE, FAQ_PAGE } from "@/config/pages/contact";
import { LEGAL_PAGE, LEGAL_ENTRIES } from "@/config/pages/legal";
export const INFORMATION_PAGES = [ABOUT_SEED, SERVICES_SEED, PHYSICIANS_PAGE, RESOURCES_PAGE, INSURANCE_PAGE, CONTACT_PAGE, FAQ_PAGE, LEGAL_PAGE, ...LEGAL_ENTRIES];
