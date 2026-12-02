// Shared presentation for appointment tools and their primary controls.
import type { ReactNode } from "react";
import WorkspaceIcon, { type WorkspaceIconName } from "@/features/auth/WorkspaceIcon";

export default function AppointmentSectionHeading({ title, description, icon, children }: {
  title: string;
  description: string;
  icon: WorkspaceIconName;
  children?: ReactNode;
}) {
  return (
    <header className="appointment-section-heading">
      <div className="appointment-section-title">
        <span className="appointment-icon-tile"><WorkspaceIcon name={icon} /></span>
        <div><h2>{title}</h2><p>{description}</p></div>
      </div>
      {children}
    </header>
  );
}
