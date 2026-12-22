"use client";

import Script from "next/script";
import { useCallback, useState } from "react";
import { Bot, LoaderCircle, LogOut, ShieldAlert, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PuterApi {
  auth: {
    isSignedIn: () => boolean;
    signIn: () => Promise<unknown>;
    signOut: () => Promise<void>;
    getUser: () => Promise<{ username?: string; username_display?: string }>;
  };
  ai: {
    chat: (prompt: string) => Promise<string | { message?: { content?: string } }>;
  };
}

declare global {
  interface Window {
    puter?: PuterApi;
  }
}

type DialogMode = "connect" | "summary" | null;

export function PuterAiWorkspace() {
  const [sdkReady, setSdkReady] = useState(false);
  const [dialog, setDialog] = useState<DialogMode>(null);
  const [connected, setConnected] = useState(false);
  const [accountName, setAccountName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState("");
  const [truncated, setTruncated] = useState(false);

  const onPuterReady = useCallback(async () => {
    setSdkReady(true);
    try {
      if (window.puter?.auth.isSignedIn()) {
        const user = await window.puter.auth.getUser();
        setConnected(true);
        setAccountName(user.username_display || user.username || "Puter account");
      }
    } catch {
      setConnected(false);
    }
  }, []);

  async function connectPuter() {
    setError("");
    if (!window.puter) {
      setError("Puter is still loading. Please try again in a moment.");
      return;
    }
    if (dialog === "summary" && window.puter.auth.isSignedIn()) {
      setDialog(null);
      await createSummary();
      return;
    }
    setBusy(true);
    try {
      await window.puter.auth.signIn();
      const user = await window.puter.auth.getUser();
      setConnected(true);
      setAccountName(user.username_display || user.username || "Puter account");
      setDialog(null);
      if (dialog === "summary") await createSummary();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not connect to Puter.");
    } finally {
      setBusy(false);
    }
  }

  async function createSummary() {
    setError("");
    if (!window.puter) {
      setError("Puter is not available. Refresh the page and try again.");
      return;
    }
    if (!window.puter.auth.isSignedIn()) {
      setDialog("summary");
      return;
    }

    setBusy(true);
    setSummary("");
    try {
      const response = await fetch("/api/ai/context", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load your learning content.");
      const content = String(data.context ?? "");
      if (!content.trim()) {
        throw new Error("There is no learning content to summarize yet. Add a subject or note first.");
      }

      const prompt = `Create a useful, accurate learning summary from the user's private learning workspace data below. Organize it into: (1) an overall summary, (2) key ideas grouped by subject, (3) progress and unfinished topics, (4) connections between ideas, and (5) three suggested next study actions. Clearly say when information is missing. Do not invent facts.\n\nWORKSPACE DATA:\n${content}`;
      const result = await window.puter.ai.chat(prompt);
      const text = typeof result === "string" ? result : result.message?.content;
      if (!text) throw new Error("Puter returned an empty summary. Please try again.");
      setSummary(text);
      setTruncated(Boolean(data.truncated));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create a summary.");
    } finally {
      setBusy(false);
    }
  }

  async function disconnectPuter() {
    try {
      await window.puter?.auth.signOut();
    } finally {
      setConnected(false);
      setAccountName("");
    }
  }

  return (
    <>
      <Script
        src="https://js.puter.com/v2/"
        strategy="afterInteractive"
        onReady={() => { void onPuterReady(); }}
      />
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-semibold">Puter AI</h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              {connected ? `Connected as ${accountName}` : "Use your Puter account for AI summaries."}
            </p>
          </div>
        </div>
        {connected ? (
          <Button variant="outline" onClick={disconnectPuter} disabled={busy}>
            <LogOut className="h-4 w-4" /> Disconnect
          </Button>
        ) : (
          <Button onClick={() => setDialog("connect")} disabled={!sdkReady || busy}>
            <Bot className="h-4 w-4" />
            {sdkReady ? "Log in with Puter AI" : "Loading Puter…"}
          </Button>
        )}
      </div>

      <div className="mt-6 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-500/20 dark:bg-indigo-500/5">
        <h3 className="text-sm font-semibold">Summarize my learning workspace</h3>
        <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          AI can bring together the subjects, topics, note text, drawing titles, and resource descriptions saved in this account.
        </p>
        <Button className="mt-4" onClick={() => setDialog("summary")} disabled={!sdkReady || busy}>
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {busy ? "Working…" : "Create my summary"}
        </Button>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {error}
        </p>
      )}

      {summary && (
        <section className="mt-6" aria-labelledby="summary-title">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 id="summary-title" className="font-semibold">Your learning summary</h3>
            <Button variant="outline" onClick={() => void createSummary()} disabled={busy}>Refresh</Button>
          </div>
          {truncated && <p className="mb-3 text-xs text-amber-700 dark:text-amber-300">Your workspace is large, so only the first portion was sent for this summary.</p>}
          <div className="whitespace-pre-wrap rounded-xl border border-zinc-200 bg-white p-5 text-sm leading-7 dark:border-zinc-800 dark:bg-zinc-950">{summary}</div>
        </section>
      )}

      {dialog && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setDialog(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="puter-consent-title" className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-[#15171d]">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <h2 id="puter-consent-title" className="text-lg font-semibold">Puter is a third-party service</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-300">
              Continuing opens Puter authentication. Puter handles its own account sign-in separately from your LuminaLearn account.
            </p>
            {dialog === "summary" && (
              <p className="mt-3 rounded-xl bg-zinc-50 p-3 text-sm leading-6 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-300">
                If you continue to create a summary, LuminaLearn will send your subjects, topics, note text, drawing titles, and resource descriptions to Puter AI. Do not continue if you do not want this content processed by Puter.
              </p>
            )}
            <p className="mt-3 text-xs leading-5 text-zinc-500 dark:text-zinc-400">
              Puter is responsible for its service terms and AI usage; usage may count against your Puter account.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={() => setDialog(null)} disabled={busy}>Cancel</Button>
              <Button onClick={() => void connectPuter()} disabled={busy || !sdkReady}>
                {busy && <LoaderCircle className="h-4 w-4 animate-spin" />}
                {dialog === "connect" ? "Continue to Puter" : "Continue and send content"}
              </Button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
