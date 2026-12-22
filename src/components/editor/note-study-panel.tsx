"use client";

import Script from "next/script";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, LoaderCircle, MessageCircle, Search, Send } from "lucide-react";
import type { Topic } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/modal";
import { StudyGuide } from "./study-guide";

function responseText(result: unknown): string {
  if (typeof result === "string") return result;
  if (!result || typeof result !== "object") return "";
  const item = result as { message?: { content?: unknown }; text?: unknown };
  if (typeof item.message?.content === "string") return item.message.content;
  return typeof item.text === "string" ? item.text : "";
}

export function NoteStudyPanel({
  noteTitle,
  noteText,
  onInsertTopic,
  onInsertText,
}: {
  noteTitle: string;
  noteText: string;
  onInsertTopic: (topic: Topic) => void;
  onInsertText: (text: string) => void;
}) {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState<Array<{ role: "assistant" | "user"; text: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [sdkReady, setSdkReady] = useState(false);
  const [consentOpen, setConsentOpen] = useState(false);
  const [consented, setConsented] = useState(false);
  const [pendingMessage, setPendingMessage] = useState("");
  const [pendingMode, setPendingMode] = useState<"chat" | "research">("chat");
  const [researchTopic, setResearchTopic] = useState("");
  const [answeredTopic, setAnsweredTopic] = useState("");
  const [researchAnswer, setResearchAnswer] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/topics", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load topics");
        if (!cancelled) setTopics(data.topics ?? []);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load topics");
      });
    return () => { cancelled = true; };
  }, []);

  const matches = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return [];
    return topics.filter((topic) => `${topic.title} ${topic.description}`.toLocaleLowerCase().includes(normalized)).slice(0, 8);
  }, [query, topics]);

  function ask() {
    if (!message.trim() || loading) return;
    setError("");
    setPendingMode("chat");
    setPendingMessage(message.trim());
    if (!consented) setConsentOpen(true);
    else if (!window.puter?.auth.isSignedIn()) setConsentOpen(true);
    else void sendMessage(message.trim());
  }

  function learnTopic() {
    const topic = researchTopic.trim();
    if (!topic || loading) return;
    setError("");
    setPendingMode("research");
    setPendingMessage(topic);
    if (!consented || !window.puter?.auth.isSignedIn()) setConsentOpen(true);
    else void research(topic);
  }

  async function continueWithPuter() {
    if (!window.puter) {
      setError("Puter is still loading. Try again in a moment.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      if (!window.puter.auth.isSignedIn()) await window.puter.auth.signIn();
      setConsented(true);
      setConsentOpen(false);
      if (pendingMode === "research") await research(pendingMessage);
      else await sendMessage(pendingMessage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not connect to Puter.");
    } finally {
      setLoading(false);
    }
  }

  async function research(topic: string) {
    if (!window.puter) return;
    setLoading(true);
    setError("");
    setResearchAnswer("");
    setAnsweredTopic(topic);
    try {
      const result = await window.puter.ai.chat(
        `Teach the learner about: ${topic}. Return a clear, accurate study guide in Markdown. Start with a section titled "Quick notes" containing 3-5 concise bullets with the most useful takeaways (under 120 words total). Then give the full explanation with a plain-language definition, 3-5 key ideas, a concrete example, common misconceptions, and a short recap. Explain prerequisites when useful. Use concise paragraphs, headings, and bullets. Avoid excessive blank lines and unnecessary bold markup. Do not invent citations or claim to have browsed sources.`
      );
      const answer = responseText(result);
      if (!answer) throw new Error("Puter returned an empty explanation.");
      setResearchAnswer(answer);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not explain that topic.");
    } finally {
      setLoading(false);
    }
  }

  async function sendMessage(text: string) {
    if (!window.puter) return;
    setLoading(true);
    setMessage("");
    const nextChat = [...chat, { role: "user" as const, text }];
    setChat(nextChat);
    try {
      const transcript = nextChat.map((item) => `${item.role}: ${item.text}`).join("\n");
      const result = await window.puter.ai.chat(
        `You are a helpful study assistant inside a private learning note. Answer accurately and clearly. Use the note as context, but distinguish note facts from your own explanation.\n\nNOTE TITLE: ${noteTitle}\nNOTE CONTENT:\n${noteText.slice(0, 16000)}\n\nCONVERSATION:\n${transcript}`
      );
      const answer = responseText(result);
      if (!answer) throw new Error("Puter returned an empty response.");
      setChat((current) => [...current, { role: "assistant", text: answer }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not get an AI response.");
      setChat((current) => current.filter((item, index) => index !== current.length - 1));
    } finally {
      setLoading(false);
    }
  }

  return (
    <aside className="min-w-0 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
      <Script src="https://js.puter.com/v2/" strategy="afterInteractive" onReady={() => setSdkReady(true)} />
      <div className="mb-5">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold"><Search className="h-4 w-4 text-indigo-500" /> Find a topic</div>
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your topics…" aria-label="Search topics to link to this note" />
        {matches.length > 0 && <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto">{matches.map((topic) => <li key={topic.id} className="flex items-center justify-between gap-2 rounded-lg px-2 py-2 hover:bg-white dark:hover:bg-zinc-800"><span className="min-w-0 truncate text-xs">{topic.title}</span><button type="button" onClick={() => onInsertTopic(topic)} className="shrink-0 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">Insert link</button></li>)}</ul>}
        {query.trim() && matches.length === 0 && <p className="mt-2 text-xs text-zinc-500">No matching topics found.</p>}
      </div>

      <div className="mb-5 border-t border-zinc-200 pt-4 dark:border-zinc-800">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold"><Search className="h-4 w-4 text-indigo-500" /> Learn a topic</div>
        <Input value={researchTopic} onChange={(event) => setResearchTopic(event.target.value)} placeholder="What are you confused about?" aria-label="Topic to explain" />
        <Button className="mt-2 w-full" variant="outline" size="sm" onClick={learnTopic} disabled={!sdkReady || !researchTopic.trim() || loading}>
          {loading && pendingMode === "research" ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
          Explain this topic
        </Button>
      </div>

      <div className="border-t border-zinc-200 pt-4 dark:border-zinc-800">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold"><MessageCircle className="h-4 w-4 text-indigo-500" /> Chat about this note</div>
        {chat.length > 0 && <div className="mb-3 max-h-80 space-y-3 overflow-y-auto" aria-live="polite">{chat.map((item, index) => <div key={`${item.role}-${index}`} className={item.role === "user" ? "ml-4 rounded-xl bg-indigo-100 p-3 text-xs dark:bg-indigo-500/15" : "mr-2 rounded-xl bg-white p-3 text-xs leading-relaxed dark:bg-zinc-800"}><div className="mb-1 font-semibold text-zinc-500">{item.role === "user" ? "You" : "Puter AI"}</div><p className="whitespace-pre-wrap">{item.text}</p></div>)}</div>}
        <Textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={3} placeholder="Ask a question about this note…" aria-label="Message the note assistant" />
        <div className="mt-2 flex items-center justify-between gap-2"><span className="text-[10px] text-zinc-500">Note content is sent to Puter AI.</span><Button size="sm" onClick={ask} disabled={!sdkReady || !message.trim() || loading}>{loading ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />} Ask</Button></div>
        {error && <p role="alert" className="mt-2 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
      </div>

      <Modal
        open={consentOpen}
        onClose={() => setConsentOpen(false)}
        title="Puter is a third-party AI service"
        description={pendingMode === "research"
          ? `Puter will receive your topic question (“${pendingMessage}”) to generate a study explanation. Your note text is not sent for this action.`
          : "To answer, Puter receives the current note title, up to 16,000 characters of note text, and your question. Your note stays in LuminaLearn too."}
      >
        <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setConsentOpen(false)}>Cancel</Button><Button onClick={() => void continueWithPuter()} disabled={!sdkReady || loading}>{loading ? "Connecting…" : "Continue to Puter"}</Button></div>
        <Link href="https://docs.puter.com/security/" target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-zinc-500 hover:underline">Puter security information <ExternalLink className="h-3 w-3" /></Link>
      </Modal>
      <Modal
        open={Boolean(researchAnswer)}
        onClose={() => setResearchAnswer("")}
        title="Your topic study guide"
        description="Read, save to your note, or print a clean copy."
        maxWidthClass="max-w-4xl"
      >
        {researchAnswer && (
          <StudyGuide
            topic={answeredTopic}
            content={researchAnswer}
            onAddKeyTakeaways={(takeaways) => {
              onInsertText(`\n\n## ${answeredTopic} — Key takeaways\n\n${takeaways}\n`);
              setResearchAnswer("");
            }}
            onInsertFullGuide={() => {
              onInsertText(`\n\n## ${answeredTopic}\n\n${researchAnswer}\n`);
              setResearchAnswer("");
            }}
            onClose={() => setResearchAnswer("")}
          />
        )}
      </Modal>
    </aside>
  );
}
