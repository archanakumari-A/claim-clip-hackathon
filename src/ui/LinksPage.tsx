import { useState } from "react";
import { Button, Card, Typography } from "./components/Controls";
import { useShareLinks } from "../engine/useShareLinks";
import type { BodyType } from "../config/bodyTypes";

export function LinksPage() {
  const [body, setBody] = useState<BodyType>("sedan");
  const [debug, setDebug] = useState(true);
  const [copied, setCopied] = useState("");
  const { items, running } = useShareLinks(body, debug);
  const copy = async (url: string, label: string) => {
    try { await navigator.clipboard.writeText(url); setCopied(`${label} link copied.`); }
    catch { setCopied("Couldn't copy. Select and copy the link instead."); }
  };
  return <main className="min-h-screen bg-[var(--surfaceBase)] p-24 text-[var(--textPrimary)]">
    <div className="mx-auto flex max-w-800 flex-col gap-24">
      <Typography textStyle="heading-lg" as="h1">Phone test links</Typography>
      <Typography textStyle="body-md-regular">Scan a code with your phone. Use fictional details only; anyone with a link can open the demo.</Typography>
      {!running && <Typography textStyle="body-md-regular" role="status">Tunnel not running. Run npm run share</Typography>}
      {running && !items.length && <Typography textStyle="body-md-regular" role="status">Preparing QR codes…</Typography>}
      <div className="grid grid-cols-1 gap-16 min-[600px]:grid-cols-2">{items.map(item => <Card key={item.label} variant="primary"><div className="flex flex-col items-start gap-16 p-24">
        <Typography textStyle="heading-sm" as="h2">{item.label}</Typography>
        <img src={item.qr} width="320" height="320" className="h-auto max-w-full" alt={`QR code for ${item.label}`} />
        {item.label === "Video survey only" && <><div className="flex flex-wrap gap-8" role="group" aria-label="Car body type">{(["hatchback", "sedan", "suv"] as const).map(type => <Button key={type} size="sm" variant={type === body ? "primary" : "secondary"} aria-pressed={type === body} onClick={() => setBody(type)}>{type === "suv" ? "SUV" : type[0].toUpperCase() + type.slice(1)}</Button>)}</div><label className="flex min-h-48 items-center gap-8"><input type="checkbox" checked={debug} onChange={event => setDebug(event.target.checked)} />Debug panel on</label></>}
        <a className="break-all text-[var(--textBrand)]" href={item.url}>{item.url}</a>
        <Button variant="secondary" onClick={() => void copy(item.url, item.label)}>Copy</Button>
      </div></Card>)}</div>
      <Typography textStyle="body-sm-regular" role="status">{copied}</Typography>
    </div>
  </main>;
}
