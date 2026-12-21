import express from 'express';
import multer from 'multer';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import * as dotenv from 'dotenv';
import { createRequire } from "module";
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import * as schema from './db/schema';
import { importInitialData } from './db/import';
import { eq, desc, asc, inArray, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';


// 1. Config & Setup
dotenv.config(); // Load .env
dotenv.config({ path: '.env.production' }); // Fallback

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});


// Helper for safely parsing JSON that might be double-stringified
const safeParseJSON = (val: any) => {
    if (typeof val === 'string') {
        try {
            let parsed = JSON.parse(val);
            // Handle double-encoded JSON (if it parses to a string, parse again)
            if (typeof parsed === 'string') {
                try {
                    parsed = JSON.parse(parsed);
                } catch (e) {
                    // If second parse fails, stick to first result (or empty if invalid)
                }
            }
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) { return []; }
    }
    return Array.isArray(val) ? val : [];
};

/** Whole-floor plans as the database should store them: a JSON list of { title, image }, or undefined to leave them alone. */
const cleanBuildingPlans = (val: any): string | undefined => {
    if (val === undefined) return undefined;
    const list = (Array.isArray(val) ? val : safeParseJSON(val))
        .filter((p: any) => p && typeof p.image === 'string' && p.image.trim())
        .slice(0, 20)
        .map((p: any) => ({ title: String(p.title ?? '').trim().slice(0, 200), image: p.image.trim() }));
    return JSON.stringify(list);
};

// 2. Database Init
let db;
let pool;

async function initDB() {
    try {
        const dbUrl = process.env.DATABASE_URL;
        if (!dbUrl) throw new Error("DATABASE_URL missing");

        console.log("Initializing MySQL...");
        pool = mysql.createPool({ uri: dbUrl });
        db = drizzle(pool, { mode: 'default', schema });
        console.log("✅ MySQL Database initialized successfully");

        // Auto-Migration
        console.log("Checking for pending migrations...");
        const migrationFolder = path.join(__dirname, '..', 'drizzle');

        if (fs.existsSync(migrationFolder)) {
            console.log(`Running migrations from: ${migrationFolder}`);
            await migrate(db, { migrationsFolder: migrationFolder });
            console.log("✅ Database schema migrated successfully");
            await importInitialData(db);
        } else {
            console.warn(`⚠️ Migration folder not found at ${migrationFolder}. Skipping auto-migration.`);
        }
    } catch (error) {
        console.error("Failed to initialize MySQL Connection or Run Migrations:", error.message);
    }
}
initDB();

const ensureDb = (req, res, next) => {
    if (!db) return res.status(503).json({ error: "Database Service Unavailable" });
    next();
};

// 3. Express App
const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
    origin: ["http://localhost:5173", "http://localhost:3001", "http://localhost:5174", "http://localhost:5175", "https://uhudbuilders.com", "https://www.uhudbuilders.com"],
    credentials: true
}));

// Uploaded photos. On the live server set UPLOAD_DIR to a folder OUTSIDE the app,
// because every git deploy replaces the app folder and would delete photos kept inside it.
const appRoot = path.join(__dirname, '..');
const uploadDir = path.resolve(appRoot, process.env.UPLOAD_DIR || 'uploads');
try {
    fs.mkdirSync(uploadDir, { recursive: true });
    fs.accessSync(uploadDir, fs.constants.W_OK);
    console.log(`Uploads folder: ${uploadDir}`);
} catch (err: any) {
    console.error(`Uploads folder is not usable (${uploadDir}): ${err.message}. Check UPLOAD_DIR.`);
}
if (process.env.NODE_ENV === 'production' && uploadDir.startsWith(path.resolve(appRoot) + path.sep)) {
    console.warn('Uploads are inside the app folder and will be lost on the next deploy. Set UPLOAD_DIR.');
}

app.use(express.json({ limit: '1mb' }));

import { fromNodeHeaders, toNodeHandler } from "better-auth/node";
import { auth } from "./auth";
app.all("/api/auth/*path", toNodeHandler(auth));

// API answers can hold private data and change at any time, so no cache or CDN may keep them.
app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
});

const requireAdmin = async (req, res, next) => {
    try {
        const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
        if (!session) return res.status(401).json({ error: 'Please sign in again' });
        next();
    } catch (err) {
        console.error('Session check failed:', err);
        res.status(503).json({ error: 'Could not check your sign-in' });
    }
};

