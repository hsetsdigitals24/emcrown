// Client collection manager: service drafts use the CMS save and publication API.
"use client";
import { useRef, useState } from "react";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { useToast } from "@/components/ui/ToastProvider";
import { CMS_COPY } from "@/config/cms/copy";
import { cmsRequest, managedServicesRequest } from "@/features/cms/client-api";
import { isManagedServicePath } from "@/features/cms/service-content";
import ServiceManagerForm from "@/features/cms/ServiceManagerForm";
import { newServiceForm, serviceFormFromRecord, serviceValuesChanged, serviceValuesFromForm, validServiceForm } from "@/features/cms/service-manager-model";
import type { CmsServiceRecord } from "@/types/cms";
import type { ServiceForm } from "@/features/cms/service-manager-model";
import AccessRequestPanel from "@/features/auth/AccessRequestPanel";

export default function ServiceManager({ initialServices, canEdit, canPublish, editRequestStatus }: {
  initialServices: CmsServiceRecord[]; canEdit: boolean; canPublish: boolean;
  editRequestStatus: "none" | "pending" | "denied" | "unavailable";
}) {
  const [services, setServices] = useState(initialServices);
  const [selectedPath, setSelectedPath] = useState(initialServices[0]?.path ?? "");
  const [form, setForm] = useState<ServiceForm | null>(() => initialServices[0] ? serviceFormFromRecord(initialServices[0]) : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const inFlight = useRef(false);
  const { confirm, confirmation } = useConfirmation();
  const notify = useToast();

  function choose(record: CmsServiceRecord) {
    const next = serviceFormFromRecord(record);
    if (!next) { setError(CMS_COPY.invalid); return; }
    setSelectedPath(record.path); setForm(next); setError(""); setStatus("");
  }
  function updateRecord(record: CmsServiceRecord) {
    setServices(current => current.some(item => item.path === record.path)
      ? current.map(item => item.path === record.path ? record : item)
      : [...current, record].sort((a, b) => a.path.localeCompare(b.path)));
    setSelectedPath(record.path);
    const next = serviceFormFromRecord(record);
    if (next) setForm(next);
  }
  async function reload() {
    const result = await managedServicesRequest();
    if (!result.ok) { setError(CMS_COPY.error); return; }
    setServices(result.services);
    const selected = result.services.find(item => item.path === selectedPath);
    if (selected) choose(selected);
    setError(""); setStatus("Latest service versions loaded.");
  }
  async function save(operation: "save" | "publish" | "unpublish") {
    if (!form || inFlight.current || !canEdit) return;
    const path = form.path ?? `/services/${form.slug}`;
    if (operation !== "unpublish") {
      const validation = validServiceForm(form, services);
      if (validation) { setError(validation); return; }
    } else if (!form.path) return;
    if (!isManagedServicePath(path)) { setError("That URL is reserved for another website page."); return; }
    if (operation === "publish" && !canPublish) { setError(CMS_COPY.denied); return; }
    if (operation === "unpublish" && !canPublish) { setError(CMS_COPY.denied); return; }
    const values = operation === "unpublish" ? undefined : serviceValuesFromForm(form, path);
    if (operation !== "unpublish" && !values) { setError(CMS_COPY.invalid); return; }
    if (operation === "publish" && !await confirm({ title: "Publish service", description: CMS_COPY.publishConfirm, label: "Publish", intent: "success" })) return;
    if (operation === "unpublish" && !await confirm({ title: "Delete service", description: "Remove this service from the public website? Its draft and revision history will remain available for restoration.", label: "Delete service", intent: "danger" })) return;
    inFlight.current = true; setBusy(true); setError(""); setStatus("");
    try {
      let version = form.version;
      if (operation === "publish" && values && (serviceValuesChanged(form, values) || !form.path)) {
        const draft = await cmsRequest(path, { path, operation: "save", version, values });
        if (!draft.ok) { setError(errorMessage(draft.code)); return; }
        version = draft.snapshot.version;
        updateRecord({ path, slug: form.slug, values: draft.snapshot.values, version, published: draft.snapshot.published, withdrawn: form.withdrawn });
      }
      const result = await cmsRequest(path, { path, operation, version, ...(values ? { values } : {}) });
      if (!result.ok) { setError(errorMessage(result.code)); return; }
      const record = { path, slug: form.slug, values: result.snapshot.values, version: result.snapshot.version,
        published: result.snapshot.published, withdrawn: operation === "unpublish" ? true : operation === "publish" ? false : form.withdrawn };
      updateRecord(record);
      const feedback = operation === "publish" ? CMS_COPY.published : operation === "unpublish" ? "Service deleted; its history is retained." : CMS_COPY.saved;
      setStatus(feedback); notify(feedback, true);
    } finally { inFlight.current = false; setBusy(false); }
  }

  function create() {
    setSelectedPath(""); setForm(newServiceForm()); setError(""); setStatus("");
  }
  return <section className="cms-service-manager" aria-label="Manage services">
    {confirmation}
    {!canEdit && <AccessRequestPanel permission="content:edit" status={editRequestStatus}
      label="Manage services" description="Create services, edit detail cards and save drafts." />}
    <header className="cms-service-manager-header">
      <div><h2>Manage services</h2><p>Create service pages and manage their public detail cards.</p></div>
      <button type="button" disabled={!canEdit || busy} onClick={create}>Add service</button>
    </header>
    <div className="cms-service-manager-layout">
      <nav className="cms-service-list" aria-label="Services">
        <h3>Services ({services.length})</h3>
        {services.map(record => <button type="button" key={record.path} aria-current={selectedPath === record.path ? "page" : undefined}
          disabled={busy} onClick={() => choose(record)}>
          <strong>{record.values["content.title"] || record.slug}</strong>
          <span>{record.withdrawn ? "Withdrawn" : record.published ? "Published" : record.version ? "Draft" : "Starter"}</span>
        </button>)}
      </nav>
      {form ? <ServiceManagerForm value={form} canEdit={canEdit} canPublish={canPublish} busy={busy} error={error} status={status}
        onChange={setForm} onSave={() => void save("save")} onPublish={() => void save("publish")}
        onDelete={() => form.path ? void save("unpublish") : create()} />
        : <div className="cms-service-empty"><p>Select a service or add a new one.</p></div>}
    </div>
    {error && <button type="button" className="cms-service-reload" disabled={busy} onClick={() => void reload()}>Reload service list</button>}
  </section>;
}

function errorMessage(code: string) {
  if (code === "conflict") return CMS_COPY.conflict;
  if (code === "invalid") return CMS_COPY.invalid;
  if (code === "denied") return CMS_COPY.denied;
  return CMS_COPY.error;
}
