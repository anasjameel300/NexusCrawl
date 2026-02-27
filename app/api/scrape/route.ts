import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import crypto from 'crypto';
import { scrapeStatic, scrapeDynamic } from '@/lib/scraper';
import { vectorizeAndStore } from '@/lib/vector-store';

function hashUrl(url: string) {
    return crypto.createHash('sha256').update(url).digest('hex');
}

export async function POST(req: NextRequest) {
    try {
        const { url, forceRefresh = false, useDynamicScraping = false } = await req.json();

        if (!url) {
            return NextResponse.json({ error: 'URL is required' }, { status: 400 });
        }

        const id = hashUrl(url);

        // 1. Check local SQLite cache
        if (!forceRefresh) {
            const cached = db.prepare('SELECT title, content FROM url_cache WHERE id = ?').get(id) as any;
            if (cached) {
                return NextResponse.json({
                    success: true,
                    cached: true,
                    title: cached.title,
                    content: cached.content,
                });
            }
        }

        // 2. Perform Data Extraction
        let content = '';
        try {
            if (useDynamicScraping) {
                content = await scrapeDynamic(url);
            } else {
                content = await scrapeStatic(url);
            }
        } catch (error: any) {
            console.error('Scraping error:', error);
            return NextResponse.json({ error: 'Failed to scrape URL', details: error.message }, { status: 500 });
        }

        // 3. Fallback logic for Client-Side Rendered (CSR) Apps
        // If static scrape returns almost empty text, it's likely a React/Vue SPA missing HTML bodies payload
        if (!content || content.length < 100) {
            if (!useDynamicScraping) {
                return NextResponse.json({
                    error: 'Content seems empty. The page might be Client-Side Rendered (CSR).',
                    requiresDynamic: true,
                }, { status: 422 });
            } else {
                return NextResponse.json({ error: 'Failed to extract meaningful text even with dynamic engine.' }, { status: 422 });
            }
        }

        // 4. Save to local SQLite
        const title = new URL(url).hostname; // Fallback simple title
        db.prepare(`
      INSERT INTO url_cache (id, url, title, content) 
      VALUES (?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET 
        content=excluded.content, 
        scraped_at=CURRENT_TIMESTAMP
    `).run(id, url, title, content);

        // 5. Build Embeddings and save to Local DB
        try {
            const chunkCount = await vectorizeAndStore(url, title, content);

            return NextResponse.json({
                success: true,
                cached: false,
                title,
                content,
                chunksVectorized: chunkCount,
            });
        } catch (vectorError: any) {
            console.error("Vectorization failed:", vectorError.message);
            return NextResponse.json({
                success: true,
                cached: false,
                title,
                content,
                warning: "Saved to DB, but Vectorization skipped: " + vectorError.message
            });
        }

    } catch (error: any) {
        console.error('API /scrape fatal error:', error);
        return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
    }
}
