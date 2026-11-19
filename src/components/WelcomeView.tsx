import type { ReactNode } from "react";
import { Brand } from "@/components/AppShell";
import women from "@/assets/welcome-women.jpg";

const STAGES = [
  { name: "Perimenopause", line: "Understand the changes." },
  { name: "Menopause", line: "Navigate the transition." },
  { name: "Postmenopause", line: "Thrive in your next chapter." },
];

/** Shared welcome layout; the single call-to-action is supplied by the route. */
export function WelcomeView({ cta }: { cta: ReactNode }) {
  return (
    <main className="bg-welcome min-h-screen text-w-plum">
      <div className="mx-auto max-w-4xl px-5 pb-16 pt-6">
        <div className="mb-8"><Brand /></div>
        <header className="animate-rise text-center">
          <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Your Menopause Journey, Supported.</h1>
          <p className="mx-auto mt-4 max-w-2xl font-display text-xl italic leading-snug text-w-teal sm:text-2xl">“Your companion to help you through your menopause journey.”</p>
          <p className="mx-auto mt-6 max-w-lg rounded-2xl border border-w-rose/30 bg-w-cream px-5 py-4 text-sm leading-relaxed shadow-sm">
            Understand your body, manage your symptoms and embrace every stage of life with personalised guidance and support.
          </p>
        </header>
        <figure className="animate-rise mt-8 overflow-hidden rounded-3xl bg-w-cream shadow-[0_20px_50px_-25px_var(--welcome-plum)]">
          <img src={women} width={1280} height={960} alt="Three Indian women of different ages standing together among soft flowers and leaves" className="h-auto w-full" />
        </figure>
        <section aria-label="Life stages" className="mt-6 grid grid-cols-3 divide-x divide-w-rose/40 rounded-2xl border border-w-rose/30 bg-w-cream shadow-sm">
          {STAGES.map((s) => (
            <div key={s.name} className="min-w-0 px-1.5 py-4 text-center sm:px-4 sm:py-5">
              <h2 className="font-display text-sm font-semibold sm:text-lg">{s.name}</h2>
              <span aria-hidden className="mx-auto mt-2 block h-px w-10 bg-w-rose" />
              <p className="mt-2 text-xs opacity-80 sm:text-sm">{s.line}</p>
            </div>
          ))}
        </section>
        <section className="mx-auto mt-16 max-w-2xl rounded-3xl bg-gradient-to-r from-w-lavender to-w-rose/40 px-6 py-10 text-center shadow-sm">
          <h2 className="font-display text-2xl font-semibold leading-snug sm:text-3xl">You deserve to feel understood, supported and empowered.</h2>
          <p className="mt-4 leading-relaxed opacity-85">Every woman's journey is different. Let MenoWise AI help you navigate yours with confidence.</p>
        </section>
        <div className="mt-10 flex justify-center">{cta}</div>
      </div>
    </main>
  );
}

export const welcomeButton = "rounded-full bg-w-teal px-10 py-4 text-lg font-semibold text-w-cream shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-w-rose";