// Root Route
// Root Route removed to allow frontend serving via express.static and catch-all


// --- API Routes ---

// Migration Endpoint


// Projects API
app.get('/api/projects', ensureDb, async (req, res) => {
    try {
        const projectsData = await db.query.projects.findMany({
            orderBy: [asc(schema.projects.order), asc(schema.projects.createdAt)],
        });

        const unitsData = await db.query.projectUnits.findMany();

        const projectsWithUnits = projectsData.map(project => ({
            ...project,
            buildingAmenities: safeParseJSON(project.buildingAmenities),
            buildingPlans: safeParseJSON(project.buildingPlans),
            units: unitsData
                .filter(unit => unit.projectId === project.id)
                .map(unit => ({
                    ...unit,
                    features: safeParseJSON(unit.features)
                }))
        }));

        res.json(projectsWithUnits);
    } catch (err: any) {
        console.error("Error fetching projects:", err);
        res.status(500).json({ error: "Failed to fetch projects" });
    }
});

app.post('/api/projects', ensureDb, requireAdmin, async (req, res) => {
    try {
        const { units, id: clientId, ...projectData } = req.body;

        // Always generate a server-side ID, ignore any client-provided ID
        const projectId = uuidv4();

        // Fix: Handle JSON fields - avoid double-stringify
        let amenitiesValue = projectData.buildingAmenities;
        if (Array.isArray(amenitiesValue)) {
            amenitiesValue = JSON.stringify(amenitiesValue);
        } else if (typeof amenitiesValue === 'string') {
            // Already a string, check if double-quoted
            if (amenitiesValue.startsWith('"[')) {
                amenitiesValue = amenitiesValue.slice(1, -1);
            }
        }

        const preparedProject = {
            ...projectData,
            buildingAmenities: amenitiesValue,
            buildingPlans: cleanBuildingPlans(projectData.buildingPlans) ?? '[]',
        };

        const [last] = await db.select({ n: sql<number>`max(${schema.projects.order})` }).from(schema.projects);
        await db.insert(schema.projects).values({
            id: projectId,
            ...preparedProject,
            order: Math.min(Number(last?.n ?? 0) + 1, 2147483647), // the biggest number this column can hold
        });
        if (units && units.length > 0) {
            const unitsWithId = units.map(u => {
                let featuresValue = u.features;
                if (Array.isArray(featuresValue)) {
                    featuresValue = JSON.stringify(featuresValue);
                } else if (typeof featuresValue === 'string' && featuresValue.startsWith('"[')) {
                    featuresValue = featuresValue.slice(1, -1);
                }
                return {
                    id: uuidv4(),
                    projectId,
                    ...u,
                    features: featuresValue
                };
            });
            await db.insert(schema.projectUnits).values(unitsWithId);
        }

        // Manual fetch instead of relational query
        const newProject = await db.query.projects.findFirst({
            where: eq(schema.projects.id, projectId),
        });
        const projectUnits = await db.query.projectUnits.findMany({
            where: eq(schema.projectUnits.projectId, projectId)
        });

        res.json({
            ...newProject,
            buildingAmenities: safeParseJSON(newProject.buildingAmenities),
            buildingPlans: safeParseJSON(newProject.buildingPlans),
            units: projectUnits.map(u => ({ ...u, features: safeParseJSON(u.features) }))
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to create project" });
    }
});

// Saves the order projects appear in. Must stay above the /:id route.
app.put('/api/projects/order', ensureDb, requireAdmin, async (req, res) => {
    const ids = idList(req.body?.ids);
    if (!ids) return res.status(400).json({ error: 'No projects were given' });
    try {
        await db.transaction(async (tx) => {
            for (const [i, id] of ids.entries()) {
                await tx.update(schema.projects).set({ order: i + 1 }).where(eq(schema.projects.id, id));
            }
        });
        res.json({ success: true });
    } catch (err) {
        console.error('Project order failed:', err);
        res.status(500).json({ error: 'The new order could not be saved' });
    }
});

app.put('/api/projects/:id', ensureDb, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        // Fix: Sanitize update payload
        // 1. Remove ID (don't update PK)
        // 2. Remove units (handled separately)
        // 3. Remove timestamps (handled by updated_at)
        // 4. Ensure amenities are handled correctly

        const { id: _id, units, createdAt, updatedAt, ...safeData } = req.body;

        // Build payload only with defined values
        const updatePayload: any = {};

        if (safeData.title !== undefined) updatePayload.title = safeData.title;
        if (safeData.location !== undefined) updatePayload.location = safeData.location;
        if (safeData.price !== undefined) updatePayload.price = safeData.price;
        if (safeData.description !== undefined) updatePayload.description = safeData.description;
        if (safeData.status !== undefined) updatePayload.status = safeData.status;
        if (safeData.imageUrl !== undefined) updatePayload.imageUrl = safeData.imageUrl;
        if (safeData.logoUrl !== undefined) updatePayload.logoUrl = safeData.logoUrl;
        if (safeData.order !== undefined) updatePayload.order = safeData.order;
        if (safeData.buildingPlans !== undefined) updatePayload.buildingPlans = cleanBuildingPlans(safeData.buildingPlans);

        // Handle JSON field safely - avoid double-stringify
        if (safeData.buildingAmenities !== undefined) {
            let amenities = safeData.buildingAmenities;

            // If it's an array, stringify it
            if (Array.isArray(amenities)) {
                updatePayload.buildingAmenities = JSON.stringify(amenities);
            }
            // If it's already a string, check if it's valid JSON (already stringified)
            else if (typeof amenities === 'string') {
                // Check if it looks like a JSON array string
                if (amenities.startsWith('[') || amenities.startsWith('"[')) {
                    // Already stringified, use as-is (but clean double-quotes if present)
                    updatePayload.buildingAmenities = amenities.startsWith('"[')
                        ? amenities.slice(1, -1)  // Remove outer quotes
                        : amenities;
                } else {
                    updatePayload.buildingAmenities = amenities;
                }
            }
        }

        // Always add updatedAt
        updatePayload.updatedAt = new Date();

        await db.update(schema.projects)
            .set(updatePayload)
            .where(eq(schema.projects.id, id));

        if (units) {
            // Simplest strategy: Delete old units and re-add new ones (or complex diffing)
            // For now, let's assuming full replacement of units if provided
            await db.delete(schema.projectUnits).where(eq(schema.projectUnits.projectId, id));

            if (units.length > 0) {
                const unitsWithId = units.map(u => ({
                    id: u.id || uuidv4(),
                    projectId: id,
                    ...u,
                    features: Array.isArray(u.features) ? JSON.stringify(u.features) : u.features
                }));
                await db.insert(schema.projectUnits).values(unitsWithId);
            }
        }

        // Manual fetch instead of relational query
        const updatedProject = await db.query.projects.findFirst({
            where: eq(schema.projects.id, id),
        });
        const projectUnits = await db.query.projectUnits.findMany({
            where: eq(schema.projectUnits.projectId, id)
        });

        res.json({
            ...updatedProject,
            buildingAmenities: safeParseJSON(updatedProject.buildingAmenities),
            buildingPlans: safeParseJSON(updatedProject.buildingPlans),
            units: projectUnits.map(u => ({ ...u, features: safeParseJSON(u.features) }))
        });
    } catch (err: any) {
        console.error("Error updating project:", err);
        // RETURN ACTUAL ERROR FOR DEBUGGING
        res.status(500).json({ error: "Failed to update project", details: err.message });
    }
});

