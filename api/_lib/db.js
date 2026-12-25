import { neon } from '@neondatabase/serverless';

let _sql = null;
let _schemaReady = false;

export function getSql() {
    const url = process.env.DATABASE_URL;
    if (!url) {
        throw new Error('DATABASE_URL is not configured');
    }
    if (!_sql) {
        _sql = neon(url);
    }
    return _sql;
}

export async function ensureSchema() {
    if (_schemaReady) return;
    const sql = getSql();

    await sql`
        CREATE TABLE IF NOT EXISTS contact_messages (
            id BIGSERIAL PRIMARY KEY,
            name VARCHAR(120) NOT NULL,
            email VARCHAR(180) NOT NULL,
            subject VARCHAR(200) NOT NULL,
            message TEXT NOT NULL,
            ip_hash VARCHAR(64) NOT NULL,
            user_agent VARCHAR(300) DEFAULT '',
            is_read BOOLEAN NOT NULL DEFAULT FALSE,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `;

    await sql`
        CREATE TABLE IF NOT EXISTS rate_limits (
            key VARCHAR(128) PRIMARY KEY,
            count INTEGER NOT NULL DEFAULT 1,
            window_start TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `;

    await sql`
        CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at
        ON contact_messages (created_at DESC)
    `;

    _schemaReady = true;
}
