// app/layout.tsx
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-plus-jakarta",
  fallback: ["system-ui", "Segoe UI", "sans-serif"],
});

export const metadata: Metadata = {
  title: "Memories",
  description: "Aplikasi kenangan spesial kita berdua",
  applicationName: "Our Memories",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "Our Memories",
    statusBarStyle: "black-translucent",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: "/icon-192.png",
    apple: "/icon-192.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#050816",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body className="font-sans antialiased">
        {/* Lapisan ambient global: hanya 3 blob radial-gradient, animasi transform/opacity */}
        <div className="app-ambient" aria-hidden="true">
          <span className="aurora-blob aurora-blob--cyan" />
          <span className="aurora-blob aurora-blob--teal" />
          <span className="aurora-blob aurora-blob--indigo" />
          <div className="ambient-vignette" />
        </div>

        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
