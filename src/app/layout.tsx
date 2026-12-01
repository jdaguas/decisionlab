import type { Metadata } from "next";
import Link from "next/link";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { Beaker } from "@/components/Beaker";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "DecisionLab: overthink it, but make it fun",
  description:
    "Work through a dilemma with pros & cons or weighted criteria, then send it out for peer review by friends.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable} h-full antialiased`}
    >
      <body className="relative flex min-h-full flex-col overflow-x-clip font-sans">
        {/* Solid "petri dish" shapes behind everything. Decorative only. */}
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
          <div className="absolute -top-28 -right-28 h-56 w-56 rounded-full border-[3px] border-ink/80 bg-grape-soft sm:-top-24 sm:-right-24 sm:h-96 sm:w-96" />
          <div className="absolute top-24 -right-8 h-16 w-16 rounded-full bg-sun/70 sm:top-56 sm:right-24 sm:h-24 sm:w-24" />
          <div className="absolute -bottom-28 -left-24 h-80 w-80 rounded-full border-[3px] border-dashed border-mint bg-mint-soft/70" />
          <div className="absolute bottom-24 left-10 hidden h-10 w-10 rounded-full bg-coral/70 sm:block" />
          <div className="absolute top-1/3 -left-6 hidden h-16 w-16 rounded-full border-2 border-ink/60 sm:block" />
        </div>
        <header className="sticky top-0 z-30 border-b-2 border-ink bg-white">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
            <Link href="/" className="group flex items-center gap-2.5 font-display text-xl font-bold tracking-tight">
              <span aria-hidden className="relative grid h-9 w-9 place-items-center rounded-lg border-2 border-ink bg-sun shadow-[2px_2px_0_0_var(--color-ink)]">
                <Beaker className="h-6 w-6" />
                <span className="bubble top-0 left-[45%] h-1.5 w-1.5 bg-grape" />
                <span className="bubble top-0 left-[58%] h-1 w-1 bg-grape [animation-delay:0.8s]" />
                <span className="bubble top-0 left-[38%] h-1 w-1 bg-grape [animation-delay:1.6s]" />
              </span>
              DecisionLab
            </Link>
            <span className="lab-label hidden items-center gap-2 text-ink/60 sm:flex">
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-mint" />
              Lab open · Overthink it, but make it fun
            </span>
          </div>
          <div aria-hidden className="hazard h-1.5 border-t-2 border-ink" />
        </header>
        {/* The notebook page: opaque, so the background shapes only show in the margins. */}
        <main className="notebook-page mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:border-x-2 sm:border-ink sm:px-8 sm:shadow-[6px_0_0_0_var(--color-ink)]">{children}</main>
        <footer className="mx-4 mb-6 mt-6 flex sm:mx-auto max-w-5xl items-center gap-2 rounded-2xl border-2 border-ink bg-white px-4 py-1.5 text-center text-xs text-ink/70 shadow-[3px_3px_0_0_var(--color-ink)]">
          <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-[1.5px] border-ink bg-sun text-sm">🥼</span>
          DecisionLab helps you think. It doesn&apos;t know the right answer, and neither do your reviewers.
        </footer>
      </body>
    </html>
  );
}
