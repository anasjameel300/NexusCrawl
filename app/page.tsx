"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useChat } from "@ai-sdk/react";
import { Loader2, Search, ArrowRight, Bot, Target } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

export default function Home() {
  const [url, setUrl] = useState("");
  const [isScraping, setIsScraping] = useState(false);
  const [scrapeStep, setScrapeStep] = useState("");
  const [activeSite, setActiveSite] = useState<{ url: string; title: string; chunks: number } | null>(null);

  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
    api: "/api/chat",
    body: {
      activeUrls: activeSite ? [activeSite.url] : [],
    },
  });

  const handleScrape = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url || !url.startsWith("http")) return alert("Please enter a valid URL (http/https)");

    setIsScraping(true);
    setScrapeStep("Initializing crawler & bypassing protections...");

    try {
      setTimeout(() => setScrapeStep("Extracting raw DOM & purifying content..."), 1500);
      setTimeout(() => setScrapeStep("Chunking text & generating vector embeddings..."), 3000);

      const res = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, useDynamicScraping: false }),
      });

      const data = await res.json();

      if (!res.ok && data.requiresDynamic) {
        setScrapeStep("Site is SPA. Relaunching dynamic headless browser...");
        const resDynamic = await fetch("/api/scrape", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url, useDynamicScraping: true }),
        });
        const dataDynamic = await resDynamic.json();
        if (!resDynamic.ok) throw new Error(dataDynamic.error || "Dynamic scraping failed.");

        setActiveSite({ url, title: dataDynamic.title, chunks: dataDynamic.chunksVectorized || 0 });
      } else if (!res.ok) {
        throw new Error(data.error || "Scraping failed.");
      } else {
        setActiveSite({ url, title: data.title, chunks: data.chunksVectorized || 0 });
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsScraping(false);
      setScrapeStep("");
    }
  };

  return (
    <main className="min-h-screen bg-black text-white selection:bg-white/30 font-sans overflow-hidden flex flex-col items-center">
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
                Local SQLite Vector Engine
              </motion.div>
              <h1 className="text-5xl md:text-7xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-white to-white/40">
                Nexus
              </h1>
              <p className="text-lg md:text-xl text-white/50 max-w-xl mx-auto font-light leading-relaxed">
                Feed me any website. I will consume the data, vectorize the context, and answer your questions instantly.
              </p>

              <form onSubmit={handleScrape} className="relative w-full max-w-xl mx-auto mt-12 group">
                <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl blur opacity-25 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
                <div className="relative flex items-center bg-zinc-950 border border-white/10 rounded-2xl p-2 shadow-2xl backdrop-blur-xl">
                  <Search className="w-5 h-5 text-white/40 ml-3 mr-2" />
                  <Input
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="flex-1 bg-transparent border-0 focus-visible:ring-0 text-white placeholder:text-white/30 text-lg h-12"
                    disabled={isScraping}
                  />
                  <Button
                    type="submit"
                    disabled={isScraping || !url}
                    className="h-12 px-6 rounded-xl bg-white text-black hover:bg-white/90 transition-all ml-2 font-medium"
                  >
                    {isScraping ? <Loader2 className="w-5 h-5 animate-spin" /> : "Absorb"}
                  </Button>
                </div>
              </form>

              {isScraping && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-8 text-sm text-white/40 flex flex-col items-center gap-3"
                >
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                  <p className="font-mono tracking-tight">{scrapeStep}</p>
                </motion.div>
              )}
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
            <header className="flex items-center justify-between px-6 py-4 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl shadow-2xl shrink-0">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="font-semibold text-lg leading-tight">Nexus Engine Active</h2>
                  <p className="text-xs text-white/50 flex items-center gap-2">
                    <span className="text-green-400">●</span> {activeSite.title}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="secondary" className="bg-white/10 text-white hover:bg-white/20 border-0 pointer-events-none">
                  {activeSite.chunks} Vector Chunks Loaded
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveSite(null)}
                  className="text-white/50 hover:text-white"
                >
                  Change Source
                </Button>
              </div>
            </header>

            <Card className="flex-1 flex flex-col overflow-hidden border-white/10 bg-zinc-950/50 backdrop-blur-2xl shadow-2xl">
              <ScrollArea className="flex-1 p-6">
                <div className="max-w-3xl mx-auto space-y-8 pb-10">
                  {messages.length === 0 ? (
                    <div className="h-[40vh] flex flex-col items-center justify-center text-center opacity-50">
                      <Bot className="w-12 h-12 mb-4 text-white/30" />
                      <h3 className="text-xl font-medium mb-2">Knowledge Assimilated</h3>
                      <p className="text-sm max-w-sm">Ask any question. My responses are strictly bound to the vectorized data from the provided URL.</p>
                    </div>
                  ) : (
                    messages.map((m: any) => (
                      <motion.div
                        key={m.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} w-full`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-5 py-4 ${m.role === 'user'
                            ? 'bg-white text-black rounded-br-sm'
                            : 'bg-white/5 border border-white/10 text-white/90 rounded-bl-sm prose prose-invert prose-p:leading-relaxed prose-pre:bg-black/50 prose-pre:border prose-pre:border-white/10 prose-a:text-blue-400'
                            }`}
                        >
                          {m.role === 'user' ? (
                            m.content
                          ) : (
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {m.content}
                            </ReactMarkdown>
                          )}
                        </div>
                      </motion.div>
                    ))
                  )}
                  {isLoading && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                      <div className="bg-white/5 border border-white/10 rounded-2xl rounded-bl-sm px-5 py-4 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-white/40 animate-pulse" />
                        <span className="w-2 h-2 rounded-full bg-white/40 animate-pulse delay-75" />
                        <span className="w-2 h-2 rounded-full bg-white/40 animate-pulse delay-150" />
                      </div>
                    </motion.div>
                  )}
                </div>
              </ScrollArea>

              <div className="p-4 bg-zinc-950/80 border-t border-white/10 shrink-0">
                <form onSubmit={handleSubmit} className="max-w-3xl mx-auto relative flex items-center">
                  <Input
                    value={input}
                    onChange={handleInputChange}
                    placeholder="Ask a factual question based on the site..."
                    className="w-full bg-black border-white/20 text-white placeholder:text-white/30 h-14 pl-5 pr-14 rounded-xl focus-visible:ring-1 focus-visible:ring-white/30 text-base"
                    disabled={isLoading}
                  />
                  <Button
                    type="submit"
                    size="icon"
                    disabled={isLoading || !input.trim()}
                    className="absolute right-2 h-10 w-10 rounded-lg bg-white text-black hover:bg-white/80 transition-colors"
                  >
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                </form>
                <div className="text-center mt-3 text-xs text-white/30 font-light">
                  Nexus may hallucinate if RAG context fails. Verify citations.
                </div>
              </div>
            </Card>
          </motion.div>
        )
        }
      </AnimatePresence >
    </main >
  );
}
