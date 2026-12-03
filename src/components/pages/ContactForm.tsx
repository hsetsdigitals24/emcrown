// Shared contact section: CMS copy, a phone alternative and the interactive fields.
import Button from "@/components/ui/Button";
import { CONTACT_COPY as DEFAULT_COPY } from "@/config/pages/contact";
import { PRACTICE } from "@/config/practice";
import ContactIcon from "@/components/ui/ContactIcon";
import ContactFields from "@/features/contact/ContactFields";
import type { ContentLink } from "@/types/content";
import type { ContactVerification } from "@/types/contact";
import "@/features/contact/form.css";

export default function ContactForm({ copy = DEFAULT_COPY, phone = PRACTICE.phone, verification, preview = false }: {
  copy?: typeof DEFAULT_COPY; phone?: ContentLink; verification?: ContactVerification; preview?: boolean;
} = {}) {
  const canShowForm = Boolean(verification || preview);
  return <section id="contact-message" aria-labelledby="contact-form-heading" className="contact-form-panel" data-cms-group="copy">
    <div className="contact-form-intro">
      <div className="contact-form-icon"><ContactIcon kind="mail" /></div>
      <h2 id="contact-form-heading" className="font-heading text-heading font-light text-primary" data-cms-field="copy.formHeading">{copy.formHeading}</h2>
      <p data-cms-field={canShowForm ? "copy.formIntro" : "copy.formUnavailable"}>{canShowForm ? copy.formIntro : copy.formUnavailable}</p>
      {canShowForm
        ? <a className="contact-form-phone" href={phone.href}><ContactIcon kind="phone" /><span>{phone.label}</span></a>
        : <Button href={phone.href} purpose="primary" cmsField="copy.phone">{copy.phone}</Button>}
    </div>
    {canShowForm && <ContactFields copy={copy} verification={verification} />}
  </section>;
}
