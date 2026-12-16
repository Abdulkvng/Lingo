// Builds the published eval report from the saved runs: evals/report/*.svg charts and
// evals/README.md, which GitHub renders on the repo page. Rerun after every eval run.
//
//   node evals/report.mjs
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const clips = JSON.parse(readFileSync(join(here, "clips.json"), "utf8"));
const runs = readdirSync(join(here, "results"))
    .filter(name => name.endsWith(".json"))
    .sort()
    .map(name => ({ file: name, ...JSON.parse(readFileSync(join(here, "results", name), "utf8")) }));
const latest = runs.findLast(run => run.providers.length > 1);

const COLOR = { gemini: "#2F5FD0", groq: "#E8461A" };
const NAME = { gemini: "Gemini", groq: "Groq" };
const INK = "#16150F", MUTED = "#6F6A5E", RULE = "#DED8CB", PAPER = "#FAF8F3", BAND = "#E6E1D6";
const FONT = `font-family="Instrument Sans, -apple-system, Segoe UI, Helvetica, Arial, sans-serif"`;

const dateOf = run => run.file.slice(0, 10);
const esc = text => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const text = (x, y, body, attrs = "") => `<text x="${x}" y="${y}" ${FONT} ${attrs}>${esc(body)}</text>`;
const svg = (width, height, body) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">\n` +
    `<rect width="${width}" height="${height}" rx="12" fill="${PAPER}"/>\n${body.join("\n")}\n</svg>\n`;

// Gemini is a circle and Groq a diamond, so the two never rely on colour alone.
const mark = (provider, x, y, label) => {
    const fill = `fill="${COLOR[provider]}" stroke="${PAPER}" stroke-width="2"`;
    const shape = provider === "gemini"
        ? `<circle cx="${x}" cy="${y}" r="6" ${fill}/>`
        : `<path d="M${x} ${y - 7}L${x + 7} ${y}L${x} ${y + 7}L${x - 7} ${y}Z" ${fill}/>`;
    return `<g><title>${esc(label)}</title>${shape}</g>`;
};

// Chart 1: every clip in the latest two-provider run, each provider's mean against the expected band.
const clipChart = run => {
    const left = 210, right = 720, top = 92, row = 32, width = 760;
    const x = score => left + (score / 100) * (right - left);
    const height = top + run.rows.length * row + 70;
    const out = [
        text(24, 36, `Score per clip against its expected band`, `font-size="18" font-weight="700" fill="${INK}"`),
        text(24, 58, `Run ${run.label} · ${dateOf(run)} · mean of ${run.repeats} repeats per provider`, `font-size="13" fill="${MUTED}"`),
    ];
    for (const tick of [0, 25, 50, 75, 100]) {
        out.push(`<line x1="${x(tick)}" x2="${x(tick)}" y1="${top - 8}" y2="${top + run.rows.length * row}" stroke="${RULE}" stroke-width="1"/>`);
        out.push(text(x(tick), top - 14, tick, `font-size="11" fill="${MUTED}" text-anchor="middle"`));
    }
    const missing = [];
    run.rows.forEach((r, i) => {
        const y = top + i * row + row / 2;
        out.push(text(left - 14, y + 4, r.id, `font-size="12.5" fill="${INK}" text-anchor="end"`));
        out.push(`<rect x="${x(r.band[0])}" y="${y - 9}" width="${x(r.band[1]) - x(r.band[0])}" height="18" rx="4" fill="${BAND}"><title>expected ${r.band[0]}–${r.band[1]}</title></rect>`);
        for (const provider of run.providers) {
            const p = r.providers[provider];
            if (p.mean == null) { missing.push(`${NAME[provider]} on ${r.id}`); continue; }
            const label = `${NAME[provider]} ${r.id}: ${p.scores.join(", ")} (mean ${p.mean}, band ${r.band[0]}–${r.band[1]})`;
            // Gemini sits just above the row centre and Groq just below, so equal scores stay visible.
            out.push(mark(provider, x(p.mean), y + (provider === "gemini" ? -5 : 5), label));
        }
    });
    const legendY = top + run.rows.length * row + 30;
    out.push(mark("gemini", 30, legendY - 4, "Gemini"), text(42, legendY, "Gemini (gemini-3.1-flash-lite)", `font-size="12.5" fill="${INK}"`));
    out.push(mark("groq", 250, legendY - 4, "Groq"), text(262, legendY, "Groq (whisper-large-v3 + gpt-oss-120b)", `font-size="12.5" fill="${INK}"`));
    out.push(`<rect x="520" y="${legendY - 12}" width="26" height="14" rx="3" fill="${BAND}"/>`, text(554, legendY, "expected band", `font-size="12.5" fill="${INK}"`));
    if (missing.length) {
        out.push(text(24, legendY + 24, `No score: ${missing.join(", ")} (free daily quota ran out mid-run).`, `font-size="12" fill="${MUTED}"`));
    }
    return svg(width, height, out);
};

