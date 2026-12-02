// Server-only booking page data: offer the form when a published physician has an eligible slot.
import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { organisations } from "@/lib/db/schema";
import { recoverPublicRead, retryPublicRead } from "@/lib/db/public-read";
import { bookingReviewMode } from "@/features/clinical/review";
import { liveBookingConfigured, liveBookingEnv } from "@/features/clinical/env";
import { publicPhysicians } from "@/features/physicians/repository";
import { availableSlots } from "@/features/appointments/availability";
import { practiceDate } from "@/features/booking/time";
import { publishedPractice } from "@/features/clinical/practice";
import { BOOKING_SETTINGS } from "@/config/booking";
import { BOOKING_SEED, SITE_SEED } from "@/config/cms/content";
import { publishedContent } from "@/features/cms/public";

function readSchedule() {
  const from = practiceDate(new Date().toISOString(), BOOKING_SETTINGS.timeZone);
  return retryPublicRead(() => db().transaction(async tx => {
    const [org] = await tx.select({ id: organisations.id }).from(organisations).where(eq(organisations.key, "emcrown"));
    const slots = org ? await availableSlots(tx, org.id, from) : [];
    const practice = await publishedPractice(tx);
    return { slots, location: practice.locations[0] };
  }));
}

export function loadBookingPage() {
  return recoverPublicRead(async () => {
    const [content, site] = await Promise.all([publishedContent("/book", BOOKING_SEED), publishedContent("/_site", SITE_SEED)]);
    const presentation = { content, site, availability: undefined };
    if (!liveBookingConfigured() || bookingReviewMode()) return presentation;
    const providers = (await publicPhysicians()).filter(provider => provider.bookingAvailable);
    if (!providers.length) return presentation;

    const schedule = await readSchedule();
    const providerIds = new Set(providers.map(provider => provider.id));
    // Publication and schedules are read separately, so a concurrent change can remove a physician from either result.
    const slots = schedule.slots.filter(slot => providerIds.has(slot.physicianId));
    if (!slots.length) return presentation;

    const { TURNSTILE_SITE_KEY: siteKey, smsEnabled } = liveBookingEnv();
    return { ...presentation, availability: { providers, slots, location: schedule.location, siteKey, smsEnabled } };
  });
}
