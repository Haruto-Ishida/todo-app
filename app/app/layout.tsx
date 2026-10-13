import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ToDo",
  description: "自分用の ToDo 管理アプリ",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
