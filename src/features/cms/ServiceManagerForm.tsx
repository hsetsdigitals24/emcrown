// Client form: edit one service and create, update or remove its detail cards.
"use client";
import { MAX_SERVICE_DETAIL_CARDS } from "@/features/cms/service-content";
import type { ServiceForm } from "@/features/cms/service-manager-model";

export default function ServiceManagerForm({ value, canEdit, canPublish, busy, error, status, onChange, onSave, onPublish, onDelete }: {
  value: ServiceForm; canEdit: boolean; canPublish: boolean; busy: boolean; error: string; status: string;
  onChange: (value: ServiceForm) => void; onSave: () => void; onPublish: () => void; onDelete: () => void;
}) {
  function change<K extends keyof ServiceForm>(key: K, next: ServiceForm[K]) {
    onChange({ ...value, [key]: next });
  }
  return <section className="cms-service-form" aria-labelledby="cms-service-form-title">
    <header>
      <div>
        <h2 id="cms-service-form-title">{value.path ? value.title || "Edit service" : "Add a service"}</h2>
        <p>{value.withdrawn ? "Withdrawn from the public website." : value.published ? "Published service; edits remain drafts until published." : "Draft service; publish when ready."}</p>
      </div>
    </header>
    <div className="cms-service-fields">
      <label>Service name
        <input value={value.title} maxLength={160} disabled={!canEdit || busy} onChange={event => change("title", event.target.value)} />
      </label>
      <label>URL slug
        <input value={value.slug} maxLength={80} disabled={!canEdit || busy || Boolean(value.path)} onChange={event => change("slug", event.target.value)} />
        <span>Public page: /services/{value.slug || "[slug]"}</span>
      </label>
      <label className="cms-service-wide">Description
        <textarea value={value.description} maxLength={20000} rows={3} disabled={!canEdit || busy} onChange={event => change("description", event.target.value)} />
      </label>
      <label>Image path
        <input value={value.image} maxLength={500} disabled={!canEdit || busy} onChange={event => change("image", event.target.value)} />
        <span>Use an approved internal /media/ image path.</span>
      </label>
      <label>Image alt text
        <input value={value.imageAlt} maxLength={500} disabled={!canEdit || busy} onChange={event => change("imageAlt", event.target.value)} />
      </label>
    </div>
    <section className="cms-service-cards" aria-labelledby="cms-service-cards-title">
      <header>
        <div><h3 id="cms-service-cards-title">Service detail cards</h3>        <p>These cards appear on this service&apos;s public detail page.</p></div>
        <button type="button" disabled={!canEdit || busy || value.items.length >= MAX_SERVICE_DETAIL_CARDS}
          onClick={() => change("items", [...value.items, ""])}>Add card</button>
      </header>
      {value.items.length ? <ol>
        {value.items.map((text, index) => <li key={index}>
          <label>Card {index + 1}
            <textarea value={text} maxLength={20000} rows={2} disabled={!canEdit || busy}
              onChange={event => change("items", value.items.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} />
          </label>
          <button type="button" className="cms-service-remove" aria-label={`Remove card ${index + 1}`}
            disabled={!canEdit || busy} onClick={() => change("items", value.items.filter((_, itemIndex) => itemIndex !== index))}>Remove</button>
        </li>)}
      </ol> : <p className="cms-service-empty">No detail cards yet.</p>}
    </section>
    {error && <p className="cms-service-error" role="alert">{error}</p>}
    {status && <p className="cms-service-status" role="status">{status}</p>}
    <footer>
      <button type="button" disabled={!canEdit || busy} onClick={onSave}>Save draft</button>
      <button type="button" className="cms-service-publish" disabled={!canEdit || !canPublish || busy} onClick={onPublish}>
        {value.withdrawn ? "Restore and publish" : "Publish"}
      </button>
      <button type="button" className="cms-service-delete" disabled={!canEdit || !canPublish || busy || !value.path} onClick={onDelete}>
        Delete service
      </button>
    </footer>
    {!canPublish && <p className="cms-service-permission">Publishing permission is required to publish, restore or delete a service.</p>}
  </section>;
}
