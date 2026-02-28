import { motion, AnimatePresence } from "framer-motion";
import { FileText, Globe } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { CrawlState } from "@/types";

interface ScrapeProgressProps {
    crawl: CrawlState;
}

export function ScrapeProgress({ crawl }: ScrapeProgressProps) {
    const progressPct = crawl.maxPages > 0
        ? Math.min((crawl.pagesProcessed / crawl.maxPages) * 100, 99)
        : 0;

    const shortUrl = (u: string) => {
        try { return new URL(u).pathname.slice(0, 60) || "/"; } catch { return u.slice(0, 60); }
    };

    return (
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
    );
}
