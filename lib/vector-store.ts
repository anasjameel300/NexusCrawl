import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { OpenAIEmbeddings } from "@langchain/openai";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Document } from "@langchain/core/documents";
import { db } from "./db";
import crypto from "crypto";

export function getEmbeddings() {
    if (process.env.GOOGLE_GEMINI_API_KEY) {
        return new GoogleGenerativeAIEmbeddings({
            model: "gemini-embedding-001",
        });
    } else if (process.env.OPENAI_API_KEY) {
        return new OpenAIEmbeddings({
            model: "text-embedding-3-small"
        });
    }

    throw new Error("Missing Embedding API Key (Please set GOOGLE_GEMINI_API_KEY or OPENAI_API_KEY in .env.local).");
}

function cosineSimilarity(vecA: number[], vecB: number[]): number {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Process raw text from a website, chunk it, and store in SQLite Native Vector Cache
 */
export async function vectorizeAndStore(url: string, title: string, content: string, sourceUrl?: string) {
    const embeddings = getEmbeddings();

    // Define how we split the heavy text into manageable chunks with overlap for context continuity
    const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize: 1000,
        chunkOverlap: 200,
    });

    const rawDoc = new Document({
        pageContent: content,
        metadata: { url, title },
    });

    // Split the document into an array of smaller chunk Documents
    const docs = await textSplitter.splitDocuments([rawDoc]);
    const contents = docs.map(d => d.pageContent);

    // Generate embeddings for all chunks in a single batch
    const embeddedVectors = await embeddings.embedDocuments(contents);

    const insertStmt = db.prepare(`
     INSERT INTO url_chunks (id, url, source_url, content, embedding) 
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET 
        content=excluded.content, 
        embedding=excluded.embedding
  `);

    const transaction = db.transaction(() => {
        docs.forEach((doc, idx) => {
            const chunkId = crypto.createHash('sha256').update(url + idx).digest('hex');
            insertStmt.run(chunkId, url, sourceUrl ?? url, doc.pageContent, JSON.stringify(embeddedVectors[idx]));
        });
    });

    transaction();
    return docs.length; // Returns number of vectorized chunks
}

/**
 * Perform a pure JS similarity search on the SQLite DB based on user query
 */
export async function queryVectorStore(query: string, limit: number = 4) {
    const embeddings = getEmbeddings();
    const queryVector = await embeddings.embedQuery(query);

    const allChunks = db.prepare('SELECT url, source_url, content, embedding FROM url_chunks').all() as Array<{
        url: string;
        source_url: string;
        content: string;
        embedding: string;
    }>;

    const scoredDocs = allChunks.map(chunk => {
        const dbVector = JSON.parse(chunk.embedding) as number[];
        const score = cosineSimilarity(queryVector, dbVector);
        return {
            url: chunk.url,
            source_url: chunk.source_url,
            content: chunk.content,
            score: score
        };
    });

    // Sort by highest similarity first and take top K
    scoredDocs.sort((a, b) => b.score - a.score);
    return scoredDocs.slice(0, limit);
}
