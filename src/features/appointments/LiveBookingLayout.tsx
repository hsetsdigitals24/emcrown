// Server presentation: public booking typography and layout around the live interactive form.
import type { BookingCopy } from "@/config/booking-copy";
import type { ReactNode } from "react";
import Container from "@/components/layout/Container";
import BookingHero from "@/features/booking/BookingHero";
import { BOOKING_REVIEW_COPY, LIVE_BOOKING_COPY as copy } from "@/config/live-booking";
import Link from "next/link";
import { BOOKING_TRACKING_COPY } from "@/config/booking-tracking";

export default function LiveBookingLayout({ children, reviewMode, copy: content = copy }: { children: ReactNode; reviewMode: boolean; copy?: BookingCopy }) {
  return <section aria-labelledby="book-heading">
    <BookingHero copy={content} />
    <div className="booking-page"><Container>
      {reviewMode && <aside className="booking-demo-notice" aria-labelledby="booking-review-title">
        <h2 id="booking-review-title">{BOOKING_REVIEW_COPY.title}</h2><p>{BOOKING_REVIEW_COPY.notice}</p>
      </aside>}
      <noscript><p className="booking-demo-notice">{content.noScript}</p></noscript>
      {children}
      <p className="booking-tracking-link"><Link href={BOOKING_TRACKING_COPY.path}>{BOOKING_TRACKING_COPY.trackExisting}</Link></p>
    </Container></div>
  </section>;
}
