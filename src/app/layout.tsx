import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { Splash } from "@/components/ui/splash";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "BudgetBrick — every change on site, agreed in writing",
  description:
    "Owner and contractor share one ledger: milestones, signed change orders, photo proof and a running bill nobody can argue with.",
};

// Light by default; a saved "dark" choice is applied before paint to avoid a flash.
// The splash plays once per browser session: later page loads hide it before paint.
const themeScript = `try{if(localStorage.getItem('an-theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}try{if(sessionStorage.getItem('bb-splash'))document.documentElement.classList.add('splash-seen');else sessionStorage.setItem('bb-splash','1')}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <Splash />
        {children}
      </body>
    </html>
  );
}
