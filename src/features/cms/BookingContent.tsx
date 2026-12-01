// Shared booking presentation: editorial data stays separate from scheduling and contact state.
import { BOOKING_COPY } from "@/config/booking-copy";
import { CLINICAL_COPY } from "@/config/clinical";
import Container from "@/components/layout/Container";
import BookingForm from "@/features/booking/BookingForm";
import BookingHero from "@/features/booking/BookingHero";
import { BOOKING_SETTINGS } from "@/config/booking";
import { BOOKING_SEED, SITE_SEED } from "@/config/cms/content";
import type { MockSchedule } from "@/types/booking";
export default function BookingContent({ content, site, schedule, initialProviderId, selectionUnavailable = false }: { content: typeof BOOKING_SEED; site: typeof SITE_SEED; schedule: MockSchedule; initialProviderId?: string; selectionUnavailable?: boolean }) {
  const { copy } = content;
  const locations = site.practice.locations.slice(0, 1);
  return <section aria-labelledby="book-heading">
    <BookingHero copy={copy} />
    <div className="booking-page"><Container>
      <aside className="booking-demo-notice" aria-labelledby="booking-demo-title"><h2 id="booking-demo-title">{BOOKING_COPY.demoTitle}</h2><p>{BOOKING_COPY.demoNotice}</p></aside>
      <noscript><p className="booking-demo-notice">{copy.noScript} <a href={site.practice.phone.href}>{site.practice.phone.label}</a></p></noscript>
      {selectionUnavailable && <p role="status" className="booking-demo-notice">{CLINICAL_COPY.unavailablePhysician}</p>}
      <BookingForm key={initialProviderId ?? "default"} settings={{ ...BOOKING_SETTINGS, initialProviderId, types: content.appointmentTypes, providers: content.providers, locationIds: locations.map(location => location.id), defaultLocationId: locations[0].id }} schedule={schedule} locations={locations} copy={copy} />
    </Container></div>
  </section>;
}
