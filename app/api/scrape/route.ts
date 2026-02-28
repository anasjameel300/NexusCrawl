import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import crypto from 'crypto';
import { crawlSite } from '@/lib/crawler';
import { vectorizeAndStore } from '@/lib/vector-store';

// Increase max duration for long crawls (Vercel: set to 300 in vercel.json for prod)
export const maxDuration = 300;
export const dynamic = 'force-dynamic';

function hashUrl(url: string) {
    return crypto.createHash('sha256').update(url).digest('hex');
}

function sse(data: object) {
    return `data: ${JSON.stringify(data)}\n\n`;
}

export async function POST(req: NextRequest) {
    const { url, maxPages = 200, forceRefresh = false } = await req.json();

    if (!url) {
        return new Response(JSON.stringify({ error: 'URL is required' }), { status: 400 });
    }

    // Validate URL
    try { new URL(url); } catch {
        return new Response(JSON.stringify({ error: 'Invalid URL' }), { status: 400 });
    }

    // Check if we already have data for this root URL (and not forcing refresh)
    if (!forceRefresh) {
        const existing = db.prepare(
            'SELECT COUNT(*) as count FROM url_chunks WHERE source_url = ?'
        ).get(url) as { count: number };

        if (existing.count > 0) {
            // Get cached title
            const cached = db.prepare('SELECT title FROM url_cache WHERE source_url = ? LIMIT 1').get(url) as any;
            const title = cached?.title ?? new URL(url).hostname;

            const stream = new ReadableStream({
                start(controller) {
                    controller.enqueue(new TextEncoder().encode(
                        sse({ type: 'cached', title, chunksVectorized: existing.count, pagesProcessed: 0 })
                    ));
                    controller.close();
                }
            });

            return new Response(stream, {
                headers: {
                    'Content-Type': 'text/event-stream',
                    'Cache-Control': 'no-cache',
                    'Connection': 'keep-alive',
                }
            });
        }
    } else {
        // IMPORTANT: If we ARE force refreshing, delete the old data for this source_url
        // to prevent database bloat and ensure the AI only sees the fresh scrape.
        console.log(`[Cache] Force refresh enabled. Pruning old data for ${url}`);
        db.prepare('DELETE FROM url_chunks WHERE source_url = ?').run(url);
        db.prepare('DELETE FROM url_cache WHERE source_url = ?').run(url);
    }

    // Stream the crawl progress via SSE
    const encoder = new TextEncoder();
    let totalChunks = 0;
    let pagesProcessed = 0;
    let siteTitle = new URL(url).hostname;

    const stream = new ReadableStream({
        async start(controller) {
            const send = (data: object) => {
                try {
                    controller.enqueue(encoder.encode(sse(data)));
                } catch { /* client disconnected */ }
            };

            try {
                const crawl = crawlSite(url, {
                    maxPages,
                    concurrency: 3,
                    onProgress: (crawled, current) => {
                        send({ type: 'progress', crawled, current, maxPages });
                    },
                });

                for await (const page of crawl) {
                    // Notify client of current page
                    send({
                        type: 'progress',
                        crawled: pagesProcessed,
                        current: page.url,
                        isPdf: page.isPdf,
                        maxPages,
                    });

                    // Capture site title from homepage
                    if (pagesProcessed === 0) siteTitle = page.title;

                    // Save to url_cache
                    const id = hashUrl(page.url);
                    db.prepare(`
                        INSERT INTO url_cache (id, url, source_url, title, content)
                        VALUES (?, ?, ?, ?, ?)
                        ON CONFLICT(id) DO UPDATE SET
                            content = excluded.content,
                            title = excluded.title,
                            scraped_at = CURRENT_TIMESTAMP
                    `).run(id, page.url, url, page.title, page.content);

                    // Vectorize
                    try {
                        const chunks = await vectorizeAndStore(page.url, page.title, page.content, url);
                        totalChunks += chunks;
                    } catch (err: any) {
                        console.error(`Vectorization failed for ${page.url}:`, err.message);
                        send({ type: 'warning', message: `Vectorization skipped for ${page.url}` });
                    }

                    pagesProcessed++;

                    // Send progress update after each page
                    send({
                        type: 'progress',
                        crawled: pagesProcessed,
                        current: page.url,
                        chunksVectorized: totalChunks,
                        maxPages,
                    });
                }

                // All done
                send({
                    type: 'done',
                    title: siteTitle,
                    chunksVectorized: totalChunks,
                    pagesProcessed,
                });

            } catch (err: any) {
                console.error('Crawl fatal error:', err);
                send({ type: 'error', message: err.message });
            } finally {
                controller.close();
            }
        }
    });

    return new Response(stream, {
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
        },
    });
}