// Chart 2: how each run did, as two panels so accuracy and provider gap never share an axis.
const historyChart = runs => {
    const width = 760, left = 60, right = 730, panelH = 130, gapTop = 120 + panelH + 95;
    const slot = (right - left) / runs.length;
    const height = gapTop + panelH + 70;
    const out = [
        text(24, 36, `Scoring eval runs over time`, `font-size="18" font-weight="700" fill="${INK}"`),
        text(24, 58, `Runs cover different clip sets (n under each run), so compare neighbours with care`, `font-size="13" fill="${MUTED}"`),
    ];
    const panel = (top, title, max, ticks, unit) => {
        out.push(text(24, top - 22, title, `font-size="14" font-weight="600" fill="${INK}"`));
        for (const tick of ticks) {
            const y = top + panelH - (tick / max) * panelH;
            out.push(`<line x1="${left}" x2="${right}" y1="${y}" y2="${y}" stroke="${RULE}" stroke-width="1"/>`);
            out.push(text(left - 8, y + 4, `${tick}${unit}`, `font-size="11" fill="${MUTED}" text-anchor="end"`));
        }
        return value => top + panelH - (value / max) * panelH;
    };
    const barW = 22;
    const accY = panel(120, "Band accuracy: share of clips whose mean lands in the expected band", 100, [0, 50, 100], "%");
    const gapY = panel(gapTop, "Mean score gap between Gemini and Groq on the same clip (lower is steadier)", 20, [0, 10, 20], "");
    runs.forEach((run, i) => {
        const cx = left + slot * i + slot / 2;
        run.providers.forEach((provider, j) => {
            const value = run.summary[provider].bandAccuracy;
            const bx = cx + (j - run.providers.length / 2) * (barW + 2);
            const y = accY(value);
            out.push(`<rect x="${bx}" y="${y}" width="${barW}" height="${accY(0) - y}" rx="4" fill="${COLOR[provider]}"><title>${NAME[provider]} ${run.label}: ${value}%</title></rect>`);
            out.push(text(bx + barW / 2, y - 6, value, `font-size="11" fill="${INK}" text-anchor="middle"`));
        });
        const labelY = accY(0) + 18;
        out.push(text(cx, labelY, run.label, `font-size="11.5" fill="${INK}" text-anchor="middle"`));
        out.push(text(cx, labelY + 15, `${dateOf(run).slice(5)} · n=${run.rows.length}`, `font-size="10.5" fill="${MUTED}" text-anchor="middle"`));
        const gap = run.summary.meanGap;
        if (gap == null) {
            out.push(text(cx, gapY(0) - 8, "Groq only", `font-size="11" fill="${MUTED}" text-anchor="middle"`));
        } else {
            const y = gapY(gap);
            out.push(`<rect x="${cx - barW / 2}" y="${y}" width="${barW}" height="${gapY(0) - y}" rx="4" fill="${MUTED}"><title>${run.label}: gap ${gap}</title></rect>`);
            out.push(text(cx, y - 6, gap, `font-size="11" fill="${INK}" text-anchor="middle"`));
        }
        out.push(text(cx, gapY(0) + 18, run.label, `font-size="11.5" fill="${INK}" text-anchor="middle"`));
    });
    const legendY = height - 18;
    out.push(`<rect x="24" y="${legendY - 11}" width="14" height="14" rx="3" fill="${COLOR.gemini}"/>`, text(44, legendY, "Gemini", `font-size="12.5" fill="${INK}"`));
    out.push(`<rect x="110" y="${legendY - 11}" width="14" height="14" rx="3" fill="${COLOR.groq}"/>`, text(130, legendY, "Groq", `font-size="12.5" fill="${INK}"`));
    return svg(width, height, out);
};

mkdirSync(join(here, "report"), { recursive: true });
writeFileSync(join(here, "report", "latest-clips.svg"), clipChart(latest));
writeFileSync(join(here, "report", "runs.svg"), historyChart(runs));

const pct = value => (value == null ? "–" : `${value}%`);
const scoreCell = p => (p.mean == null ? `no score (${p.errors} err)` : `${p.mean}${p.inBand ? "" : " ✗"}`);
const unscored = latest.providers.flatMap(provider =>
    latest.rows.filter(r => r.providers[provider].mean == null).map(r => `${NAME[provider]} on \`${r.id}\``));

