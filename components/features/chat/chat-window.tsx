import { useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Bot, User, RefreshCw } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ActiveSite } from "@/types";

interface ChatWindowProps {
    messages: any[];
    isLoading: boolean;
    activeSite: ActiveSite;
    setActiveSite: (site: ActiveSite | null) => void;
    children?: React.ReactNode; // For appending the ChatInput
}

export function ChatWindow({ messages, isLoading, activeSite, setActiveSite, children }: ChatWindowProps) {
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    return (
        <div className="flex-1 w-full flex flex-col h-screen max-w-5xl mx-auto p-4 md:p-6 gap-6">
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

                {children}

            </Card>
        </div>
    );
}
