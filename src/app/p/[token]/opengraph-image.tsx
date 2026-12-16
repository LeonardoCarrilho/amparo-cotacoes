// Prévia do link da proposta (WhatsApp e outros apps): só a marca, sem dados do cliente.
import { ImageResponse } from "next/og";

export const alt = "Amparo Proteção Veicular: sua proposta";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Imagem() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0e4a5a", color: "#fff", padding: 80 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <svg width="120" height="120" viewBox="0 0 32 32">
            <path d="M16 2 4 7v8c0 7.5 5.1 13.4 12 15 6.9-1.6 12-7.5 12-15V7L16 2Z" fill="#ffffff" />
            <path d="M9 16c2 3.5 4.3 5 7 5s5-1.5 7-5" fill="none" stroke="#e8664f" strokeWidth="3" strokeLinecap="round" />
            <circle cx="16" cy="11" r="2.6" fill="#e8664f" />
          </svg>
          <span style={{ fontSize: 88, fontWeight: 700 }}>Amparo</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 64, fontWeight: 700 }}>Sua proposta de proteção veicular</span>
          <span style={{ fontSize: 36, color: "#fdeeea", marginTop: 16 }}>Planos, valores e o contato do seu consultor</span>
        </div>
        <div style={{ display: "flex", height: 12, width: 220, background: "#e8664f", borderRadius: 6 }} />
      </div>
    ),
    size,
  );
}
