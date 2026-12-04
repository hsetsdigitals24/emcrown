// Admin appointment reference rendering test with a fictional UUID only.
/* eslint-disable @typescript-eslint/no-require-imports -- Reuse the TypeScript test loader. */
require("../scripts/auth.cjs");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { randomUUID } = require("node:crypto");
require.extensions[".tsx"] = (module, filename) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  });
  module._compile(outputText, filename);
};
const AppointmentReference = require("../src/features/appointments/AppointmentReference.tsx").default;
const { APPOINTMENT_WORKSPACE } = require("../src/config/appointment-workspace.ts");

const id = randomUUID();
const html = renderToStaticMarkup(React.createElement(AppointmentReference, { id }));
assert.ok(html.includes(`value="${id}"`));
assert.ok(html.includes(`aria-label="${APPOINTMENT_WORKSPACE.copyBookingId}"`));
assert.ok(html.includes('name="copy"') || html.includes("M9 8h12v13H9"));
console.log("Passed: admin appointment card exposes its ID with a labelled copy control.");
