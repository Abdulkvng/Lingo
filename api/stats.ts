import { sql } from "./_events.js";

// Owner-only report behind the dashboard at /admin.html:
// GET /api/stats?days=7 with "Authorization: Bearer <ADMIN_TOKEN>". Owner test runs (eval-*) are left out.
export default async function handler(req: any, res: any) {
    const token = process.env.ADMIN_TOKEN;
    if (!token || req.headers.authorization !== `Bearer ${token}`) return res.status(401).json({ error: "Not allowed." });
    if (!sql) return res.status(500).json({ error: "No database." });
    const days = Math.min(Math.max(Number(req.query?.days) || 7, 1), 90);
    const since = new Date(Date.now() - days * 86_400_000).toISOString();

    const [totals, byDay, countries, cities, devices, referrers, byProvider, byLanguage, wrongLanguage, errors] = await Promise.all([
        sql`select count(distinct visitor)::int as visitors,
                   count(distinct visitor) filter (where at >= now() - interval '1 day')::int as visitors_today,
                   count(*) filter (where action = 'visit')::int as visits,
                   count(distinct visitor) filter (where action = 'evaluate' and status = 200)::int as recorders,
                   count(*) filter (where action = 'evaluate' and status = 200)::int as scored,
                   count(*) filter (where status = 429)::int as hit_daily_cap,
                   count(*) filter (where status >= 500)::int as failed,
                   round(avg(overall) filter (where action = 'evaluate' and status = 200))::int as avg_score,
                   round(avg(ms) filter (where action = 'evaluate' and status = 200))::int as avg_scoring_ms,
                   (select count(distinct visitor)::int from lingo_events where action not like 'eval-%') as visitors_all_time
            from lingo_events where at >= ${since} and action not like 'eval-%'`,
        sql`select to_char(date_trunc('day', at), 'YYYY-MM-DD') as day,
                   count(distinct visitor)::int as visitors,
                   count(*) filter (where action = 'evaluate' and status = 200)::int as scored,
                   count(*) filter (where status >= 500)::int as failed
            from lingo_events where at >= ${since} and action not like 'eval-%' group by 1 order by 1`,
        sql`select coalesce(country, '?') as country, count(distinct visitor)::int as visitors
            from lingo_events where at >= ${since} and action not like 'eval-%' group by 1 order by 2 desc limit 20`,
        sql`select coalesce(city, '?') as city, coalesce(region, '') as region, coalesce(country, '?') as country, count(distinct visitor)::int as visitors
            from lingo_events where at >= ${since} and action not like 'eval-%' group by 1, 2, 3 order by 4 desc limit 20`,
        sql`select coalesce(device, '?') as device, count(distinct visitor)::int as visitors
            from lingo_events where at >= ${since} and action not like 'eval-%' group by 1 order by 2 desc`,
        sql`select referrer, count(*)::int as visits
            from lingo_events where at >= ${since} and action = 'visit' and referrer is not null group by 1 order by 2 desc limit 10`,
        sql`select coalesce(provider, 'none') as provider, count(*)::int as requests
            from lingo_events where at >= ${since} and action in ('words', 'evaluate') group by 1 order by 2 desc`,
        sql`select target_language, count(*)::int as scored, round(avg(overall))::int as avg_score
            from lingo_events where at >= ${since} and action = 'evaluate' and status = 200
            group by 1 order by 2 desc limit 20`,
        sql`select coalesce(spoken_language, '?') as spoken_language, count(*)::int as answers
            from lingo_events where at >= ${since} and action = 'evaluate' and status = 200 and target_share < 50
            group by 1 order by 2 desc`,
        sql`select error, count(*)::int as times from lingo_events
            where at >= ${since} and status >= 400 and error is not null and action not like 'eval-%' group by 1 order by 2 desc limit 10`,
    ]);
    return res.status(200).json({ days, totals: totals[0], byDay, countries, cities, devices, referrers, byProvider, byLanguage, wrongLanguage, errors });
}
