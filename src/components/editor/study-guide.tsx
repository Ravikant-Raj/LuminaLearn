"use client";

import { useState } from "react";
import { BookOpen, Check, Copy, Printer, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

function inlineMarkdown(text: string) {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*)/g).filter(Boolean);
  return tokens.map((token, index) => {
    if (token.startsWith("**") || token.startsWith("__")) {
      return <strong key={index} className="font-semibold text-zinc-900 dark:text-white">{token.slice(2, -2)}</strong>;
    }
    if (token.startsWith("*") && token.endsWith("*")) {
      return <em key={index}>{token.slice(1, -1)}</em>;
    }
    if (token.startsWith("`")) {
      return <code key={index} className="rounded-md bg-indigo-50 px-1.5 py-0.5 font-mono text-[0.9em] text-indigo-800 dark:bg-indigo-400/10 dark:text-indigo-200">{token.slice(1, -1)}</code>;
    }
    return <span key={index}>{token}</span>;
  });
}

function MarkdownBlocks({ content }: { content: string }) {
  const lines = content.replace(/\r/g, "").split("\n");
  const blocks: React.ReactNode[] = [];
  let index = 0;
  let key = 0;
  let orderedCounter = 0;

  while (index < lines.length) {
    const line = lines[index].trim();
    if (!line) { index += 1; continue; }

    if (line.startsWith("```")) {
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith("```")) codeLines.push(lines[index++]);
      index += 1;
      blocks.push(<pre key={key++} className="my-4 overflow-x-auto rounded-xl bg-zinc-950 p-4 text-sm leading-6 text-zinc-100"><code>{codeLines.join("\n")}</code></pre>);
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      orderedCounter = 0;
      const level = heading[1].length;
      const text = inlineMarkdown(heading[2]);
      const className = level === 1
        ? "mb-4 mt-1 text-2xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-3xl"
        : level === 2
          ? "mb-2 mt-7 border-b border-indigo-100 pb-2 text-lg font-semibold text-zinc-900 dark:border-zinc-700 dark:text-white"
          : "mb-2 mt-5 text-base font-semibold text-indigo-800 dark:text-indigo-200";
      blocks.push(level === 1
        ? <h1 key={key++} className={className}>{text}</h1>
        : level === 2
          ? <h2 key={key++} className={className}>{text}</h2>
          : <h3 key={key++} className={className}>{text}</h3>);
      index += 1;
      continue;
    }

    if (/^[-*+]\s+/.test(line) || /^\d+[.)]\s+/.test(line)) {
      const ordered = /^\d+[.)]\s+/.test(line);
      const orderedStart = ordered ? orderedCounter + 1 : 1;
      const items: React.ReactNode[] = [];
      while (index < lines.length) {
        const itemLine = lines[index].trim();
        const itemMatch = ordered ? itemLine.match(/^\d+[.)]\s+(.+)$/) : itemLine.match(/^[-*+]\s+(.+)$/);
        if (!itemMatch) break;
        items.push(<li key={items.length} className="pl-1">{inlineMarkdown(itemMatch[1])}</li>);
        index += 1;
      }
      if (ordered) orderedCounter += items.length;
      else orderedCounter = 0;
      const listClass = "my-3 space-y-2 pl-6 text-[15px] leading-7 text-zinc-700 marker:text-indigo-500 dark:text-zinc-300";
      blocks.push(ordered ? <ol key={key++} start={orderedStart} className={`${listClass} list-decimal`}>{items}</ol> : <ul key={key++} className={`${listClass} list-disc`}>{items}</ul>);
      continue;
    }

    if (line.startsWith(">")) {
      blocks.push(<blockquote key={key++} className="my-4 rounded-r-xl border-l-4 border-indigo-400 bg-indigo-50/80 px-4 py-3 text-[15px] italic leading-7 text-indigo-950 dark:bg-indigo-400/10 dark:text-indigo-100">{inlineMarkdown(line.replace(/^>\s?/, ""))}</blockquote>);
      index += 1;
      continue;
    }

    if (/^([-*_])\1\1+$/.test(line.replace(/\s/g, ""))) {
      blocks.push(<hr key={key++} className="my-6 border-zinc-200 dark:border-zinc-700" />);
      index += 1;
      continue;
    }

    const paragraph = [line];
    index += 1;
    while (index < lines.length && lines[index].trim() && !/^(#{1,3}\s|[-*+]\s|\d+[.)]\s|>|```)/.test(lines[index].trim())) paragraph.push(lines[index++].trim());
    blocks.push(<p key={key++} className="my-3 text-[15px] leading-7 text-zinc-700 dark:text-zinc-300">{inlineMarkdown(paragraph.join(" "))}</p>);
  }

  return <>{blocks}</>;
}

