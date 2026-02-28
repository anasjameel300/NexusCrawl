"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Loader2, Search, ArrowRight, Bot, Target, Globe, FileText, RefreshCw, User } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrapeForm } from "@/components/features/scrape/scrape-form";
import { ScrapeProgress } from "@/components/features/scrape/scrape-progress";
import { ChatWindow } from "@/components/features/chat/chat-window";
import { ChatInput } from "@/components/features/chat/chat-input";
import { CrawlState, ActiveSite } from "@/types";

export default function Home() {
  const [url, setUrl] = useState("");
  const [activeSite, setActiveSite] = useState<ActiveSite | null>(null);
  const [forceRefresh, setForceRefresh] = useState(false);

  const [crawl, setCrawl] = useState<CrawlState>({
    status: "idle",
    pagesProcessed: 0,
    chunksVectorized: 0,
    currentUrl: "",
    maxPages: 200,
    isPdf: false,
  });

  const abortRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [chatInput, setChatInput] = useState("");

  const { messages, setMessages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });

  const isLoading = status === "streaming" || status === "submitted";

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || isLoading) return;
    setChatInput("");
    await sendMessage(
      { text },
      { body: { activeUrls: activeSite ? [activeSite.url] : [] } },
    );
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleCrawl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url || !url.startsWith("http")) return alert("Please enter a valid URL (http/https)");

    abortRef.current = new AbortController();
    setCrawl({ status: "crawling", pagesProcessed: 0, chunksVectorized: 0, currentUrl: url, maxPages: 200, isPdf: false });

    try {
      const res = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, maxPages: 200, forceRefresh }),
        signal: abortRef.current.signal,
      });

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(err.error || "Scrape request failed");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const event = JSON.parse(line.slice(6));

            if (event.type === "progress") {
              setCrawl(prev => ({
                ...prev,
                status: "crawling",
                pagesProcessed: event.crawled ?? prev.pagesProcessed,
                chunksVectorized: event.chunksVectorized ?? prev.chunksVectorized,
                currentUrl: event.current ?? prev.currentUrl,
                maxPages: event.maxPages ?? prev.maxPages,
                isPdf: event.isPdf ?? false,
              }));
            } else if (event.type === "done" || event.type === "cached") {
              setCrawl(prev => ({
                ...prev,
                status: "done",
                chunksVectorized: event.chunksVectorized,
                pagesProcessed: event.pagesProcessed ?? prev.pagesProcessed,
              }));
              setActiveSite({ url, title: event.title, chunks: event.chunksVectorized });
              setMessages([]); // CRITICAL: Clear previous chat messages when a new site is ready
            } else if (event.type === "error") {
              throw new Error(event.message);
            }
          } catch (parseErr) {
            // Skip malformed SSE lines
          }
        }
      }
    } catch (err: any) {
      if (err.name !== "AbortError") {
        setCrawl(prev => ({ ...prev, status: "error", error: err.message }));
        alert("Crawl failed: " + err.message);
      }
    }
  };

  const progressPct = crawl.maxPages > 0
    ? Math.min((crawl.pagesProcessed / crawl.maxPages) * 100, 99)
    : 0;

  const shortUrl = (u: string) => {
    try { return new URL(u).pathname.slice(0, 60) || "/"; } catch { return u.slice(0, 60); }
  };

  return (
    <main className="min-h-screen bg-black text-white selection:bg-white/30 font-sans overflow-hidden flex flex-col items-center">
      {/* Background glows */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40vw] h-[40vw] rounded-full bg-blue-600/20 blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-purple-600/10 blur-[150px]" />
      </div>

      <AnimatePresence mode="wait">
        {!activeSite ? (
          <motion.div
            key="entry"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, filter: "blur(10px)" }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="flex-1 w-full flex flex-col items-center justify-center p-6 max-w-3xl mx-auto"
          >
            <div className="space-y-6 w-full text-center">
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.8 }}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/10 bg-white/5 text-xs text-white/70 backdrop-blur-md mb-4"
              >
                <Target className="w-3 h-3 text-purple-400" />
                Full-Site RAG · PDF Support · Gemma 3 27B
              </motion.div>
              <h1 className="text-5xl md:text-7xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-white to-white/40">
                Nexus
              </h1>
              <p className="text-lg md:text-xl text-white/50 max-w-xl mx-auto font-light leading-relaxed">
                Feed me any website. I will crawl every page, parse every PDF, and answer your questions from the entire knowledge base.
              </p>

              <ScrapeForm
                url={url}
                setUrl={setUrl}
                onCrawl={handleCrawl}
                isCrawling={crawl.status === 'crawling'}
                forceRefresh={forceRefresh}
                setForceRefresh={setForceRefresh}
              />

              <ScrapeProgress crawl={crawl} />
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="chat"
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="flex-1 w-full"
          >
            <ChatWindow
              messages={messages}
              isLoading={isLoading}
              activeSite={activeSite}
              setActiveSite={(site) => {
                setActiveSite(site);
                if (!site) setMessages([]); // Clear chat history on explicit reset
              }}
            >
              <ChatInput
                chatInput={chatInput}
                setChatInput={setChatInput}
                handleChatSubmit={handleChatSubmit}
                isLoading={isLoading}
              />
            </ChatWindow>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
