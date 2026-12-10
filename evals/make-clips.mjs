// Builds the eval audio from clips.json with macOS `say`, then converts it to AAC in an
// .m4a file like the app records. The audio is generated, not committed: run this first.
//   node evals/make-clips.mjs
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const audioDir = join(here, "audio");
mkdirSync(audioDir, { recursive: true });

for (const clip of JSON.parse(readFileSync(join(here, "clips.json"), "utf8"))) {
    const out = join(audioDir, `${clip.id}.m4a`);
    if (existsSync(out)) continue;
    const aiff = join(audioDir, `${clip.id}.aiff`);
    // A silent clip is three seconds of `say`'s own pause command.
    const voice = clip.silence ? "Samantha" : clip.voice;
    execFileSync("say", ["-v", voice, "-o", aiff, clip.silence ? "[[slnc 3000]]" : clip.text]);
    execFileSync("afconvert", ["-f", "m4af", "-d", "aac", aiff, out]);
    rmSync(aiff);
    console.log("made", out);
}
