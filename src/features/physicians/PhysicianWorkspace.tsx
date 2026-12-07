// Client physician workspace: list private records and preserve editor state until explicit navigation.
"use client";
import { useState } from "react";
import { z } from "zod";
import { useToast } from "@/components/ui/ToastProvider";
import type { Physician, PhysicianView } from "@/types/clinical";
import { CLINICAL_COPY as c } from "@/config/clinical";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import WorkspacePage from "@/features/auth/WorkspacePage";
import { physicianSchema } from "@/features/clinical/validation";
import { clinicalRequest } from "@/features/clinical/client";
import PhysicianCard from "@/features/physicians/PhysicianCard";
import PhysicianForm from "@/features/physicians/PhysicianForm";
import { physicianState, type PhysicianOperation } from "@/features/physicians/lifecycle";
import AccessRequestPanel from "@/features/auth/AccessRequestPanel";
import type { Permission } from "@/types/auth";
import { physicianName } from "@/lib/physician-name";

const recordSchema = physicianSchema.extend({ id: z.uuid(), version: z.number().int().positive(), published: z.boolean(), documentId: z.uuid().optional() });
const summarySchema = z.object({ id: z.uuid(), version: z.number().int().positive(), fullName: z.string(), title: z.string(),
  specialties: z.string(), active: z.boolean(), published: z.boolean() }).strict();
const directoryRecordSchema = z.union([recordSchema, summarySchema]);

export default function PhysicianWorkspace({ initial, canEdit, canManage, accessRequest }: {
  initial: PhysicianView[]; canEdit: boolean; canManage: boolean;
  accessRequest?: { permission: Permission; status: "none" | "pending" | "denied" | "unavailable" };
}) {
  const [records, setRecords] = useState(initial);
  const [selected, setSelected] = useState<string>();
  const notify = useToast();

  async function refresh(id?: string) {
    const result = await clinicalRequest("/emcrown-admin/physicians/api", z.array(directoryRecordSchema));
    if (!result.ok) { notify(c.error); return; }
    setRecords(result.data);
    setSelected(id);
    if (selected && !id) window.scrollTo({ top: 0, behavior: "instant" });
  }

  function openEditor(id: string) {
    setSelected(id);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function updateLifecycle(saved: Physician, operation: PhysicianOperation) {
    // A successful write has advanced this version and applied the shared lifecycle rules.
    setRecords(current => current.map(record => record.id === saved.id && record.version === saved.version
      ? { ...record, ...physicianState(operation, saved.active, saved.published), version: saved.version + 1 }
      : record));
  }

  const physician = records.find((record): record is Physician => "bio" in record && record.id === selected);
  if (canEdit && selected) {
    return (
      <div className="physicians-workspace">
        <PhysicianForm key={`${selected}:${physician?.version ?? 0}`} physician={physician} canManage={canManage} onSaved={refresh} onBack={refresh} />
      </div>
    );
  }

  const add = canEdit && (
    <button type="button" data-intent="primary" className="physicians-add" onClick={() => openEditor("new")}>
      <WorkspaceIcon name="plus" size={18} />
      {c.create}
    </button>
  );

  return (
    <div className="physicians-workspace">
      <WorkspacePage title={c.physicians} action={add}>
        <p className="physicians-intro">{c.physicianIntro}</p>
        {accessRequest && <AccessRequestPanel permission={accessRequest.permission} status={accessRequest.status} />}
        {records.length ? (
          <ul className="physicians-list" role="list">
            {records.map(record => (
              <li key={record.id}>
                {"bio" in record
                  ? <PhysicianCard physician={record} canManage={canManage} onEdit={canEdit ? () => openEditor(record.id) : undefined} onChanged={updateLifecycle} />
                  : <article className="physician-record physician-directory-summary">
                    <div className="physician-record-content">
                      <h2 className="physician-record-name">{physicianName(record)}</h2>
                      {record.specialties && <p className="physician-record-specialties">{record.specialties}</p>}
                      <p>Profile details are restricted to authorised team members.</p>
                    </div>
                  </article>}
              </li>
            ))}
          </ul>
        ) : <p className="clinical-panel">{c.emptyPhysicians}</p>}
      </WorkspacePage>
    </div>
  );
}
