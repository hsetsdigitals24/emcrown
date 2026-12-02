// Server component: recovery controls and permission-checked one-time client handover.
import Link from "next/link";
import { ADMIN_COPY as copy } from "@/config/admin";
import { HANDOVER_COPY as security } from "@/config/handover";
import { AUTH_COPY } from "@/config/auth";
import { securityDetails } from "@/features/auth/ownership";
import SecurityCard from "@/features/auth/SecurityCard";
import SecurityRefresh from "@/features/auth/SecurityRefresh";
import SecurityForm from "@/features/auth/SecurityForm";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";

export default async function WorkspaceSecurity({ canManage }: { canManage: boolean }) {
  const details = await securityDetails();
  return (
    <div className="security-workspace">
      <div className="security-mfa">
        <span className="security-card-icon"><WorkspaceIcon name="shield" size={24} /></span>
        <div><h2>{copy.protected}</h2><p>{copy.protectedBody}</p></div>
        <span className="security-mfa-status"><WorkspaceIcon name="check" size={16} />{security.mfaVerified}</span>
      </div>
      <section aria-labelledby="security-personal-heading">
        <h2 className="security-group-heading" id="security-personal-heading">{security.personal}</h2>
        <div className="security-card-grid">
          <SecurityCard title={copy.password} description={copy.passwordBody} icon="lock">
            <Link className="workspace-text-link" href="/emcrown-admin/forgot-password">{copy.reset}<WorkspaceIcon name="arrow" size={17} /></Link>
          </SecurityCard>
          <SecurityCard title={security.recoveryTitle} description={security.recoveryIntro} icon="key">
            <details className="security-disclosure">
              <summary>{security.recoveryForm}<WorkspaceIcon name="chevronDown" size={17} /></summary>
              <SecurityForm mode="codes" />
            </details>
          </SecurityCard>
        </div>
      </section>
      {(details?.isOwner || details?.locked) && <section aria-labelledby="security-team-heading">
        <h2 className="security-group-heading" id="security-team-heading">{security.team}</h2>
        <div className="security-card-grid">
          {details.isOwner && <SecurityCard title={security.inviteTitle} description={security.inviteIntro} icon="userPlus">
            <details className="security-disclosure">
              <summary>{security.inviteForm}<WorkspaceIcon name="chevronDown" size={17} /></summary>
              <SecurityForm mode="invite" />
            </details>
          </SecurityCard>}
          <SecurityCard title={security.transferTitle} description={details.locked ? undefined : security.transferIntro} icon="shield">
            {details.locked ? <p className="security-note" role="status"><WorkspaceIcon name="lock" size={18} />{security.locked}</p> : <>
              {details.candidates.length ? <details className="security-disclosure">
                <summary>{security.transferForm}<WorkspaceIcon name="chevronDown" size={17} /></summary>
                <p className="security-note" data-tone="warning"><WorkspaceIcon name="alert" size={18} />{security.transferWarning}</p>
                <SecurityForm mode="transfer" candidates={details.candidates} />
              </details> : <p className="security-note" role="status">{security.noCandidates}</p>}
              <SecurityRefresh />
            </>}
          </SecurityCard>
        </div>
      </section>}
      <section className="workspace-panel security-card security-delivery">
        <span className="security-card-icon"><WorkspaceIcon name="mail" /></span>
        <div><h2>{copy.delivery}</h2><p>{copy.deliveryBody}</p></div>
        {canManage && <Link className="workspace-text-link" href="/emcrown-admin/activity">{AUTH_COPY.audit}<WorkspaceIcon name="arrow" size={17} /></Link>}
      </section>
    </div>
  );
}
