// Serves api/gemini.ts on http://localhost:8787 so scoring changes can be evaluated before
// they deploy. Keys come from the environment (GEMINI_API_KEY, GEMINI_API_KEY_2, GROQ_API_KEY);
// set ADMIN_TOKEN and pass the same value to run.mjs as LINGO_ADMIN_TOKEN. Leave DATABASE_URL
// unset so local runs aren't logged as real usage.
//   ADMIN_TOKEN=local GROQ_API_KEY=... node evals/local-server.mjs
//   LINGO_ADMIN_TOKEN=local node evals/run.mjs --url http://localhost:8787 --providers groq
import { build } from "esbuild";
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";

// Built inside node_modules so the bundle can still import its packages from there.
const outfile = new URL("../node_modules/.cache/lingo-api.mjs", import.meta.url).pathname;
await build({
    entryPoints: [new URL("../api/gemini.ts", import.meta.url).pathname],
    outfile, bundle: true, platform: "node", format: "esm", packages: "external", logLevel: "warning",
});
const { default: handler } = await import(pathToFileURL(outfile).href);

createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    // The small slice of Vercel's request and response helpers the handler uses.
    req.body = raw ? JSON.parse(raw) : {};
    res.status = code => { res.statusCode = code; return res; };
    res.json = payload => { res.setHeader("content-type", "application/json"); res.end(JSON.stringify(payload)); return res; };
    await handler(req, res);
}).listen(8787, () => console.log("Lingo API on http://localhost:8787/api/gemini"));
