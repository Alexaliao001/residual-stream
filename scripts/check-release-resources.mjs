import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const target = resolve(root, process.argv[2] ?? "dist");

async function filesAt(directory, prefix = "") {
  const files = [];
  for (const entry of await readdir(join(directory, prefix), { withFileTypes: true })) {
    const path = join(prefix, entry.name);
    if (entry.isDirectory()) files.push(...await filesAt(directory, path));
    else files.push(path);
  }
  return files.sort();
}

async function verifyBuild(directory) {
  const info = JSON.parse(await readFile(join(directory, "build-info.json"), "utf8"));
  assert.equal(info.mode, "production", "Release requires a production build.");
  assert.equal(info.previewTools, false, "Release cannot include development or screenshot overrides.");
  const files = await filesAt(directory);
  assert(files.includes("index.html"), "Missing web entry point.");
  assert(files.some((file) => /^assets\/.*\.js$/.test(file)), "Missing application JavaScript.");
  for (const file of files.filter((path) => path.endsWith(".js"))) {
    const source = await readFile(join(directory, file), "utf8");
    assert(!/Manual review unlock|人工审查解锁|VITE_REVIEW/.test(source), `Review unlock found in ${file}`);
  }
  const html = await readFile(join(directory, "index.html"), "utf8");
  for (const match of html.matchAll(/(?:src|href)=["'](?:\.\/)?(assets\/[^"']+)["']/g)) {
    assert(files.includes(match[1]), `Entry point references missing asset: ${match[1]}`);
  }
  return files;
}

const files = await verifyBuild(target);
if (target !== dist) {
  const expected = await verifyBuild(dist);
  assert.deepEqual(files.filter((file) => file.startsWith("assets/")), expected.filter((file) => file.startsWith("assets/")), "Native assets differ from the current production web build. Run cap sync ios.");
  for (const file of expected) {
    const digest = async (directory) => createHash("sha256").update(await readFile(join(directory, file))).digest("hex");
    assert.equal(await digest(target), await digest(dist), `Stale native resource: ${file}`);
  }
}
console.log(`Release resources verified: ${target} (${files.length} files).`);
