import { Button } from "@acko/button";
import { Orb } from "./Orb";
import { en } from "../../config/locales/en";
import { useVideoPreview } from "../../capture/logic/useVideoPreview";

export function VideoPreview({ onBack }: { onBack: () => void }) {
  const { video, active, error, enable } = useVideoPreview();
  return <section className="video-screen"><h1>{en.notes.video}</h1><div className="video-frame"><video ref={video} autoPlay muted playsInline aria-label={en.notes.video} /><svg className="car-guide" viewBox="0 0 320 180" fill="none" aria-hidden="true"><path d="M40 116l13-32 25-8 23-30h112l27 30 25 8 15 32v24h-22a17 17 0 0 1-34 0H96a17 17 0 0 1-34 0H40zM83 77h154M98 47l-10 30m132-30 12 30M58 116h38m128 0h38" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg><div className="video-orb"><Orb /></div></div><p className="subcopy">{en.ui.cameraNote}</p>{error && <p className="voice-error" role="alert">{en.ui.cameraError}</p>}{!active && <Button onClick={() => void enable()}>{en.ui.enableCamera}</Button>}<Button variant="link" onClick={onBack}>{en.ui.back}</Button></section>;
}
