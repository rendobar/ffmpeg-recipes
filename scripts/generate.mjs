// Builds README.md, recipes/*.md and recipes.json from the recipe data behind rendobar.com/ffmpeg/recipes/.
//
//   node scripts/generate.mjs <path to the recipes folder>
//
// The folder holds one TypeScript file per recipe (each exports `recipe`), plus types.ts and shared.ts. Node 22.18+
// strips the types itself. The recipe files import "./types" and "./shared" without an extension, so a resolve hook
// adds ".ts" to extensionless relative imports. Every output file is derived here: edit the data, then rerun.
import fs from "node:fs";
import path from "node:path";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://rendobar.com";
const API_EXAMPLE = "trim-video";
const NOT_RECIPES = new Set(["types.ts", "shared.ts", "index.ts"]);

registerHooks({
  resolve(specifier, context, next) {
    if (/^\.\.?\//.test(specifier) && path.extname(specifier) === "") return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
});

const srcArg = process.argv[2];
if (!srcArg) throw new Error("usage: node scripts/generate.mjs <path to the recipes folder>");
const SRC = path.resolve(srcArg);
const load = (file) => import(pathToFileURL(path.join(SRC, file)).href);

const { CATEGORY_LABELS } = await load("types.ts");
const { mb, runTime, curlFor, sdkFor } = await load("shared.ts");

const recipes = [];
for (const file of fs.readdirSync(SRC).filter((f) => f.endsWith(".ts") && !NOT_RECIPES.has(f)).sort()) {
  const { recipe } = await load(file);
  if (!recipe) throw new Error(`${file} does not export "recipe"`);
  recipes.push(recipe);
}
const slugs = new Set(recipes.map((r) => r.slug));
for (const r of recipes) validate(r);

// ---------- checks: fail on data the output cannot represent ----------

function validate(r) {
  const where = `recipe ${r.slug}`;
  if (!(r.category in CATEGORY_LABELS)) throw new Error(`${where}: unknown category "${r.category}"`);
  if (r.answer.length < 1) throw new Error(`${where}: no answer`);
  if (r.inputs.length < 1) throw new Error(`${where}: no inputs`);
  const anchors = [...r.answer.map((a) => taskId(a.run)), ...r.tasks.map(taskId), ...r.gotchas.map((g) => g.id)];
  const dupes = anchors.filter((a, i) => anchors.indexOf(a) !== i);
  if (dupes.length) throw new Error(`${where}: anchor ids used twice: ${dupes.join(", ")}`);
  for (const s of r.related?.recipes ?? []) if (!slugs.has(s)) throw new Error(`${where}: related recipe "${s}" missing`);
}

// ---------- text ----------

// Recipe text holds `code`, **bold** and [label](/path/). Links to other recipes become links between the .md files,
// any other site path becomes an absolute rendobar.com link.
function text(s, from) {
  return s.replace(/\[([^\]]+)\]\((\/[^)]*)\)/g, (_, label, href) => {
    const m = href.match(/^\/ffmpeg\/recipes\/([a-z0-9-]+)\/(#[a-z0-9-]+)?$/);
    if (!m) return `[${label}](${SITE}${href})`;
    if (!slugs.has(m[1])) throw new Error(`link to missing recipe ${href}`);
    const file = from === "readme" ? `recipes/${m[1]}.md` : `${m[1]}.md`;
    return `[${label}](${file}${m[2] ?? ""})`;
  });
}

const fence = (code) => ["```sh", code, "```"].join("\n");
const anchor = (id) => `<a id="${id}"></a>`;
// The same ids the rendobar.com page uses, so a #fragment works on both.
function taskId(run) {
  return `task-${run.slug}`;
}

const MODE = { copy: "stream copy", encode: "re-encode", probe: "read-only" };

function measured(run) {
  const parts = [MODE[run.mode], runTime(run.ms)];
  if (run.mode !== "probe") parts.push(mb(run.bytes));
  if (run.seconds !== undefined) parts.push(`${run.seconds} s long`);
  return parts.join(", ");
}

function runBlock(run, from) {
  return [fence(run.command), "", `**Result:** ${text(run.result, from)} _(${measured(run)})_`].join("\n");
}

function gotchaBody(g, from) {
  return g.body
    .map((b) => {
      if ("p" in b) return text(b.p, from);
      if ("code" in b) return fence(b.code);
      if ("result" in b) return `**Result:** ${text(b.result, from)}`;
      if ("list" in b) return b.list.map((l) => `- ${text(l, from)}`).join("\n");
      throw new Error(`gotcha ${g.id}: unknown block ${JSON.stringify(b)}`);
    })
    .join("\n\n");
}

// ---------- recipes/SLUG.md ----------

function recipePage(r) {
  const from = "recipe";
  const out = [`# ${r.title}`, "", text(r.lede, from), ""];
  out.push(`Measured ${r.measured}. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.`, "");

  out.push("## Answer", "");
  for (const a of r.answer) {
    out.push(`### ${a.name}: ${a.run.task} ${anchor(taskId(a.run))}`, "", text(a.when, from), "", runBlock(a.run, from), "");
    for (const f of a.facts) out.push(`- ${f.k}: ${text(f.v, from)}`);
    if (a.facts.length) out.push("");
  }

  if (r.tasks.length) {
    out.push("## Variants", "");
    for (const t of r.tasks) out.push(`### ${t.task} ${anchor(taskId(t))}`, "", runBlock(t, from), "");
  }

  if (r.gotchas.length) {
    out.push("## Gotchas", "");
    for (const g of r.gotchas) out.push(`### ${g.q} ${anchor(g.id)}`, "", gotchaBody(g, from), "");
  }

  out.push("## Inputs", "", "Public files, no account needed. Download them into one folder and run the commands there.", "");
  for (const i of r.inputs) {
    const via = i.via ? ` Read through ${i.via.map((v) => `\`${v}\``).join(", ")}.` : "";
    const what = text(i.what, from);
    out.push(`- [\`${i.name}\`](${i.url}): ${what}${/[.!?]$/.test(what) ? "" : "."}${via}`);
  }
  const downloads = r.inputs.map((i) => `-o ${i.name} ${i.url}`);
  out.push("", fence(["curl --create-dirs", ...downloads].join(" \\\n  ")), "");

  const page = `${SITE}/ffmpeg/recipes/${r.slug}/`;
  out.push("## See the output", "", `The pictures of each output are on the full page: [${page}](${page})`, "");

  if (r.related?.recipes.length) {
    out.push("## Related", "");
    for (const s of r.related.recipes) out.push(`- [${recipes.find((x) => x.slug === s).title}](${s}.md)`);
    out.push("");
  }

  if (r.credit) {
    const c = r.credit;
    const note = c.note ? ` ${c.note}` : "";
    out.push("---", "", `Footage: [${c.title}](${c.url}) by ${c.owner}, ${c.license}.${note}`, "");
  }
  return out.join("\n");
}

