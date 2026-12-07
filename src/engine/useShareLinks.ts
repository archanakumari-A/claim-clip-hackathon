import { useEffect, useState } from "react";
import QRCode from "qrcode";

type LinkItem = { label: string; url: string; qr: string };

export function useShareLinks() {
  const [items, setItems] = useState<LinkItem[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const response = await fetch("/api/share/links", { cache: "no-store" });
        if (!response.ok) throw new Error("Session unavailable");
        const data = await response.json() as { token?: unknown };
        if (typeof data.token !== "string" || !data.token) throw new Error("Session unavailable");
        const full = new URL("/", window.location.origin);
        full.searchParams.set("token", data.token);
        const survey = new URL(full);
        survey.searchParams.set("start", "survey");
        const links = [{ label: "FULL FLOW", url: full.href }, { label: "VEHICLE SURVEY ONLY", url: survey.href }];
        const generated = await Promise.all(links.map(async item => ({ ...item, qr: await QRCode.toDataURL(item.url, { errorCorrectionLevel: "M", margin: 4, width: 320 }) })));
        if (active) setItems(generated);
      } catch { if (active) setError(true); }
    })();
    return () => { active = false; };
  }, []);

  return { items, error };
}
