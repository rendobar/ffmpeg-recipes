// Runs the recipe commands with the local ffmpeg and fails if any of them exits with an error.
//
//   node scripts/check.mjs                      answer commands of every recipe
//   node scripts/check.mjs --all                answers and variants of every recipe
//   node scripts/check.mjs trim-video crop-video   only these recipes (combine with --all)
//
// Each recipe gets its own temp folder holding all of its inputs, downloaded from recipes.json. Before each command
// every file that isn't an input is deleted, so each command starts from the inputs alone. The commands run as
// written in bash, with `ffmpeg` wrapped to add `-y -nostdin`, so a loop can't swallow its own input list. Needs Node 22.18+, bash and ffmpeg/ffprobe on PATH.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const recipes = JSON.parse(fs.readFileSync(path.join(ROOT, "recipes.json"), "utf8"));
const TIMEOUT_MS = 10 * 60 * 1000;
const WRAP = 'ffmpeg() { command ffmpeg -y -nostdin "$@"; }\n';
// shortcut: commands whose inputs are known to be broken upstream, skipped with the reason printed; remove each
// entry once the recipe data and its CDN files are fixed.
const SKIP = {
  "ffmpeg -i master.m3u8 -map 0:p:1 -c copy out.mp4": "v1.m3u8, the second variant master.m3u8 lists, is missing from the CDN",
  "ffmpeg -i fmp4.m3u8 -c copy out.mp4": "init.mp4 and fmp4_0.m4s to fmp4_5.m4s, which fmp4.m3u8 lists, are missing from the CDN",
  "ffmpeg -allowed_extensions m3u8,ts,key -i enc.m3u8 -c copy out.mp4": "enc.key and enc0.ts to enc5.ts, which enc.m3u8 lists, are missing from the CDN",
};

// Every file under dir with its size and modification time, to tell which files a command wrote.
function snapshot(dir) {
  const files = new Map();
  for (const entry of fs.readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = path.join(entry.parentPath, entry.name);
    const { size, mtimeMs } = fs.statSync(file);
    files.set(file, `${size}:${mtimeMs}`);
  }
  return files;
}

// Delete every file under dir except the inputs, so a command can't pass on files an earlier command wrote.
function reset(dir, inputs) {
  const keep = new Set(inputs.map((i) => path.join(dir, i.name)));
  for (const file of snapshot(dir).keys()) if (!keep.has(file)) fs.rmSync(file);
}

// An ffmpeg command must leave at least one new or changed non-empty file. ffprobe and commands with `-f null -` are
// exempt: they may write nothing (decode checks, first passes), so only their exit code counts.
function wroteOutput(command, before, after) {
  if (!/^ffmpeg\b|\bffmpeg -/.test(command) || /-f null -(?=[\s;|&]|$)/.test(command)) return true;
  for (const [file, stamp] of after) if (before.get(file) !== stamp && !stamp.startsWith("0:")) return true;
  return false;
}

const args = process.argv.slice(2);
const all = args.includes("--all");
const only = args.filter((a) => a !== "--all");
for (const slug of only) if (!recipes.some((r) => r.slug === slug)) throw new Error(`recipes.json has no recipe "${slug}"`);
const chosen = only.length ? recipes.filter((r) => only.includes(r.slug)) : recipes;

async function download(input, dir) {
  const res = await fetch(input.url);
  if (!res.ok) throw new Error(`${input.url}: HTTP ${res.status}`);
  const file = path.join(dir, input.name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}

const version = spawnSync("ffmpeg", ["-version"], { encoding: "utf8" });
if (version.status !== 0) throw new Error("ffmpeg is not on PATH");
console.log(version.stdout.split("\n")[0]);

const failures = [];
let count = 0;
let skipped = 0;
for (const recipe of chosen) {
  const commands = [...recipe.answer.map((a) => a.run.command), ...(all ? recipe.tasks.map((t) => t.command) : [])];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `ffmpeg-recipes-${recipe.slug}-`));
  try {
    await Promise.all(recipe.inputs.map((i) => download(i, dir)));
    for (const command of commands) {
      if (SKIP[command]) {
        skipped++;
        console.log(`skip ${recipe.slug}: ${command} (${SKIP[command]})`);
        continue;
      }
      reset(dir, recipe.inputs);
      const before = snapshot(dir);
      const started = Date.now();
      const run = spawnSync("bash", ["-c", WRAP + command], { cwd: dir, encoding: "utf8", timeout: TIMEOUT_MS });
      const wrote = wroteOutput(command, before, snapshot(dir));
      const ok = run.status === 0 && wrote;
      count++;
      console.log(`${ok ? "ok  " : "FAIL"} ${recipe.slug} (${Date.now() - started} ms): ${command}`);
      if (!ok) {
        const why = run.status === 0 ? "exit 0 but no output file written" : `exit ${run.status}`;
        failures.push(`${recipe.slug}: ${why}\n$ ${command}\n${(run.stderr ?? "").split("\n").slice(-15).join("\n")}`);
      }
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

if (failures.length) {
  console.error(`\n${failures.length} of ${count} commands failed:\n\n${failures.join("\n\n")}`);
  process.exit(1);
}
console.log(`\nAll ${count} commands from ${chosen.length} recipes exited 0 and wrote their output${skipped ? `, ${skipped} skipped` : ""}.`);
