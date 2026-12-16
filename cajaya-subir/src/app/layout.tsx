import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "CajaYa · Terminal de Cobro Instantáneo",
  description:
    "Terminal punto de venta con cobros instantáneos, alertas de voz en español y estado de cuenta en tiempo real.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0A2540",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-MX" className={`${plusJakarta.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#F5F7FA] text-[#0A2540] font-sans selection:bg-emerald-100 selection:text-[#0A2540]">
        {children}
      </body>
    </html>
  );
}