app.delete('/api/projects/:id', ensureDb, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        // Its gallery photos stay, waiting to be put somewhere else
        await db.update(schema.galleryItems).set({ projectId: null }).where(eq(schema.galleryItems.projectId, id));

        // Manual Cascade Delete: Delete units first
        await db.delete(schema.projectUnits).where(eq(schema.projectUnits.projectId, id));

        // Then delete the project
        await db.delete(schema.projects).where(eq(schema.projects.id, id));

        res.json({ success: true, id });
    } catch (err: any) {
        console.error("Error deleting project:", err);
        res.status(500).json({ error: "Failed to delete project: " + err.message });
    }
});

// Gallery API
const GALLERY_MAX = 200;

const idList = (value: unknown): string[] | null =>
    Array.isArray(value) && value.length > 0 && value.length <= GALLERY_MAX && value.every(v => typeof v === 'string' && v.length <= 36)
        ? value : null;

/** Reads the parts of a photo that may be set. Throws a message the admin page can show. */
const readPhotoFields = async (body: any) => {
    const fields: { caption?: string; projectId?: string | null; categoryId?: string | null; takenAt?: string } = {};
    if (body.caption !== undefined) fields.caption = String(body.caption ?? '').trim().slice(0, 500);
    if (body.takenAt !== undefined) {
        const day = String(body.takenAt);
        const time = /^\d{4}-\d{2}-\d{2}$/.test(day) ? Date.parse(`${day}T00:00:00Z`) : NaN;
        if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== day || day < '1990-01-01' || time > Date.now() + 864e5) {
            throw new Error('Choose a photo date that is not in the future');
        }
        fields.takenAt = day;
    }
    if (body.projectId || body.categoryId) {
        const [table, id] = body.projectId ? [schema.projects, body.projectId] : [schema.galleryCategories, body.categoryId];
        const [found] = await db.select({ id: (table as any).id }).from(table).where(eq((table as any).id, String(id)));
        if (!found) throw new Error('That category no longer exists. Refresh the page.');
        fields.projectId = body.projectId ? found.id : null;
        fields.categoryId = body.projectId ? null : found.id;
    }
    return fields;
};

