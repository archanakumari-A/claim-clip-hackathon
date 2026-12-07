import { useEffect, useState } from "react";
import QRCode from "qrcode";
import type { BodyType } from "../config/bodyTypes";

type LinkItem = { label: string; url: string; qr: string };

export function useShareLinks(body: BodyType, debug: boolean) {
  const [origin, setOrigin] = useState("");
  const [items, setItems] = useState<LinkItem[]>([]);
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch("/api/local-tunnel", { cache: "no-store" });
        const data = response.ok ? await response.json() as { url?: unknown } : {};
        const parsed = typeof data.url === "string" ? new URL(data.url) : null;
        if (!parsed || parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.pathname !== "/" || parsed.search || parsed.hash) throw new Error("No tunnel");
        if (active) setOrigin(parsed.origin);
      } catch { if (active) setOrigin(""); }
    };
    void refresh();
    const timer = window.setInterval(refresh, 3000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  useEffect(() => {
    let active = true;
    if (!origin) { setItems([]); return; }
    const full = `${origin}/`;
    const survey = new URL(full);
    survey.searchParams.set("start", "survey");
    survey.searchParams.set("car", body);
    if (debug) survey.searchParams.set("debug", "1");
    const links = [{ label: "Full flow", url: full }, { label: "Video survey only", url: survey.href }];
    void Promise.all(links.map(async item => ({ ...item, qr: await QRCode.toDataURL(item.url, { errorCorrectionLevel: "M", margin: 4, width: 320 }) }))).then(generated => { if (active) setItems(generated); }).catch(() => { if (active) setItems([]); });
    return () => { active = false; };
  }, [origin, body, debug]);
  return { items, running: !!origin };
}
