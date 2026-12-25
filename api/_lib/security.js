import crypto from 'node:crypto';
import { getSql, ensureSchema } from './db.js';

const SESSION_COOKIE_NAME = 'info_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

export function setNoStoreHeaders(res) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('X-Content-Type-Options', 'nosniff');
}

export function getClientIpHash(req) {
    const forwarded = req.headers['x-forwarded-for'];
    const rawIp = Array.isArray(forwarded)
        ? forwarded[0]
        : (forwarded ? forwarded.split(',')[0].trim() : req.socket?.remoteAddress || 'unknown');

    const salt = process.env.ADMIN_SECRET || 'info-default-salt';
    return crypto.createHash('sha256').update(`${rawIp}:${salt}`).digest('hex');
}

export function sanitizeText(value, maxLength) {
    if (typeof value !== 'string') return '';
    return value
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
        .trim()
        .slice(0, maxLength);
}

export function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 180;
}

export async function checkRateLimit(bucket, ipHash, maxRequests, windowSeconds) {
    await ensureSchema();
    const sql = getSql();
    const key = `${bucket}:${ipHash}`;

    const rows = await sql`
        INSERT INTO rate_limits (key, count, window_start)
        VALUES (${key}, 1, NOW())
        ON CONFLICT (key) DO UPDATE
        SET
            count = CASE
                WHEN rate_limits.window_start < NOW() - (${windowSeconds} * INTERVAL '1 second')
                THEN 1
                ELSE rate_limits.count + 1
            END,
            window_start = CASE
                WHEN rate_limits.window_start < NOW() - (${windowSeconds} * INTERVAL '1 second')
                THEN NOW()
                ELSE rate_limits.window_start
            END
        RETURNING count
    `;

    const count = Number(rows[0]?.count || 1);
    return count <= maxRequests;
}

export function isAllowedOrigin(req) {
    const origin = req.headers.origin;
    if (!origin) return true; // same-origin navigation or server-to-server without Origin

    const host = req.headers['x-forwarded-host'] || req.headers.host;
    if (!host) return false;

    try {
        const originHost = new URL(origin).host;
        return originHost === host;
    } catch {
        return false;
    }
}

export function timingSafeEqualStr(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string') return false;
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
}

function getSigningSecret() {
    const secret = process.env.ADMIN_SECRET;
    if (!secret || secret.length < 32) {
        throw new Error('ADMIN_SECRET is missing or too short');
    }
    return secret;
}

export function createSessionToken() {
    const secret = getSigningSecret();
    const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
    const nonce = crypto.randomBytes(16).toString('hex');
    const payload = Buffer.from(JSON.stringify({ exp, nonce })).toString('base64url');
    const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
    return `${payload}.${sig}`;
}

export function verifySessionToken(token) {
    if (!token || typeof token !== 'string') return false;
    const parts = token.split('.');
    if (parts.length !== 2) return false;

    const [payload, sig] = parts;
    let secret;
    try {
        secret = getSigningSecret();
    } catch {
        return false;
    }

    const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
    if (!timingSafeEqualStr(sig, expectedSig)) return false;

    try {
        const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
        return typeof decoded.exp === 'number' && decoded.exp > Math.floor(Date.now() / 1000);
    } catch {
        return false;
    }
}

export function parseCookies(req) {
    const header = req.headers.cookie || '';
    const cookies = {};
    for (const part of header.split(';')) {
        const idx = part.indexOf('=');
        if (idx === -1) continue;
        const key = part.slice(0, idx).trim();
        const val = part.slice(idx + 1).trim();
        if (key) cookies[key] = decodeURIComponent(val);
    }
    return cookies;
}

export function isAdminAuthenticated(req) {
    const cookies = parseCookies(req);
    return verifySessionToken(cookies[SESSION_COOKIE_NAME]);
}

export function setSessionCookie(res, token) {
    const isProd = process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production';
    const attrs = [
        `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
        'Path=/',
        `Max-Age=${SESSION_TTL_SECONDS}`,
        'HttpOnly',
        'SameSite=Strict'
    ];
    if (isProd) attrs.push('Secure');
    res.setHeader('Set-Cookie', attrs.join('; '));
}

export function clearSessionCookie(res) {
    const isProd = process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production';
    const attrs = [
        `${SESSION_COOKIE_NAME}=`,
        'Path=/',
        'Max-Age=0',
        'HttpOnly',
        'SameSite=Strict'
    ];
    if (isProd) attrs.push('Secure');
    res.setHeader('Set-Cookie', attrs.join('; '));
}

export async function readJsonBody(req, maxBytes = 16384) {
    if (req.body && typeof req.body === 'object') {
        return req.body;
    }
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks = [];
        req.on('data', (chunk) => {
            size += chunk.length;
            if (size > maxBytes) {
                reject(new Error('PAYLOAD_TOO_LARGE'));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => {
            try {
                const raw = Buffer.concat(chunks).toString('utf8');
                resolve(raw ? JSON.parse(raw) : {});
            } catch {
                reject(new Error('INVALID_JSON'));
            }
        });
        req.on('error', reject);
    });
}
