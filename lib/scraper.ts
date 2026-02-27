import * as cheerio from 'cheerio';
import puppeteer from 'puppeteer';

export async function scrapeStatic(url: string): Promise<string> {
    const response = await fetch(url, {
        headers: {
            'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
    });

    if (!response.ok) {
        throw new Error(`Failed to fetch ${url}: ${response.statusText}`);
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    // Remove elements that don't contain useful text
    $('script, style, noscript, iframe, img, svg, header, footer, nav').remove();

    // Extract raw text and clean whitespace
    const text = $('body').text().replace(/\s+/g, ' ').trim();

    return text;
}

export async function scrapeDynamic(url: string): Promise<string> {
    const browser = await puppeteer.launch({ headless: true });
    try {
        const page = await browser.newPage();

        // Stealth-like configurations
        await page.setUserAgent(
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        );
        await page.setViewport({ width: 1280, height: 800 });

        // Wait until network is idle to ensure React/Vue apps load
        await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

        const html = await page.content();
        const $ = cheerio.load(html);

        $('script, style, noscript, iframe, img, svg, header, footer, nav').remove();

        return $('body').text().replace(/\s+/g, ' ').trim();
    } finally {
        await browser.close();
    }
}
