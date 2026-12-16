import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Pádel · Reservas de la comunidad",
  description: "Reserva de la pista de pádel para vecinos de la comunidad",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Pádel", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0d6b5c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