/** Deletes an uploaded picture file once nothing on the site shows it any more. */
const removeUnusedUpload = async (url: string) => {
    const name = /^\/uploads\/(file-[\w-]+\.\w+)$/.exec(url)?.[1];
    if (!name) return;
    const [photos, projects, units, settings] = await Promise.all([
        db.select({ a: schema.galleryItems.url }).from(schema.galleryItems),
        db.select({ a: schema.projects.imageUrl, b: schema.projects.logoUrl, c: schema.projects.description, d: schema.projects.buildingPlans }).from(schema.projects),
        db.select({ a: schema.projectUnits.floorPlanImage }).from(schema.projectUnits),
        db.select({ a: schema.siteSettings.settings }).from(schema.siteSettings),
    ]);
    if (JSON.stringify([photos, projects, units, settings]).includes(name)) return;
    await fs.promises.unlink(path.join(uploadDir, name)).catch(err => {
        if (err.code !== 'ENOENT') console.error('Could not delete a picture file:', err.message);
    });
};

app.get('/api/gallery', ensureDb, async (req, res) => {
    try {
        const { id, url, caption, projectId, categoryId, takenAt, createdAt } = schema.galleryItems;
        const items = await db.select({ id, url, caption, projectId, categoryId, takenAt, createdAt }).from(schema.galleryItems)
            .orderBy(desc(sql`coalesce(${takenAt}, date(${createdAt}))`), desc(createdAt), asc(id));
        res.json(items);
    } catch (err) {
        console.error('Gallery failed:', err);
        res.status(500).json({ error: "Failed to fetch gallery" });
    }
});

app.post('/api/gallery', ensureDb, requireAdmin, async (req, res) => {
    const url = String(req.body?.url || '');
    if (!/^(\/uploads\/|https:\/\/)\S+$/.test(url)) return res.status(400).json({ error: 'Upload a photo first' });
    let fields;
    try { fields = await readPhotoFields(req.body); } catch (err: any) { return res.status(400).json({ error: err.message }); }
    try {
        const item = { id: uuidv4(), url, projectId: null, categoryId: null, takenAt: new Date().toISOString().slice(0, 10), ...fields, createdAt: new Date() };
        await db.insert(schema.galleryItems).values(item);
        res.json(item);
    } catch (err) {
        console.error('Adding a photo failed:', err);
        res.status(500).json({ error: 'The photo could not be saved' });
    }
});

// Changes one or many photos at once
app.put('/api/gallery', ensureDb, requireAdmin, async (req, res) => {
    const ids = idList(req.body?.ids);
    if (!ids) return res.status(400).json({ error: 'Choose at least one photo' });
    let fields;
    try { fields = await readPhotoFields(req.body); } catch (err: any) { return res.status(400).json({ error: err.message }); }
    if (!Object.keys(fields).length) return res.status(400).json({ error: 'Nothing to change' });
    try {
        await db.update(schema.galleryItems).set(fields).where(inArray(schema.galleryItems.id, ids));
        res.json(fields);
    } catch (err) {
        console.error('Changing photos failed:', err);
        res.status(500).json({ error: 'The change could not be saved' });
    }
});

