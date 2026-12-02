import type { Metadata } from "next";
import { Source_Sans_3 } from "next/font/google";
import { Suspense } from "react";
import { AppHeader } from "@/components/AppHeader";
import { DemoFooter } from "@/components/DemoFooter";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DemoProvider } from "@/context/DemoProvider";
import "./globals.css";

const zdroj = Source_Sans_3({
  subsets: ["latin", "latin-ext"],
  variable: "--font-app",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Denník prác",
  description: "Partia zapíše v mobile, vy len schválite. Výplaty, faktúry aj zisk zákaziek máte spočítané.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sk" className={`${zdroj.variable} h-full`}>
      <body className="min-h-full antialiased">
        <TooltipProvider>
          <DemoProvider>
            <div className="flex min-h-full flex-col">
              <Suspense fallback={<div className="h-[4.5rem] border-b border-emerald-950/5" />}>
                <AppHeader />
              </Suspense>
              <main className="flex-1">{children}</main>
              <DemoFooter />
            </div>
          </DemoProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
