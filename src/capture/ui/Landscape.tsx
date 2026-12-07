import { useLandscape } from "../logic/useLandscape";

export function Landscape({ onReady, back }: { onReady: () => void; back: () => void }) {
  useLandscape(onReady);
  return <section className="capture-page landscape-page"><button className="permission-back" aria-label="Go back" onClick={back}>←</button><div className="rotate-illustration" aria-hidden="true"><span>▯</span><i>↻</i></div><h1>Turn your phone sideways</h1><p className="subcopy">Your video will be recorded in landscape mode.</p><p className="rotate-hint">Rotate your phone to continue</p></section>;
}
