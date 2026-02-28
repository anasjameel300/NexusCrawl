import { useState } from "react";
import { Search, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface ScrapeFormProps {
    url: string;
    setUrl: (url: string) => void;
    onCrawl: (e: React.FormEvent) => void;
    isCrawling: boolean;
    forceRefresh: boolean;
    setForceRefresh: (val: boolean) => void;
}

export function ScrapeForm({ url, setUrl, onCrawl, isCrawling, forceRefresh, setForceRefresh }: ScrapeFormProps) {
    return (
        <form onSubmit={onCrawl} className="relative w-full max-w-xl mx-auto mt-16 group">
            <div className="absolute -inset-1 bg-white/5 rounded-full blur-xl opacity-0 group-hover:opacity-100 transition duration-1000 pointer-events-none"></div>
            <div className="relative flex items-center bg-white/[0.02] border border-white/[0.05] rounded-full p-2 shadow-[0_8px_32px_rgba(0,0,0,0.5)] backdrop-blur-xl focus-within:border-white/20 transition-all duration-500 hover:bg-white/[0.03]">
                <Search className="w-5 h-5 text-white/30 ml-5 mr-3" />
                <Input
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="Target URL..."
                    className="flex-1 bg-transparent border-0 focus-visible:ring-0 text-white placeholder:text-white/20 text-[16px] font-light tracking-wide h-12"
                    disabled={isCrawling}
                />
                <Button
                    type="submit"
                    disabled={isCrawling || !url}
                    className="h-12 px-8 rounded-full bg-white text-black hover:bg-white/90 hover:scale-[1.02] active:scale-[0.98] transition-all ml-2 font-medium tracking-wide shadow-md flex items-center gap-2 disabled:opacity-30 disabled:hover:scale-100"
                >
                    {isCrawling ? <Loader2 className="w-4 h-4 animate-spin" /> : "Initialize"}
                </Button>
            </div>

            {/* Minimalist Force Refresh Toggle */}
            <div className="flex items-center justify-center gap-3 mt-6 text-[11px] tracking-wide uppercase font-medium">
                <button
                    type="button"
                    role="switch"
                    aria-checked={forceRefresh}
                    disabled={isCrawling}
                    onClick={() => setForceRefresh(!forceRefresh)}
                    className={`relative inline-flex h-4 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 transition-colors duration-300 ease-in-out focus:outline-none disabled:cursor-not-allowed disabled:opacity-30 hover:border-white/30 ${forceRefresh ? 'bg-indigo-500 border-indigo-500' : 'bg-white/5'
                        }`}
                >
                    <span
                        className={`pointer-events-none inline-block h-2.5 w-2.5 transform rounded-full bg-white shadow ring-0 transition duration-300 ease-in-out ${forceRefresh ? 'translate-x-1.5' : '-translate-x-1.5'
                            }`}
                    />
                </button>
                <span className={`transition-colors duration-300 ${forceRefresh ? 'text-white/80' : 'text-white/30'}`}>
                    Force Neural Re-Indexing
                </span>
            </div>
        </form>
    );
}
