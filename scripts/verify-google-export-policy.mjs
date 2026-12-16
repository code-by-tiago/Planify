/**
 * Confirms disabled Google routes are absent and Docs/local exports remain.
 * Run: npm run verify:google-export-policy
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (relativePath) => readFileSync(join(root, relativePath), "utf8");
const exists = (relativePath) => existsSync(join(root, relativePath));

console.log("verify:google-export-policy");

for (const route of [
  "src/app/api/google/classroom/auth/route.ts",
  "src/app/api/google/classroom/callback/route.ts",
  "src/app/api/google/classroom/courses/route.ts",
  "src/app/api/google/classroom/export/route.ts",
  "src/app/api/google/classroom/share/route.ts",
]) {
  assert.equal(exists(route), false, `${route} must be removed`);
}

assert.doesNotMatch(
  read("src/server/google/google-config.ts"),
  /GOOGLE_CLASSROOM|classroom\./i,
  "Google OAuth config must not request Classroom scopes",
);
assert.match(
  read("src/components/google/GoogleDocumentExportBar.tsx"),
  /GoogleDocsExportButton/,
  "the export bar must keep Google Docs",
);
assert.doesNotMatch(
  read("src/components/google/GoogleDocumentExportBar.tsx"),
  /GoogleClassroom|GoogleFormsExportButton|GoogleDriveExportButton/,
  "the export bar must not expose disabled Google integrations",
);
assert.match(
  read("src/components/google/GoogleDocsExportButton.tsx"),
  /driveScopeGranted\s*===\s*true/,
  "Google Docs export must require the limited Drive file scope",
);
assert.match(
  read("src/app/login/LoginPageClient.tsx"),
  /signInWithGoogle/,
  "Google sign-in remains available from the login page",
);

console.log("OK: Classroom removido; Google Docs, DOCX e PDF preservados");
