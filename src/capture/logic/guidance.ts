export const guidance = {
  intro: "Great. To see the damage, I'll ask you to walk once around the car while recording a short video. I'll guide you all the way.",
  ready: "Stand in front of the car, a few steps back.",
  framed: "Good. Tap the red button to start.",
  start: "Recording. Walk slowly to your right.",
  walk: "Keep moving to your right.",
  walkLeft: "Keep moving to your left.",
  left: "Move a bit to your left.", right: "Move a bit to your right.",
  closer: "Come a little closer.", back: "Step back a little.",
  steady: "Slow down. Hold steady.", missing: "I can't see the car. Point the camera at it.",
  dark: "It's dark. Move to a brighter spot.", glare: "Too much glare. Stand with the sun behind you.",
  side: "Good. That side is done.",
  damage: "This is where the damage is. Come closer and hold steady.",
  damageDone: "Got it. Keep moving.", half: "You're doing well. Keep going.",
  last: "Almost there. One more side.", complete: "That's the whole car. You can stop recording.",
  stationary: "Keep walking slowly to your right.", stationaryLeft: "Keep walking slowly to your left.",
  warning: "30 seconds left.", timeout: "Time's up. Let's check what we have.",
  early: "Do you want to stop? You'll need to record again.",
} as const;

export function missedLine(side: string, direction: "left" | "right") {
  return `You missed the ${side.toLowerCase()}. Go back a little to your ${direction} and film it again.`;
}
