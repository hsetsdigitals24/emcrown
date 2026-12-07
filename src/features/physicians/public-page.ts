// Server-only profile lookup: published records first, then About page biographies while none are published.
import "server-only";
import { ABOUT_SEED } from "@/config/pages/about";
import { applyContent } from "@/features/cms/fields";
import { publicValues } from "@/features/cms/public";
import { publicPhysicians } from "@/features/physicians/repository";
import { teamProfiles } from "@/features/physicians/team-profiles";
import type { PublicPhysicianPage } from "@/types/clinical";

export async function findPhysicianPage(slug: string): Promise<PublicPhysicianPage | undefined> {
  const records = await publicPhysicians();
  if (records.length) return records.find(record => record.slug === slug);
  const about = await publicValues("/about");
  // A withdrawn About page also withdraws its biographies.
  if (about === null) return;
  return teamProfiles(applyContent(ABOUT_SEED, about ?? {}).team).find(record => record.slug === slug);
}
