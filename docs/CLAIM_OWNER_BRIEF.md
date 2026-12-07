# Claim Owner: build brief for the Ackothon demo

Save this file in the repo as `docs/CLAIM_OWNER_BRIEF.md`. Then tell Claude Code or OpenCode: "Read docs/CLAIM_OWNER_BRIEF.md fully, then do the milestone I name." The brief is the same for both tools.

Two launch prompts (paste one):

```
Read docs/CLAIM_OWNER_BRIEF.md in full. Summarise your plan in under 15 lines, list anything in the brief that is unclear or that you cannot do, and wait for my OK. Do not write code yet.
```

```
Read docs/CLAIM_OWNER_BRIEF.md in full. Build Milestone <N> only. Follow section 3 (design), section 5 (script) and section 12 (milestones) exactly. When done, run the app, take a 390x844 screenshot of every screen you built, fix console errors, and show me what you built.
```

---

## 0. Sources, and what I could and could not see

The flow below comes from the Figma file "Claims Updates 2026". I read these four sections:

- Claim filing, FNOL 2.0 car: `https://www.figma.com/design/aWbYQuoNqV8SpOhfS9AoVU/Claims-Updates---2026?node-id=2596-5482`
- End-to-end claim flowchart: `https://www.figma.com/design/aWbYQuoNqV8SpOhfS9AoVU/Claims-Updates---2026?node-id=2965-7895`
- Garage steerability (GRS): `https://www.figma.com/design/aWbYQuoNqV8SpOhfS9AoVU/Claims-Updates---2026?node-id=6354-34122`
- Quick claim settlement (on account): `https://www.figma.com/design/aWbYQuoNqV8SpOhfS9AoVU/Claims-Updates---2026?node-id=8443-47896`

If a Figma tool is connected, read those frames to confirm wording. Use them for **step order, question wording and rules**. Do **not** copy the visual style: the demo is a voice-bot experience, not the form flow.

The team's own notes on these flows (use them as rules):
- The revamp was done for **cars only**. The bike flow is outdated and low priority. Build the car flow.
- The main flow is **a vehicle damaged in an accident**.
- The flow **diverges at vehicle location**. If the car is **with the customer**, we pitch certain garages (ACKO Drive Service Centre and ACKO Partner, based on vehicle type, vehicle age and policy). If the car is **already at a garage**, there is **no steering**.
- **Quick settlement (on account):** for smaller claims (lower amount, or damage on a single part or surface), ACKO sends the repair amount to the customer directly and the customer repairs the car in their own time. It is only for cars that are **with the customer and drivable**.

What I could not see: the exact text that sits inside some components (for example the document upload screen and a few option labels), so I built those from the "how it works" screens. Everything in the Figma data is placeholder data (names, addresses, dates); the demo uses mock data too.

Rules for the build:
- Every number, name, date, garage and price in the demo is **mock data**. Mark each one `// MOCK` in code.
- Items tagged **[ASSUMPTION]** are my pitch ideas that are not in ACKO's current flow. Keep them in config so the claims team can accept or change them.
- Do not copy the "Engine Protect" add-on cards that appear on many Figma screens. Do not upsell during a claim.

## 1. What this is

A phone-sized web app, opened from a link after an accident. A friendly **AI voice bot** has a conversation with the customer, registers the claim, guides a **walk-around video of the car**, gives a **damage estimate range**, and promises to keep the conversation going on WhatsApp.

It is a **demo** (a 3-minute story for judges). It is not production. Build only what the story needs, and make that part feel real.

