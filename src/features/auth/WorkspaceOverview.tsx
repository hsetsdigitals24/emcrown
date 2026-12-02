// Server overview: the public site and permission-aware tools alongside recent notifications.
import type { ReactNode } from "react";
import Link from "next/link";
import { ADMIN_COPY, OVERVIEW_COPY as copy, workspaceDestinations } from "@/config/admin";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import WorkspaceLink from "@/features/auth/WorkspaceLink";
import type { WorkspaceHighlights } from "@/features/auth/overview-data";
import type { AdminRole } from "@/types/auth";
import "@/app/emcrown-admin/overview.css";

export default function WorkspaceOverview({ role, highlights, children }: { role: AdminRole; highlights: WorkspaceHighlights; children?: ReactNode }) {
  const tools = workspaceDestinations(role).filter(item => item.summary);

  return (
    <div className="workspace-overview">
      <div className="overview-hero">
        <div className="overview-hero-copy">
          <h1>{ADMIN_COPY.overview}</h1>
          <p>{copy.intro}</p>
        </div>
        <Link href="/" className="overview-website" prefetch={false}>
          {ADMIN_COPY.publicSite}<WorkspaceIcon name="external" size={17} />
        </Link>
      </div>
      <div className="overview-layout">
        <section className="overview-quick" aria-labelledby="overview-quick-title">
          <h2 id="overview-quick-title">{copy.quick}</h2>
          <ul className="overview-tools">
            {tools.map(tool => {
              const metrics = tool.highlight ? highlights?.[tool.highlight] : undefined;
              return (
                <li key={tool.href}>
                  <WorkspaceLink href={tool.href} className="overview-tool" data-highlight={metrics ? true : undefined}>
                    <span className="overview-tool-icon"><WorkspaceIcon name={tool.icon} size={23} /></span>
                    <span className="overview-tool-arrow"><WorkspaceIcon name="arrow" size={19} /></span>
                    <div className="overview-tool-copy"><h3>{tool.label}</h3>{!metrics && <p>{tool.summary}</p>}</div>
                    {metrics && <dl className="overview-metrics">{metrics.map(metric => (
                      <div key={metric.label}><dt>{metric.label}</dt><dd>{metric.value.toLocaleString("en-US")}</dd></div>
                    ))}</dl>}
                  </WorkspaceLink>
                </li>
              );
            })}
          </ul>
        </section>
        {children && <div className="overview-side">{children}</div>}
      </div>
    </div>
  );
}
