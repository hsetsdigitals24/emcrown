// Server page wrapper: route-specific heading and content inside persistent workspace chrome.
import type { ReactNode } from "react";

export default function WorkspacePage({ title, children }: { title: string; children: ReactNode }) {
  return <><div className="workspace-page-heading"><h1>{title}</h1></div>{children}</>;
}
