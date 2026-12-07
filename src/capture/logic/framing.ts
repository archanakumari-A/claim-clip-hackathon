export type Box = { x: number; y: number; width: number; height: number }; // Normalized to the frame.
export type Framing = "good" | "closer" | "back" | "left" | "right" | "unknown";
export function framing(box: Box | null): Framing {
  if (!box) return "unknown";
  if (box.x < 0 || box.y < 0 || box.x + box.width > 1 || box.y + box.height > 1 || box.width > 0.9) return "back";
  if (box.width < 0.6) return "closer";
  const center = box.x + box.width / 2;
  if (center < 0.42) return "left";
  if (center > 0.58) return "right";
  return "good";
}
// No detector or pre-recorded asset is bundled. This fixed box is simulated, not car detection.
export class MockFramingAnalyzer { readonly mode = "MOCK"; detect(): Box { return { x: 0.15, y: 0.2, width: 0.7, height: 0.6 }; } }
