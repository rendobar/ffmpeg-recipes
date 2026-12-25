// Builds README.md, SAMPLES.md, recipes/*.md, recipes.json, llms.txt, llms-full.txt and skills/ffmpeg-recipes/ from the
// recipe data behind rendobar.com/ffmpeg/recipes/. ERRORS.md and GLOSSARY.md are hand-written and only read here.
// It asks the CDN for the size of every sample file, so it needs a network connection and fails on a missing file.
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
const REPO = "rendobar/ffmpeg-recipes";
const RAW = `https://raw.githubusercontent.com/${REPO}/main`;
const SKILL_DIR = path.join(ROOT, "skills", "ffmpeg-recipes");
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

// The general-purpose sample files, picked by hand. Every other sample is a recipe input.
const SAMPLES = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts", "samples.json"), "utf8"));

// The size of every sample file, read from the CDN. A file that is not there stops the build, so no page links a 404.
// "identity" because the CDN leaves Content-Length off a compressed response.
const sizes = new Map();
{
  const urls = [...new Set([...SAMPLES, ...recipes.flatMap((r) => r.inputs)].map((i) => i.url))];
  const next = async () => {
    for (let url = urls.pop(); url; url = urls.pop()) {
      const res = await fetch(url, { method: "HEAD", headers: { "accept-encoding": "identity" } });
      const bytes = Number(res.headers.get("content-length"));
      if (!res.ok || !bytes) throw new Error(`${url}: HTTP ${res.status}, ${bytes} bytes`);
      sizes.set(url, bytes);
    }
  };
  await Promise.all(Array.from({ length: 12 }, next));
}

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
// One curl call that downloads every input of a recipe under the name its commands use.
const fetchBlock = (r) => fence(["curl --create-dirs", ...r.inputs.map((i) => `-o ${i.name} ${i.url}`)].join(" \\\n  "));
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
  out.push("", fetchBlock(r), "");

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

// GitHub's heading anchor: lowercase, punctuation dropped, spaces to dashes.
const ghAnchor = (heading) => heading.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, "").replace(/ /g, "-");

const byCategory = () =>
  Object.entries(CATEGORY_LABELS)
    .map(([key, label]) => [label, recipes.filter((r) => r.category === key)])
    .filter(([, group]) => group.length);

// README contents: one line per category, linking to each recipe's cheat sheet heading.
function index() {
  return byCategory()
    .map(([label, group]) => `- **${label}:** ${group.map((r) => `[${r.short}](#${ghAnchor(r.short)})`).join(", ")}`)
    .join("\n");
}

// Every recipe's answer commands with their measured result, grouped by category. The README also gets the curl call
// that downloads each recipe's test files. llms-full.txt leaves it out to stay small enough to paste.
function cheatsheet(withFiles = false) {
  const out = [];
  for (const [label, group] of byCategory()) {
    out.push(`### ${label}`, "");
    for (const r of group) {
      out.push(`#### ${r.short}`, "", text(summary(r.lede), "readme"), "");
      if (withFiles) out.push("Get the test files:", "", fetchBlock(r), "");
      for (const a of r.answer) {
        out.push(`**${a.name}:** ${text(a.when, "readme")}`, "", fence(a.run.command), "", `Result: ${text(a.run.result, "readme")}`, "");
      }
      out.push(`[Variants, gotchas and test files](recipes/${r.slug}.md)`, "");
    }
  }
  return out.join("\n").trimEnd();
}

// README pictures: outputs of one recipe side by side, taken from its proof shots.
const PICTURES = [
  ["trim-video", "A cut that should start at 1:05", ["fast-raw.jpg", "exact.jpg"]],
  ["compress-video", "One frame before and after compression", ["input.jpg", "crf28.jpg"]],
];
function pictures() {
  return PICTURES.map(([slug, title, files]) => {
    const r = recipes.find((x) => x.slug === slug);
    const shots = files.map((f) => {
      const shot = r?.proof?.shots.find((x) => x.src.endsWith(`/${f}`));
      if (!shot) throw new Error(`README picture ${slug}/${f} is not one of the recipe's proof shots`);
      return shot;
    });
    const row = (cell) => `| ${shots.map(cell).join(" | ")} |`;
    return [
      `**${title}**, from [${r.short}](recipes/${slug}.md):`,
      "",
      row((x) => text(x.label, "readme")),
      row(() => "---"),
      row((x) => `![${x.alt}](${x.src})`),
      row((x) => [x.verdict?.text, x.figure].filter(Boolean).join(": ")),
    ].join("\n");
  }).join("\n\n");
}

// ---------- SAMPLES.md ----------

const size = (url) => (sizes.get(url) < 1000 ? `${sizes.get(url)} B` : mb(sizes.get(url)));
const sampleTable = (files) =>
  ["| File | What it is | Size |", "|---|---|---|", ...files.map((i) => `| [\`${i.name ?? i.url.split("/").pop()}\`](${i.url}) | ${text(i.what, "readme")} | ${size(i.url)} |`)].join("\n");

function samplesPage() {
  const out = [];
  for (const [label, group] of byCategory()) {
    out.push(`### ${label}`, "");
    for (const r of group) out.push(`#### [${r.short}](recipes/${r.slug}.md)`, "", sampleTable(r.inputs), "");
  }
  return out.join("\n").trimEnd();
}

// The skill's recipe list: what each covers and the reference file to read.
function skillIndex() {
  return byCategory()
    .map(([label, group]) =>
      [`### ${label}`, "", ...group.map((r) => `- ${r.short}: \`references/${r.slug}.md\`. ${text(summary(r.lede), "recipe")}`)].join("\n"),
    )
    .join("\n\n");
}

// llms.txt (llmstxt.org): a title, a summary and links an agent can fetch.
function llmsIndex() {
  const out = [
    "# FFmpeg recipes",
    "",
    `> ${recipes.length} FFmpeg recipes and ${commandCount} commands, each run on real footage with FFmpeg 8.0 and listed with the measured result.`,
    "",
    `Each recipe has answer commands, variants, gotchas and public input files. Everything in one file: ${RAW}/llms-full.txt`,
    "",
  ];
  for (const [label, group] of byCategory()) {
    out.push(`## ${label}`, "");
    for (const r of group) out.push(`- [${r.short}](${RAW}/recipes/${r.slug}.md): ${text(summary(r.lede), "readme")}`);
    out.push("");
  }
  out.push("## Optional", "", `- [Errors](${RAW}/ERRORS.md): FFmpeg error messages with their cause and fix`);
  out.push(`- [Glossary](${RAW}/GLOSSARY.md): the flags the recipes use`);
  out.push(`- [Sample files](${RAW}/SAMPLES.md): public test videos, audio, images and subtitles with their URLs`, "");
  return out.join("\n");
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

// The answers and variants: the commands listed with a measured result, and the ones scripts/check.mjs reruns.
const commandCount = recipes.reduce((n, r) => n + r.answer.length + r.tasks.length, 0);

// Fills every {{name}} in a template from vars and fails on one it can't fill.
function fill(name, vars) {
  return fs.readFileSync(path.join(ROOT, "scripts", name), "utf8").replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in vars)) throw new Error(`${name}: no value for {{${key}}}`);
    return vars[key];
  });
}

