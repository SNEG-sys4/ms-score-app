import type { Metadata } from "next";
import "./globals.css";
import { RoleProvider } from "@/components/RoleContext";
import { Nav } from "@/components/Nav";

export const metadata: Metadata = {
  title: "物件負荷スコアリング・担当割振り管理",
  description: "分譲マンション管理物件の負荷スコアリングと担当割振り管理アプリ",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>
        <RoleProvider>
          <Nav />
          <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
        </RoleProvider>
      </body>
    </html>
  );
}
