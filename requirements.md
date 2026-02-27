# Project minor project - Requirements & Architecture

## 1. Project Overview
**Minor Project** is an AI-powered web application that allows users to input a website URL and a scraping script (or rely on automated scraping). The platform extracts the data from the provided URL and uses Retrieval-Augmented Generation (RAG) to allow users to ask questions and get answers based strictly on the scraped content.

## 2. Technology Stack
*   **Frontend & Backend:** Next.js (App Router), React, Tailwind CSS (or chosen UI library).
*   **Scraping Engine:**
    *   *Primary:* `cheerio` (for fast, static HTML extraction).
    *   *Fallback:* `puppeteer-core` or `playwright` (for Client-Side Rendered (CSR) or Single Page Applications (SPA) that require JavaScript execution).
*   **LLM Orchestration:** Vercel AI SDK (`ai` and `@ai-sdk/...`) for seamless edge-compatible streaming.
*   **RAG Pipeline:** LangChain.js (for document loading, recursive text splitting, and embedding generation).
*   **Database & Vector Store:**
    *   *Relational/Metadata:* Local SQLite (`better-sqlite3`) for storing user sessions, URL histories, and caching raw text on the filesystem.
    *   *Vector DB:* Local/File-based Vector Store (e.g., `HNSWLib` via LangChain.js or `LanceDB`) to run querying locally without a dedicated backend.

## 3. Core Features & Improvements
### 3.1 Caching Layer (Cost & Speed Optimization)
*   **Requirement:** Prevent redundant scraping and embedding.
*   **Implementation:** Generate a unique hash for each URL. Before scraping, check the database. If the URL has been processed recently, serve the cached vectorized data to save LLM/Scraping costs and dramatically improve response times.

### 3.2 Granular Progress UI
*   **Requirement:** Transparent user experience during long-running tasks.
*   **Implementation:** Implement Server-Sent Events (SSE) or a WebSocket connection to stream real-time status updates to the UI (e.g., "Scraping UI...", "Chunking Data...", "Vectorizing...", "Ready!").

### 3.3 Verifiable Source Citations
*   **Requirement:** Ensure AI hallucination is minimized and verifiable.
*   **Implementation:** The LLM prompt must enforce appending citations. The UI should display clickable references pointing to the exact text chunk or section of the URL used to generate the answer.

### 3.4 Depth Crawling (Optional Future Scope)
*   **Requirement:** Extend capability beyond a single page.
*   **Implementation:** Provide an option to fetch the site's `sitemap.xml` or recursively find links to scrape the entire domain up to a defined page limit (e.g., max 10 pages).

## 4. Edge Cases & "Diet" Cases
### 4.1 Bot Protection & WAFs
*   **Issue:** Many modern sites use Cloudflare, Datadome, or simple User-Agent blocking, causing 403 Forbidden errors.
*   **Solution:** Use stealth plugins or residential proxies if scaling. Handle 403 gracefully in the UI.

### 4.2 Client-Side Rendering (CSR)
*   **Issue:** Scraping a React/Vue site with `fetch`/`cheerio` only returns the `<div id="root"></div>` shell.
*   **Solution:** Detect empty payload bodies and automatically fall back to a headless browser (Puppeteer/Playwright) to wait for network idle before extracting DOM.

### 4.3 Paywalls, Auth Gateways & Captchas
*   **Issue:** Sites like LinkedIn, Medium, or internal portals block access without session cookies.
*   **Solution:** Clearly document to the user that gated URLs are unsupported unless they provide an authenticated session (out of scope for V1).

### 4.4 Context Window Limitations
*   **Issue:** Scraping massive pages (e.g., long Wikipedia articles) will break LLM context window limits.
*   **Solution:** Implement strict `RecursiveCharacterTextSplitter`. Target chunk sizes of ~1000 tokens with a 200-token overlap to maintain semantic continuity.

### 4.5 Non-Text Assets
*   **Issue:** The target URL ends in `.pdf`, or the crucial information is embedded in an image/video.
*   **Solution:** Standard scrapers will fail. Implement a file-type check. If the URL is a PDF, route it through a specific PDF parser (`pdf-parse`). Ignore images/videos for V1.
