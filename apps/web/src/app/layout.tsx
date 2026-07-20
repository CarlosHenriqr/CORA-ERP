import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cora Gestao",
  description: "Gestao simples para pequenas empresas"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
