#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ROOT = process.cwd();

function collectFiles(dir, suffix) {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...collectFiles(full, suffix));
    } else if (entry.isFile() && entry.name.endsWith(suffix)) {
      found.push(resolve(ROOT, full));
    }
  }
  return found.sort();
}

const allScriptTests = collectFiles("scripts", ".test.mjs");
const pwaTests = allScriptTests.filter((file) => file.endsWith("grok-pwa-plugin.test.mjs"));
const scriptTests = allScriptTests.filter((file) => !file.endsWith("grok-pwa-plugin.test.mjs"));
const tsTests = collectFiles("src", ".test.ts");

if (scriptTests.length > 0) {
  const res = spawnSync(process.execPath, ["--test", ...scriptTests], {
    cwd: ROOT,
    stdio: "inherit",
  });
  if (res.status !== 0) process.exit(res.status ?? 1);
}

if (pwaTests.length > 0) {
  const isolatedCwd = mkdtempSync(join(tmpdir(), "gat-pwa-test-"));
  try {
    const res = spawnSync(process.execPath, ["--test", ...pwaTests], {
      cwd: isolatedCwd,
      stdio: "inherit",
    });
    if (res.status !== 0) process.exit(res.status ?? 1);
  } finally {
    rmSync(isolatedCwd, { recursive: true, force: true });
  }
}

if (tsTests.length > 0) {
  const res = spawnSync(process.execPath, ["--experimental-strip-types", "--test", ...tsTests], {
    cwd: ROOT,
    stdio: "inherit",
  });
  if (res.status !== 0) process.exit(res.status ?? 1);
}