const readme = `# Lingo scoring evals

Lingo scores a learner's spoken answer from 1 to 100. It runs on free AI tiers and falls back from
Gemini to Groq when Gemini is out of requests, so the same answer should get about the same score
from either provider. These evals check that, and check that each score lands where a fair examiner
would put it.

**Latest two-provider run (\`${latest.label}\`, ${dateOf(latest)}):** ${latest.providers
    .map(p => `${NAME[p]} put ${pct(latest.summary[p].bandAccuracy)} of clips in their expected band`)
    .join(", ")}, and the two providers were ${latest.summary.meanGap} points apart on the same clip on average.${unscored.length
    ? ` ${unscored.join(" and ")} got no score because Groq's free daily quota ran out mid-run; those count as misses.`
    : ""}

![Score per clip against its expected band](report/latest-clips.svg)

![Scoring eval runs over time](report/runs.svg)

## How it works

1. [\`clips.json\`](clips.json) holds ${clips.length} scripted answers: fluent, beginner, grammar mistakes, half English,
   off topic, word salad, one word, silence, and answers in the wrong language. Each has an expected
   score band and a note on why.
2. [\`make-clips.mjs\`](make-clips.mjs) turns each script into audio with the macOS \`say\` voices. The audio is
   synthetic speech, so pronunciation scores say little about real learners.
3. [\`run.mjs\`](run.mjs) sends every clip to Lingo's scoring API several times per provider, using the owner
   token to pick one provider per request.
4. It records three numbers: **band accuracy** (share of clips whose mean score lands in the band),
   **spread** (max minus min across repeats of one clip), and **gap** (difference between the Gemini and
   Groq means on one clip).
5. [\`report.mjs\`](report.mjs) turns the saved runs into the charts and tables on this page.

| provider | transcription | scoring |
|---|---|---|
| Gemini | gemini-3.1-flash-lite | gemini-3.1-flash-lite |
| Groq | whisper-large-v3 | openai/gpt-oss-120b |

Both run at temperature 0. Runs labelled \`local\` hit a local copy of the API ([\`local-server.mjs\`](local-server.mjs))
with the scoring changes under test; the baseline ran against the live site.

## Runs

| run | date | clips | repeats | Gemini band accuracy | Groq band accuracy | Gemini spread | Groq spread | gap | details |
|---|---|---|---|---|---|---|---|---|---|
${runs.map(run => `| ${run.label} | ${dateOf(run)} | ${run.rows.length} | ${run.repeats} | ${pct(run.summary.gemini?.bandAccuracy)} | ${pct(run.summary.groq?.bandAccuracy)} | ${run.summary.gemini?.meanSpread ?? "–"} | ${run.summary.groq?.meanSpread ?? "–"} | ${run.summary.meanGap ?? "–"} | [md](results/${run.file.replace(/\.json$/, ".md")}) · [json](results/${run.file}) |`).join("\n")}

\`2026-12-10-v1-live-partial\` has only a [raw log](results/2026-12-10-v1-live-partial.md): Groq ran out of free requests during it.

## Latest run, clip by clip

| clip | expected | ${latest.providers.map(p => `${NAME[p]} scores`).join(" | ")} | ${latest.providers.map(p => `${NAME[p]} mean`).join(" | ")} | gap |
|---|---|${latest.providers.map(() => "---|").join("")}${latest.providers.map(() => "---|").join("")}---|
${latest.rows.map(r => `| \`${r.id}\` | ${r.band[0]}–${r.band[1]} | ${latest.providers.map(p => r.providers[p].scores.join(", ") || "–").join(" | ")} | ${latest.providers.map(p => scoreCell(r.providers[p])).join(" | ")} | ${r.gap ?? "–"} |`).join("\n")}

✗ = mean outside the expected band.

## Running it

\`\`\`sh
node evals/make-clips.mjs                                    # once, makes evals/audio/
node evals/run.mjs --repeats 2 --clips es-grammar-errors,es-simple-beginner --label my-change
node evals/report.mjs                                        # rebuilds this page
\`\`\`

Evals share the free Gemini and Groq allowance with real users. A full run of all clips on both
providers with 3 repeats is about 90 requests and has used up Groq's daily limit before, so run only
the clips a change affects, and at quiet hours.
`;
writeFileSync(join(here, "README.md"), readme);
console.log(`report: ${runs.length} runs, latest two-provider run ${latest.label}`);
