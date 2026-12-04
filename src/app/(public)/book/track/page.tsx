// Server page for the visitor's read-only booking status check.
import type { Metadata } from "next";
import Container from "@/components/layout/Container";
import PageHero from "@/components/pages/PageHero";
import { BodyText, Eyebrow, Heading } from "@/components/ui/Typography";
import TrackBooking from "@/features/appointments/TrackBooking";
import { BOOKING_TRACKING_COPY as copy } from "@/config/booking-tracking";
import "@/features/clinical/styles.css";

export const metadata: Metadata = {
  title: "Track an appointment | Emcrown",
  description: "Check the status of an existing appointment request.",
  robots: { index: false, follow: false },
  alternates: { canonical: copy.path },
  openGraph: { title: "Track an appointment", description: "Check the status of an existing appointment request.", url: copy.path },
};

export default function TrackBookingPage() {
  return <>
    <PageHero>
      <Eyebrow>{copy.eyebrow}</Eyebrow>
      <Heading as="h1" highlightedPhrase={copy.highlight}>{copy.headline}</Heading>
      <BodyText>{copy.intro}</BodyText>
    </PageHero>
    <div className="booking-page"><Container><TrackBooking /></Container></div>
  </>;
}
