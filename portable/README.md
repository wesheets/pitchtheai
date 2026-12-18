# Pitch the AI · Playground edition

This is the portable edition of [Pitch the AI](https://pitchtheai.com/). The standalone game and BringMy package contain the same game. Both include the arena, microphone, judge portraits, two compressed recordings, software licenses and audio notice. See [music permissions](../AUDIO_ASSET_NOTICE.md). The game keeps the round in memory. It has no public score submission, permanent player history, cloud storage or hosted voice service.

## Try a round

Open **Pitch-the-AI.html** in a browser and choose **Try an example → Start practice**. Watch the four monitors descend after the countdown. Select **Respond** when you are ready. Your answer clock starts then. The 20-minute room clock keeps running. Press Ctrl or Command with Enter to submit. Minimize the conversation to look around without losing the draft. Practice is scripted and scores the length and numerical specificity of your replies. It does not evaluate factual accuracy. In Investment mode, a practice score of at least 65 triggers a simulated offer. Only a player can accept it.

Choose **How this was built** during or after a round. Expand **This round** to see the tool calls, then inspect the question schema. Under **Build your own**, choose an interview coach, design review or language tutor and copy the brief. The brief contains no pitch or account data.

## Make the arena yours

- Enable sound in the header. The game starts muted. Judges can select cues via `update_pitch_details`. In the final two minutes the heartbeat joins the music unless the current cue is silent. The two embedded recordings need a browser with Web Audio and Ogg Opus decoding. Where an English voice is installed locally, use the speaker beside a question to hear it.
- Add an optional founder photo. The game uses a resized JPEG with a maximum edge of 480 pixels. By default the photo appears on your screen only. Turn on presentation feedback to allow one retake request. A retake stops the clock. Choose a new file or keep the original.
- Practice can suggest a brighter shot. Saved AIs get only the brightness range and orientation if you opt in. A retake adds up to one AI request. These judges have a text connection and cannot see the actual image.
- An invited WebMCP agent receives the resized founder image only with feedback enabled. You can separately attach one pitch slide (JPEG, PNG or WebP) for that agent. The tool returns the images as inline JPEG data. The agent must be able to inspect them and call `review_pitch_evidence` before continuing. A browser agent with screen access may also see anything displayed on the page.
- In a WebMCP question, pausing costs one judge. Resume to finish answering. You can recall one departed judge for a final question once any pending appeal is resolved. In practice and saved panels, judges can ask follow-ups and leave. You have 20 seconds to select **Wait, don’t go!**, then 20 seconds to write an appeal. Each judge gets one appeal. After questioning you can use **Second Chance** once to recall a departed judge for one last question. In practice, try two short answers to trigger an exit and use a concrete example with a number for the appeal.

## Use your saved BringMy AIs

Open the game from the signed-in Apps view and select **Use My AIs**. Public visitors can follow **Open in Apps** from the game listing. This mode uses BringMy’s saved connections and works independently of browser WebMCP support.

- **One AI** assigns the same saved AI to all four roles. Each seat has a separate BringMy session key.
- **Build my panel** lets you assign one ready AI per seat. Reuse an AI or choose up to four different AIs.
- Review your pitch, then select **Share pitch and start**. The four judges ask questions in order, with earlier answers available to later judges. All four then score the same transcript independently. Scores are averaged and the game applies its response limits.
- The stage edition makes up to 22 AI requests including follow-ups, appeals, one recall and a counteroffer, plus one for an optional photo retake. Retry sends another request to the same AI. Only the founder can submit answers, counter, pass or accept. Ending the round stops future turns. Already submitted requests may finish and be retained by the selected providers.

The game receives selected display names and validated game actions. Account credentials and the rest of your AI list stay with BringMy. Browser and desktop connections may need Companion running. The standalone HTML has no access to saved BringMy AIs.

## Try a browser agent

Use a compatible WebMCP browser with an agent attached to the game tab. If a browser restricts local files, host the single HTML file over HTTPS. Ordinary browsers support scripted play. Select **Invite my AI** only when you are ready to let the attached agent read the pitch, terms and replies. Copy the invitation into that agent. When the embedded clipboard is unavailable, select and copy the prompt manually. Keep this tab open.

The game displays the submitted terms, checks a unique room code and keeps the player in control of replies and deals. Anyone with tool access in that tab can read the active session after invitation. Do not use confidential details. The selected agent may retain messages. Ending the round clears local play state and removes the tool registrations. Reloading or exiting loses the current round.

## Distribute your game

- For a standalone demo, distribute the HTML file with its embedded notices. This file runs without the BringMy website.
- In a BringMy build with this integration, open **Apps → Add app → Upload a file → Open a BringMy package**. Select **Pitch-the-AI.bringmy.json**. Preview it and save a draft under your account.
- Keep the draft private until ready. Publishing requires the creator's confirmation and a separate reviewer. Published packages can be inspected, exported and remixed. Enable **Allow public play without signing in** only to make this version publicly playable. Turning off the link cannot recall an existing copy.
- The isolated BringMy player recognizes this specific HTML build by SHA-256. A title alone grants no privileges. A rebuilt or modified game can still run scripted practice. Review any new build before adding its digest and tools to a BringMy release.

## Build and adapt

From the repository root with FFmpeg 8.1.1 (libopus) on PATH and Node.js 22.14 or later, run `npm ci`, `npm run build:playground`, `npm run test:portable`, `npm run test:handoff`, `npm run typecheck` and `npm run lint`. The build prints the SHA-256 digest and writes both files in `outputs/`. The primary site's existing play route stays in place.

| Module                       | Responsibility                                                       |
| ---------------------------- | -------------------------------------------------------------------- |
| lib/panel.ts                 | Shared judges, response windows, reactions and score ceilings        |
| lib/webmcp.ts                | Original WebMCP definitions, room and turn guards, event receipts    |
| portable/room.ts             | In-memory rounds, script, timer, appeals, bids and founder decisions |
| portable/tools.ts            | Schema checks and 12 allowed tools for an invited browser agent      |
| portable/main.tsx, arena.css | Responsive lobby, live turn, offer and result views                  |
| portable/Behind.tsx          | Creator walkthrough, tool activity, reusable briefs                  |
| portable/build.mjs           | Single-file packaging with embedded portraits and licenses           |

BringMy manages its own judge assignments. The embedded edition runs in a sandbox. The host passes a dedicated message port to this exact game build and exposes its twelve tool definitions only on invitation. This does not grant the game access to BringMy credentials, saved sessions or other tools.

A reusable design starts with one player decision. Give an agent a way to present the challenge, read its status and respond after the player acts. Enforce that sequence in code. For example, an interview coach can ask a question and give feedback. Only the applicant can submit an answer.
