// Client component: retry uses installed Next.js API; raw error details stay private.
"use client";
import PageSearch from "@/components/recovery/PageSearch";
import RecoveryPanel from "@/components/recovery/RecoveryPanel";
import { PRACTICE } from "@/config/practice";
import { RECOVERY_COPY, PUBLIC_PAGES } from "@/config/pages/recovery";

export default function ErrorFallback({ retry, booking = false }: { retry?: () => void; booking?: boolean }) {
  const action = <button className="recovery-action recovery-retry" type="button"
    onClick={retry ?? (() => window.location.reload())}>{RECOVERY_COPY.retry}</button>;
  const destination = booking ? { label: RECOVERY_COPY.call, href: PRACTICE.phone.href } : undefined;

  return <RecoveryPanel content={booking ? RECOVERY_COPY.bookingError : RECOVERY_COPY.error} action={action} destination={destination}>
    <PageSearch pages={PUBLIC_PAGES} copy={RECOVERY_COPY} />
  </RecoveryPanel>;
}