export function StudyGuide({
  topic,
  content,
  onAddKeyTakeaways,
  onInsertFullGuide,
  onClose,
}: {
  topic: string;
  content: string;
  onAddKeyTakeaways: (text: string) => void;
  onInsertFullGuide: () => void;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  function getKeyTakeaways() {
    const lines = content.replace(/\r/g, "").split("\n");
    const headingIndex = lines.findIndex((line) => /^#{1,3}\s+quick notes\s*$/i.test(line.trim()));
    if (headingIndex >= 0) {
      const takeaways: string[] = [];
      for (let index = headingIndex + 1; index < lines.length; index += 1) {
        const line = lines[index].trim();
        if (/^#{1,3}\s+/.test(line)) break;
        if (/^[-*+]\s+/.test(line) || /^\d+[.)]\s+/.test(line)) {
          takeaways.push(line.replace(/^([-*+]\s+|\d+[.)]\s+)/, "• "));
          if (takeaways.length === 5) break;
        }
      }
      if (takeaways.length) return takeaways.join("\n");
    }

    const fallback = lines
      .filter((line) => line.trim() && !/^#{1,3}\s+/.test(line.trim()) && !line.trim().startsWith("```"))
      .slice(0, 4)
      .map((line) => line.replace(/^([-*+]\s+|\d+[.)]\s+)/, "• ").replace(/\*\*|__|`/g, "").trim());
    return fallback.join("\n").slice(0, 900);
  }

  async function copyGuide() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Copy may be unavailable outside secure browser contexts.
    }
  }

  return (
    <article className="study-guide-print mt-4 overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-sm dark:border-indigo-400/20 dark:bg-zinc-950">
      <header className="bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 px-5 py-5 text-white sm:px-7">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-indigo-100"><Sparkles className="h-4 w-4" /> Your study guide</div>
        <h3 className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">{topic}</h3>
        <p className="mt-1 text-sm text-indigo-100">A clear explanation to help the ideas click.</p>
      </header>
      <div className="study-guide-content px-5 py-5 sm:px-7 sm:py-6">
        <div className="mb-4 flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300"><BookOpen className="h-4 w-4" /> CONCEPTS · EXAMPLES · RECAP</div>
        <div className="study-guide-markdown"><MarkdownBlocks content={content} /></div>
      </div>
      <footer className="study-guide-actions flex flex-wrap gap-2 border-t border-zinc-100 bg-zinc-50 px-5 py-4 dark:border-zinc-800 dark:bg-zinc-900/60 sm:px-7">
        <Button size="sm" onClick={() => onAddKeyTakeaways(getKeyTakeaways())}><BookOpen className="h-4 w-4" /> Add key takeaways</Button>
        <Button size="sm" variant="outline" onClick={onInsertFullGuide}><BookOpen className="h-4 w-4" /> Insert full guide</Button>
        <Button size="sm" variant="outline" onClick={() => void copyGuide()}>{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? "Copied" : "Copy guide"}</Button>
        <Button size="sm" variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print study guide</Button>
        <Button size="sm" variant="ghost" onClick={onClose}>Back to note</Button>
      </footer>
    </article>
  );
}
