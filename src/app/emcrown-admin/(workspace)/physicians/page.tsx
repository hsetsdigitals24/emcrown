// Server page: enforce MFA/role before decrypting physician records for the private workspace.
import type { Metadata } from "next";
import { authorisedRead } from "@/features/auth/authorize";
import WorkspacePage from "@/features/auth/WorkspacePage";
import { CLINICAL_COPY as c } from "@/config/clinical";
import { hasPermission } from "@/config/auth";
import { clinicalConfigured } from "@/features/clinical/encryption";
import { listPhysicianDirectory } from "@/features/physicians/repository";
import PhysicianWorkspace from "@/features/physicians/PhysicianWorkspace";
import "@/features/clinical/styles.css";
import "@/features/physicians/workspace.css";
import "@/features/physicians/editor.css";
import AccessDenied from "@/features/auth/AccessDenied";
import { accessRequestState } from "@/features/auth/access";
import type { Permission } from "@/types/auth";
export const metadata: Metadata = { title: "Physicians | Emcrown workspace", description: "Private physician records.", robots: { index: false, follow: false } };
export default async function Page() {
  const result = await authorisedRead("physicians:read");
  if (!result.actor) return <AccessDenied permission="physicians:read" />;
  const records = clinicalConfigured() ? await listPhysicianDirectory() : null;
  if (!records?.ok) return <WorkspacePage title={c.physicians}><p role="status">{c.setup}</p></WorkspacePage>;
  const canProfile = hasPermission(result.actor.role, "physicians:profile", result.actor.permissions);
  const canEdit = hasPermission(result.actor.role, "physicians:edit", result.actor.permissions);
  const canManage = hasPermission(result.actor.role, "physicians:manage", result.actor.permissions);
  const requestedPermission: Permission | null = !canProfile ? "physicians:profile" : !canEdit ? "physicians:edit" : !canManage ? "physicians:manage" : null;
  const accessRequest: { permission: Permission; status: "none" | "pending" | "denied" | "unavailable" } | undefined = requestedPermission ? {
    permission: requestedPermission, status: await accessRequestState(requestedPermission),
  } : undefined;
  return <PhysicianWorkspace initial={records.data} canEdit={canEdit} canManage={canManage} accessRequest={accessRequest} />;
}
