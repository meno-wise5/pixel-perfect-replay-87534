import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { Brand } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import women from "@/assets/welcome-women.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MenoWise AI — Your Menopause Journey, Supported" },
      { name: "description", content: "Your companion to help you through your menopause journey: perimenopause, menopause and postmenopause." },
      { property: "og:title", content: "MenoWise AI — Your Menopause Journey, Supported" },
      { property: "og:description", content: "Understand your body, manage your symptoms and embrace every stage of life with personalised guidance and support." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const STAGES = [
  { name: "Perimenopause", line: "Understand the changes." },
  { name: "Menopause", line: "Navigate the transition." },
  { name: "Postmenopause", line: "Thrive in your next chapter." },
];

function Home() {
  const { session, authReady } = useApp();
  if (!authReady) return <div className="flex min-h-screen items-center justify-center bg-calm"><Brand /></div>;
  if (session) return <Navigate to="/dashboard" replace />;
  return (
    <main className="bg-welcome min-h-screen text-w-plum">
      <div className="mx-auto max-w-4xl px-5 pb-16 pt-10 sm:pt-14">
        <header className="animate-rise text-center">
          <p className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">MenoWise AI</p>
          <h1 className="mt-6 font-display text-2xl sm:text-3xl">Your Menopause Journey, Supported.</h1>
          <p className="mx-auto mt-4 max-w-2xl font-display text-xl italic leading-snug text-w-teal sm:text-2xl">
            “Your companion to help you through your menopause journey.”
          </p>
          <p className="mx-auto mt-5 max-w-xl border-l-2 border-w-rose pl-4 text-left text-base leading-relaxed opacity-90 sm:border-l-0 sm:pl-0 sm:text-center">
            Understand your body, manage your symptoms and embrace every stage of life with personalised guidance and support.
          </p>
        </header>

        <figure className="animate-rise mt-10 overflow-hidden rounded-3xl bg-w-cream shadow-[0_20px_50px_-25px_var(--welcome-plum)]">
          <img src={women} width={1280} height={960} alt="Three Indian women of different ages standing together among soft flowers and leaves" className="h-auto w-full" />
        </figure>

        <section aria-label="Life stages" className="mt-8 grid gap-6 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-w-rose/60">
          {STAGES.map((s) => (
            <div key={s.name} className="px-4 text-center">
              <h2 className="font-display text-xl">{s.name}</h2>
              <span aria-hidden className="mx-auto mt-2 block h-px w-10 bg-w-rose" />
              <p className="mt-2 text-sm opacity-80">{s.line}</p>
            </div>
          ))}
        </section>

        <section className="mx-auto mt-16 max-w-2xl rounded-3xl bg-w-cream/80 px-6 py-10 text-center shadow-sm">
          <h2 className="font-display text-2xl leading-snug sm:text-3xl">You deserve to feel understood, supported and empowered.</h2>
          <p className="mt-4 leading-relaxed opacity-85">Every woman's journey is different. Let MenoWise AI help you navigate yours with confidence.</p>
        </section>

        <div className="mt-12 flex justify-center">
          <Link to="/auth" className="rounded-full bg-w-plum px-10 py-4 text-lg font-semibold text-w-cream shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-w-rose">
            Begin Your Journey
          </Link>
        </div>
      </div>
    </main>
  );
}
