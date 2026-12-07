// Shared adapter: approved About page biographies fill the directory until physician records are published.
import type { ABOUT_SEED } from "@/config/pages/about";
import type { PublicPhysicianPage } from "@/types/clinical";

export function teamProfiles(team: typeof ABOUT_SEED.team): PublicPhysicianPage[] {
  // A stated role and biography are required, so other team members are never presented as physicians.
  return team.people.filter(person => person.name.trim() && person.role.trim() && person.bio.trim()).map(person => {
    const [fullName, ...credentials] = person.name.split(",").map(part => part.trim());
    return { id: person.id, fullName, title: "", role: person.role, bio: person.bio, credentials: credentials.join(", "),
      specialties: "", languages: "", photo: person.photo, bookingAvailable: false, bookingHref: "/book",
      slug: fullName.normalize("NFKD").toLowerCase().replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") };
  });
}

export function physicianBookingHref(record: PublicPhysicianPage) {
  return record.bookingAvailable ? `/book?physician=${encodeURIComponent(record.slug)}` : record.bookingHref;
}
