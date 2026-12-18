// Creates the admin account, or resets its password and signs it out everywhere.
// Usage: ADMIN_EMAIL=... ADMIN_PASSWORD=... npx tsx src/scripts/set-admin.ts
import { randomUUID } from 'node:crypto';
import { hashPassword } from 'better-auth/crypto';
import { and, eq } from 'drizzle-orm';
import { db } from '../db';
import { account, session, user } from '../db/schema';

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
if (!email || !password || password.length < 12) {
    console.error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters.');
    process.exit(1);
}

const now = new Date();
const hash = await hashPassword(password);
const [existing] = await db.select().from(user).where(eq(user.email, email));
const userId = existing?.id ?? randomUUID();

if (!existing) {
    await db.insert(user).values({ id: userId, name: 'Uhud Admin', email, emailVerified: true, createdAt: now, updatedAt: now });
}
await db.delete(session).where(eq(session.userId, userId));
await db.delete(account).where(and(eq(account.userId, userId), eq(account.providerId, 'credential')));
await db.insert(account).values({ id: randomUUID(), accountId: userId, providerId: 'credential', userId, password: hash, createdAt: now, updatedAt: now });

console.log(existing ? 'Admin password changed.' : 'Admin account created.');
process.exit(0);
