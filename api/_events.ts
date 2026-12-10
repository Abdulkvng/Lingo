import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";

// One row per AI request, so usage, scores and failures can be analysed later.
// Visitors are stored as a salted hash of their IP, never the IP itself, and no audio or
// transcript is kept. Logging must never break a request, so every failure is swallowed.
const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;
let tableReady: Promise<unknown> | null = null;

export type LingoEvent = {
    ip: string;
    action: string;
    status: number;
    ms: number;
    targetLanguage?: string;
    proficiency?: string;
    provider?: string;
    overall?: number;
    targetShare?: number;
    spokenLanguage?: string;
    audioKb?: number;
    error?: string;
};

export const visitorId = (ip: string) =>
    createHash("sha256").update(`${process.env.LOG_SALT ?? "lingo"}:${ip}`).digest("hex").slice(0, 16);

export const logEvent = async (event: LingoEvent) => {
    const visitor = visitorId(event.ip);
    // Vercel keeps function logs, so a JSON line is searchable there even without the database.
    console.log(JSON.stringify({ lingo: true, ...event, ip: undefined, visitor }));
    if (!sql) return;
    try {
        tableReady ??= sql`
            create table if not exists lingo_events (
                id bigserial primary key,
                at timestamptz not null default now(),
                visitor text not null,
                action text not null,
                status int not null,
                ms int not null,
                target_language text,
                proficiency text,
                provider text,
                overall int,
                target_share int,
                spoken_language text,
                audio_kb int,
                error text
            )`;
        await tableReady;
        await sql`
            insert into lingo_events (visitor, action, status, ms, target_language, proficiency, provider, overall, target_share, spoken_language, audio_kb, error)
            values (${visitor}, ${event.action}, ${event.status}, ${event.ms}, ${event.targetLanguage ?? null}, ${event.proficiency ?? null},
                    ${event.provider ?? null}, ${event.overall ?? null}, ${event.targetShare ?? null}, ${event.spokenLanguage ?? null},
                    ${event.audioKb ?? null}, ${event.error?.slice(0, 300) ?? null})`;
    } catch (error) {
        tableReady = null; // retry creating the table on the next request if that is what failed
        console.warn("Could not save the Lingo event:", (error as Error).message);
    }
};

export { sql };
