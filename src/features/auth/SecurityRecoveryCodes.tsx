// Client presentation: keep generated recovery codes visible until acknowledged.
import { useEffect, useId, useRef, useState } from "react";
import { HANDOVER_COPY as copy } from "@/config/handover";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";

export default function SecurityRecoveryCodes({ codes, onAcknowledge }: { codes: string[]; onAcknowledge: () => void }) {
  const [acknowledged, setAcknowledged] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const headingId = useId();
  useEffect(() => { heading.current?.focus(); }, []);
  if (acknowledged) return null;

  return (
    <section className="security-recovery-codes" aria-labelledby={headingId}>
      <h4 ref={heading} id={headingId} tabIndex={-1}>{copy.generated}</h4>
      <ul>{codes.map(code => <li key={code}><code>{code}</code></li>)}</ul>
      <button data-intent="success" type="button" className="admin-button" onClick={() => { setAcknowledged(true); onAcknowledge(); }}>
        <WorkspaceIcon name="check" size={17} />{copy.acknowledge}
      </button>
    </section>
  );
}
