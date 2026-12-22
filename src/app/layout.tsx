import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { Header } from "@/components/Header";
import { RecoveryRedirect } from "@/components/RecoveryRedirect";
import { RestBar } from "@/components/Timers";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "Gym Tracker",
  description: "Log workouts, exercises, sets, reps and weight.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <RecoveryRedirect />
        <Header />
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 pt-10 pb-32 sm:px-6 sm:pt-14">
          {children}
        </main>
        <RestBar />
      </body>
    </html>
  );
}
