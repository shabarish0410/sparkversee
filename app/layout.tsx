import type { Metadata, Viewport } from "next";
import "./globals.css";
import "lenis/dist/lenis.css";
import SmoothScroll from "@/components/SmoothScroll";

export const metadata: Metadata = {
  title: "SPARKVERSE — Driven by Students. Defined by Innovation.",
  description:
    "An innovation movement led by students, built for problem solvers, creators, entrepreneurs and future leaders.",
  applicationName: "SPARKVERSE",
  openGraph: {
    title: "SPARKVERSE — Driven by Students. Defined by Innovation.",
    description:
      "A student-led platform where ideas challenge boundaries and young minds create solutions for real-world problems.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#030303",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('sparkverse-theme');document.documentElement.setAttribute('data-theme',t==='light'?'light':'dark');}catch(e){document.documentElement.setAttribute('data-theme','dark');}})();`,
          }}
        />
      </head>
      <body><SmoothScroll>{children}</SmoothScroll></body>
    </html>
  );
}
