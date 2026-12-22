import { Bot } from "lucide-react";
import { Card } from "@/components/ui/primitives";
import { PuterAiWorkspace } from "@/components/ai/puter-ai-workspace";

export default function AiPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <div className="mb-2 flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
          <Bot className="h-5 w-5" />
          <span className="text-sm font-semibold">Learning assistant</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">AI learning summary</h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          Connect Puter and ask AI to summarize your subjects, topics, notes, drawings, and saved resources.
        </p>
      </div>
      <Card className="p-5 sm:p-7">
        <PuterAiWorkspace />
      </Card>
    </div>
  );
}
