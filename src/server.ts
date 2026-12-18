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
import { eq, desc, asc } from 'drizzle-orm';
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

app.use(express.json());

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
            orderBy: [asc(schema.projects.order)],
        });

        const unitsData = await db.query.projectUnits.findMany();

        const projectsWithUnits = projectsData.map(project => ({
            ...project,
            buildingAmenities: safeParseJSON(project.buildingAmenities),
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
            buildingAmenities: amenitiesValue
        };

        await db.insert(schema.projects).values({
            id: projectId,
            ...preparedProject,
            order: Date.now(),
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
            units: projectUnits.map(u => ({ ...u, features: safeParseJSON(u.features) }))
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to create project" });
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
app.get('/api/gallery', ensureDb, async (req, res) => {
    try {
        const items = await db.query.galleryItems.findMany({
            orderBy: [desc(schema.galleryItems.createdAt)]
        });
        res.json(items);
    } catch (err) { res.status(500).json({ error: "Failed to fetch gallery" }); }
});

app.post('/api/gallery', ensureDb, requireAdmin, async (req, res) => {
    try {
        const newItem = { id: uuidv4(), ...req.body };
        await db.insert(schema.galleryItems).values(newItem);
        res.json(newItem);
    } catch (err) { res.status(500).json({ error: "Failed to add gallery item" }); }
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

// Settings API
app.get('/api/settings', ensureDb, async (req, res) => {
    try {
        const settings = await db.query.siteSettings.findFirst({
            where: eq(schema.siteSettings.id, 1)
        });
        res.json(settings?.settings || {});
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

// LISTEN_HOST is optional. Set it to 127.0.0.1 to keep a local copy off the network.
const onListen = () => {
    console.log(`Server running on http://localhost:${PORT}`);
};
if (process.env.LISTEN_HOST) app.listen(Number(PORT), process.env.LISTEN_HOST, onListen);
else app.listen(PORT, onListen);
