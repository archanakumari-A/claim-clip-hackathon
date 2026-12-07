import { useEffect, useState } from "react";
import { isDesktop, isLandscape } from "./orientation";

export function useLandscape(onReady: () => void) {
  const [landscape, setLandscape] = useState(isLandscape);
  useEffect(() => { const media = window.matchMedia("(orientation: landscape)"); const update = () => setLandscape(media.matches); media.addEventListener("change", update); return () => media.removeEventListener("change", update); }, []);
  useEffect(() => { if (isDesktop() || landscape) onReady(); }, [landscape, onReady]);
}
