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
    );
}
