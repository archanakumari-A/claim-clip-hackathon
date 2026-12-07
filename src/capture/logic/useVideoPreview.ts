import { useEffect, useRef, useState } from "react";

export function useVideoPreview() {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const alive = useRef(true);
  const [active, setActive] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; stream.current?.getTracks().forEach(track => track.stop()); }; }, []);
  const enable = async () => {
    try {
      const next = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      if (!alive.current) { next.getTracks().forEach(track => track.stop()); return; }
      stream.current?.getTracks().forEach(track => track.stop()); stream.current = next;
      if (video.current) video.current.srcObject = next;
      setError(false); setActive(true);
    } catch { if (alive.current) setError(true); }
  };
  return { video, active, error, enable };
}
