import { getSql, ensureSchema } from './_lib/db.js';
import {
    setNoStoreHeaders,
    isAllowedOrigin,
    getClientIpHash,
    checkRateLimit,
    sanitizeText,
    isValidEmail,
    readJsonBody
} from './_lib/security.js';

export default async function handler(req, res) {
    setNoStoreHeaders(res);

    if (req.method !== 'POST') {
        return res.status(405).json({ ok: false, error: 'الطريقة غير مسموحة' });
    }

    if (!isAllowedOrigin(req)) {
        return res.status(403).json({ ok: false, error: 'مصدر الطلب غير مصرح به' });
    }

    let body;
    try {
        body = await readJsonBody(req, 16384);
    } catch (err) {
        const status = err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400;
        return res.status(status).json({ ok: false, error: 'بيانات الطلب غير صالحة' });
    }

    // Honeypot anti-bot field: silently accept without storing
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
        return res.status(200).json({ ok: true, message: 'تم استلام رسالتك بنجاح.' });
    }

    const name = sanitizeText(body.name, 120);
    const email = sanitizeText(body.email, 180).toLowerCase();
    const subject = sanitizeText(body.subject, 200);
    const message = sanitizeText(body.message, 3000);

    if (name.length < 2) {
        return res.status(400).json({ ok: false, error: 'يرجى إدخال الاسم الكامل (حرفان على الأقل).' });
    }
    if (!isValidEmail(email)) {
        return res.status(400).json({ ok: false, error: 'يرجى إدخال بريد إلكتروني صحيح.' });
    }
    if (subject.length < 2) {
        return res.status(400).json({ ok: false, error: 'يرجى إدخال موضوع الرسالة.' });
    }
    if (message.length < 5) {
        return res.status(400).json({ ok: false, error: 'يرجى كتابة رسالة واضحة (5 أحرف على الأقل).' });
    }

    if (!process.env.DATABASE_URL) {
        return res.status(503).json({ ok: false, error: 'قاعدة البيانات غير مهيأة حالياً.' });
    }

    try {
        await ensureSchema();
        const ipHash = getClientIpHash(req);

        // Max 5 contact submissions per 15 minutes per IP hash
        const allowed = await checkRateLimit('contact', ipHash, 5, 900);
        if (!allowed) {
            return res.status(429).json({
                ok: false,
                error: 'تم إرسال عدد كبير من الرسائل. يرجى المحاولة بعد 15 دقيقة.'
            });
        }

        const userAgent = sanitizeText(req.headers['user-agent'] || '', 300);
        const sql = getSql();

        await sql`
            INSERT INTO contact_messages (name, email, subject, message, ip_hash, user_agent)
            VALUES (${name}, ${email}, ${subject}, ${message}, ${ipHash}, ${userAgent})
        `;

        return res.status(201).json({
            ok: true,
            message: 'تم إرسال رسالتك وحفظها بنجاح. سأتواصل معك قريباً!'
        });
    } catch {
        return res.status(500).json({
            ok: false,
            error: 'حدث خطأ أثناء حفظ الرسالة. يرجى المحاولة لاحقاً.'
        });
    }
}
