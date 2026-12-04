// Server-only read-only appointment status lookup using the private booking reference.
import "server-only";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { appointments } from "@/lib/db/clinical";
import { organisations } from "@/lib/db/schema";
import { clinicalEvent } from "@/features/clinical/access";
import { publishedPractice } from "@/features/clinical/practice";
import { constantEqual, unseal } from "@/features/clinical/encryption";
import { patientSchema } from "@/features/clinical/validation";

const trackingSchema = z.strictObject({ reference: z.uuid(), email: z.string().trim().max(254).pipe(z.email()) });
const statusSchema = z.enum(["requested", "confirmed", "cancelled", "completed", "no_show"]);

export async function trackAppointment(input: unknown) {
  const parsed = trackingSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, code: "invalid" as const };

  return db().transaction(async tx => {
    const [organisation] = await tx.select({ id: organisations.id }).from(organisations)
      .where(eq(organisations.key, "emcrown"));
    if (!organisation) return { ok: false as const, code: "unavailable" as const };
    const [appointment] = await tx.select().from(appointments).where(and(
      eq(appointments.organisationId, organisation.id),
      eq(appointments.id, parsed.data.reference),
    ));
    if (!appointment) return { ok: false as const, code: "denied" as const };

    const patient = patientSchema.parse(JSON.parse(unseal(appointment.patient, organisation.id, appointment.id, "patient")));
    if (!constantEqual(patient.email.trim().toLowerCase(), parsed.data.email.trim().toLowerCase())) {
      return { ok: false as const, code: "denied" as const };
    }

    await clinicalEvent(tx, organisation.id, "appointments.public_status_viewed", undefined, appointment.id);
    const status = statusSchema.parse(appointment.status);
    const data = { status, startUtc: appointment.startAt.toISOString() };
    if (status !== "confirmed") return { ok: true as const, data };

    const practice = await publishedPractice(tx);
    const location = practice.locations.find(item => item.id === appointment.locationId);
    return { ok: true as const, data: { ...data, calendar: location
      ? { endUtc: appointment.endAt.toISOString(), location: `${location.label} — ${location.address}` }
      : null } };
  });
}
