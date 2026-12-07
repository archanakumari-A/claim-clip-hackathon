import { Button } from "@acko/button";
import { Card } from "@acko/card";

export type PermissionState = "pending" | "allowed" | "denied" | "manual";
export function Permissions({ camera, motion, location, damageSide, setDamageSide, allowCamera, allowMotion, allowLocation, useManual, proceed, back }: {
  camera: PermissionState; motion: PermissionState; location: PermissionState;
  damageSide: number; setDamageSide: (side: number) => void;
  allowCamera: () => void; allowMotion: () => void; allowLocation: () => void; useManual: () => void; proceed: () => void; back: () => void;
}) {
  const rows = [
    { name: "Camera", description: "So I can see your car.", state: camera, action: allowCamera },
    { name: "Motion sensor", description: "To help estimate which side you are filming.", state: motion, action: allowMotion },
    { name: "Location (optional)", description: "To note where the check was done.", state: location, action: allowLocation },
  ];
  return <section className="capture-page permission-page"><button className="permission-back" aria-label="Go back" onClick={back}>←</button><span className="inspection-kicker">VIDEO INSPECTION</span><h1>We need a few permissions</h1><p className="subcopy">Your video stays on this device.</p><Card variant="primary"><div className="permission-list">{rows.map(row => <div className="permission-row" key={row.name}><div><strong>{row.name}</strong><p>{row.description}</p>{row.state === "denied" && <p className="permission-error" role="alert">Access unavailable. Check your browser settings, then try again.</p>}{row.state === "manual" && <p>Manual side selection enabled.</p>}</div>{row.state === "allowed" ? <span className="permission-tick" aria-label={`${row.name} allowed`}>✓</span> : row.state === "manual" ? <span className="permission-tick" aria-label="Manual mode enabled">✓</span> : <Button variant="secondary" size="sm" onClick={row.action}>Allow</Button>}</div>)}</div></Card>{motion !== "allowed" && motion !== "manual" && <Button variant="link" onClick={useManual}>Use manual side selection instead</Button>}<Card variant="primary"><div className="damage-selection"><label htmlFor="damage-side">Which side has the damage?</label><select id="damage-side" value={damageSide} onChange={e => setDamageSide(Number(e.target.value))}>{["Front", "Front-right", "Right", "Back-right", "Back", "Back-left", "Left", "Front-left"].map((side, i) => <option value={i} key={side}>{side}</option>)}</select><p>Choose the closest side for the close-up prompt.</p></div></Card><div className="permission-action"><Button fullWidth disabled={camera !== "allowed" || !["allowed", "manual"].includes(motion)} onClick={proceed}>Proceed</Button></div></section>;
}
