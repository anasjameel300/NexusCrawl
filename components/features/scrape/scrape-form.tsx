import { useState } from "react";
import { Search, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface ScrapeFormProps {
    url: string;
    setUrl: (url: string) => void;
    onCrawl: (e: React.FormEvent) => void;
    isCrawling: boolean;
}

export function ScrapeForm({ url, setUrl, onCrawl, isCrawling }: ScrapeFormProps) {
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
        </form>
    );
}
