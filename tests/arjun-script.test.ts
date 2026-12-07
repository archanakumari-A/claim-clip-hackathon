import { strict as assert } from "node:assert";
import { en } from "../src/config/locales/en";
import { newConversation, questionLine } from "../src/engine/conversation/slots";
import { handleTurn } from "../src/engine/conversation/understand";

const savedFetch = globalThis.fetch;
globalThis.fetch = async () => { throw new Error("offline"); };
try {
  assert.equal(questionLine(newConversation()), "Hello, this is Arjun, Acko's AI claim assistant. I'm here to help you with your claim, so you don't have to worry about anything right now. Can you tell me, what happened?");
  assert.equal(en.voice.story, "Whenever you feel ready, tell me what happened, in your own words. Take your time.");

  const accident = await handleTurn(newConversation(), "I met with an accident");
  assert.equal(accident.state.question, "injuries");
  assert.equal(accident.spoken, "Oh no, I'm really sorry. First, is everyone okay?");

  const hurt = await handleTurn(newConversation(), "Someone is hurt");
  assert.equal(hurt.state.question, "emergency");
  assert.equal(hurt.spoken, en.voice.hurt);
  const waiting = await handleTurn(hurt.state, "not now");
  assert.equal(waiting.state.question, "emergency");
  const continued = await handleTurn(hurt.state, "No, let's carry on");
  assert.notEqual(continued.state.question, "emergency");

  const noVideo = await handleTurn({ ...newConversation(), question: "ready" }, "not now");
  assert.equal(noVideo.meaning, "no");
  assert.match(noVideo.spoken, /draft/i);
  const yesVideo = await handleTurn({ ...newConversation(), question: "ready" }, "go ahead");
  assert.equal(yesVideo.state.question, "video");
  assert.equal(yesVideo.spoken, "Thank you. I'll ask your phone for permission now.");
} finally {
  globalThis.fetch = savedFetch;
}
console.log("Arjun script offline conversation tests passed");
