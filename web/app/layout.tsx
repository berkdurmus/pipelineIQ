import "./globals.css";
import { ReactNode } from "react";

export const metadata = {
  title: "PipelineIQ",
  description: "Adaptive CI/CD Orchestration",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <div className="mx-auto max-w-6xl px-6 py-8">
          <header className="mb-8 flex items-center justify-between">
            <h1 className="text-2xl font-semibold tracking-tight">
              PipelineIQ
            </h1>
            <div className="text-sm text-muted-foreground">
              Adaptive CI/CD Orchestration
            </div>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
