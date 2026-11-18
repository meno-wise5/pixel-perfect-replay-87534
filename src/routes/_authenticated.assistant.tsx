import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { Disclaimer, PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useServerFn } from "@tanstack/react-start";
import { askAssistant } from "@/lib/assistant.functions";

export const Route = createFileRoute("/_authenticated/assistant")({
  head: () => ({
    meta: [
      { title: "AI Assistant · MenoWise AI" },
      { name: "description", content: "Ask questions about perimenopause and menopause, answered from a curated library." },
      { property: "og:title", content: "AI Assistant · MenoWise AI" },
      { property: "og:description", content: "Ask questions about perimenopause and menopause, answered from a curated library." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Assistant,
});

const PRESETS = [
  "What are hot flashes?",
  "Can menopause affect sleep?",
  "What is the difference between perimenopause and menopause?",
  "How can I prepare for a healthcare consultation?",
];
const NO_ANSWER = "I don't have an answer for that in the curated library yet. A healthcare professional can help with personal questions.";
const FAILED = "Sorry, I couldn't reach the answer library just now. Please try again in a moment.";

type Msg = { role: "user" | "assistant"; text: string };

function Assistant() {
  const askFn = useServerFn(askAssistant);
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "assistant", text: "Hi, I'm MenoWise AI. Ask a question or choose one below to get general information." },
  ]);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [msgs, thinking]);

  const ask = (q: string) => {
    const text = q.trim();
    if (!text || thinking) return;
    setDraft("");
    setMsgs((m) => [...m, { role: "user", text }]);
    setThinking(true);
    askFn({ data: { question: text } })
      .then((r) => (r.ok ? r.answer || NO_ANSWER : FAILED))
      .catch(() => FAILED)
      .then((reply) => {
        setMsgs((m) => [...m, { role: "assistant", text: reply }]);
        setThinking(false);
      });
  };

  return (
    <>
      <PageHeader tone="companion" title="AI Assistant" subtitle="General health information in plain language." />
      <p className="mb-4 rounded-2xl bg-secondary px-4 py-3 text-sm">
        Answers come from MenoWise AI's curated answer library. General information only, not medical advice.
      </p>
      <div className="flex h-[55vh] min-h-80 flex-col rounded-3xl bg-card shadow-soft">
        <div className="flex-1 space-y-3 overflow-y-auto p-5" aria-live="polite">
          {msgs.map((m, i) => (
            <div key={i} className={m.role === "user" ? "flex justify-end" : "flex"}>
              <p className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                {m.text}
              </p>
            </div>
          ))}
          {thinking && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Preparing a response…</p>}
          <div ref={end} />
        </div>
        <div className="border-t border-border p-4">
          <div className="mb-3 flex flex-wrap gap-2">
            {PRESETS.map((q) => (
              <button key={q} disabled={thinking} onClick={() => ask(q)} className="rounded-full border border-border px-3 py-1.5 text-left text-sm hover:bg-secondary disabled:opacity-50">{q}</button>
            ))}
          </div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(draft); }}>
            <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Type your question" />
            <Button type="submit" size="icon" disabled={thinking || !draft.trim()} aria-label="Send"><Send className="h-4 w-4" /></Button>
          </form>
        </div>
      </div>
      <Disclaimer className="mt-6" />
    </>
  );
}