app.delete('/api/gallery', ensureDb, requireAdmin, async (req, res) => {
    const ids = idList(req.body?.ids);
    if (!ids) return res.status(400).json({ error: 'Choose at least one photo' });
    try {
        const rows = await db.select({ url: schema.galleryItems.url }).from(schema.galleryItems).where(inArray(schema.galleryItems.id, ids));
        await db.delete(schema.galleryItems).where(inArray(schema.galleryItems.id, ids));
        for (const row of rows) await removeUnusedUpload(row.url);
        res.json({ success: true });
    } catch (err) {
        console.error('Deleting photos failed:', err);
        res.status(500).json({ error: 'The photos could not be deleted' });
    }
});

const categoryName = async (req, ownId?: string) => {
    const name = String(req.body?.name || '').trim().replace(/\s+/g, ' ').slice(0, 100);
    if (!name) throw new Error('Type a name for the category');
    const rows = await db.select().from(schema.galleryCategories);
    if (rows.some(c => c.id !== ownId && c.name.toLowerCase() === name.toLowerCase())) throw new Error(`You already have a category called ${name}`);
    return name;
};

app.get('/api/gallery-categories', ensureDb, async (req, res) => {
    try {
        const { id, name, createdAt } = schema.galleryCategories;
        res.json(await db.select({ id, name }).from(schema.galleryCategories).orderBy(asc(createdAt), asc(name)));
    } catch (err) {
        console.error('Categories failed:', err);
        res.status(500).json({ error: 'Categories could not be loaded' });
    }
});

app.post('/api/gallery-categories', ensureDb, requireAdmin, async (req, res) => {
    try {
        const category = { id: uuidv4(), name: await categoryName(req) };
        await db.insert(schema.galleryCategories).values(category);
        res.json(category);
    } catch (err: any) { res.status(400).json({ error: err.message }); }
});

app.put('/api/gallery-categories/:id', ensureDb, requireAdmin, async (req, res) => {
    try {
        const name = await categoryName(req, req.params.id);
        await db.update(schema.galleryCategories).set({ name }).where(eq(schema.galleryCategories.id, req.params.id));
        res.json({ id: req.params.id, name });
    } catch (err: any) { res.status(400).json({ error: err.message }); }
});

app.delete('/api/gallery-categories/:id', ensureDb, requireAdmin, async (req, res) => {
    try {
        const photos = await db.select({ id: schema.galleryItems.id }).from(schema.galleryItems).where(eq(schema.galleryItems.categoryId, req.params.id));
        if (photos.length) return res.status(409).json({ error: 'Move or delete the photos in this category first' });
        await db.delete(schema.galleryCategories).where(eq(schema.galleryCategories.id, req.params.id));
        res.json({ success: true });
    } catch (err) {
        console.error('Deleting a category failed:', err);
        res.status(500).json({ error: 'The category could not be deleted' });
    }
});

// Messages API
app.get('/api/messages', ensureDb, requireAdmin, async (req, res) => {
    try {
        const msgs = await db.query.messages.findMany({
            orderBy: [desc(schema.messages.date)]
        });
        res.json(msgs);
    } catch (err) { res.status(500).json({ error: "Failed to fetch messages" }); }
});

app.post('/api/messages', ensureDb, async (req, res) => {
    try {
        const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
        const newMsg = {
            id: uuidv4(),
            name: text(req.body?.name, 255),
            email: text(req.body?.email, 255),
            phone: text(req.body?.phone, 50),
            message: text(req.body?.message, 5000),
            date: new Date(),
        };
        if (!newMsg.name || !newMsg.message || !(newMsg.phone || newMsg.email)) {
            return res.status(400).json({ error: 'Please give your name, a phone number or email, and a message' });
        }
        await db.insert(schema.messages).values(newMsg);
        res.json(newMsg);
    } catch (err) { res.status(500).json({ error: "Failed to send message" }); }
});

app.put('/api/messages/:id', ensureDb, requireAdmin, async (req, res) => {
    try {
        await db.update(schema.messages).set({ read: Boolean(req.body?.read) }).where(eq(schema.messages.id, req.params.id));
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: 'The message could not be updated' }); }
});

