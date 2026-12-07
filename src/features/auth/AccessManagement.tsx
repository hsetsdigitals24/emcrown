// Server component: show the team permission manager only to the current organisation owner.
import { AUTH_COPY } from "@/config/auth";
import { readAccessManagement } from "@/features/auth/access";
import AccessManagementPanel from "@/features/auth/AccessManagementPanel";

export default async function AccessManagement() {
  const data = await readAccessManagement();
  if (!data) return <p className="security-note" role="status">{AUTH_COPY.denied}</p>;
  const permissionsKey = data.members.map(member => `${member.id}:${member.permissions.join(",")}`).join("|");
  return <section className="access-management" aria-labelledby="access-management-heading">
    <h2 className="security-group-heading" id="access-management-heading">{AUTH_COPY.accessManagementTitle}</h2>
    <p>{AUTH_COPY.accessManagementIntro}</p>
    <p className="security-note">Dashboard and notifications are available to every active team account. All other permissions below are individually controlled.</p>
    <AccessManagementPanel key={permissionsKey} members={data.members} requests={data.requests} />
  </section>;
}
