import { setNoStoreHeaders, isAllowedOrigin, clearSessionCookie } from '../_lib/security.js';

export default async function handler(req, res) {
    setNoStoreHeaders(res);

    if (req.method !== 'POST') {
        return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }

    if (!isAllowedOrigin(req)) {
        return res.status(403).json({ ok: false, error: 'Origin not allowed' });
    }

    clearSessionCookie(res);
    return res.status(200).json({ ok: true });
}
