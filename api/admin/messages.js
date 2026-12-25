import { getSql, ensureSchema } from '../_lib/db.js';
import {
    setNoStoreHeaders,
    isAllowedOrigin,
    isAdminAuthenticated,
    readJsonBody
} from '../_lib/security.js';

export default async function handler(req, res) {
    setNoStoreHeaders(res);

    if (!isAdminAuthenticated(req)) {
        return res.status(401).json({ ok: false, error: 'غير مصرح. يرجى تسجيل الدخول.' });
    }

    if (!process.env.DATABASE_URL) {
        return res.status(503).json({ ok: false, error: 'DATABASE_URL غير مهيأ.' });
    }

    try {
        await ensureSchema();
        const sql = getSql();

        if (req.method === 'GET') {
            const messages = await sql`
                SELECT id, name, email, subject, message, is_read, created_at
                FROM contact_messages
                ORDER BY created_at DESC
                LIMIT 100
            `;
            return res.status(200).json({ ok: true, messages });
        }

        if (!isAllowedOrigin(req)) {
            return res.status(403).json({ ok: false, error: 'Origin not allowed' });
        }

        const body = await readJsonBody(req, 4096);
        const id = Number(body.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ ok: false, error: 'معرّف الرسالة غير صالح.' });
        }

        if (req.method === 'PATCH') {
            const isRead = Boolean(body.isRead);
            await sql`
                UPDATE contact_messages
                SET is_read = ${isRead}
                WHERE id = ${id}
            `;
            return res.status(200).json({ ok: true });
        }

        if (req.method === 'DELETE') {
            await sql`
                DELETE FROM contact_messages
                WHERE id = ${id}
            `;
            return res.status(200).json({ ok: true });
        }

        return res.status(405).json({ ok: false, error: 'Method not allowed' });
    } catch {
        return res.status(500).json({ ok: false, error: 'حدث خطأ في الخادم.' });
    }
}
