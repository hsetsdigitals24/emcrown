// Client physician workspace: list private records and preserve editor state until explicit navigation.
"use client";
import { useState } from "react";
import { z } from "zod";
import { useToast } from "@/components/ui/ToastProvider";
import type { Physician } from "@/types/clinical";
import { CLINICAL_COPY as c } from "@/config/clinical";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import WorkspacePage from "@/features/auth/WorkspacePage";
import { physicianSchema } from "@/features/clinical/validation";
import { clinicalRequest } from "@/features/clinical/client";
import PhysicianCard from "@/features/physicians/PhysicianCard";
import PhysicianForm from "@/features/physicians/PhysicianForm";
import { physicianState, type PhysicianOperation } from "@/features/physicians/lifecycle";

const recordSchema = physicianSchema.extend({ id: z.uuid(), version: z.number().int().positive(), published: z.boolean(), documentId: z.uuid().optional() });

export default function PhysicianWorkspace({ initial, canManage }: { initial: Physician[]; canManage: boolean }) {
  const [records, setRecords] = useState(initial);
  const [selected, setSelected] = useState<string>();
  const notify = useToast();

  async function refresh(id?: string) {
    const result = await clinicalRequest("/emcrown-admin/physicians/api", z.array(recordSchema));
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

  const physician = records.find(record => record.id === selected);
  if (canManage && selected) {
    return (
      <div className="physicians-workspace">
        <PhysicianForm key={`${selected}:${physician?.version ?? 0}`} physician={physician} onSaved={refresh} onBack={refresh} />
      </div>
    );
  }

  const add = canManage && (
    <button type="button" data-intent="primary" className="physicians-add" onClick={() => openEditor("new")}>
      <WorkspaceIcon name="plus" size={18} />
      {c.create}
    </button>
  );

  return (
    <div className="physicians-workspace">
      <WorkspacePage title={c.physicians} action={add}>
        <p className="physicians-intro">{c.physicianIntro}</p>
        {records.length ? (
          <ul className="physicians-list" role="list">
            {records.map(record => (
              <li key={record.id}>
                <PhysicianCard physician={record} onEdit={canManage ? () => openEditor(record.id) : undefined} onChanged={updateLifecycle} />
              </li>
            ))}
          </ul>
        ) : <p className="clinical-panel">{c.emptyPhysicians}</p>}
      </WorkspacePage>
    </div>
  );
}
