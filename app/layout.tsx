import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "澄軒飲水機 說明會報名",
  description: "澄軒飲水機產品說明會線上報名",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant">
      <body>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
