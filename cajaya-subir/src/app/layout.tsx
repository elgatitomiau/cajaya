import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CajaYa · Punto de Venta Instantáneo",
  description:
    "Terminal de cobro instantáneo con alertas de voz para comercios en México. Sin comisiones.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#059669",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-MX" className="h-full antialiased">
      <body className="min-h-full bg-[#F5F7F9] text-[#0B1220] font-sans selection:bg-emerald-100 selection:text-emerald-950">
        {children}
      </body>
    </html>
  );
}
