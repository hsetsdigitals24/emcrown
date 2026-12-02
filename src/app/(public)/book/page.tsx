// Server route: published booking presentation around the established live booking service.
import BookingUnavailable from "@/features/booking/BookingUnavailable";
import ErrorFallback from "@/components/recovery/ErrorFallback";
import { z } from "zod";
import { headers } from "next/headers";
import { loadBookingPage } from "@/features/appointments/public-page";
import LiveBookingLayout from "@/features/appointments/LiveBookingLayout";
import LiveBooking from "@/features/appointments/LiveBooking";
import "@/features/clinical/styles.css";
import "@/features/appointments/live-booking.css";
import { cmsMetadata } from "@/features/cms/metadata";

export async function generateMetadata() { return cmsMetadata("/book"); }
export default async function BookPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const data = await loadBookingPage();
  if (!data) return <ErrorFallback booking />;
  const { content, site, availability } = data;
  if (!availability) return <BookingUnavailable content={content} site={site} />;

  const { providers, slots, location, siteKey, smsEnabled } = availability;
  const query = await searchParams;
  const parsed = z.string().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).safeParse(query.physician);
  const preferred = parsed.success ? providers.find(provider => provider.slug === parsed.data) : undefined;
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <LiveBookingLayout copy={content.copy} reviewMode={false}>
      <LiveBooking key={preferred?.id ?? "default"} copy={content.copy} initialPhysicianId={preferred?.id}
        selectionUnavailable={query.physician !== undefined && !preferred} providers={providers} initialSlots={slots}
        location={location} siteKey={siteKey} smsEnabled={smsEnabled} nonce={nonce} />
    </LiveBookingLayout>
  );
}
