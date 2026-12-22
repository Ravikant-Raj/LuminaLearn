import { useEffect, useRef, useState, type FormEvent } from "react";
import { Bot, BookOpen, LoaderCircle, MessageCircle, Send, ShieldAlert, Sparkles, X } from "lucide-react";
import { getPuterText, loadPuter, type PuterClient } from "./puter";
import "./LearningChatWidget.css";

type ChatMessage = { role: "user" | "assistant"; content: string };

function renderInline(text: string) {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={index}>{part.slice(1, -1)}</code>;
    return part;
  });
}

function FormattedAnswer({ content }: { content: string }) {
  const lines = content.replace(/\r/g, "").split("\n");
  const blocks: Array<{ type: "paragraph" | "heading" | "list" | "code"; lines: string[]; level?: number; ordered?: boolean }> = [];
  for (let index = 0; index < lines.length;) {
    const line = lines[index].trim();
    if (!line) { index += 1; continue; }
    if (line.startsWith("```")) {
      const code: string[] = []; index += 1;
      while (index < lines.length && !lines[index].trim().startsWith("```")) code.push(lines[index++]);
      index += 1; blocks.push({ type: "code", lines: code }); continue;
    }
    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) { blocks.push({ type: "heading", lines: [heading[2]], level: heading[1].length }); index += 1; continue; }
    if (/^(?:[-*+]\s+|\d+[.)]\s+)/.test(line)) {
      const ordered = /^\d+[.)]\s+/.test(line); const items: string[] = [];
      while (index < lines.length && /^(?:[-*+]\s+|\d+[.)]\s+)/.test(lines[index].trim())) items.push(lines[index++].trim().replace(/^(?:[-*+]\s+|\d+[.)]\s+)/, ""));
      blocks.push({ type: "list", lines: items, ordered }); continue;
    }
    const paragraph = [line]; index += 1;
    while (index < lines.length && lines[index].trim() && !/^(?:#{1,4}\s+|[-*+]\s+|\d+[.)]\s+|```)/.test(lines[index].trim())) paragraph.push(lines[index++].trim());
    blocks.push({ type: "paragraph", lines: paragraph });
  }

  return <div className="study-answer-content">{blocks.map((block, index) => {
    if (block.type === "heading") return <h4 className={`study-answer-h${block.level}`} key={index}>{renderInline(block.lines[0])}</h4>;
    if (block.type === "list") { const List = block.ordered ? "ol" : "ul"; return <List key={index}>{block.lines.map((item, itemIndex) => <li key={itemIndex}>{renderInline(item)}</li>)}</List>; }
    if (block.type === "code") return <pre key={index}><code>{block.lines.join("\n")}</code></pre>;
    return <p key={index}>{renderInline(block.lines.join(" "))}</p>;
  })}</div>;
}

