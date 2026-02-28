import { useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Bot, User, RefreshCw } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ActiveSite } from "@/types";

interface ChatWindowProps {
    messages: any[];
    isLoading: boolean;
    activeSite: ActiveSite;
    setActiveSite: (site: ActiveSite | null) => void;
    error?: Error | null;
    children?: React.ReactNode; // For appending the ChatInput
}

export function ChatWindow({ messages, isLoading, activeSite, setActiveSite, error, children }: ChatWindowProps) {
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    return (
        <div className="flex-1 w-full flex flex-col h-screen max-w-4xl mx-auto p-4 md:p-8 md:pt-12 gap-6 font-sans">
            <header className="flex items-center justify-between pb-6 border-b border-white/[0.04] shrink-0 z-10 transition-all duration-500">
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-[0_0_20px_rgba(255,255,255,0.2)]">
                        <Bot className="w-5 h-5 text-black" />
                    </div>
                    <div>
                        <h2 className="font-medium text-lg tracking-tight text-white leading-tight">Omniscient</h2>
                        <p className="text-[10px] text-white/40 flex items-center gap-2 mt-1 tracking-[0.2em] uppercase">
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-[pulse_3s_ease-in-out_infinite]"></span> {activeSite.title}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-6">
                    <div className="text-[10px] tracking-widest text-white/30 uppercase hidden md:block">
                        {activeSite.chunks.toLocaleString()} Nodes Indexed
                    </div>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setActiveSite(null)}
                        className="text-white/40 hover:text-white hover:bg-transparent tracking-widest uppercase text-[10px] gap-2 px-0 transition-colors"
                    >
                        <RefreshCw className="w-3 h-3" />
                        Disconnect
                    </Button>
                </div>
            </header>

            <div className="flex-1 flex flex-col overflow-hidden relative">
                <ScrollArea className="flex-1 pr-4">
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
                                const text = Array.isArray(m.parts)
                                    ? m.parts.filter((p: any) => p.type === 'text').map((p: any) => p.text).join('')
                                    : (m.content ?? '');

                                if (!text) return null;

                                return (
                                    <motion.div
                                        key={m.id}
                                        initial={{ opacity: 0, y: 15 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                                        className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} w-full group mb-8`}
                                    >
                                        <div className={`flex gap-4 max-w-[90%] ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                                            <div className="w-2 h-2 shrink-0 mt-2.5 rounded-full bg-white/20" />
                                            <div
                                                className={`text-[16px] leading-[1.8] font-light tracking-wide ${m.role === 'user'
                                                    ? 'text-white/70 text-right'
                                                    : 'text-white/90 prose prose-invert prose-p:leading-[1.8] prose-p:mb-6 prose-pre:bg-white/[0.02] prose-pre:border-none prose-pre:rounded-xl prose-a:text-indigo-400/80 hover:prose-a:text-indigo-400 transition-colors max-w-none'
                                                    }`}
                                            >
                                                {m.role === 'user' ? (
                                                    <p>{text}</p>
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
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start mb-8">
                                <div className="flex gap-4">
                                    <div className="w-2 h-2 shrink-0 mt-2.5 rounded-full bg-indigo-500/50 animate-pulse" />
                                    <div className="flex items-center gap-1.5 h-7">
                                        <span className="w-1 h-1 rounded-full bg-white/30 animate-pulse" />
                                        <span className="w-1 h-1 rounded-full bg-white/30 animate-pulse delay-150" />
                                        <span className="w-1 h-1 rounded-full bg-white/30 animate-pulse delay-300" />
                                    </div>
                                </div>
                            </motion.div>
                        )}
                        {error && (
                            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex justify-start mb-8">
                                <div className="flex gap-4 max-w-[90%]">
                                    <div className="w-2 h-2 shrink-0 mt-2.5 rounded-full bg-red-500/50 animate-pulse" />
                                    <div className="text-[14px] leading-[1.6] font-light tracking-wide text-red-400/90 bg-red-950/20 border border-red-500/10 px-6 py-4 rounded-2xl backdrop-blur-xl">
                                        <p className="font-medium text-red-400 mb-1 tracking-widest uppercase text-[10px]">System Override</p>
                                        <p className="text-red-400/70">{error.message || "Connection terminated due to an unexpected neural divergence."}</p>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                        <div ref={messagesEndRef} className="h-4" />
                    </div>
                </ScrollArea>

                {children}

            </div>
        </div>
    );
}
