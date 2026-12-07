// Client private record editor: explicit saves/publication and reviewed CV suggestions.
"use client";
import { useState } from "react";
import { z } from "zod";
import { CLINICAL_COPY as c } from "@/config/clinical";
import type { Physician, PhysicianProfile } from "@/types/clinical";
import { physicianSchema } from "@/features/clinical/validation";
import { clinicalRequest } from "@/features/clinical/client";
import { cvSuggestions } from "@/features/physicians/cv-suggestions";
import { PHYSICIAN_FORM as copy } from "@/config/clinical-form";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import EditorSection from "@/features/physicians/EditorSection";
import ProfileFields from "@/features/physicians/ProfileFields";
import CvImport from "@/features/physicians/CvImport";
import { useUnsavedChanges } from "@/features/cms/useUnsavedChanges";
import { useToast } from "@/components/ui/ToastProvider";
import { physicianName } from "@/lib/physician-name";
import Spinner from "@/components/ui/Spinner";
const EMPTY: PhysicianProfile = { fullName: "", title: "", email: "", phone: "", bio: "", credentials: "", specialties: "", languages: "", photo: "", slug: "", active: true, notifyAppointments: false };
export default function PhysicianForm({ physician, canManage, onSaved, onBack }: {
  physician?: Physician; canManage: boolean; onSaved: (id: string) => Promise<void>; onBack: () => Promise<void>;
}) {
  const [profile, setProfile] = useState<PhysicianProfile>(physician ? physicianSchema.parse(physicianSchema.strip().parse(physician)) : EMPTY);
  const [pendingCv, setPendingCv] = useState<{ file: File; text: string }>();
  const [pending, setPending] = useState<"save" | "publish" | "back">();
  const busy = Boolean(pending);
  const notify = useToast();
  const [photoBusy, setPhotoBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [identity, setIdentity] = useState({ id: physician?.id, version: physician?.version ?? 0 });
  const dirty = Boolean(pendingCv) || JSON.stringify(profile) !== JSON.stringify(physician ? physicianSchema.strip().parse(physician) : EMPTY);
  useUnsavedChanges(dirty);
  function update(key: keyof PhysicianProfile, value: string | boolean) { setProfile(current => ({ ...current, [key]: value })); }
  async function save(operation: "save" | "publish") {
    if (busy || photoBusy || (operation === "save" && physician && !dirty)) return;
    if (profile.notifyAppointments && !profile.email) {
      setErrors({ email: copy.alertEmailRequired }); notify(copy.invalid);
      requestAnimationFrame(() => {
        const field = document.getElementById("physician-email");
        const section = field?.closest("details"); if (section) section.open = true;
        field?.focus();
      }); return;
    }
    const parsed = physicianSchema.safeParse(profile);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) { const key = String(issue.path[0]); fields[key] = key === "slug" ? copy.slugError : key === "fullName" ? copy.nameError : copy.fieldError; }
      setErrors(fields); notify(copy.invalid);
      requestAnimationFrame(() => {
        const field = document.querySelector<HTMLElement>('[aria-invalid="true"]');
        const section = field?.closest("details"); if (section) section.open = true;
        field?.focus();
      }); return;
    }
    setErrors({});
    setPending(operation);
    try {
      const result = await clinicalRequest("/emcrown-admin/physicians/api", z.object({ id: z.uuid() }), { id: identity.id, version: identity.version, profile, operation });
      if (!result.ok) { notify(result.code === "conflict" ? c.conflict : c.error); return; }
      setIdentity({ id: result.data.id, version: identity.version + 1 });
      if (pendingCv) {
        const form = new FormData(); form.set("physicianId", result.data.id); form.set("file", pendingCv.file); form.set("text", pendingCv.text);
        try {
          const response = await fetch("/emcrown-admin/physicians/documents", { method: "POST", body: form });
          if (!response.ok) throw new Error("CV unavailable.");
          setPendingCv(undefined);
        } catch { notify(c.cvStoreError); return; }
      }
      notify(c.saved, true); await onSaved(result.data.id);
    } finally { setPending(undefined); }
  }

  function applyCv(file: File, text: string) {
    const suggestions = cvSuggestions(text);
    setProfile(current => ({
      ...current,
      fullName: current.fullName || suggestions.fullName,
      email: current.email || suggestions.email,
      phone: current.phone || suggestions.phone,
      title: current.title || suggestions.title,
      bio: current.bio || suggestions.bio,
      credentials: current.credentials || suggestions.credentials,
      specialties: current.specialties || suggestions.specialties,
      languages: current.languages || suggestions.languages,
    }));
    setPendingCv({ file, text });
  }

  async function backToList() {
    if (dirty && !window.confirm(c.leave)) return;
    setPending("back");
    try {
      await onBack();
    } finally {
      setPending(undefined);
    }
  }

  return (
    <form className="physician-editor" noValidate onSubmit={event => { event.preventDefault(); void save("save"); }}>
      <header className="physician-editor-toolbar">
        <div className="physician-editor-heading">
          <button type="button" className="physician-editor-back" data-intent="secondary" aria-label={c.back}
            title={c.back} disabled={busy || photoBusy} onClick={() => void backToList()}>
            {pending === "back" ? <Spinner /> : <WorkspaceIcon name="arrowLeft" size={21} />}
          </button>
          <h1>{physician ? physicianName(physician) : c.create}</h1>
        </div>
        {(!physician || dirty) ? (
          <button data-intent="primary" disabled={busy || photoBusy} aria-busy={pending === "save" || undefined}
            className="inline-flex items-center gap-2" type="submit">{pending === "save" && <Spinner />}{pending === "save" ? c.working : c.save}</button>
        ) : <p className="physician-editor-state" role="status">{copy.unchanged}</p>}
      </header>

      <fieldset className="physician-editor-fields" disabled={busy || photoBusy}>
        <ProfileFields profile={profile} errors={errors} update={update} onPhotoBusy={setPhotoBusy} />
        <EditorSection title={c.cv}>
          <CvImport onReviewed={applyCv} />
          {pendingCv && <p role="status">{c.cvPending}</p>}
          {physician?.documentId && (
            <a data-intent="secondary" className="clinical-button" href={`/emcrown-admin/physicians/documents/${physician.documentId}`}>{c.downloadCv}</a>
          )}
        </EditorSection>
        {canManage && <EditorSection title={copy.publication}>
          <p>{copy.saveHelp}</p>
          <button data-intent="success" type="button" className="inline-flex items-center gap-2" aria-busy={pending === "publish" || undefined}
            onClick={() => void save("publish")}>{pending === "publish" && <Spinner />}{pending === "publish" ? c.working : c.publish}</button>
        </EditorSection>}
      </fieldset>
      {busy && <span className="sr-only" role="status">{c.working}</span>}
    </form>
  );
}