export function LearningChatWidget() {
  const [open, setOpen] = useState(false);
  const [puter, setPuter] = useState<PuterClient | null>(null);
  const [connected, setConnected] = useState(false);
  const [consentOpen, setConsentOpen] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const feedRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open || puter) return;
    let active = true;
    void loadPuter().then((client) => {
      if (!active) return;
      setPuter(client);
      setConnected(client.auth.isSignedIn());
    }).catch((loadError: unknown) => { if (active) setError(loadError instanceof Error ? loadError.message : "Puter could not load."); });
    return () => { active = false; };
  }, [open, puter]);

  useEffect(() => { feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: "smooth" }); }, [messages, busy]);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);

  async function sendQuestion(text: string) {
    const value = text.trim();
    if (!value || !puter || busy) return;
    const history = [...messages, { role: "user" as const, content: value }];
    setMessages(history); setQuestion(""); setError(""); setBusy(true);
    try {
      const conversation = history.slice(-8).map((message) => `${message.role === "user" ? "STUDENT" : "TUTOR"}: ${message.content}`).join("\n\n");
      const result = await puter.ai.chat(`You are a warm, accurate study tutor inside LuminaLearn. Answer the student's doubt clearly and directly. Format the response in attractive, readable Markdown: use a short descriptive heading, brief paragraphs, bullets for key points, a simple example when useful, and a final one-line takeaway. Keep it focused on the question, explain unfamiliar terms, and say when you are unsure. Do not invent sources or facts.\n\nCONVERSATION:\n${conversation}`);
      const answer = getPuterText(result).trim();
      if (!answer) throw new Error("The tutor returned an empty answer. Please try again.");
      setMessages((current) => [...current, { role: "assistant", content: answer }]);
    } catch (sendError) {
      setMessages((current) => current.at(-1)?.role === "user" ? current.slice(0, -1) : current);
      setQuestion(value);
      setError(sendError instanceof Error ? sendError.message : "Could not get an answer. Please try again.");
    } finally { setBusy(false); }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!question.trim()) return;
    if (!connected) { setPendingQuestion(question.trim()); setConsentOpen(true); return; }
    void sendQuestion(question);
  }

  async function connectAndAsk() {
    if (!puter) return;
    setBusy(true); setError("");
    try {
      await puter.auth.signIn();
      setConnected(true); setConsentOpen(false);
      const nextQuestion = pendingQuestion;
      setPendingQuestion("");
      setBusy(false);
      if (nextQuestion) await sendQuestion(nextQuestion);
    } catch (connectError) { setError(connectError instanceof Error ? connectError.message : "Could not connect to Puter."); }
    finally { setBusy(false); }
  }

  return <div className="learning-chat-widget">
    {open && <section className="learning-chat-panel" aria-label="Study tutor">
      <header className="learning-chat-header"><span className="learning-chat-avatar"><Sparkles size={17}/></span><div><strong>Study buddy</strong><small>{connected ? "Ready when you are" : puter ? "Connect to Puter to ask" : "Connecting to AI…"}</small></div><button className="learning-chat-close" onClick={() => setOpen(false)} aria-label="Close study chat"><X size={17}/></button></header>
      <div className="learning-chat-feed" ref={feedRef} aria-live="polite">
        {!messages.length && <div className="learning-chat-welcome"><span><BookOpen size={21}/></span><h3>What are you learning?</h3><p>Ask a question and I’ll explain it with clear steps, examples, and key takeaways.</p><div className="learning-chat-suggestions">{["Explain this idea simply", "Show me a practical example"].map((item) => <button key={item} onClick={() => { setQuestion(item); inputRef.current?.focus(); }}>{item}</button>)}</div></div>}
        {messages.map((message, index) => <article key={index} className={`learning-chat-message ${message.role}`}>
          {message.role === "assistant" ? <><span className="learning-chat-message-icon"><Sparkles size={13}/></span><FormattedAnswer content={message.content}/></> : <p>{message.content}</p>}
        </article>)}
        {busy && <div className="learning-chat-thinking"><LoaderCircle className="spin" size={15}/> Thinking through your question…</div>}
        {error && <div className="learning-chat-error" role="alert">{error}</div>}
      </div>
      <form className="learning-chat-composer" onSubmit={submit}><textarea ref={inputRef} rows={2} maxLength={2000} value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} placeholder="Ask a study question…" aria-label="Ask a study question"/><button type="submit" disabled={!question.trim() || busy || !puter} aria-label="Send question">{busy ? <LoaderCircle className="spin" size={17}/> : <Send size={16}/>}</button><small>AI can make mistakes · Enter to send</small></form>
    </section>}
    <button className={`learning-chat-launcher${open ? " open" : ""}`} onClick={() => setOpen((current) => !current)} aria-label={open ? "Close study chat" : "Open study chat"} aria-expanded={open}>{open ? <X size={21}/> : <><MessageCircle size={20}/><span>Study help</span></>}</button>
    {consentOpen && <div className="learning-overlay learning-chat-consent" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setConsentOpen(false); }}><section className="learning-dialog" role="dialog" aria-modal="true" aria-labelledby="study-chat-consent-title"><span className="ai-eyebrow"><ShieldAlert size={17}/> Third-party AI service</span><h2 id="study-chat-consent-title">Connect your study chat</h2><p>Puter is a separate third-party service. Your study question and chat context will be sent to Puter AI to generate answers.</p><footer><button className="button secondary" onClick={() => setConsentOpen(false)} disabled={busy}>Cancel</button><button className="button primary" onClick={() => void connectAndAsk()} disabled={!puter || busy}>{busy ? "Connecting…" : "Continue to Puter"}</button></footer></section></div>}
  </div>;
}
