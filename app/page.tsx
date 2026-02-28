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

interface CrawlState {
  status: "idle" | "crawling" | "done" | "error";
  pagesProcessed: number;
  chunksVectorized: number;
  currentUrl: string;
  maxPages: number;
  isPdf: boolean;
  error?: string;
}

interface ActiveSite {
  url: string;
  title: string;
  chunks: number;
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [activeSite, setActiveSite] = useState<ActiveSite | null>(null);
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

  const { messages, sendMessage, status } = useChat({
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
        body: JSON.stringify({ url, maxPages: 200 }),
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

              <form onSubmit={handleCrawl} className="relative w-full max-w-xl mx-auto mt-12 group">
                <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl blur opacity-25 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
                <div className="relative flex items-center bg-zinc-950 border border-white/10 rounded-2xl p-2 shadow-2xl backdrop-blur-xl">
                  <Search className="w-5 h-5 text-white/40 ml-3 mr-2" />
                  <Input
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://cutm.ac.in/"
                    className="flex-1 bg-transparent border-0 focus-visible:ring-0 text-white placeholder:text-white/30 text-lg h-12"
                    disabled={crawl.status === "crawling"}
                  />
                  <Button
                    type="submit"
                    disabled={crawl.status === "crawling" || !url}
                    className="h-12 px-6 rounded-xl bg-white text-black hover:bg-white/90 transition-all ml-2 font-medium"
                  >
                    {crawl.status === "crawling" ? <Loader2 className="w-5 h-5 animate-spin" /> : "Crawl"}
                  </Button>
                </div>
              </form>

              {/* Live Crawl Progress */}
              <AnimatePresence>
                {crawl.status === "crawling" && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mt-6 w-full max-w-xl mx-auto space-y-4"
                  >
                    <div className="flex justify-between text-xs text-white/50 font-mono">
                      <span className="flex items-center gap-1.5">
                        {crawl.isPdf
                          ? <FileText className="w-3 h-3 text-orange-400" />
                          : <Globe className="w-3 h-3 text-blue-400" />
                        }
                        {shortUrl(crawl.currentUrl)}
                      </span>
                      <span>{crawl.pagesProcessed} / {crawl.maxPages} pages</span>
                    </div>
                    <Progress value={progressPct} className="h-1.5 bg-white/10" />
                    <div className="flex justify-between text-xs text-white/30">
                      <span>{crawl.chunksVectorized.toLocaleString()} chunks vectorized</span>
                      <span className="flex gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce inline-block" style={{ animationDelay: '0ms' }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-bounce inline-block" style={{ animationDelay: '150ms' }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-bounce inline-block" style={{ animationDelay: '300ms' }} />
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="chat"
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="flex-1 w-full flex flex-col h-screen max-w-5xl mx-auto p-4 md:p-6 gap-6"
          >
            <header className="flex items-center justify-between px-8 py-5 rounded-3xl border border-white/[0.03] bg-[#0A0A0A]/60 backdrop-blur-3xl shadow-[0_8px_32px_0_rgba(0,0,0,0.6)] shrink-0 z-10 transition-all duration-500">
              <div className="flex items-center gap-5">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-white/10 to-white/5 flex items-center justify-center border border-white/10 shadow-inner">
                  <Bot className="w-5 h-5 text-white/80" />
                </div>
                <div>
                  <h2 className="font-semibold text-xl tracking-tight text-white/90">Nexus Engine</h2>
                  <p className="text-xs text-white/40 flex items-center gap-2 mt-0.5 tracking-wider uppercase font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span> {activeSite.title}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Badge variant="secondary" className="bg-white/5 text-white/70 hover:bg-white/10 border border-white/5 font-mono text-[10px] tracking-widest px-3 py-1.5 pointer-events-none transition-colors">
                  {activeSite.chunks.toLocaleString()} CHUNKS
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveSite(null)}
                  className="text-white/40 hover:text-white hover:bg-white/5 gap-2 rounded-full px-4 h-9 transition-all"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reset
                </Button>
              </div>
            </header>

            <Card className="flex-1 flex flex-col overflow-hidden border border-white/[0.04] bg-[#0A0A0A]/40 backdrop-blur-2xl shadow-2xl rounded-3xl relative">
              <ScrollArea className="flex-1 p-6">
                <div className="max-w-3xl mx-auto space-y-8 pb-10">
                  {messages.length === 0 ? (
                    <div className="h-[40vh] flex flex-col items-center justify-center text-center opacity-50">
                      <Bot className="w-12 h-12 mb-4 text-white/30" />
                      <h3 className="text-xl font-medium mb-2">Knowledge Assimilated</h3>
                      <p className="text-sm max-w-sm">
                        Ask any question. My responses are grounded in {activeSite.chunks.toLocaleString()} vectorized chunks from <span className="font-mono text-blue-400">{activeSite.url}</span>.
                      </p>
                    </div>
                  ) : (
                    messages.map((m: any) => {
                      // v3 UIMessage: text lives in parts[], not m.content
                      const text = Array.isArray(m.parts)
                        ? m.parts.filter((p: any) => p.type === 'text').map((p: any) => p.text).join('')
                        : (m.content ?? '');

                      if (!text) return null;

                      return (
                        <motion.div
                          key={m.id}
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                          className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} w-full group`}
                        >
                          <div className={`flex items-end gap-3 max-w-[85%] ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                            <div className={`w-8 h-8 rounded-full flex shrink-0 items-center justify-center shadow-inner ${m.role === 'user' ? 'bg-white/10 text-white' : 'bg-gradient-to-br from-blue-500/20 to-purple-500/20 border border-white/10 text-blue-400 backdrop-blur-md'}`}>
                              {m.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                            </div>
                            <div
                              className={`${m.role === 'user'
                                ? 'bg-white text-black shadow-[0_4px_24px_0_rgba(255,255,255,0.1)] rounded-3xl rounded-br-sm px-6 py-4'
                                : 'bg-white/[0.02] border border-white/[0.05] shadow-[0_4px_24px_0_rgba(0,0,0,0.2)] backdrop-blur-xl rounded-3xl rounded-bl-sm px-8 py-6 text-white/90 prose prose-invert prose-p:leading-relaxed prose-pre:bg-black/40 prose-pre:border prose-pre:border-white/10 prose-a:text-blue-400/80 hover:prose-a:text-blue-400 transition-colors max-w-none'
                                }`}
                            >
                              {m.role === 'user' ? (
                                <p className="leading-relaxed text-[15px] font-medium tracking-wide">{text}</p>
                              ) : (
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                  {text}
                                </ReactMarkdown>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                  {isLoading && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                      <div className="flex items-end gap-3">
                        <div className="w-8 h-8 rounded-full flex shrink-0 items-center justify-center bg-gradient-to-br from-blue-500/20 to-purple-500/20 border border-white/10 text-blue-400 backdrop-blur-md shadow-inner">
                          <Bot className="w-4 h-4" />
                        </div>
                        <div className="bg-white/[0.02] border border-white/[0.05] rounded-3xl rounded-bl-sm px-6 py-5 flex items-center gap-2.5 backdrop-blur-xl shadow-[0_4px_24px_0_rgba(0,0,0,0.2)]">
                          <span className="w-1.5 h-1.5 rounded-full bg-white/30 animate-pulse" />
                          <span className="w-1.5 h-1.5 rounded-full bg-white/30 animate-pulse delay-150" />
                          <span className="w-1.5 h-1.5 rounded-full bg-white/30 animate-pulse delay-300" />
                        </div>
                      </div>
                    </motion.div>
                  )}
                  <div ref={messagesEndRef} className="h-4" />
                </div>
              </ScrollArea>

              <div className="p-4 md:p-6 bg-transparent shrink-0">
                <form onSubmit={handleChatSubmit} className="max-w-4xl mx-auto relative flex items-center group/form">
                  <div className="absolute -inset-1 bg-gradient-to-r from-white/5 to-white/10 rounded-3xl blur-md opacity-0 group-focus-within/form:opacity-100 transition duration-700 pointer-events-none"></div>
                  <Input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleChatSubmit(e as any); } }}
                    placeholder="Ask a question about the site..."
                    className="w-full relative bg-[#0A0A0A]/80 border-white/[0.08] hover:border-white/15 focus-visible:border-white/20 text-white placeholder:text-white/20 h-16 pl-6 pr-16 rounded-2xl focus-visible:ring-4 focus-visible:ring-white/5 text-base font-light tracking-wide shadow-inner transition-all duration-300"
                    disabled={isLoading}
                  />
                  <Button
                    type="submit"
                    size="icon"
                    disabled={isLoading || !chatInput.trim()}
                    className="absolute right-2 h-12 w-12 rounded-xl bg-white text-black hover:bg-white/90 hover:scale-[1.03] active:scale-[0.97] disabled:opacity-30 disabled:hover:scale-100 transition-all duration-300 shadow-md"
                  >
                    <ArrowRight className="w-5 h-5 text-black/80" />
                  </Button>
                </form>
                <div className="text-center mt-4 text-[11px] uppercase tracking-[0.2em] text-white/20 font-medium pb-2">
                  Gemma 3 27B · Grounded Protocol Active
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