// ---------- README.md ----------

// The lede's first sentence, or its first two when the first is too short to say much ("Use the segment muxer.").
function summary(lede) {
  const sentences = lede.match(/.*?\.(?=\s|$)/g) ?? [lede];
  return sentences[0].length < 40 && sentences[1] ? `${sentences[0]}${sentences[1]}` : sentences[0];
}

function toc() {
  const out = [];
  for (const [key, label] of Object.entries(CATEGORY_LABELS)) {
    const group = recipes.filter((r) => r.category === key);
    if (!group.length) continue;
    out.push(`### ${label}`, "");
    for (const r of group) {
      out.push(`- [${r.short}](recipes/${r.slug}.md): ${text(summary(r.lede), "readme")}`);
    }
    out.push("");
  }
  return out.join("\n").trimEnd();
}

function api() {
  const r = recipes.find((x) => x.slug === API_EXAMPLE);
  if (!r) throw new Error(`API example recipe ${API_EXAMPLE} missing`);
  const run = r.runOnRendobar;
  return [
    `The [${r.short.toLowerCase()}](recipes/${r.slug}.md) command \`${run.command}\` as a job:`,
    "",
    fence(curlFor(run.command, r.inputs)),
    "",
    "With the `@rendobar/sdk` package:",
    "",
    ["```ts", sdkFor(run.command, r.inputs), "```"].join("\n"),
  ].join("\n");
}

const commandCount = recipes.reduce(
  (n, r) => n + r.answer.length + r.tasks.length + r.gotchas.flatMap((g) => g.body).filter((b) => "code" in b).length,
  0,
);

const readme = fs
  .readFileSync(path.join(ROOT, "scripts", "readme.template.md"), "utf8")
  .replace("{{recipeCount}}", String(recipes.length))
  .replace("{{commandCount}}", String(commandCount))
  .replace("{{toc}}", toc())
  .replace("{{api}}", api());
const leftover = readme.match(/\{\{\w+\}\}/);
if (leftover) throw new Error(`readme.template.md: unfilled ${leftover[0]}`);

// ---------- write ----------

const recipesDir = path.join(ROOT, "recipes");
fs.rmSync(recipesDir, { recursive: true, force: true });
fs.mkdirSync(recipesDir);
for (const r of recipes) fs.writeFileSync(path.join(recipesDir, `${r.slug}.md`), recipePage(r));
fs.writeFileSync(path.join(ROOT, "README.md"), readme);

// The data as JSON, for scripts/check.mjs and for anyone who wants the commands in code.
const data = recipes.map(({ runOnRendobar, ...r }) => ({ ...r, url: `${SITE}/ffmpeg/recipes/${r.slug}/` }));
fs.writeFileSync(path.join(ROOT, "recipes.json"), `${JSON.stringify(data, null, 2)}\n`);

console.log(`${recipes.length} recipes, ${commandCount} commands written`);
