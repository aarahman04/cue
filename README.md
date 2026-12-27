# Cue

Cue is an idea generator for songs and short films going on YouTube. Tell it what yours is about, and it gives you five title ideas, each with its own description and hashtags. It uses an open AI model that can run on your own computer for free.

**[Open Cue](https://cue-tau-five.vercel.app)**. The six examples work there straight away. To write kits for your own ideas, [run it on your computer](#run-it-on-your-computer) with a free AI model.

It is for the last ten minutes before an upload, when the work is finished and the text boxes are still empty.

![The song and film start screens, a finished kit, and the description and hashtags for one title](docs/desktop.jpg)

## Watch it

[![Watch the 4-minute video](docs/video.jpg)](https://cue-tau-five.vercel.app/demo.mp4)

**[Watch the 4-minute video](https://cue-tau-five.vercel.app/demo.mp4)**, with sound. It shows a song and a film going from idea to finished kit with the AI running on a laptop, then the website, then the phone layout.

## How it works

1. Choose **Song** or **Short film** and describe it in a sentence. Mood, tone and audience are optional.
2. Press **Generate ideas**. Five titles arrive first, because they are quick to write.
3. Pick a title. It becomes a poster, and its own description and hashtags appear below. Cue writes the one you picked first and the others behind it, so they are ready when you switch.
4. Edit anything, then copy one part or the full kit.

No AI set up yet? Open one of the six finished examples, three songs and three films. They were written in advance and are labelled as samples.

![Cue on a phone: the start screen, five titles, and a description with hashtags](docs/phone.jpg)

## Run it on your computer

Everything here is free. There is no key and no account, and your idea stays on your computer.

**You need** about 10 GB of free disk space and an internet connection for the downloads. It was built and tested on a laptop with 16 GB of memory and no graphics card.

### 1. Install three programs

| Program | What it does |
| --- | --- |
| [Node.js](https://nodejs.org) 22.12 or newer | Runs Cue |
| [Git](https://git-scm.com) | Downloads Cue |
| [Ollama](https://ollama.com/download) | Runs the AI on your computer |

**Windows:** open PowerShell and run these one at a time.

```powershell
winget install OpenJS.NodeJS.LTS
winget install Git.Git
winget install Ollama.Ollama
```

**Mac or Linux:** install each one from its link in the table.

Then **close the terminal and open a new one**, so it can find the new programs.

### 2. Set up the AI

Open the Ollama app once. It then waits in the background. On Linux, or if you have no app, run `ollama serve` and leave that terminal open.

Download the AI model. It is about 6 GB, so this takes a while, but only once.

```
ollama pull gemma4:e4b-it-qat
```

Check that it is there. The list should show `gemma4:e4b-it-qat`.

```
ollama list
```

### 3. Download Cue

```
git clone https://github.com/aarahman04/cue.git
cd cue
npm install
```

If Windows says that running scripts is disabled, type `npm.cmd` in place of `npm`, here and in the next step.

### 4. Start Cue

```
npm run dev
```

Open **http://localhost:3000**, describe a song or film and press **Generate ideas**. The first kit is the slowest, because the model has to load.

**To stop,** press Ctrl+C in the terminal. **To start again another day,** open Ollama, then run `npm run dev` in the `cue` folder. You don't need to repeat the other steps.

### If something goes wrong

| What you see | What to do |
| --- | --- |
| "No AI model is connected" | Open the Ollama app, or run `ollama serve`. Then check that `ollama list` shows `gemma4:e4b-it-qat`. |
| The first kit is slow | The model has to load into memory first. Cue starts loading it when you open the page, and it stays loaded for 30 minutes. |
| Every kit is slow | Without a graphics card, the processor does all the work. See the timings below, or try a smaller model. |
| "npm cannot be loaded because running scripts is disabled" | Use `npm.cmd` in place of `npm`. |
| "winget", "git", "npm" or "ollama" is not recognized | Close the terminal and open a new one. If it still fails, install that program from its website. |
| http://localhost:3000 shows something else | Another program is using that address. Open the one that `npm run dev` printed. |

### Choosing another model

Copy `.env.example` to `.env.local` and set `OLLAMA_MODEL` to any name from `ollama list`, then restart Cue.

Two models, compared on a laptop with an Intel i7-1255U, 16 GB of memory and no graphics card:

| Model | Five titles | Each description | Quality |
| --- | --- | --- | --- |
| `gemma4:e4b-it-qat` (default) | 5 to 24 seconds | About 25 seconds for the first, 12 to 15 for each one after it | Specific, warm and shaped by the title |
| `qwen3:1.7b` | About 8 seconds | About 12 seconds | Uneven. One description was just the title again |

These are a few runs, not a benchmark. A computer with a graphics card should be much faster.

| Variable | Purpose |
| --- | --- |
| `OLLAMA_MODEL` | The model to use. Defaults to `gemma4:e4b-it-qat`, or `gemma4:31b` when there is a key. |
| `CUE_API_KEY` | Only for a hosted copy. Uses the same open models on Ollama's servers. |
| `OLLAMA_URL` | Only if Ollama runs at another address. |

## Put it online

A website can't reach the Ollama on your computer, so a hosted copy needs a key for Ollama's own servers. Without one, the site still works and shows the six examples.

1. Import the repository at [vercel.com/new](https://vercel.com/new). The defaults are correct.
2. Create a key at [ollama.com/settings/keys](https://ollama.com/settings/keys). The key only works if the account has [usage credits](https://ollama.com/pricing), because Ollama's servers bill for each request. Running a model on your own computer stays free.
3. In the Vercel project, add it as `CUE_API_KEY`, mark it sensitive and redeploy. Visitors never see it and don't need their own.

## Design choices, and why

- **Two worlds, one app.** Songs are blue with flowing, swashed lettering. Films are yellow with lettering drawn from 1950s and 60s movie posters. You can tell where you are without reading a label, and switching sweeps one world across the other so nothing jumps.
- **Five lines tie it together.** Music is written on five lines, so a song's idea is written on five strings that move when you touch them. For a film, the same five lines become rays of light from an old camera, landing on the box where you type. They also draw the poster for each of the five titles.
- **Sound comes from the instrument.** Touch a string on the song side and it rings. Touch the camera on the film side to hear a shutter, a film winder, a clapperboard or a flash, with the projector running behind. Typing and choosing stay silent, and sound is off until you ask for it.
- **The title leads.** A viewer meets the title first, so it gets the most space and is set like a poster. That lets you judge it as a title and not as a line in a list.
- **Each title has its own copy.** "The City Got Smaller" and "Window Seat, Night Flight" promise different things, so one shared description would fit neither. Titles come first, then the descriptions arrive one by one while you look at them. One request writes them all, because without a graphics card the model needs seconds just to read its instructions.
- **Examples show real subjects.** An astronaut, two fighting musicians, a night bus. You understand the result before you have written a word, and opening one plays out exactly like using your own idea.
- **Few boxes, big targets.** The page is two halves with one clear button. Optional fields stay folded away. On a phone the halves stack and the copy button stays within reach.
- **An open, local model.** It costs nothing to run, needs no account, and an unreleased song or film never has to leave your computer.

It also works with a keyboard, respects reduced-motion settings, keeps your last kit in your browser, and lets the browser's back button do what you expect.

## For developers

```
src/app/api/generate/route.ts   POST endpoint: size limit, validation, rate limit, error responses
src/lib/ollama.ts               Prompts, model call, error mapping
src/lib/kit.ts                  Request and answer schemas (Zod), clean-up, copy format
src/lib/errors.ts               Every error code, status and user-facing message
src/lib/samples.ts              The six sample kits, written in advance
src/lib/session.ts              Workspace state and browser storage
src/lib/sound.ts                String, camera and projector sounds, made in the browser
src/art/                        Artwork for the six samples
src/components/                 Screens, kit panel, title poster, animated backdrop, copy button
```

Built with Next.js (App Router), React, TypeScript, Tailwind CSS and Zod.

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

The tests replace the model with a stub, so they don't need Ollama.

The model's answer is never trusted. The server cleans up small faults, such as a hashtag with a space, and rejects anything that breaks the rules. It asks again for whatever broke the rules, and if that fails too you see an error and never a half-finished answer.

## Limits

- AI makes mistakes. The prompt tells it not to invent names, dates, awards or links, but read the copy before you publish it.
- The app allows 20 requests per visitor every 5 minutes, which is ten full kits. The count lives in memory, so it slows casual overuse but is not a real quota. A busy public site needs a shared store or a firewall rule.
- A hosted copy has no login, so anyone with the link can use up its Ollama allowance.
- On a hosted copy with a key, ideas are sent to Ollama's servers. The app itself keeps no copy on the server and doesn't log ideas.
- The poster is a preview of the title, not a thumbnail file you can download.

## Credits

Designed and built with substantial help from an AI coding assistant, Claude Code, which also wrote the six sample kits. The default model is [Gemma 4](https://ollama.com/library/gemma4) by Google, run with [Ollama](https://ollama.com).

Songs are set in [Sansita Swashed](https://fonts.google.com/specimen/Sansita+Swashed), [Sansita](https://fonts.google.com/specimen/Sansita) Italic and [Alegreya Sans](https://fonts.google.com/specimen/Alegreya+Sans). Films are set in [Rakkas](https://fonts.google.com/specimen/Rakkas), based on the lettering of 1950s and 60s Egyptian movie posters, and [Special Gothic](https://fonts.google.com/specimen/Special+Gothic). They are all under the SIL Open Font License 1.1. Next.js downloads them at build time and serves them with the app.

Most icons and the mouse pointers are from [Phosphor Icons](https://phosphoricons.com) (MIT). The clapperboard, speaker, tick and text cursor were drawn for this project.

Songs are blue and films are yellow. The blue is Pale King's Blue from Sanzo Wada's 1930s *A Dictionary of Color Combinations*, using the value in [mattdesl/dictionary-of-colour-combinations](https://github.com/mattdesl/dictionary-of-colour-combinations) (MIT).

The sample artwork is in the public domain or free of copyright (CC0). All of it is cropped and some is recoloured:

- Lonely astronaut: NASA, [S84-27017](https://images.nasa.gov/details/s84-27017), 1984.
- Rival buskers: Georges de La Tour, *The Musicians' Brawl*, 1620s, J. Paul Getty Museum, [via Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Georges_de_La_Tour_-_Rixe_de_musiciens_-_Google_Art_Project.jpg).
- The last bus: [West Croydon Bus Station at night](https://commons.wikimedia.org/wiki/File:SL7_West_Croydon_Bus_Station_-_Night_-_March_2024.jpg), 2024. The destination sign was changed and the number plate and brand names were covered.
- Night flight ballad: NASA, [ISS040-E-091208](https://images.nasa.gov/details/iss040e091208), 2014.
- Kitchen radio: Nilo Velez, [WordPress Photo Directory](https://wordpress.org/photos/photo/49565c2ce1/).
- First band practice: Nilo Velez, [WordPress Photo Directory](https://wordpress.org/photos/photo/7086659866/).

NASA, the Getty and the photographers do not endorse this project.

Cue is independent and is not affiliated with YouTube or Google.
