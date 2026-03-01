# NexusCrawl: AI-Powered Web Scraper & RAG Q&A Dashboard

An intelligent web application built with **Next.js** that allows users to input any website URL or PDF, automatically scrape and vectorize its content, and seamlessly interact with the exact extracted data via an AI chat interface using **Retrieval-Augmented Generation (RAG)**.

## ✨ Features

- **Advanced Web Scraping Engine**
  - **Static & Dynamic Content:** Fast extraction using `cheerio` for static pages, and a headless `puppeteer` fallback for Client-Side Rendered (CSR) or Single Page Applications (SPA).
  - **Deep Crawling:** Breadth-First Search (BFS) crawler that follows same-domain links to traverse entire websites.
  - **PDF Parsing:** Native support for scraping data from `.pdf` files via `pdf-parse`.
- **RAG Pipeline & Local Vector Database**
  - Text splitting and semantic embedding utilizing **LangChain.js** and **Vercel AI SDK**.
  - Local caching layer using **SQLite** (`better-sqlite3`). Prevents redundant scraping and stores vector embeddings directly on disk.
  - In-process cosine similarity search to retrieve relevant text chunks lightning-fast.
- **Granular Progress UI**
  - Real-time updates fed to the UI during long-running scraping and chunking tasks to maintain a transparent user experience.
- **Verifiable AI Citations**
  - The AI strictly fields questions based *only* on the scraped context, and points back to the exact URL/source the answers were generated from.

## 🛠️ Technology Stack

- **Framework:** Next.js 15 (App Router), React 19
- **Styling & UI:** Tailwind CSS v4, Framer Motion, Radix UI & Lucide Icons
- **AI & LLM Integration:** Vercel AI SDK, LangChain.js (Google Gemini / OpenAI Embeddings)
- **Scraping:** Puppeteer, Cheerio, pdf-parse
- **Database:** SQLite (`better-sqlite3`)

## 🚀 Getting Started

### Prerequisites

Ensure you have Node.js installed on your machine.

1. Clone the repository:
   ```bash
   cd nexuscrawl
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   Create a `.env.local` file in the root directory and add your preferred AI provider keys:
   ```env
   # Required for embeddings and LLM response generation
   GOOGLE_GEMINI_API_KEY=your_gemini_api_key_here
   # OR
   OPENAI_API_KEY=your_openai_api_key_here
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## 📁 Project Architecture

- `/app` - Next.js App Router pages and API routes (Chat endpoints, Scrape endpoints).
- `/components/features` - Modular React components for Chat UI (`chat-window.tsx`) and Scraping UI (`scrape-progress.tsx`).
- `/lib` - Core un-opinionated backend utility functions.
  - `crawler.ts`: Puppeteer and Cheerio scraping algorithms.
  - `vector-store.ts`: Langchain text splitters, embedding generation, and SQLite interaction algorithms.
  - `db.ts`: SQLite initialization and connection layer.

## 💡 How It Works

1. **Input:** The user inputs a target URL.
2. **Scrape or Cache-Hit:** The app checks the SQLite database. If a recent version of the site exists, data is served from the cache. Else, Puppeteer/Cheerio spins up, clears superficial DOM elements, and extracts raw text.
3. **Chunk & Embed:** The text is partitioned using `RecursiveCharacterTextSplitter` and converted to semantic vectors via Gemini or OpenAI embeddings.
4. **Query & Chat:** User questions are embedded into a vector. A cosine similarity search finds the most relevant document chunks. These chunks are fed as context to the AI, which streams the final answer back to the UI.

---
Built with Next.js and Vercel AI SDK.