The problem it answers (from ACKO's own data, Nov 2026):
- 57% of "register a claim" calls come from people who don't know how or where to start, or that filing is app-only.
- Half of the people who see "Tell us what happened" leave at the first screen.
- 52% of customers have already taken the car to a garage before filing.
- Tracking calls have the highest repeat rate (26%), and only 43% are resolved on the call.
- Photos are hard to take correctly. A guided video is easier.

## 2. The 3-minute demo story (the build must support exactly this)

1. Customer opens the link from an SMS or WhatsApp message.
2. Sees a light screen with a glowing orb and one line: "Let's get your claim started." Taps **Start**.
3. The bot talks: safety check, which car, what happened (the customer says it in their own words), a few quick questions.
4. Bot asks for a short video. The camera opens and the bot guides a walk-around, step by step, and reacts to shaky or dark footage. **The video replaces the surveyor's photos.** [ASSUMPTION]
5. Bot shows what it found and a **range**, never a single number. Then the flow splits, using ACKO's own rules:
   - **Garage route (default):** the damage is more than surface-level. The bot recommends two garages, offers free pickup, and explains the costs.
   - **Quick settlement route (demo toggle):** the damage is surface-only and the car is drivable. The bot offers to send the money to the customer's bank account.
6. Bot reads back the claim, explains the deductible and the NCB effect, and registers the claim.
7. Bot shows what happens next and says it will update on WhatsApp.
8. **"Next day" button:** the same conversation continues in a WhatsApp-style chat. The customer asks "where is my claim?" and the bot answers using what it remembers, then moves through repair estimate, invoice and delivery.

## 3. Design language

**Feel:** light, calm, human. Like a good call centre agent, not a form. One thing on screen at a time.

- **Theme:** light. Page background a very light lavender-white. Cards white. Accent colour is ACKO's purple. Take the exact value from the design system if you can read it. Otherwise pick a close purple and store it as a CSS variable (`--brand`) so it can be swapped in one place.
- **Font:** Euclid Circular B (ACKO's font) with a clean fallback. Use it for everything, including buttons and links. Put the font in one variable.
- **Layout:** design for a 375 x 800 phone frame. On desktop, centre a phone-width column (max 430px). Titles never run past two lines.
- **The orb:** a large soft gradient circle (purple to blue to pink, light) in the middle of the screen. It is the bot's face.
  - Idle: slow breathing.
  - Listening: grows and ripples with the microphone level.
  - Thinking: slow swirl.
  - Speaking: pulses with the speech.
  - Respect `prefers-reduced-motion`.
- **Captions:** the bot's words appear as large live captions under the orb (about 22px). The customer's words appear smaller below, in a lighter colour. Everything the bot says is also on screen, in case sound is off.
- **Answers:** quick-reply **chips** under the captions. One tap selects and moves on. Do not use radio buttons, checkboxes or a separate "Continue" button for choices. For longer lists (garages), use full-width rows with a chevron, one tap selects and moves on.
- **Bottom bar:** one round microphone button (tap to talk, or speak freely when the bot is listening), and a small keyboard icon to type instead.
- **Top bar:** small ACKO logo on the left (use a clearly marked placeholder if the real logo file isn't available), step dots in the middle, and on the right a blue text link "Talk to a person". Secondary actions are blue text links, never outlined buttons.
- **Video screen:** the camera fills the screen. Over it: a thin outline of a car seen from above with the 8 sides around it, filling in as each side is covered. The bot's current instruction sits in a pill at the top. A progress ring and a "Done with this side" text link sit at the bottom.
- **Copy rules:** plain, everyday words a normal customer would say. Short. No jargon ("hitch", "final", "cannot be undone" and similar are banned). One question per turn. Bot lines are at most two short sentences.
- **Accessibility:** every bot line is readable on screen, every voice action has a tap alternative, contrast meets WCAG AA, and buttons are at least 44px.

## 4. The claim steps (from the Figma flow)

**Car accident, in the order the current app asks:**

1. **Tell us what happened to your vehicle:** four options: *My car was damaged in an accident* (a collision with a vehicle, person or object), *My car is damaged, but there was no accident* (parked, hit by a falling object, rat bite and similar), *My car has been stolen*, *My car was vandalised*. A link says "Want to file a claim for damage/injury to third party? Tap here".
2. **Incident description:** "Tell us what happened and what was damaged." A free-text box (minimum 50 characters) with four pills that turn green as the customer covers each one: *Damage details*, *Incident details*, *When it happened*, *Who was driving*. A nudge appears if the damage is unclear: "Need more details of the damage". The prompt "Which parts were damaged? Eg: door, side mirror".
3. **Follow-up questions:** can the car be driven safely or should we arrange towing (*Safe to drive* / *Request towing*); did the accident result in death or serious injuries (*Yes* / *No*; if yes: "We're sorry to hear that. Are you okay to continue reporting your claim right now?" with *Yes, I'll continue* / *Call me*); was someone driving the car; when did it happen (*Today* / *Yesterday* / a date); where is your car right now (*With me* / *At the garage*). ACKO recommends keeping the car with the customer until the survey is complete.
4. **If the car is with the customer:** select the vehicle location (GPS or type the address). This is the survey address.
5. **Upload documents:** driving licence (DL) and registration certificate (RC). The RC is auto-fetched about 81% of the time. "Make sure they are clear and visible."
6. **Garage and survey:**
   - Car with the customer, **free pickup**: "Which garage should we drop your car at?", then the survey slot, with a complimentary pickup after the survey.
   - Car with the customer, **self drop**: "Where would you like to get your car repaired?" and "Please do not drop your car off at the garage before the survey is complete."
   - Car **already at the garage**: no steering. "Since your car is already at the garage, our surveyor will inspect the damage there."
7. **Pick a survey slot** (a date and a window such as 10:00 AM to 12:00 PM). Edge cases: no slots this week, no slots in two weeks ("You can drop off your car at the garage anytime in the next 7 days"), garage closed on Sundays, and a warning when the survey address changes (the chosen garage may be out of range).
8. **Review your claim details**, then **out of pocket costs**, then **claim reported**.
9. **Confirmation:** "Your claim has been reported and is under review." Then what happens next, a readiness checklist, and the Claim Handler call.

**After filing (end-to-end flowchart):**

Claim intimation, then claim review (admissibility and coverage check). If it is not accepted: "Claim rejected, reasons shared". If accepted: claim registered, documents uploaded (RC and DL), did the customer opt for pickup (yes: a crew member is assigned, the car is picked up and dropped at the garage; no: the customer drops the car), damage survey at the garage, repair estimate shared with the customer.

- "OK with this?" **Yes:** repair begins (procure parts, repair timeline depends on the damage, parts and paint availability), repair complete, quality check, garage sends the invoice for review, ACKO shares the invoice with the customer (a breakdown of parts, labour, deductible, ACKO's share and the customer's share).
- "User okay with this?" **Yes:** the customer pays their share, the car is delivered, the claim is closed. **No:** the customer calls out the discrepancies in a chat with the Claim Handler.
- Surveyor rule: "We assign a surveyor when the customer has reconfirmed their availability. Contact details are shared 1 hour before the slot, with a live tracking link. We also share a readiness checklist (keep keys ready, car is accessible and similar)."
- Payment: **cashless** (the garage handles damage, timeline and communication) or, in some cases of minor damage, **on-account settlement** where ACKO reimburses the customer.

**Garage steering rules (for the demo, simplified):**
- Car with the customer: show **two top-rated garages near you**, an *anchor* (the recommended one) and a *nudge* (the other). For a standard car older than 1 year, both within 10 km, the anchor is an **ACKO Drive Service Centre (ACKO owned)** and the nudge is an **ACKO Partner** garage. Other cases (new car, EV, luxury, obsolete car) change which garage categories are shown. The demo uses the standard case only.
- Benefits shown: ACKO manages end-to-end repairs, follows up with certified experts, complimentary pickup, and for customers with a no claim bonus: "Your NCB discount stays intact when you repair at this garage." (NCB lines only show if the customer's NCB would be hurt.)
- Below the two cards: "Want to see more cashless garages?" and "Can't find your garage? Add it here". Standard cashless garages come with: "ACKO does not manage repair follow-ups at these garages."
- A **compare** view shows who manages your repair, quality checks, repair timeline, and the NCB effect. For a non-cashless garage, "You pay the full bill out-of-pocket first and claim later" (reimbursement only).
- Distance is not shown when the pickup is free. If no garage is in range, the customer is offered quick settlement.

**Quick settlement rules:**
- Only if the car is **with the customer and drivable**.
- The damage must be surface-level. Surface damage options: paint scratches, small dents, cracked or broken plastic (bumper, mirror cover), minor cracked glass (headlight, windshield, window), other surface damage.
- **Not eligible** (the case goes to the garage route) if any of these apply: a bent or deeply dented frame, a part hanging loose or fallen off, fluid leaking, other structural damage, or airbags deployed.
- If the description is vague, ask about the damaged areas first. If the description is clear and the damage grade is confident, pitch quick settlement with no probing.
- The pitch: "Your claim is eligible for quick settlement. Instead of leaving your car at a garage, get the claim amount directly in your bank account and repair it when it's convenient." and "Why spend 10-15 days without your car? Since it is drivable, repair it whenever you're ready."

**What we change:** the bot replaces the forms. The **video survey comes before the garage choice** (in the app, the garage comes before the survey) so we can steer, or offer quick settlement, based on what we saw. [ASSUMPTION: a customer video can stand in for the surveyor's photos; validate with the claims team.]

## 5. The conversation script (English)

Keep every line in `src/locales/en.ts`, keyed by id, so Hindi and other languages are just more translation files later. The script itself lives in `src/script/claimScript.ts` as a list of nodes.

**Node shape:**
```ts
{
  id: 'safety',
  say: 'key.in.locale',        // what the bot speaks and shows
  expects: 'choice' | 'text' | 'digits' | 'yesno' | 'none',
  chips: ['key', 'key'],       // quick replies
  next: { yes: 'carNumber', hurt: 'emergency' },
  reprompt: 'key.in.locale',   // if no answer
  onSilence: 6000,             // ms
}
```

**Matching answers:** use simple rule-based matching (keywords such as yes/yeah/ok/sure, no/nope, hurt/injured/ambulance, towing/tow). No LLM is needed. If nothing matches, show the chips and re-ask once in a different wording.

### Global rules

- **Repeat:** "repeat", "say again" or "sorry" makes the bot repeat the last line.
- **Back:** "go back" returns to the previous question.
- **Person:** "talk to a person", "agent", "human" or "claim handler" opens the handoff screen (mock): "Sure. I'll connect you to a claims specialist. I'll also share what you've told me so you don't have to repeat it."
- **Stop/later:** "later" or "I'm busy" offers "I'll save your progress and send you a WhatsApp link to continue."
- **No answer:** after 6 seconds: "I didn't catch that. You can speak or tap an option." After 2 repeats, show chips and the keyboard. After 3, offer "Talk to a person" or "Continue on WhatsApp".
- **Numbers:** read digits one by one ("M H zero two D O one zero one seven"). Read money as "between forty and fifty-five thousand rupees" aloud, and show "₹40,000 – ₹55,000" on screen.
- **Confirm back** every car number, date and amount.
- **Never** promise a payout, an approval, or an exact amount. Always say "estimate".
- **Tone:** warm, short, plain. Say sorry once at the start, not after every answer.

### The script (accident path)

**N0. Greeting and safety**
- Bot: "Hi, I'm your ACKO claim assistant. I'm sorry this happened. I'll help you file your claim step by step. Most people finish in under five minutes, and you can pause and come back anytime. First, did anyone get seriously hurt?"
- Chips: `No, everyone is okay` / `Yes, someone is hurt` / `Not sure`
- (This also answers the app's question "Did the accident result in death or serious injuries?". Save the answer for the review screen.)
- Hurt → **N0a**: "I'm so sorry. If anyone needs help right now, please call 112. Are you okay to continue with the claim, or should one of our team call you?" Chips: `I'll continue` / `Call me`.
  - `Call me` → "Of course. Our team will call you shortly. Some phones mark our number as spam, so please don't ignore the call." (end; show "We'll call you")
- Not sure → "That's okay. If anyone needs a doctor, call 112 first. Is everyone able to talk and move?" Chips: `Yes` / `No` (No goes to N0a).

**N1. Which car** (the link already knows the customer)
- Bot: "Thanks. Is this the car that was in the accident? Swift Dzire, number M H zero two D O one zero one seven."
- Chips: `Yes, this one` / `A different car`
- `A different car` → "Tell me the car number." (digits or text). Confirm back: "I heard M H zero one A B one two three four. Is that right?" Not found (dev toggle): "I couldn't find that number. Let's try once more, or I can connect you to a person."
- If the customer says the other party's car or a person was hurt or damaged (third party): "For damage or injury to someone else, I'll connect you with a specialist. The demo covers damage to your own car." (links to the "third party" path in the app)

**N2. What happened**
- Bot: "What happened to your car?"
- Chips: `It was in an accident` / `Damaged, but no accident` / `It was stolen` / `It was vandalised`
- Only the first one runs the full demo. The others say: "That claim needs a few different steps. The demo covers accidents, so for this one I'll connect you to our team."

**N3. Your own words** (the app's text box, with four pills)
- Bot: "Tell me what happened and what was damaged, in your own words. For example: I was parking at the mall and scraped the left side against a pillar. The rear bumper has a dent and the tail light is cracked."
- On screen, show four pills: `Damage` / `How it happened` / `When` / `Who was driving`. Each turns green when the customer's words cover it. The customer can type or speak.
- Keyword detection: parts (bumper, door, mirror, headlight, tail light, bonnet, hood, windshield, glass, fender, tyre, dent, scratch, crack), how (hit, scraped, collided, skidded, fell, rear-ended, slammed), when (today, yesterday, last night, this morning, days ago, a date), who (I was driving, my wife or husband, the driver, parked).
- Then ask **only the missing pieces**, one at a time:
  - Missing damage: "Which parts were damaged? For example, a door or a side mirror."
  - Missing how: "How did it happen?"
  - Missing when: "When did it happen?" Chips: `Today` / `Yesterday` / `Earlier`. (Earlier: "Roughly how many days ago?")
  - Missing who: "Who was driving?" Chips: `I was` / `Someone else` / `Nobody, it was parked`
- Too short (under 5 words): "Just a few words are fine, like what happened and which part is damaged."
- Echo: "Thanks. I've noted: '<their words, first 140 characters>'."
- The app needs at least 50 characters across everything the customer said. The bot never mentions it.

**N4. Drivable?**
- Bot: "Can the car be driven safely, or should I arrange towing?"
- Chips: `It's safe to drive` / `I need towing`
- Towing → "Okay, I'll arrange a free tow. I'll use your location." (Show "Towing requested". Quick settlement is no longer offered.)

**N5. Where is the car**
- Bot: "Where is your car right now?"
- Chips: `With me` / `At a garage`
- `With me` → "Good. Please keep the car with you until the survey is done. It's an important step for reviewing your claim." Then N6.
- `At a garage` → **garage branch, no steering:** "Okay. Which garage is it? You can tell me the name or the area." (text) Then: "Since your car is already at the garage, our surveyor will inspect the damage there." Go to N7 (documents), then N13 (review). No video, no garage choice, no quick settlement.

**N6. Where are you** (the survey address)
- Bot: "Where are you right now? I can use your location, or you can tell me the address."
- Chips: `Use my location` / `Type the address`
- After the location: "Got it. I'll use C O two, Embassy Meadows, Bengaluru for the survey. Is that right?" Chips: `Yes` / `Change it`.

**N7. Documents**
- RC found (default): "Good news. I found your RC from the vehicle records, so there's nothing to upload."
- RC not found (dev toggle): "I couldn't fetch your RC. Please take a clear photo of it." Chips: `Take a photo` / `Send me the link`.
- Licence: "Now, a clear photo of the driver's licence, please. Make sure all four corners are visible." Chips: `Take a photo` / `Send me the link`. (The demo accepts any photo and shows a tick.)

**N8. Survey choice** [ASSUMPTION]
- Bot: "Next is the damage survey. It's a required step for your claim. You can do it yourself now with a short video, about three minutes, or schedule a surveyor to visit. Which would you like?"
- Chips: `Do it now with video` / `Schedule a surveyor` / `Why a video?`
- `Why a video?` → "A video shows the damage clearly, so I can give you an estimate right away. No photos to sort out, and no waiting for a visit."
- `Schedule a surveyor` → **N12** (slot booking).
- Before starting: "I'll need your camera. In this demo the video stays on your phone."

**N9. Guided video** (see section 6 for the mechanics)

Spoken lines, in order:
1. Setup: "Hold your phone sideways. Make sure there's enough light, and stand where you can see the whole car."
2. Front: "Start at the front of the car. Hold steady and show the whole front."
3. Front-left: "Walk slowly to the front-left corner."
4. Left side: "Keep going along the left side."
5. Rear-left: "Now the back-left corner."
6. Rear: "Show the whole back of the car."
7. Rear-right: "Move to the back-right corner."
8. Right side: "Walk along the right side."
9. Front-right: "Last corner, front-right."
10. Close-ups: "Now go close to each damaged area, about an arm's length away. First show the whole dent, then move closer."
11. Finished: "That's everything. Thank you. Give me a moment."

Live feedback lines (use the one that fits, at most one every 4 seconds):
- Shaky: "That's a bit shaky. Slow down and hold steady."
- Dark: "It's too dark here. Move to a brighter spot or turn on the torch."
- Too far: "Move a little closer."
- Side missed: "I missed the back-right side. Can you go back there?"
- Too fast: "A little slower, please."
- Good: "Perfect, keep going." (sparingly)

**N10. Result and route** (MOCK analysis, labelled "Sample result" in small text on screen)

The bot lists what it found, gives an estimate range, then **routes using the same rules as the app**:

**Route A, garage (default mock):** damage is structural, or the car is not drivable.
- Bot: "I've looked at the video. I can see damage on the front bumper, the left headlight, and the bonnet looks slightly out of place. The repair is likely to cost between forty and fifty-five thousand rupees. This is an estimate. The garage's final figure may differ. Because the damage goes beyond the surface, the best next step is a garage repair."
- Screen: three best frames, damage list (part, type, severity), the range, "How sure am I" (high, medium, low).
- Chips: `Okay` / `How did you get this?` / `I don't agree`
- `How did you get this?` → "I looked at the damage in your video and matched it with typical repair costs for your car. A garage or surveyor confirms the final amount."
- `I don't agree` → "No problem. A surveyor can check the car in person. Want me to arrange it?"
- Low confidence: add "I'd like a surveyor to look at this one too." and show a "Surveyor will check" tag.
- Next: **N11** (garage).

**Route B, quick settlement (demo toggle):** surface damage only (scratches, small dents, cracked plastic, minor glass), the car is drivable, and it is with the customer.
- Bot: "I've looked at the video. I can see paint scratches and a small dent on the front bumper. The estimate is between six and nine thousand rupees. Good news: this is surface damage on a car you can drive, so you qualify for quick settlement. Instead of leaving your car at a garage, we send the claim amount to your bank account, and you repair the car whenever it suits you. Why spend ten to fifteen days without your car?"
- Chips: `Tell me more` / `Yes, quick settlement` / `I'd rather use a garage`
- `Tell me more` → "After the survey is approved, we transfer the amount to your bank account. You can repair at any garage you like. I share the final amount with you before you confirm." Then offer chips again.
- Questions the bot answers (chips: `Can I switch?`, `What if it costs more?`, `More damage later?`, `Does it affect my NCB?`):
  - Switch: "Yes, you can switch to a garage repair any time before the money is sent. After that, you can't switch."
  - Costs more: "Tell us before you start the repair. We'll review the updated estimate and revise it if needed."
  - More damage later: "Quick settlement covers the damage we found. If hidden damage shows up later, contact us and we'll help you register a new claim."
  - NCB: "Yes. Just like a garage claim, it resets your no claim bonus for the next policy year."
- `Yes, quick settlement` → "Great. Please don't send the car for repair until the claim is approved. I'll pay into your bank account on the policy." Go to **N13** (review).
- `I'd rather use a garage` → N11.

**N11. Garage and pickup** (Route A, car with the customer)
- Bot: "Where would you like to get your car repaired? Here are two top-rated garages near you. ACKO Drive Service Centre is recommended: ACKO manages the whole repair, follows up with certified experts, and checks quality before handover. Kiran Motors Maruti is an ACKO partner garage."
- Screen: two full-width rows with chevrons. Row 1: `ACKO Drive Service Centre`, ACKO OWNED, RECOMMENDED, 5.4 km, 4.2 stars, "Your 35% NCB discount stays intact when you repair at this garage." Row 2: `Kiran Motors Maruti`, ACKO PARTNER, 7 km. Below, blue text links: "Compare garages", "See more cashless garages", "Add my own garage". One tap on a row selects it and moves on.
- `Compare garages` → "At an ACKO garage, we manage the repair for you, check quality before handover, and put your car first in line. At other cashless garages, you follow up with the garage yourself, and ACKO doesn't inspect the repair."
- `See more cashless garages` → list of 3 more rows. Note under them: "ACKO doesn't manage repair follow-ups at these garages."
- `Add my own garage` (or a non-cashless garage) → "Understood. At a garage outside our cashless network, you pay the full bill first and then claim it back. I'll explain the costs before you submit."
- Then pickup: "I can pick up your car after the survey and drop it at the garage, free of charge. Want that?" Chips: `Yes, pick it up` / `I'll drop it myself`
  - Pickup: "Done. We pick up the car after the survey, and you can track it live on its way."
  - Self drop: "Okay. Please don't take the car to the garage before the survey is done."

**N12. Schedule a surveyor** (only if the customer chose `Schedule a surveyor` at N8, or the video was low confidence)
- Bot: "Let's find a time. When would you like the surveyor to come?"
- Chips (slots): `Tomorrow, 10 to 12` / `Tomorrow, 2 to 4` / `Day after, 10 to 12` / `More slots`
- No slots (dev toggle): "I don't see any free slots this week. I'll arrange the survey once your car is at the garage. You have seven days to drop it off, and you can tell me here once it's there."
- Address change: "If you change the survey address, the garage you picked may be out of range. You may need to choose a different one."
- Garage closed on Sundays: "That garage is closed for surveys on Sundays. Want another day?"
- After booking: "All set. The surveyor will call you an hour before, and you'll get a live tracking link. I'll also ask you to reconfirm a few hours ahead. Before they come: tell your building security, keep the car keys ready, park in a well-lit spot, and take valuables out of the car."

**N13. Review**
- Bot: "Let me read your claim back. Car: Swift Dzire. What happened: <their words, shortened>. When: <when>. Driving: <who>. Anyone hurt: no. Car location: with you. <Garage and pickup | Quick settlement>. Documents: RC found, licence uploaded. Is everything correct?"
- Chips: `All correct` / `Change something`
- Screen: "Review your claim details" with sections: Your details, Selected coverage, Accident details, Garage details (or "Quick settlement"), Survey (video done or slot), Documents. Each with a blue "Edit" link.
- `Change something` → "What would you like to change?" Chips: `What happened` / `When` / `Who was driving` / `The garage` / `Something else`.

**N14. Out of pocket costs**
- Bot: "Before I submit, a quick note on costs. On every claim there's a mandatory deductible of one thousand rupees. Depending on your plan, you may also pay depreciation on replaced parts. I'll show you the full breakdown before the repair. Also, claiming will reset your no claim bonus at your next renewal. That happens after the claim is settled, not now."
- Chips: `Okay, submit` / `Tell me more` / `Talk to a person`
- `Tell me more` → "Depreciation is the part of the cost for old parts that you pay yourself. For example, thirty-five percent on most metal parts and fifty percent on paint, plastic and tyres, unless your plan covers it. Your plan's details are on the next screen."
- For quick settlement, skip the garage lines, keep the NCB line.

**N15. Claim registered**
- Bot: "All done. Your claim is registered. Your claim number is A C K O dash one two three four. Here's what happens next."
- Screen timeline: `Claim reported, under review` (today) → `<Survey scheduled or Video reviewed>` → `Claim Handler will call you` (10 to 12 tomorrow) → `Repair` (typically 7 to 30 days, depending on the garage) → `Settled` (within 2 days of the repair being completed). For quick settlement: `Survey reviewed` → `Money in your account` (within a few days of approval).
- Bot: "Please keep your phone handy. If you miss the call, your Claim Handler will call again. I'll update you on WhatsApp too, and we'll keep talking there. Just ask me anytime."
- Buttons: blue text link "Continue on WhatsApp", and a demo button "Next day".
- If the claim is not accepted (dev toggle): "I'm sorry. After review, we couldn't accept this claim. Your Claim Handler will explain the reasons, and you can ask me anything about them."

**N16. Next day: tracking on WhatsApp** (a WhatsApp-style chat; keep the light theme)

Show one status per tap on the demo panel's "Fast forward" button. The bot always starts from what it remembers.

- **State 1, estimate ready.** Customer chip: `Where is my claim?` Bot: "Hi <first name>. Your claim ACKO-1234 for the Swift Dzire is moving. The survey is reviewed and your repair estimate is ready: about forty-eight thousand rupees. Are you okay with this?" Chips: `Yes, go ahead` / `I have a question`.
  - `Yes, go ahead` → "Thanks. The garage will start the repair, and I'll message you when it's done. Repair time depends on the damage, and on parts and paint availability."
  - `I have a question` → "Sure. I'll connect you to Kiran, your Claim Handler. He'll have everything you've told me."
- **State 2, repair done, invoice.** Bot: "Good news, <first name>. Your car's repair is complete and it passed our quality check. Here's the invoice: parts, labour, the one thousand rupee deductible, ACKO's share, and your share. Are you okay with it?" Chips: `Yes, looks right` / `Something looks wrong`.
  - `Something looks wrong` → "Tell me what looks off, and I'll pass it to your Claim Handler right away."
- **State 3, pay and deliver.** Bot: "Thanks. Your share is <amount>. You can pay it here. Once it's paid, the garage hands over your car." Chips: `Pay now` / `Later`. After: "Paid. Your car is on its way back to you. I'll close the claim once it's delivered."
- **State 4, closed.** "Your car is delivered and your claim is closed. Thank you for your patience, <first name>. I'm here if you need anything else."
- Under every bot message show a small line: "Remembers your claim, your car and what you told me." This is the point of the screen.
- The customer can type any of: "where is my car", "when will the call come", "talk to my handler". Answer from the saved state; if you don't know, offer the person.

## 6. How the video step works (no AI vision API available)

- Use `getUserMedia` with the back camera (`facingMode: environment`) and `MediaRecorder`. Everything stays in the browser. Nothing is uploaded in the demo.
- Draw one frame per second to a canvas. Compute:
  - **Sharpness** (variance of a Laplacian). Below a threshold means "shaky".
  - **Brightness** (average luma). Below a threshold means "dark".
  - **Duplicate frames** (a small perceptual hash) so stills don't count twice.
- **Guidance** moves forward when the current side has about 2 sharp, bright frames, or the customer says "next" or taps "Done with this side".
- **Which side is on screen:** without a vision model, assume the customer follows the bot's order. Do not pretend to detect the side. The outline fills in as each step completes.
- The **analyzer is a swappable interface** so a real one can be added later:
  ```ts
  interface DamageAnalyzer {
    analyze(frames: Frame[]): Promise<DamageReport>   // parts, type, severity, confidence
  }
  ```
  - `MockAnalyzer` (default): returns one of the sample reports below, clearly labelled as sample data in the UI.
  - `ApiAnalyzer` (stub): calls `POST /api/analyze` on the Python backend. A real model can be plugged in there.
- Two sample reports, switched from the demo panel:
  - **Garage report (default):** front bumper (dent, moderate), left headlight (broken, moderate), bonnet (slightly out of place, structural). Confidence: medium. Range: ₹40,000 to ₹55,000. Route: garage.
  - **Quick settlement report:** front bumper (paint scratches and a small dent, minor). Confidence: high. Range: ₹6,000 to ₹9,000. Route: quick settlement (needs: car with the customer and drivable).

## 7. Estimate rules (placeholder only)

Keep these in `src/config/estimateRules.json` with a header comment: **"PLACEHOLDER numbers. Replace with ACKO repair-cost data before any real use."**

| Part | Minor | Moderate | Severe |
|---|---|---|---|
| Bumper | ₹3,000–6,000 | ₹8,000–18,000 | ₹20,000–35,000 |
| Headlight | ₹4,000–8,000 | ₹9,000–16,000 | ₹16,000–30,000 |
| Fender | ₹2,500–5,000 | ₹6,000–12,000 | ₹12,000–25,000 |
| Door | ₹3,000–7,000 | ₹8,000–18,000 | ₹18,000–40,000 |

Add the parts, add a labour factor, then show the total as a **range** (low sum to high sum). Never show a single number. If confidence is low or any part is severe, show a "Surveyor will check" tag.

## 8. Voice

- **Speaking:** use the browser's `speechSynthesis`. Prefer an `en-IN` voice, then any English voice. Slightly slower rate (about 0.95). Cancel speech when the customer starts talking.
- **Listening:** use `SpeechRecognition` (`webkitSpeechRecognition`) with interim results, English (India). It works best on Chrome (desktop and Android). iPhone Safari support is limited, so demo on Android Chrome or desktop Chrome in a phone-sized window.
- **Always provide a tap fallback** (chips and a keyboard), and a hidden **demo panel** (press `D`) with buttons for: skip a step, force RC fetch fail, force low confidence, jump to the next day. This makes the demo reliable when speech recognition misbehaves.
- **Voice provider interface** (so Sarvam and Gnani can be added when keys arrive):
  ```ts
  interface VoiceProvider {
    speak(text: string, lang: string): Promise<void>
    listen(lang: string): AsyncIterable<{ text: string; final: boolean }>
    stop(): void
  }
  ```
  - `BrowserVoice` (default, English).
  - `SarvamVoice` and `GnaniVoice`: documented stubs that read keys from environment variables. Build them in a later milestone.
- **Languages later:** Hindi first, then Tamil, Telugu, Marathi, Bengali, Kannada, Gujarati, Malayalam, Punjabi. Add translation files, not new code.

## 9. Which GitHub repos to use, and what to take from each

First step for Claude Code: create a `reference/` folder (git-ignored), shallow-clone the repos below, and read them. Report what is reusable before copying anything. Check each licence. Keep attribution in `THIRD_PARTY.md`. If a clone is blocked by the network, say so and ask me for the files.

| Repo | Take | Do not take |
|---|---|---|
| [pipecat-ai/pipecat](https://github.com/pipecat-ai/pipecat) (BSD-2) | The idea of a voice pipeline (listen, think, speak, interrupt). How its Sarvam services are wired, for the later Sarvam step. | Its telephony and server code. Video input isn't clearly documented, so don't rely on it for the video. |
| [GetStream/Vision-Agents](https://github.com/GetStream/Vision-Agents/) (Apache-2.0) | Examples of an agent that sees video and talks. How it connects a detector (YOLO or Roboflow) to a voice agent. | Anything that needs Stream's paid cloud. |
| [livekit/agents](https://github.com/livekit/agents) (Apache-2.0) | Its Gemini vision example, as a reference only for guidance wording and turn-taking. | Don't build on it now: Gemini is not available to us. |
| [Kamraanmulani/InsureAutoAI](https://github.com/Kamraanmulani/InsureAutoAI) (MIT) | Keyframe extraction from a walk-around video, severity logic, duplicate-image and EXIF checks. | The LLaVA 13B model (about 16 GB RAM). Its unverified accuracy claims. |
| [Ronak021/vehicle-damage-inspector](https://github.com/Ronak021/vehicle-damage-inspector) (MIT) | YOLOv8 inference code, how it handles a walk-around video, the severity and risk table structure. | Its Streamlit UI. Don't assume its notebooks run. |
| [Divyeshpratap/A.I.-AutoInspector](https://github.com/Divyeshpratap/A.I.-AutoInspector) (MIT) | The structure of its repair-cost equation (part, severity, labour). | Its RAG chatbot and anything needing API keys. |
| [Tarpit59/car-damage-and-parts-segmentation](https://github.com/Tarpit59/car-damage-and-parts-segmentation) | The idea of naming the damaged part ("front-left door") by combining damage and parts models. | Its code and weights: the author's model and data links are dead. |
| [roboflow/rf-detr](https://github.com/roboflow/rf-detr) | Later, if we train a real detector. | Nothing for the demo. |
| [CarDD dataset](https://github.com/CarDD-USTC/CarDD-USTC.github.io) | Its six damage categories as a vocabulary (dent, scratch, crack, glass shatter, lamp broken, tyre flat). | **Do not train or ship anything on CarDD.** Its licence blocks commercial use without the lab's permission. |

For the demo, the real analyzer is optional. If you can run a YOLOv8 damage model from the Ronak021 repo locally and it has weights that work, you may add it behind `ApiAnalyzer`. If it needs training or the weights are missing, leave the mock in place and tell me.

## 10. Tech and structure

- **Frontend:** React + Vite + TypeScript, as in the earlier attempt, if it is in this repo. Review that attempt first. Keep the scaffold and the `src/locales/en.ts` copy file if they are sound. **Replace the UI**: the earlier version did not match section 3. If the scaffold is not worth keeping, start clean and tell me.
- **Backend:** optional FastAPI in `backend/`, only for `/api/analyze` and a simple `/api/status` check. The demo must run fully without it.
- **No API keys** are needed for any milestone before 6. If a key is needed later, read it from `.env` and add `.env.example`. Never print keys. Add `.env` to `.gitignore`.
- **Folders:** `src/script/` (nodes), `src/locales/` (copy), `src/voice/` (providers), `src/vision/` (analyzers, frame checks), `src/config/` (estimate rules, mock data), `src/screens/`, `src/components/` (Orb, Captions, Chips, GarageRow, Timeline), `docs/`, `reference/` (git-ignored).
- **Cost log:** per session, store seconds of audio, characters spoken, and analyzer calls. Show it in the demo panel as an estimated cost per claim. Use the Sarvam rates as defaults and mark them as assumptions.
- **Privacy:** consent screen first ("This conversation and video are processed by AI. Don't share anything you don't want shared."). Use only your own sample videos and a car you film yourself. No real customer data.

## 11. Mock data (all flagged `// MOCK`)

- Car: Swift Dzire, number `MH02DO1017`, NCB 35%, comprehensive plan with zero depreciation and engine cover. (These match the Figma placeholders.)
- Customer first name: Archana (configurable).
- Survey address: C02, Embassy Meadows, HSR, Bengaluru.
- Garages: "ACKO Drive Service Centre (ACKO owned), 5.4 km, 4.2 stars", "Kiran Motors Maruti (ACKO partner), 7 km". Extra cashless garages: "Gi Auto Private Limited", "Marque One Garage", "Mytvs Car Garage Koramangala".
- Claim Handler: "Kiran", phone `+91 90000 00000`.
- Claim number: `ACKO-1234`.
- Mandatory deductible: ₹1,000.
- Slots: "Tomorrow, 10:00 AM to 12:00 PM", "Tomorrow, 2:00 PM to 4:00 PM", "Day after, 10:00 AM to 12:00 PM".
- Estimates: garage route ₹40,000 to ₹55,000; quick settlement route ₹6,000 to ₹9,000.
- Dates: always relative ("today", "by tomorrow", "by Friday").

## 12. Milestones (stop and show me after each)

1. **Shell and look:** phone frame, light theme, orb with all states, captions, chips, bottom bar, top bar, consent screen. Acceptance: matches section 3 in a 390x844 screenshot.
2. **Voice and the script engine:** `BrowserVoice`, the node engine, nodes N0 to N7 (including the four pills in N3, the injury branch, towing, and the at-the-garage branch), global rules, no-answer handling, demo panel. Acceptance: I can complete N0 to N7 by voice and by tapping alone.
3. **Guided video:** camera, frame checks, the car outline, N8 and N9 with live feedback lines. Acceptance: shaking the phone or covering the lens triggers the right line.
4. **Result and routes:** `MockAnalyzer` with two sample reports (garage and quick settlement), estimate rules, N10, N11 (two garage rows, compare, pickup), N12 (slots and edge cases). Acceptance: the toggle switches the route, a range is always shown and never a single number, and "Sample result" is visible.
5. **Review, costs, registered:** N13, N14, N15 with the timeline. Acceptance: the review reads back what the customer said.
6. **Next day on WhatsApp:** N16 with all four states and the memory line. Acceptance: the bot's answers use the car, the garage and the handler from earlier in the session.
7. **Voice providers:** `SarvamVoice` and `GnaniVoice` as real adapters when keys exist, plus a bake-off script that runs a folder of recordings through both and prints a table (language, word error rate, latency). Do not invent results.
8. **Polish:** README with setup steps, a one-minute demo script, and a screen recording script. Run the full demo path 3 times without errors.

## 13. Out of scope

Real claims systems, real policy lookup, real payments, bill and reopen flows, real WhatsApp integration (mock the chat), phone calls and telephony, user accounts, any real customer data, and training any model on CarDD.

## 14. Questions to ask me first

1. Does the earlier scaffold exist in this folder, and where?
2. Is there an ACKO logo file I can use?
3. Can you read the Figma frames in section 0? If not, tell me and continue with sections 4 and 5.

