// Shared renderer: public server pages and preview use the same seeds and components.
import { teamProfiles } from "@/features/physicians/team-profiles";
import type { PublicPhysician } from "@/types/clinical";
import { PublicPhysicianList } from "@/features/physicians/PublicPhysicians";
import { HOME_SEED, SITE_SEED, BOOKING_SEED, PAGE_SEEDS } from "@/config/cms/content";
import BookingContent from "@/features/cms/BookingContent";
import type { MockSchedule } from "@/types/booking";
import { singlePractice } from "@/lib/practice";
import { applyContent } from "@/features/cms/fields";
import HomeContent from "@/features/cms/HomeContent";
import AboutContent from "@/features/cms/AboutContent";
import { ABOUT_SEED } from "@/config/pages/about";
import { PRACTICE_SERVICES, SERVICES_SEED } from "@/config/pages/services";
import { ServiceContent, ServicesContent } from "@/features/cms/ServicesContent";
import { InformationContent, type CmsContext } from "@/features/cms/InformationContent";
import type { CmsValues } from "@/types/cms";
import type { PracticeService } from "@/types/service";
import { serviceForPath, serviceFromValues } from "@/features/cms/service-content";
import type { ContactVerification } from "@/types/contact";
export default function PageContent({ path, values, siteValues, context = {}, preview = false, schedule, physicianRecords, contactVerification, services: publishedServices }: {
  path: string; values: CmsValues; siteValues: CmsValues; context?: CmsContext; preview?: boolean; schedule?: MockSchedule; physicianRecords?: PublicPhysician[] | null;
  contactVerification?: ContactVerification; services?: PracticeService[];
}) {
  if (path === "/about") return <AboutContent content={applyContent(ABOUT_SEED, values)} preview={preview} records={physicianRecords} />;
  if (path === SERVICES_SEED.path) {
    const services = publishedServices ?? PRACTICE_SERVICES.filter(service => context[service.path] !== null)
      .map(service => applyContent({ content: service }, context[service.path] ?? {}).content);
    return <ServicesContent content={applyContent(SERVICES_SEED, values)} services={services} />;
  }
  if (serviceForPath(path)) {
    const service = serviceFromValues(path, values);
    if (!service) return null;
    const navigation = applyContent(SITE_SEED, siteValues).navigation;
    const backLabel = navigation.items.find(item => item.href === SERVICES_SEED.path)?.label ?? SERVICES_SEED.metadata.title;
    return <ServiceContent service={applyContent({ content: service }, values).content} backLabel={backLabel} />;
  }
  const directory = path !== "/physicians" ? [] : physicianRecords?.length ? physicianRecords
    : context["/about"] === null ? [] : teamProfiles(applyContent(ABOUT_SEED, context["/about"] ?? {}).team);
  if (directory.length) return <PublicPhysicianList records={directory} content={applyContent(PAGE_SEEDS["/physicians"], values).content} site={applyContent(SITE_SEED, siteValues)} />;
  if (path === "/book" && schedule) return <BookingContent content={applyContent(BOOKING_SEED, values)} site={applyContent(SITE_SEED, siteValues)} schedule={schedule} />;
  if (path === "/" || path === "/_site") {
    const content = applyContent(HOME_SEED, path === "/" ? values : context["/"] ?? {});
    const practice = singlePractice(applyContent(SITE_SEED, siteValues).practice);
    const location = practice.locations[0];
    return <HomeContent content={{ ...content, location: { ...content.location, address: location.address, hours: location.hours,
      mapLabel: location.mapLabel, directions: location.directions, phone: practice.phone } }} preview={preview} records={physicianRecords} insuranceAvailable={context["/insurance"] !== null} />;
  }
  return <InformationContent path={path} values={values} site={applyContent(SITE_SEED, siteValues)} context={context} preview={preview} contactVerification={contactVerification} />;
}
