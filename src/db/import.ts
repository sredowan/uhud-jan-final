import fs from 'fs';
import { sql } from 'drizzle-orm';
import * as schema from './schema';

// Order matters: rows that others point to come first.
const TABLES = ['user', 'account', 'projects', 'projectUnits', 'galleryCategories', 'galleryItems', 'messages', 'siteSettings'] as const;
const DATE_FIELDS = ['createdAt', 'updatedAt', 'date'];

/**
 * Fills a brand new database from the JSON file named in INITIAL_DATA_FILE, then deletes the file.
 * Does nothing when the variable is unset, the file is gone, or the database already has a user or project.
 */
export async function importInitialData(db: any) {
    const file = process.env.INITIAL_DATA_FILE;
    if (!file || !fs.existsSync(file)) return;

    const [users] = await db.select({ n: sql<number>`count(*)` }).from(schema.user);
    const [projects] = await db.select({ n: sql<number>`count(*)` }).from(schema.projects);
    if (Number(users.n) > 0 || Number(projects.n) > 0) {
        console.log('Initial data skipped: the database is not empty.');
        return;
    }

    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    await db.transaction(async (tx: any) => {
        for (const table of TABLES) {
            const rows = (data[table] || []).map((row: any) => {
                const copy = { ...row };
                for (const field of DATE_FIELDS) if (copy[field]) copy[field] = new Date(copy[field]);
                return copy;
            });
            if (rows.length) await tx.insert((schema as any)[table]).values(rows);
        }
    });
    fs.unlinkSync(file);
    console.log('✅ Initial data imported');
}
