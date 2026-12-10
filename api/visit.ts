import { logEvent, requestContext } from "./_events.js";

// Counts a page visit: the app sends one per browser session, so visitors who never record show up too.
export default async function handler(req: any, res: any) {
    if (req.method !== "POST") return res.status(405).end();
    const context = requestContext(req);
    let referrer: string | undefined;
    try {
        const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body ?? {};
        if (typeof body.referrer === "string" && body.referrer) referrer = new URL(body.referrer).hostname.slice(0, 80);
    } catch {
        // a missing or malformed referrer is fine
    }
    await logEvent({ ...context, action: "visit", status: 204, ms: 0, referrer });
    return res.status(204).end();
}
