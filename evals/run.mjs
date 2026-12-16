// Sends every eval clip to the scoring API several times per provider and reports how
// consistent the scores are: spread across repeats, the gap between providers, and whether
// each clip's mean lands in its expected band. Results go to evals/results/<time>-<label>.{json,md}.
//
//   node evals/make-clips.mjs
//   node evals/run.mjs [--url https://lingo-kvng.vercel.app] [--repeats 3] [--providers gemini,groq]
//                      [--clips id1,id2] [--label baseline]
//   node evals/report.mjs   (rebuilds evals/README.md and its charts from every saved run)
//
// The owner token comes from LINGO_ADMIN_TOKEN, or else the macOS keychain item lingo-admin-token.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).join(" ").split("--").filter(Boolean).map(a => a.trim().split(/\s+/)));
const url = (args.url ?? "https://lingo-kvng.vercel.app") + "/api/gemini";
const repeats = Number(args.repeats ?? 3);
const providers = (args.providers ?? "gemini,groq").split(",");
const label = args.label ?? "run";
const token = process.env.LINGO_ADMIN_TOKEN ||
    execFileSync("security", ["find-generic-password", "-a", "lingo", "-s", "lingo-admin-token", "-w"]).toString().trim();

let clips = JSON.parse(readFileSync(join(here, "clips.json"), "utf8"));
if (args.clips) clips = clips.filter(clip => args.clips.split(",").includes(clip.id));

// Free tiers: Groq allows about 20 transcriptions and a few thousand tokens a minute, and
// the server hides its 429s behind a 502, so each provider is paced and retried on either.
const GAP_MS = { gemini: 5_000, groq: 15_000 };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const score = async (clip, only) => {
    const body = {
        action: "evaluate", prompt: clip.prompt, targetLanguage: clip.targetLanguage, proficiency: clip.proficiency,
        audio: readFileSync(join(here, "audio", `${clip.id}.m4a`)).toString("base64"), mimeType: "audio/mp4",
        challengeWords: clip.challengeWords, userName: "Sam", only,
    };
    for (let attempt = 1; ; attempt++) {
        const response = await fetch(url, {
            method: "POST",
            headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
            body: JSON.stringify(body),
        });
        const data = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
        if (response.ok) {
            const f = data.feedback;
            return {
                overall: f.overallScore, share: f.targetLanguageShare, spoken: f.spokenLanguage,
                skills: Object.fromEntries(["grammar", "pronunciation", "fluency", "vocabulary", "clarity"].map(k => [k, f[k].score])),
                transcription: data.transcription?.slice(0, 300),
            };
        }
        if ((response.status === 429 || response.status === 502) && attempt < 4) {
            await sleep(30_000 * attempt);
            continue;
        }
        return { error: data.error ?? `HTTP ${response.status}` };
    }
};

const runProvider = async only => {
    const out = {};
    for (const clip of clips) {
        out[clip.id] = [];
        for (let i = 0; i < repeats; i++) {
            const result = await score(clip, only);
            out[clip.id].push(result);
            console.log(only, clip.id, result.error ?? `${result.overall} (share ${result.share})`);
            await sleep(GAP_MS[only] ?? 5_000);
        }
    }
    return [only, out];
};

const raw = Object.fromEntries(await Promise.all(providers.map(runProvider)));

const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
const round = x => (x === null ? null : Math.round(x * 10) / 10);
const rows = clips.map(clip => {
    const row = { id: clip.id, band: clip.band, providers: {} };
    for (const only of providers) {
        const scores = raw[only][clip.id].filter(r => !r.error).map(r => r.overall);
        const errors = raw[only][clip.id].filter(r => r.error).length;
        const m = scores.length ? mean(scores) : null;
        row.providers[only] = {
            scores, errors, mean: round(m),
            spread: scores.length ? Math.max(...scores) - Math.min(...scores) : null,
            // A clean error on near-silence counts as handled; anything else must score in band.
            inBand: m === null ? !!clip.silence && errors > 0 : m >= clip.band[0] && m <= clip.band[1],
        };
    }
    const means = providers.map(p => row.providers[p].mean).filter(m => m !== null);
    row.gap = means.length === providers.length && providers.length > 1 ? round(Math.max(...means) - Math.min(...means)) : null;
    return row;
});

const summary = {};
for (const only of providers) {
    const cells = rows.map(r => r.providers[only]);
    const spreads = cells.map(c => c.spread).filter(s => s !== null);
    summary[only] = {
        bandAccuracy: round((100 * cells.filter(c => c.inBand).length) / cells.length),
        meanSpread: spreads.length ? round(mean(spreads)) : null,
        errors: cells.reduce((n, c) => n + c.errors, 0),
    };
}
const gaps = rows.map(r => r.gap).filter(g => g !== null);
summary.meanGap = gaps.length ? round(mean(gaps)) : null;

const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const base = join(here, "results", `${stamp}-${label}`);
writeFileSync(`${base}.json`, JSON.stringify({ label, url, repeats, providers, summary, rows, raw }, null, 2));

const md = [
    `# Lingo scoring eval: ${label}`, "",
    `${new Date().toISOString()} · ${url} · ${repeats} repeats per provider`, "",
    "| provider | band accuracy | mean spread | errors |", "|---|---|---|---|",
    ...providers.map(p => `| ${p} | ${summary[p].bandAccuracy}% | ${summary[p].meanSpread} | ${summary[p].errors} |`),
    "", `Mean gap between providers: ${summary.meanGap}`, "",
    `| clip | band | ${providers.map(p => `${p} scores`).join(" | ")} | gap |`,
    `|---|---|${providers.map(() => "---|").join("")}---|`,
    ...rows.map(r => `| ${r.id} | ${r.band.join("–")} | ${providers.map(p => {
        const c = r.providers[p];
        return `${c.scores.join(", ")}${c.errors ? ` (+${c.errors} err)` : ""} → ${c.mean ?? "–"}${c.inBand ? "" : " ✗"}`;
    }).join(" | ")} | ${r.gap ?? "–"} |`),
    "", "✗ = mean outside the expected band.", "",
].join("\n");
writeFileSync(`${base}.md`, md);
console.log(`\n${md}\nSaved ${base}.json and .md`);