const sampleCount = String(new Set([...SAMPLES, ...recipes.flatMap((r) => r.inputs)].map((i) => i.url)).size);
const counts = { recipeCount: String(recipes.length), commandCount: String(commandCount), sampleCount };
const readme = fill("readme.template.md", {
  ...counts,
  repo: REPO,
  raw: RAW,
  index: index(),
  pictures: pictures(),
  samples: sampleTable(SAMPLES),
  cheatsheet: cheatsheet(true),
  api: api(),
});
const samples = fill("samples.template.md", { ...counts, general: sampleTable(SAMPLES), byRecipe: samplesPage() });

// Cheat sheet headings link from the contents, so two recipes must not share an anchor with each other or a section.
const headings = [...readme.matchAll(/^#{1,4} (.+)$/gm)].map((m) => ghAnchor(m[1]));
const clash = headings.filter((h, i) => headings.indexOf(h) !== i);
if (clash.length) throw new Error(`README headings share an anchor: ${clash.join(", ")}`);

const handWritten = ["ERRORS.md", "GLOSSARY.md"].map((f) => [f, fs.readFileSync(path.join(ROOT, f), "utf8")]);

// ---------- write ----------

const recipesDir = path.join(ROOT, "recipes");
fs.rmSync(recipesDir, { recursive: true, force: true });
fs.mkdirSync(recipesDir);
for (const r of recipes) fs.writeFileSync(path.join(recipesDir, `${r.slug}.md`), recipePage(r));
fs.writeFileSync(path.join(ROOT, "README.md"), readme);
fs.writeFileSync(path.join(ROOT, "SAMPLES.md"), samples);
fs.writeFileSync(path.join(ROOT, "llms.txt"), llmsIndex());
// The cheat sheet, glossary and errors in one file small enough to paste into a chat (~55 KB). Variants and gotchas
// stay in the recipe files that llms.txt links. Relative links become raw URLs so they work outside GitHub.
const absolute = (md) => md.replace(/\]\((?!https?:|#)([^)]+)\)/g, (_, href) => `](${RAW}/${href})`);
const full = [
  `# FFmpeg cheat sheet: tested recipes\n\n${recipes.length} recipes, each run on real footage with FFmpeg 8.0. Every answer command is listed with its measured result. Variants, gotchas and test files for each recipe: ${RAW}/llms.txt`,
  `## Cheat sheet\n\n${cheatsheet()}`,
  ...handWritten.map(([, body]) => body),
];
fs.writeFileSync(path.join(ROOT, "llms-full.txt"), `${absolute(full.join("\n\n---\n\n"))}\n`);

// The skill: SKILL.md plus every recipe and both hand-written pages as references, links rewritten for one folder.
fs.rmSync(SKILL_DIR, { recursive: true, force: true });
fs.mkdirSync(path.join(SKILL_DIR, "references"), { recursive: true });
fs.writeFileSync(path.join(SKILL_DIR, "SKILL.md"), fill("skill.template.md", { ...counts, index: skillIndex() }));
for (const r of recipes) fs.writeFileSync(path.join(SKILL_DIR, "references", `${r.slug}.md`), recipePage(r));
for (const [file, body] of handWritten) {
  fs.writeFileSync(path.join(SKILL_DIR, "references", file), body.replaceAll("](recipes/", "]("));
}

// The data as JSON, for scripts/check.mjs and for anyone who wants the commands in code.
const data = recipes.map(({ runOnRendobar, ...r }) => ({ ...r, url: `${SITE}/ffmpeg/recipes/${r.slug}/` }));
fs.writeFileSync(path.join(ROOT, "recipes.json"), `${JSON.stringify(data, null, 2)}\n`);

console.log(`${recipes.length} recipes, ${commandCount} commands written`);