app.delete('/api/messages/:id', ensureDb, requireAdmin, async (req, res) => {
    try {
        await db.delete(schema.messages).where(eq(schema.messages.id, req.params.id));
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: 'The message could not be deleted' }); }
});

// Settings API
app.get('/api/settings', ensureDb, async (req, res) => {
    try {
        const settings = await db.query.siteSettings.findFirst({
            where: eq(schema.siteSettings.id, 1)
        });
        // MariaDB, which the live server uses, hands JSON back as plain text
        let saved: any = settings?.settings || {};
        while (typeof saved === 'string') saved = JSON.parse(saved);
        res.json(saved || {});
    } catch (err) { res.status(500).json({ error: "Failed to fetch settings" }); }
});

app.post('/api/settings', ensureDb, requireAdmin, async (req, res) => {
    try {
        const existing = await db.query.siteSettings.findFirst({
            where: eq(schema.siteSettings.id, 1)
        });
        if (existing) {
            await db.update(schema.siteSettings)
                .set({ settings: req.body, updatedAt: new Date() })
                .where(eq(schema.siteSettings.id, 1));
        } else {
            await db.insert(schema.siteSettings).values({ id: 1, settings: req.body });
        }
        res.json(req.body);
    } catch (err) { res.status(500).json({ error: "Failed to save settings" }); }
});

// File Upload
app.use('/uploads', express.static(uploadDir));
app.use('/uploads', (req, res) => { res.status(404).end(); });
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'file-' + uniqueSuffix + path.extname(file.originalname));
    }
});
const IMAGE_TYPES = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.ico'];
const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) => cb(null, IMAGE_TYPES.includes(path.extname(file.originalname).toLowerCase())),
});

app.post('/api/upload', requireAdmin, upload.single('file'), (req, res) => {
    try {
        if (!(req as any).file) return res.status(400).json({ error: 'Choose a PNG, JPG, WebP, GIF, AVIF or ICO image' });
        const fileUrl = `/uploads/${(req as any).file.filename}`;
        res.json({ success: true, url: fileUrl, filename: (req as any).file.filename });
    } catch (err) {
        console.error('Upload error:', err);
        res.status(500).json({ error: 'Upload failed' });
    }
});

// Search engines: robots.txt and a sitemap that always lists the current projects
const siteUrl = (process.env.FRONTEND_URL || 'https://uhudbuilders.com').replace(/\/$/, '');
app.get('/robots.txt', (req, res) => {
    res.type('text/plain').send(`User-agent: *\nDisallow: /admin\nDisallow: /login\nSitemap: ${siteUrl}/sitemap.xml\n`);
});
app.get('/sitemap.xml', ensureDb, async (req, res) => {
    try {
        const rows = await db.select({ id: schema.projects.id }).from(schema.projects);
        const paths = ['/', '/projects', '/about', '/gallery', '/contact', ...rows.map(r => `/projects/${encodeURIComponent(r.id)}`)];
        const urls = paths.map(p => `<url><loc>${siteUrl}${p}</loc></url>`).join('');
        res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
    } catch (err) {
        console.error('Sitemap error:', err);
        res.status(500).end();
    }
});

// Static Files
const distDir = path.join(__dirname, '..', 'dist');
app.use(express.static(distDir));

// Catch-all
app.get(/.*/, (req, res) => {
    if (req.path.startsWith('/api')) return res.status(404).json({ error: 'API Not Found' });
    res.sendFile(path.join(distDir, 'index.html'));
});

// Anything that goes wrong on the way in, such as a picture that is too big, answers in plain words
app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const tooBig = err?.code === 'LIMIT_FILE_SIZE' || err?.type === 'entity.too.large';
    if (!tooBig) console.error('Request failed:', err);
    res.status(tooBig ? 413 : err?.status || 500).json({ error: tooBig ? 'That file is too big. The limit is 10 MB.' : 'Something went wrong. Try again.' });
});

// LISTEN_HOST is optional. Set it to 127.0.0.1 to keep a local copy off the network.
const onListen = () => {
    console.log(`Server running on http://localhost:${PORT}`);
};
if (process.env.LISTEN_HOST) app.listen(Number(PORT), process.env.LISTEN_HOST, onListen);
else app.listen(PORT, onListen);
