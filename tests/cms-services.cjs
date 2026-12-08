/* eslint-disable @typescript-eslint/no-require-imports -- Reuse the repository TypeScript loader. */
require("../scripts/auth.cjs");
const assert = require("node:assert/strict");
const { defineContent } = require("../src/features/cms/fields.ts");
const { PRACTICE_SERVICES } = require("../src/config/pages/services.ts");
const {
  isManagedServicePath,
  serviceForPath,
  serviceFromValues,
  serviceValues,
} = require("../src/features/cms/service-content.ts");
const { storedValues, validateValues } = require("../src/features/cms/validation.ts");
const { serviceFormFromRecord, serviceValuesFromForm } = require("../src/features/cms/service-manager-model.ts");

const existing = PRACTICE_SERVICES.find(service => service.slug === "mens-health");
const existingValues = serviceValues(existing);
assert.ok(validateValues(existing.path, existingValues));

const path = "/services/family-wellness";
const service = { ...serviceForPath(path), title: "Family wellness", items: ["Annual visits", "Preventive screenings"] };
const values = serviceValues(service);
assert.equal(values["content.items.count"], "2");
assert.deepEqual(serviceFromValues(path, values).items, ["Annual visits", "Preventive screenings"]);
assert.ok(validateValues(path, values));

const deletedCard = { ...values, "content.items.count": "1" };
delete deletedCard["content.items.1"];
assert.ok(validateValues(path, deletedCard));
assert.deepEqual(serviceFromValues(path, deletedCard).items, ["Annual visits"]);

const form = serviceFormFromRecord({ path: existing.path, slug: existing.slug, values: existingValues,
  version: 3, published: true, withdrawn: false });
form.items = ["Updated service detail"];
const updatedValues = serviceValuesFromForm(form, existing.path);
assert.ok(validateValues(existing.path, updatedValues));
assert.equal(updatedValues["content.action.label"], existingValues["content.action.label"]);
assert.deepEqual(serviceFromValues(existing.path, updatedValues).items, ["Updated service detail"]);

assert.equal(validateValues(path, { ...values, "content.items.count": "51" }), null);
assert.equal(validateValues(path, { ...values, "content.unexpected": "not allowed" }), null);
assert.equal(validateValues(path, { ...values, "content.title": " " }), null);
assert.equal(isManagedServicePath("/services/service-1"), false);
assert.equal(isManagedServicePath(path), true);

const legacyValues = defineContent(existing.path, existing.title, { content: existing }).initial;
const restored = storedValues(existing.path, legacyValues);
assert.equal(restored["content.items.count"], String(existing.items.length));
assert.deepEqual(serviceFromValues(existing.path, restored).items, existing.items);

console.log("CMS service CRUD validation passed: variable card lists, safe slugs, and legacy service drafts.");
