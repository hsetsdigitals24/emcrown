// Client control: let authorised staff retrieve the stable booking ID for a patient.
"use client";
import { useRef } from "react";
import { useToast } from "@/components/ui/ToastProvider";
import { APPOINTMENT_WORKSPACE as copy } from "@/config/appointment-workspace";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";

export default function AppointmentReference({ id }: { id: string }) {
  const field = useRef<HTMLInputElement>(null);
  const notify = useToast();

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(id);
      notify(copy.bookingIdCopied, true);
    } catch {
      field.current?.focus();
      field.current?.select();
      notify(copy.bookingIdSelected);
    }
  }

  return <div className="appointment-card-reference">
    <label htmlFor={`appointment-reference-${id}`}>{copy.bookingId}</label>
    <input id={`appointment-reference-${id}`} ref={field} value={id} readOnly spellCheck={false} />
    <button type="button" className="appointment-reference-copy" aria-label={copy.copyBookingId}
      title={copy.copyBookingId} onClick={() => void copyReference()}>
      <WorkspaceIcon name="copy" size={17} />
    </button>
  </div>;
}
