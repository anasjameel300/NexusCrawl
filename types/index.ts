export interface CrawlState {
    status: "idle" | "crawling" | "done" | "error";
    pagesProcessed: number;
    chunksVectorized: number;
    currentUrl: string;
    maxPages: number;
    isPdf: boolean;
    error?: string;
}

export interface ActiveSite {
    url: string;
    title: string;
    chunks: number;
}
