# Cue

Cue turns a rough idea for a song or short film into a YouTube release kit: five titles, a description and a set of hashtags, ready to edit and copy.

It is for the last ten minutes before an upload, when the work is finished and the text boxes are still empty.

## What it does

- Takes a song or short film idea. Mood, audience and tone are optional.
- Returns 5 titles, 1 description and 8 to 12 hashtags from a real AI model.
- Lets you edit every title and the description, with live character counts.
- Sets the chosen title as a poster. Each of the five titles gets its own colours and drawing, made from the same five lines.
- Lets you play the five lines like strings. Pull one, type or pick a title. Sound is off until you switch it on.
- Copies any title, the description, the hashtags, or the full kit as one block.
- Opens three sample kits without an API key. They were written in advance and are labelled as samples.
- Goes back to the idea to edit it, regenerates with new angles, and can restore the kit it replaced, edits included.
- Remembers your last brief and kit in your own browser. **Start over** clears them.

## Run it locally

You need Node.js 22.12 or newer. The three samples work straight away. To generate kits for your own ideas, you also need an [OpenRouter](https://openrouter.ai) API key.

```bash
npm install
cp .env.example .env.local   # then add your key to .env.local
npm run dev
```

Open http://localhost:3000.

| Variable | Required | Purpose |
| --- | --- | --- |
| `OPENROUTER_API_KEY` | For live AI | Server-side key. It is never sent to the browser. |
| `OPENROUTER_MODEL` | No | Any OpenRouter model that supports structured outputs and reasoning. Defaults to `~anthropic/claude-haiku-latest`, an alias for the newest Claude Haiku. |
| `OPENROUTER_BASE_URL` | No | Points the server at a mock provider for testing. |

## Check it

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

The tests replace the provider with a stub, so they need no key and cost nothing.

## How it works

```
src/app/api/generate/route.ts   POST endpoint: size limit, validation, rate limit, error responses
src/lib/openrouter.ts           Prompt, provider call, provider error mapping
src/lib/kit.ts                  Request and kit schemas (Zod), clean-up, copy format
src/lib/errors.ts               Every error code, status and user-facing message
src/lib/samples.ts              The three sample kits, written in advance
src/lib/session.ts              Workspace state and browser storage
src/lib/sound.ts                Plucked-string sound, made in the browser
src/components/                 Screens, kit panel, title poster, animated backdrop, copy button
```

Built with Next.js (App Router), React, TypeScript, Tailwind CSS and Zod.

The model is asked for structured JSON, but its answer is not trusted. The server cleans up small faults, such as a hashtag with a space, then rejects anything that breaks the rules. A bad answer becomes an error message, never a partial kit.

## Deploy to Vercel

1. In OpenRouter, create a separate key for the deployment and **give it a small credit limit**.
2. Import the GitHub repository at [vercel.com/new](https://vercel.com/new). The defaults are correct.
3. Add `OPENROUTER_API_KEY` as an environment variable and mark it sensitive. Visitors use the app without seeing the key or needing their own.
4. Deploy, then generate one song kit and one film kit to confirm that the key works.

## Security and limits

- The credit limit on the OpenRouter key is the real spending cap. When it runs out, the app says so.
- The app also allows 10 generations per client every 5 minutes. That count lives in memory, so separate server instances don't share it, and it resets on restart. It relies on the `X-Forwarded-For` header, which Vercel sets itself but which clients may be able to fake on other hosts. It slows casual overuse but is not a quota. For real traffic, use a shared store or a platform firewall rule.
- There is no login. Anyone with the link can use the deployment's credit up to the cap.
- Briefs are sent to OpenRouter and the model's provider. The app keeps no copy on the server and doesn't log briefs or provider messages.
- The prompt tells the model not to invent credits, dates, awards or links, but models make mistakes. Read the copy before publishing.
- The poster is a preview of the title, not a thumbnail file you can download.

## Credits

Designed and built with substantial help from an AI coding assistant, Claude Code. It also wrote the three sample kits. Generated kits come from the configured AI model.

The typefaces are [Sansita Swashed](https://fonts.google.com/specimen/Sansita+Swashed) for song titles, [League Gothic](https://fonts.google.com/specimen/League+Gothic) for film titles, [Shantell Sans](https://github.com/arrowtype/shantell-sans) for writing about songs, [Courier Prime](https://fonts.google.com/specimen/Courier+Prime) for writing about films and [Gabarito](https://github.com/naipefoundry/gabarito) for everything else, all under the SIL Open Font License 1.1. Next.js downloads them at build time and serves them with the app.

Most icons and the mouse pointers are from [Phosphor Icons](https://phosphoricons.com) (MIT). The clapperboard, speaker, tick and text cursor were drawn for this project.

Songs are blue and films are yellow. The blue is Pale King's Blue from Sanzo Wada's 1930s *A Dictionary of Color Combinations*, using the value in [mattdesl/dictionary-of-colour-combinations](https://github.com/mattdesl/dictionary-of-colour-combinations) (MIT).

The example pictures are in the public domain:

- Astronaut: NASA, [S84-27031](https://images.nasa.gov/details/S84-27031), 1984. Cropped.
- City at night: NASA, [ISS040-E-091208](https://images.nasa.gov/details/iss040e091208), 2014. Cropped.
- Street musicians: Georges de La Tour, *The Musicians' Brawl*, 1620s, J. Paul Getty Museum, [via Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Georges_de_La_Tour_-_Rixe_de_musiciens_-_Google_Art_Project.jpg).

NASA and the Getty do not endorse this project.

Cue is independent and is not affiliated with YouTube or Google.
