import {
    setNoStoreHeaders,
    isAllowedOrigin,
    getClientIpHash,
    checkRateLimit,
    timingSafeEqualStr,
    createSessionToken,
    setSessionCookie,
    readJsonBody
} from '../_lib/security.js';

export default async function handler(req, res) {
    setNoStoreHeaders(res);

    if (req.method !== 'POST') {
        return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }

    if (!isAllowedOrigin(req)) {
        return res.status(403).json({ ok: false, error: 'Origin not allowed' });
    }

    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminSecret = process.env.ADMIN_SECRET;
    if (!adminPassword || !adminSecret || adminSecret.length < 32) {
        return res.status(503).json({ ok: false, error: 'إعدادات الأمان غير مكتملة على الخادم.' });
    }

    let body;
    try {
        body = await readJsonBody(req, 4096);
    } catch {
        return res.status(400).json({ ok: false, error: 'طلب غير صالح.' });
    }

    const password = typeof body.password === 'string' ? body.password : '';
    if (!password) {
        return res.status(400).json({ ok: false, error: 'يرجى إدخال كلمة المرور.' });
    }

    try {
        if (process.env.DATABASE_URL) {
            const ipHash = getClientIpHash(req);
            const allowed = await checkRateLimit('admin_login', ipHash, 5, 900);
            if (!allowed) {
                return res.status(429).json({
                    ok: false,
                    error: 'محاولات دخول كثيرة. يرجى الانتظار 15 دقيقة.'
                });
            }
        }

        if (!timingSafeEqualStr(password, adminPassword)) {
            return res.status(401).json({ ok: false, error: 'كلمة المرور غير صحيحة.' });
        }

        const token = createSessionToken();
        setSessionCookie(res, token);
        return res.status(200).json({ ok: true });
    } catch {
        return res.status(500).json({ ok: false, error: 'حدث خطأ أثناء تسجيل الدخول.' });
    }
}
