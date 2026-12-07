// Server component: show a request path without rendering the protected feature.
import { accessRequestState } from "@/features/auth/access";
import AccessRequestPanel from "@/features/auth/AccessRequestPanel";
import WorkspacePage from "@/features/auth/WorkspacePage";
import { permissionDetails } from "@/config/auth";
import type { Permission } from "@/types/auth";

export default async function AccessDenied({ permission }: { permission: Permission }) {
  const status = await accessRequestState(permission);
  const details = permissionDetails(permission);
  return <WorkspacePage title={details.group}>
    <AccessRequestPanel permission={permission} status={status} label={details.label} description={details.description} />
  </WorkspacePage>;
}
