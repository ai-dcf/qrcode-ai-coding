import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "免费在线二维码生成器 - 静态二维码生成与美化",
  description:
    "免费在线二维码生成器，输入网址或文本，立即生成并下载可轻度美化的静态二维码。无需登录，纯前端生成。",
  keywords: ["二维码生成器", "在线二维码", "QR码", "免费二维码", "二维码美化"],
  openGraph: {
    title: "免费在线二维码生成器",
    description: "输入网址或文本，立即生成并下载静态二维码",
    type: "website",
    locale: "zh_CN",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-zinc-900">
        {children}
      </body>
    </html>
  );
}
