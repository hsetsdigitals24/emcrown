// Shared page heading and content inside persistent workspace chrome.
import type { ReactNode } from "react";

export default function WorkspacePage({ title, action, children }: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return <><div className="workspace-page-heading"><h1>{title}</h1>{action}</div>{children}</>;
}
