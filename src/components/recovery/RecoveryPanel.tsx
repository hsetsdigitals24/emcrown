// Universal presentation: recovery copy arrives through props; no errors are exposed.
import Link from "@/components/layout/PublicLink";
import Container from "@/components/layout/Container";
import { RECOVERY_COPY } from "@/config/pages/recovery";
import type { ContentLink } from "@/types/content";
import type { ReactNode } from "react";
import "@/components/recovery/styles.css";

type Props = {
  content: typeof RECOVERY_COPY.error;
  action?: ReactNode;
  destination?: ContentLink;
  children?: ReactNode;
};

export default function RecoveryPanel({ content, action, destination, children }: Props) {
  return (
    <section className="recovery-page" aria-labelledby="recovery-heading">
      <Container>
        <div className="recovery-banner">
          <div className="recovery-banner-copy">
            <h1 id="recovery-heading">{content.headline}</h1>
            <p>{content.body}</p>
          </div>
          <div className="recovery-actions">
            {action}
            <Link href="/" prefetch={false} className="recovery-action">{RECOVERY_COPY.home}</Link>
            <Link href={destination?.href ?? "/book"} prefetch={false} className="recovery-action">
              {destination?.label ?? RECOVERY_COPY.booking}
            </Link>
          </div>
        </div>
        {children}
      </Container>
    </section>
  );
}
