import * as cheerio from 'cheerio';
import pLimit from 'p-limit';

export interface CrawledPage {
    url: string;
    title: string;
    content: string;
    isPdf: boolean;
}

export interface CrawlOptions {
    maxPages?: number;
    concurrency?: number;
    onProgress?: (crawled: number, current: string) => void;
}

const PDF_EXTENSIONS = /\.pdf(\?.*)?$/i;

function isSameDomain(link: string, base: string): boolean {
    try {
        const linkHost = new URL(link).hostname;
        const baseHost = new URL(base).hostname;
        // Allow exact match and subdomains
        return linkHost === baseHost || linkHost.endsWith('.' + baseHost);
    } catch {
        return false;
    }
}

function resolveLink(href: string, baseUrl: string): string | null {
    try {
        const resolved = new URL(href, baseUrl).href;
        // Strip fragments
        return resolved.split('#')[0];
    } catch {
        return null;
    }
}

async function scrapePage(url: string): Promise<{ title: string; content: string; links: string[] }> {
    const response = await fetch(url, {
        headers: {
            'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
        signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('text/html')) {
        throw new Error(`Not HTML: ${contentType}`);
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    // Collect all links before removing nav/footer
    const links: string[] = [];
    $('a[href]').each((_, el) => {
        const href = $(el).attr('href');
        if (href) {
            const resolved = resolveLink(href, url);
            if (resolved) links.push(resolved);
        }
    });

    const title = $('title').text().trim() || new URL(url).hostname;

    // Remove boilerplate
    $('script, style, noscript, iframe, img, svg, header, footer, nav, aside, form, button, input, select, textarea').remove();
    $('[class*="menu"], [class*="nav"], [class*="sidebar"], [id*="menu"], [id*="nav"], [id*="sidebar"]').remove();

    const content = $('body')
        .text()
        .replace(/\s+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

    return { title, content, links };
}

async function parsePdf(url: string): Promise<{ title: string; content: string }> {
    const response = await fetch(url, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; NexusBot/1.0)',
        },
        signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) throw new Error(`PDF fetch failed: HTTP ${response.status}`);

    const buffer = Buffer.from(await response.arrayBuffer());

    // pdf-parse is a CommonJS module — use require() to avoid ESM interop issues
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require('pdf-parse') as (buf: Buffer) => Promise<{ text: string }>;
    const data = await pdfParse(buffer);

    const filename = url.split('/').pop()?.replace('.pdf', '') || 'document';
    const title = `[PDF] ${decodeURIComponent(filename)}`;
    const content = data.text.replace(/\s+/g, ' ').trim();

    return { title, content };
}

/**
 * Crawl an entire website using BFS, yielding each page as it's processed.
 * Follows same-domain links and parses PDF files.
 */
export async function* crawlSite(
    startUrl: string,
    options: CrawlOptions = {}
): AsyncGenerator<CrawledPage> {
    const {
        maxPages = 200,
        concurrency = 5,
        onProgress,
    } = options;

    const visited = new Set<string>();
    const queue: string[] = [startUrl.split('#')[0]];
    const limit = pLimit(concurrency);
    let crawledCount = 0;

    while (queue.length > 0 && crawledCount < maxPages) {
        // Take a batch of up to `concurrency` URLs from the queue
        const batch = queue.splice(0, concurrency);
        const uniqueBatch = batch.filter(u => !visited.has(u));
        uniqueBatch.forEach(u => visited.add(u));

        if (uniqueBatch.length === 0) continue;

        const tasks = uniqueBatch.map(url =>
            limit(async (): Promise<CrawledPage | null> => {
                onProgress?.(crawledCount, url);
                try {
                    if (PDF_EXTENSIONS.test(url)) {
                        console.log(`[PDF] ${url}`);
                        const { title, content } = await parsePdf(url);
                        if (!content || content.length < 50) return null;
                        return { url, title, content, isPdf: true };
                    } else {
                        console.log(`[HTML] ${url}`);
                        const { title, content, links } = await scrapePage(url);
                        if (!content || content.length < 100) return null;

                        // Enqueue new same-domain links (both HTML and PDF)
                        for (const link of links) {
                            if (
                                !visited.has(link) &&
                                isSameDomain(link, startUrl) &&
                                (link.startsWith('http://') || link.startsWith('https://'))
                            ) {
                                queue.push(link);
                            }
                        }

                        return { url, title, content, isPdf: false };
                    }
                } catch (err: any) {
                    console.warn(`[SKIP] ${url} — ${err.message}`);
                    return null;
                }
            })
        );

        const results = await Promise.all(tasks);

        for (const page of results) {
            if (page) {
                crawledCount++;
                yield page;
            }
        }
    }

    console.log(`[Crawler] Done. Processed ${crawledCount} pages.`);
}
