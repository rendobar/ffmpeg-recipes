// Runs the answer commands of a few small recipes with the local ffmpeg and fails if any of them exits with an error.
//
//   node scripts/check.mjs
//
// Each recipe gets its own temp folder holding the inputs its answer commands read, downloaded from recipes.json.
// The commands run as written, with `-y` added after `ffmpeg` so the second answer can overwrite the first one's output.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// Small inputs (under 10 MB per recipe) and answer commands that are a single ffmpeg call.
const CHECKED = ["image-to-video", "mute-audio-section", "stack-videos"];

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const recipes = JSON.parse(fs.readFileSync(path.join(ROOT, "recipes.json"), "utf8"));

// Splits a command the way a POSIX shell would, for commands with no pipes, redirects, variables or loops.
function argv(command) {
  const args = [];
  let cur = "";
  let started = false;
  for (let i = 0; i < command.length; i++) {
    const c = command[i];
    if (c === " ") {
      if (started) args.push(cur);
      cur = "";
      started = false;
    } else if (c === "'") {
      const end = command.indexOf("'", i + 1);
      if (end < 0) throw new Error(`unclosed ' in: ${command}`);
      cur += command.slice(i + 1, end);
      started = true;
      i = end;
    } else if (c === '"') {
      started = true;
      for (i++; command[i] !== '"'; i++) {
        if (i >= command.length) throw new Error(`unclosed " in: ${command}`);
        if (command[i] === "$" || command[i] === "`") throw new Error(`shell expansion in: ${command}`);
        if (command[i] === "\\" && '"\\'.includes(command[i + 1])) i++;
        cur += command[i];
      }
    } else if ("|&;<>()$`\\*?".includes(c)) {
      throw new Error(`not a plain command, it needs a shell: ${command}`);
    } else {
      cur += c;
      started = true;
    }
  }
  if (started) args.push(cur);
  return args;
}

// The inputs a command reads: the ones it names, and the ones a named list or pattern pulls in.
const inputsFor = (command, inputs) =>
  inputs.filter((i) => command.includes(i.name) || (i.via ?? []).some((v) => command.includes(v)));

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
for (const slug of CHECKED) {
  const recipe = recipes.find((r) => r.slug === slug);
  if (!recipe) throw new Error(`recipes.json has no recipe "${slug}"`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `ffmpeg-api-${slug}-`));
  try {
    const commands = recipe.answer.map((a) => a.run.command);
    const needed = [...new Set(commands.flatMap((c) => inputsFor(c, recipe.inputs)))];
    await Promise.all(needed.map((i) => download(i, dir)));

    for (const command of commands) {
      const [bin, ...args] = argv(command);
      if (bin !== "ffmpeg") throw new Error(`${slug}: expected an ffmpeg command, got: ${command}`);
      const started = Date.now();
      const run = spawnSync("ffmpeg", ["-y", "-nostdin", ...args], { cwd: dir, encoding: "utf8" });
      const output = path.join(dir, args.at(-1));
      const ok = run.status === 0 && fs.existsSync(output) && fs.statSync(output).size > 0;
      console.log(`${ok ? "ok  " : "FAIL"} ${slug} (${Date.now() - started} ms): ${command}`);
      if (!ok) failures.push(`${slug}: exit ${run.status}\n${run.stderr.split("\n").slice(-15).join("\n")}`);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

if (failures.length) {
  console.error(`\n${failures.join("\n\n")}`);
  process.exit(1);
}
console.log(`\nAll answer commands of ${CHECKED.length} recipes exited 0.`);
