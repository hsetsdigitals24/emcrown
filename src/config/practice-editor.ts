// Shared editable copy: the single public location and its publishing workflow.
export const PRACTICE_EDITOR = {
  title: "Practice details",
  intro: "Manage the practice location shown on the website, during booking and in appointment messages.",
  location: "Location",
  visit: "Visit information",
  preview: "Location preview",
  previewHelp: "Updates as you edit, including before you save.",
  emptyName: "Location name appears here",
  emptyAddress: "Practice address appears here",
  labels: { label: "Location name", address: "Practice address", hours: "Office hours", parking: "Parking", accessibility: "Accessibility", mapLabel: "Map description" },
  mapHelp: "Screen readers use this description to identify the map on the website.",
  requiredText: "Enter a value with at least one character other than a space.",
  optional: "Optional",
  save: "Save draft",
  publish: "Publish practice details",
  saving: "Saving draft…",
  publishing: "Publishing…",
  ready: "Ready to edit",
  dirty: "Unsaved changes",
  saved: "Draft saved",
  published: "Practice details published",
  loadError: "Practice details couldn’t be loaded. Reload the page to try again.",
  saveError: "Changes couldn’t be saved. Your edits are still here. Try again.",
  invalid: "Check the location name and address and try again. Your edits are still here.",
  conflict: "Someone updated the shared settings. Your edits are still here. Reload to review the latest version before saving.",
  reload: "Reload latest settings",
  publishingHelp: "Publishing makes your current edits live, along with any saved changes to shared navigation, footer or contact details. Reminders already queued keep their original address.",
  draftHelp: "Draft changes stay private until an administrator publishes them.",
} as const;

export const LOCATION_FIELDS = ["label", "address", "mapLabel"] as const;
export const VISIT_FIELDS = ["hours", "parking", "accessibility"] as const;
export const PRACTICE_FIELDS = [...LOCATION_FIELDS, ...VISIT_FIELDS];
export type PracticeField = typeof PRACTICE_FIELDS[number];

export function practiceFieldKey(field: PracticeField) {
  return `practice.locations.0.${field}`;
}
