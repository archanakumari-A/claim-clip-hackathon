// Short common answers such as "yes" should never be filtered as echo.
export function isLikelyEcho(heard: string, spoken: string): boolean {
  const words = (s: string) => s.toLowerCase().match(/[a-z0-9']+/g) ?? [];
  const userWords = words(heard);
  if (userWords.length < 2) return false;
  const bot = words(spoken);
  if (bot.join(" ").includes(userWords.join(" "))) return true;
  if (userWords.length < 4) return false;
  const botWords = new Set(bot);
  return userWords.filter(word => botWords.has(word)).length / userWords.length >= 0.8;
}

// A new listening session is intentional user input, even if it repeats the question.
export function shouldIgnoreEcho(heard: string, spoken: string, speaking: boolean, sinceSpeechEnd: number, freshMic: boolean): boolean {
  return !freshMic && (speaking || sinceSpeechEnd < 600) && isLikelyEcho(heard, spoken);
}
