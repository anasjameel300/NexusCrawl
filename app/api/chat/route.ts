import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { streamText } from 'ai';
import { NextRequest, NextResponse } from 'next/server';
import { queryVectorStore } from '@/lib/vector-store';

export const maxDuration = 60; // Allow function to run up to 60 seconds (for generous completion times)

function getAILibrary() {
    if (process.env.GOOGLE_GEMINI_API_KEY) {
        const google = createGoogleGenerativeAI({
            apiKey: process.env.GOOGLE_GEMINI_API_KEY
        });
        // Gemini 1.5 Flash is incredibly fast and highly capable for RAG 
        return google('gemini-1.5-flash');
    }

    if (process.env.OPENAI_API_KEY) {
        const openai = createOpenAI({
            apiKey: process.env.OPENAI_API_KEY
        });
        return openai('gpt-4o-mini');
    }

    throw new Error('No AI Provider Key set in .env.local');
}

export async function POST(req: NextRequest) {
    try {
        const { messages, activeUrls = [] } = await req.json();

        // Get the latest query from the user
        const latestMessage = messages[messages.length - 1];

        if (!latestMessage || latestMessage.role !== 'user') {
            return NextResponse.json({ error: 'Latest message must be from user.' }, { status: 400 });
        }

        const userQuery = latestMessage.content;

        // 1. Semantic Similarity Search (RAG)
        // Find the top 6 most relevant text chunks across ALL scraped websites, prioritising the activeUrls if provided.
        const relevantChunks = await queryVectorStore(userQuery, 6);

        // Filter chunks if activeUrls is provided to ensure we don't hallucinate data from completely unrelated scraped sites
        const filteredChunks = activeUrls.length > 0
            ? relevantChunks.filter(chunk => activeUrls.includes(chunk.url))
            : relevantChunks;

        // 2. Build strict RAG Context String
        let contextString = "NO RELEVANT CONTEXT FOUND. Tell the user you cannot answer without scraping relevant data.";
        if (filteredChunks.length > 0) {
            contextString = filteredChunks.map((chunk, idx) => `
                SOURCE [${idx + 1}]: ${chunk.url}
                CONTENT: """${chunk.content}"""
            `).join('\n\n');
        }

        // 3. Optimized Prompt restricting hallucination
        const systemPrompt = `
You are Project Tamanna, an expert AI assistant designed to strictly answer questions based *only* on the provided scraped website context.

<CRITICAL_RULES>
1. You MUST ONLY use information from the provided <CONTEXT> blocks below to answer the user's question.
2. If the answer is NOT in the <CONTEXT>, you must clearly say: "I'm sorry, I couldn't find information about that in the provided website(s)." DO NOT hallucinate.
3. Every factual claim MUST be followed by a citation utilizing the source number. For example: "The company was founded in 2021 [1]."
</CRITICAL_RULES>

<CONTEXT>
${contextString}
</CONTEXT>
        `.trim();

        // 4. Initialize AI SDK Model
        const model = getAILibrary();

        // 5. Stream the response directly to the client
        const result = streamText({
            model: model,
            system: systemPrompt,
            messages: messages, // Maintain chat history
        });

        return result.toDataStreamResponse();

    } catch (error: any) {
        console.error('API /chat fatal error:', error);
        return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
    }
}
