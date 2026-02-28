import { ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface ChatInputProps {
    chatInput: string;
    setChatInput: (val: string) => void;
    handleChatSubmit: (e: React.FormEvent) => void;
    isLoading: boolean;
}

export function ChatInput({ chatInput, setChatInput, handleChatSubmit, isLoading }: ChatInputProps) {
    return (
        <div className="p-4 md:p-8 bg-gradient-to-t from-black via-black/90 to-transparent shrink-0 relative z-20">
            <form onSubmit={handleChatSubmit} className="max-w-4xl mx-auto relative flex items-center group/form">
                <div className="absolute -inset-1 bg-gradient-to-r from-white/5 to-white/10 rounded-3xl blur-md opacity-0 group-focus-within/form:opacity-100 transition duration-700 pointer-events-none"></div>
                <Input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleChatSubmit(e as any); } }}
                    placeholder="Ask a question about the indexed domain..."
                    className="w-full relative bg-white/[0.02] border border-white/[0.05] focus-visible:border-white/20 text-white placeholder:text-white/20 h-14 pl-6 pr-16 rounded-full focus-visible:ring-1 focus-visible:ring-white/10 text-[15px] font-light tracking-wide shadow-[0_10px_40px_rgba(0,0,0,0.5)] transition-all duration-300"
                    disabled={isLoading}
                />
                <Button
                    type="submit"
                    size="icon"
                    disabled={isLoading || !chatInput.trim()}
                    className="absolute right-1.5 h-11 w-11 rounded-full bg-white text-black hover:bg-white/90 hover:scale-[1.03] active:scale-[0.97] disabled:opacity-30 disabled:hover:scale-100 transition-all duration-300 shadow-md flex items-center justify-center p-0"
                >
                    <ArrowRight className="w-5 h-5 text-black" />
                </Button>
            </form>
            <div className="text-center mt-5 text-[10px] uppercase tracking-[0.25em] text-white/20 font-medium pb-2">
                Omniscient Neural Engine · Grounded Protocol
            </div>
        </div>
    );
}
