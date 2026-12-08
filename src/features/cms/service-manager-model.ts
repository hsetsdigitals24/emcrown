// Client-safe service form adapters for the CMS collection manager.
import { serviceForPath, serviceFromValues, serviceValues, MAX_SERVICE_DETAIL_CARDS } from "@/features/cms/service-content";
import type { CmsServiceRecord, CmsValues } from "@/types/cms";

export type ServiceForm = {
  path?: string;
  version: number;
  published: boolean;
  withdrawn: boolean;
  slug: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  items: string[];
  savedValues?: CmsValues;
};

export function newServiceForm(): ServiceForm {
  return { version: 0, published: false, withdrawn: false, slug: "", title: "", description: "",
    image: "/media/hero-care.jpg", imageAlt: "", items: [] };
}

export function serviceFormFromRecord(record: CmsServiceRecord): ServiceForm | null {
  const service = serviceFromValues(record.path, record.values);
  if (!service) return null;
  return { path: record.path, version: record.version, published: record.published, withdrawn: record.withdrawn,
    slug: record.slug, title: service.title, description: service.description,
    image: service.hero.image.src, imageAlt: service.hero.image.alt, items: service.items, savedValues: record.values };
}

export function serviceValuesFromForm(form: ServiceForm, path: string): CmsValues | null {
  const base = serviceForPath(path);
  if (!base) return null;
  const values = { ...(form.savedValues ?? serviceValues(base)) };
  for (const key of Object.keys(values)) {
    if (/^content\.items\.\d+$/.test(key)) delete values[key];
  }
  values["content.title"] = form.title.trim();
  values["content.description"] = form.description.trim();
  values["content.hero.image.src"] = form.image.trim();
  values["content.hero.image.alt"] = form.imageAlt.trim();
  values["content.items.count"] = String(form.items.length);
  form.items.forEach((item, index) => { values[`content.items.${index}`] = item.trim(); });
  return values;
}

export function serviceValuesChanged(form: ServiceForm, values: CmsValues) {
  const saved = form.savedValues;
  return !saved || Object.keys(saved).length !== Object.keys(values).length
    || Object.keys(values).some(key => saved[key] !== values[key]);
}

export function validServiceForm(form: ServiceForm, existing: CmsServiceRecord[]) {
  if (!form.title.trim() || form.title.trim().length > 160) return "Enter a service name under 160 characters.";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug) || form.slug.length > 80) return "Use a lowercase URL slug with letters, numbers and single hyphens.";
  if (form.description.length > 20000 || form.imageAlt.length > 20000) return "Some service text is too long.";
  if (form.items.length > MAX_SERVICE_DETAIL_CARDS || form.items.some(item => item.length > 20000)) return `Use no more than ${MAX_SERVICE_DETAIL_CARDS} detail cards, with shorter text.`;
  if (!/^\/media\/[\w/.-]+\.(jpe?g|png|webp)$/i.test(form.image) || form.image.split("/").some(part => part === "." || part === "..")) {
    return "Choose an approved image using an internal /media/ path.";
  }
  const path = `/services/${form.slug}`;
  if (!form.path && existing.some(service => service.path === path)) return "A service already uses this URL slug.";
  return "";
}
