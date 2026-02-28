import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { streamText, convertToModelMessages } from 'ai';
import { NextRequest, NextResponse } from 'next/server';
import { queryVectorStore } from '@/lib/vector-store';

export const maxDuration = 60;

function getModel() {
    if (process.env.GOOGLE_GEMINI_API_KEY) {
        const google = createGoogleGenerativeAI({
            apiKey: process.env.GOOGLE_GEMINI_API_KEY
        });
        return google('gemma-3-27b-it');
    }

    if (process.env.OPENAI_API_KEY) {
        const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY });
        return openai('gpt-4o-mini');
    }

    throw new Error('No AI Provider Key set in .env.local');
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();

        // v3 SDK sends { messages: UIMessage[], ... }
        // Additional body fields (like activeUrls) come through as extra props
        const { messages = [], activeUrls = [] } = body;

        if (!messages.length) {
            return NextResponse.json({ error: 'No messages provided.' }, { status: 400 });
        }

        // Extract the latest user message text for RAG query
        const lastMsg = messages[messages.length - 1];
        let userQuery = '';
        if (typeof lastMsg.content === 'string') {
            userQuery = lastMsg.content;
        } else if (Array.isArray(lastMsg.parts)) {
            userQuery = lastMsg.parts
                .filter((p: any) => p.type === 'text')
                .map((p: any) => p.text)
                .join(' ');
        }

        if (!userQuery) {
            return NextResponse.json({ error: 'Could not extract user query.' }, { status: 400 });
        }

        // 1. RAG: semantic similarity search
        const relevantChunks = await queryVectorStore(userQuery, 10);
        const filteredChunks = activeUrls.length > 0
            ? relevantChunks.filter((c: any) => activeUrls.includes(c.source_url) || activeUrls.includes(c.url))
            : relevantChunks;

        // 2. Build context string
        let contextString = "NO RELEVANT CONTEXT FOUND. Tell the user you cannot answer without scraping relevant data.";
        if (filteredChunks.length > 0) {
            contextString = filteredChunks.map((chunk: any, idx: number) => `
SOURCE [${idx + 1}]: ${chunk.url}
CONTENT: """${chunk.content}"""
            `).join('\n\n');
        }

        // 3. System prompt
        const systemPrompt = `
You are Nexus, an expert AI assistant designed to strictly answer questions based *only* on the provided scraped website context.

<CRITICAL_RULES>
1. You MUST ONLY use information from the provided <CONTEXT> blocks below to answer the user's question.
2. If the answer is NOT in the <CONTEXT>, clearly say: "I'm sorry, I couldn't find information about that in the provided website(s)." DO NOT hallucinate.
3. Every factual claim MUST be followed by a citation using the source number, e.g. "The university was founded in 2004 [1]."
</CRITICAL_RULES>

<CONTEXT>
${contextString}
</CONTEXT>
        `.trim();

        // 4. Convert UIMessages to ModelMessages (required for v3 SDK)
        const modelMessages = await convertToModelMessages(messages);

        // 5. Stream response
        const result = streamText({
            model: getModel(),
            system: systemPrompt,
            messages: modelMessages,
        });

        return (result as any).toDataStreamResponse ? (result as any).toDataStreamResponse() : (result as any).toUIMessageStreamResponse();

    } catch (error: any) {
        console.error('API /chat fatal error:', error);
        return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
    }
}
