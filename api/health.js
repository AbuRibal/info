import { getSql, ensureSchema } from './_lib/db.js';
import { setNoStoreHeaders } from './_lib/security.js';

export default async function handler(req, res) {
    setNoStoreHeaders(res);

    if (req.method !== 'GET') {
        return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }

    if (!process.env.DATABASE_URL) {
        return res.status(503).json({
            ok: false,
            database: 'not_configured',
            message: 'DATABASE_URL is not configured yet'
        });
    }

    try {
        await ensureSchema();
        const sql = getSql();
        await sql`SELECT 1 AS up`;
        return res.status(200).json({ ok: true, database: 'connected' });
    } catch {
        return res.status(503).json({ ok: false, database: 'error' });
    }
}
