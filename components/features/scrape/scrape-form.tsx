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
        <form onSubmit={onCrawl} className="relative w-full max-w-xl mx-auto mt-12 group">
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl blur opacity-25 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
            <div className="relative flex items-center bg-zinc-950 border border-white/10 rounded-2xl p-2 shadow-2xl backdrop-blur-xl">
                <Search className="w-5 h-5 text-white/40 ml-3 mr-2" />
                <Input
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://cutm.ac.in/"
                    className="flex-1 bg-transparent border-0 focus-visible:ring-0 text-white placeholder:text-white/30 text-lg h-12"
                    disabled={isCrawling}
                />
                <Button
                    type="submit"
                    disabled={isCrawling || !url}
                    className="h-12 px-6 rounded-xl bg-white text-black hover:bg-white/90 transition-all ml-2 font-medium"
                >
                    {isCrawling ? <Loader2 className="w-5 h-5 animate-spin" /> : "Crawl"}
                </Button>
            </div>

            {/* Minimalist Force Refresh Toggle */}
            <div className="flex items-center justify-center gap-3 mt-4 text-sm">
                <button
                    type="button"
                    role="switch"
                    aria-checked={forceRefresh}
                    disabled={isCrawling}
                    onClick={() => setForceRefresh(!forceRefresh)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-white/20 focus:ring-offset-2 focus:ring-offset-black disabled:cursor-not-allowed disabled:opacity-50 ${forceRefresh ? 'bg-blue-500' : 'bg-white/10'
                        }`}
                >
                    <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${forceRefresh ? 'translate-x-2' : '-translate-x-2'
                            }`}
                    />
                </button>
                <span className={`transition-colors duration-200 ${forceRefresh ? 'text-white/90' : 'text-white/40'}`}>
                    Force Hard Refresh & Re-crawl
                </span>
            </div>
        </form>
    );
}
