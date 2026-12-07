import { Card } from "@acko/card";
import { Typography } from "@acko/typography";
import { useShareLinks } from "../engine/useShareLinks";

export function LinksPage() {
  const { items, error } = useShareLinks();
  return <main className="min-h-screen bg-[var(--surfaceBase)] p-24 text-[var(--textPrimary)]">
    <div className="mx-auto flex max-w-800 flex-col gap-24">
      <Typography textStyle="heading-lg" as="h1">Demo links</Typography>
      <Typography textStyle="body-md-regular">Scan a code to open the demo on your phone. Keep these links private and use fictional details only.</Typography>
      {error && <Typography textStyle="body-md-regular" role="alert">The share session is unavailable or has expired. Start a new share session and open its links page.</Typography>}
      {!error && !items.length && <Typography textStyle="body-md-regular" role="status">Preparing QR codes…</Typography>}
      <div className="grid grid-cols-1 gap-16 min-[600px]:grid-cols-2">{items.map(item => <Card key={item.label} variant="primary"><div className="flex flex-col items-center gap-16 p-24">
        <Typography textStyle="heading-sm" as="h2">{item.label}</Typography>
        <img src={item.qr} width="320" height="320" className="h-auto max-w-full" alt={`QR code for ${item.label}`} />
        <a className="break-all text-[var(--textLink)]" href={item.url}>{item.url}</a>
      </div></Card>)}</div>
    </div>
  </main>;
}
