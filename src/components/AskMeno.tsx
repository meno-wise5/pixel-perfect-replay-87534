import { useEffect, useRef, useState } from "react";
import { Loader2, Minus, RotateCcw, Send, X } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { askAssistant } from "@/lib/assistant.functions";
import { isUrgent } from "@/lib/urgent";
import { cn } from "@/lib/utils";

const WELCOME = "Hello! I'm Meno, your wellness companion. Whether you have questions about menopause, symptoms, nutrition, sleep or everyday wellbeing, I'm here to help you understand things better.";
const PROMPTS = [
  "Why am I experiencing hot flashes?",
  "How can I improve my sleep?",
  "What foods can support my wellbeing?",
  "Why are my menstrual cycles changing?",
  "What can I do to manage everyday stress?",
  "How can I prepare for my next doctor's visit?",
];
const NO_ANSWER = "I don't have an answer for that yet. A healthcare professional can help with personal questions.";
const FAILED = "Meno is resting for a moment and couldn't answer. Please try again shortly.";
const URGENT = "This may need urgent care. If you have chest pain, heavy bleeding, fainting, trouble breathing or thoughts of harming yourself, please contact emergency services or a doctor right away.";

type Msg = { role: "user" | "assistant"; text: string; urgent?: boolean };

/** Meno's face: a bold coral-to-plum badge whose eyes look around and blink. */
function MenoFace({ className }: { className?: string }) {
  return (
    <span className={cn("relative flex shrink-0 items-center justify-center rounded-full bg-brand-gradient shadow-soft", className)}>
      <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true" focusable="false">
        <path d="M25 11c0-4.2 3.2-6.4 6.6-6.4-.2 4.2-2.6 6.4-6.6 6.4z" fill="#269C91" />
        <circle cx="24" cy="26" r="15.5" fill="rgba(251,248,245,0.16)" />
        <g className="meno-eyes">
          <ellipse cx="18.5" cy="24" rx="3.4" ry="4.2" fill="#FBF8F5" />
          <ellipse cx="29.5" cy="24" rx="3.4" ry="4.2" fill="#FBF8F5" />
          <g className="meno-pupils">
            <circle cx="18.5" cy="24.6" r="1.7" fill="#39333B" />
            <circle cx="29.5" cy="24.6" r="1.7" fill="#39333B" />
          </g>
        </g>
        <circle cx="13.6" cy="29.4" r="2.3" fill="rgba(251,248,245,0.35)" />
        <circle cx="34.4" cy="29.4" r="2.3" fill="rgba(251,248,245,0.35)" />
        <path d="M19.4 31.6c2.2 2.6 7 2.6 9.2 0" stroke="#FBF8F5" strokeWidth="2" strokeLinecap="round" fill="none" />
      </svg>
    </span>
  );
}

export function AskMeno({ variant = "floating" }: { variant?: "floating" | "sidebar" }) {
  const askFn = useServerFn(askAssistant);
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs, thinking, open]);
  // While the chat is open, give the page extra bottom space so nothing important
  // (a Save button, the last card) is left hidden underneath the panel.
  useEffect(() => {
    const rect = open && panel.current ? panel.current.getBoundingClientRect() : null;
    const h = rect ? window.innerHeight - rect.top + 24 : 0;
    document.documentElement.style.setProperty("--ask-panel-h", `${Math.round(h)}px`);
    return () => { document.documentElement.style.setProperty("--ask-panel-h", "0px"); };
  }, [open, msgs, thinking]);

  const ask = (q: string) => {
    const text = q.trim();
    if (!text || thinking) return;
    setDraft("");
    const urgent = isUrgent(text);
    setMsgs((m) => [...m, { role: "user", text }, ...(urgent ? [{ role: "assistant" as const, text: URGENT, urgent: true }] : [])]);
    setThinking(true);
    askFn({ data: { question: text } })
      .then((r) => (r.ok ? r.answer || NO_ANSWER : FAILED))
      .catch(() => FAILED)
      .then((reply) => { setMsgs((m) => [...m, { role: "assistant", text: reply }]); setThinking(false); });
  };

  const panelEl = open && (
        <section ref={panel} aria-label="Ask Meno chat" className={cn(
          "animate-rise flex max-h-[min(60vh,520px)] w-[min(calc(100vw-1.5rem),380px)] flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-soft",
          variant === "sidebar" ? "fixed bottom-6 left-3 z-[60] md:bottom-44 md:left-4" : "mb-3",
        )}>
          <header className="flex items-center gap-3 bg-tone-companion px-4 py-3">
            <MenoFace className="h-10 w-10" />
            <div className="min-w-0 flex-1"><p className="font-display font-semibold">Ask Meno</p><p className="text-xs leading-snug text-muted-foreground">Here to support your wellness journey.</p></div>
            <Button variant="ghost" size="icon" aria-label="New conversation" title="New conversation" onClick={() => setMsgs([])}><RotateCcw className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" aria-label="Minimise" onClick={() => setOpen(false)}><Minus className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" aria-label="Close" onClick={() => { setOpen(false); setMsgs([]); }}><X className="h-4 w-4" /></Button>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            <p className="rounded-2xl bg-muted px-3 py-2 text-sm leading-relaxed">{WELCOME}</p>
            {msgs.length === 0 && <div className="flex flex-wrap gap-2">{PROMPTS.map((p) => (
              <button key={p} type="button" onClick={() => ask(p)} className="rounded-full border border-border bg-secondary px-3 py-1.5 text-left text-xs transition hover:border-primary">{p}</button>
            ))}</div>}
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex"}>
                <p className={`whitespace-pre-line rounded-2xl px-3 py-2 text-sm leading-relaxed ${m.role === "user" ? "max-w-[85%] bg-primary text-primary-foreground" : m.urgent ? "w-full bg-destructive/10 text-destructive" : "w-full bg-muted"}`}>{m.text}</p>
              </div>
            ))}
            {thinking && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Meno is typing…</p>}
            <div ref={end} />
          </div>
          <form className="flex gap-2 border-t border-border p-3" onSubmit={(e) => { e.preventDefault(); ask(draft); }}>
            <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask Meno a question" aria-label="Your question" maxLength={1000} />
            <Button type="submit" size="icon" disabled={thinking || !draft.trim()} aria-label="Send"><Send className="h-4 w-4" /></Button>
          </form>
          <p className="px-4 pb-3 text-[11px] text-muted-foreground">General information only, not medical advice.</p>
        </section>
      );
  const buttonEl = variant === "sidebar" ? (
        <Button variant="outline" type="button" onClick={() => setOpen((o) => !o)} aria-label="Open Ask Meno" aria-expanded={open} className="h-auto w-full justify-start gap-3 rounded-xl bg-card px-3 py-2.5 text-sm font-semibold shadow-sm transition hover:bg-card hover:shadow-md [&_svg]:size-full">
          <MenoFace className="h-9 w-9" />
          <span>Ask Meno</span>
        </Button>
      ) : !open ? (
        <button type="button" onClick={() => setOpen(true)} aria-label="Open Ask Meno" className="animate-float flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-4 shadow-md transition hover:shadow-lg">
          <MenoFace className="h-11 w-11" />
          <span className="text-sm font-semibold">Ask Meno</span>
        </button>
      ) : null;
  if (variant === "sidebar") return <>{panelEl}{buttonEl}</>;
  return (
    <div className="fixed bottom-[calc(3.9rem+env(safe-area-inset-bottom))] left-3 z-30 md:bottom-5 md:left-[17rem]">
      {panelEl}
      {buttonEl}
    </div>
  );
}
