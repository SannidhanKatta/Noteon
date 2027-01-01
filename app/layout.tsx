import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist } from "next/font/google";
import "./globals.css";

const head = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-head" });
const body = Geist({ subsets: ["latin"], variable: "--font-body" });
const about = "A quiet place to write, where any page can hold more pages. Start writing without an account.";

export const metadata: Metadata = {
  metadataBase: new URL("https://noteon.vercel.app"),
  title: { default: "Noteon: notes inside notes", template: "%s · Noteon" },
  description: about,
  openGraph: { title: "Noteon: notes inside notes", description: about, type: "website" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#141517" }] };

const theme = `try{var t=localStorage.getItem("noteon.theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${head.variable} ${body.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: theme }} /></head>
      <body>{children}</body>
    </html>
  );
}
