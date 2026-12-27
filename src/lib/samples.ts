import type { StaticImageData } from "next/image";
import astronaut from "@/art/astronaut.jpg";
import band from "@/art/band.jpg";
import bus from "@/art/bus.jpg";
import buskers from "@/art/buskers.jpg";
import city from "@/art/city.jpg";
import radio from "@/art/radio.jpg";
import type { Brief, Kit } from "./kit";

/** A sample's artwork: which part to show on the wide strip and on the tall poster, and the colour it fades into. */
export type Picture = { image: StaticImageData; strip: string; poster: string; ground: string };

type Sample = Pick<Brief, "type" | "topic"> & {
  name: string;
  picture: Picture;
  kit: Kit;
};

/** Written in advance, so people can try Cue without an AI model. Always shown as samples, three for each kind. */
export const SAMPLES: Sample[] = [
  {
    type: "film",
    name: "Lonely astronaut",
    picture: { image: astronaut, strip: "50% 14%", poster: "62% 0%", ground: "#070b16" },
    topic: "A cinematic short about a lonely astronaut finding a signal from Earth.",
    kit: {
      titles: [
        "The Last Voice From Earth | Sci-Fi Short Film",
        "Alone in Orbit, Then a Voice",
        "Signal From Home",
        "What If Earth Called?",
        "Someone Is Still Talking",
      ],
      details: [
        {
          description: `An astronaut has been alone long enough to stop listening. Then the radio picks up a signal from Earth.

This short film stays inside that moment: the static, the voice underneath it, and the hope of being heard again.

Best watched in the dark, with headphones. If you were up there, what would you say first? Tell us in the comments.`,
          hashtags: [
            "#ShortFilm",
            "#SciFi",
            "#SciFiShortFilm",
            "#Astronaut",
            "#Space",
            "#Cinematic",
            "#IndieFilm",
            "#Filmmaking",
            "#Drama",
            "#Earth",
          ],
        },
        {
          description: `Every window shows the same dark, and every day sounds the same. Then, on an ordinary orbit, someone speaks.

This cinematic short follows a lonely astronaut from silence to the first word heard in a very long time.

Would you answer straight away, or listen a little longer?`,
          hashtags: [
            "#AloneInOrbit",
            "#SpaceStation",
            "#Isolation",
            "#Orbit",
            "#ShortFilm",
            "#SciFiDrama",
            "#Cinematic",
            "#Silence",
            "#IndieFilm",
          ],
        },
        {
          description: `It could be a fault in the radio. It could be home.

This science fiction short is about one faint signal from Earth and the astronaut who can't stop turning the dial. It is a film about distance, and about how far a voice can travel.

What sound means home to you?`,
          hashtags: [
            "#SignalFromHome",
            "#Homesick",
            "#RadioSignal",
            "#Earth",
            "#Astronaut",
            "#ShortFilm",
            "#SciFiShort",
            "#SpaceFilm",
            "#Hope",
          ],
        },
        {
          description: `The phone doesn't ring in space. So what do you do on the day it does?

This short film asks one question and stays with it: an astronaut, a signal from Earth, and nobody else around to say whether it is real.

What would you want to hear first?`,
          hashtags: [
            "#WhatIf",
            "#EarthCalling",
            "#SciFiMystery",
            "#FirstContact",
            "#Astronaut",
            "#ShortFilm",
            "#ThoughtProvoking",
            "#SpaceMystery",
            "#IndieSciFi",
          ],
        },
        {
          description: `Somewhere under the static, a person is talking. They haven't given up, so neither can the astronaut listening.

This is a quiet science fiction short about loneliness, patience and the stubborn need to reach each other.

Who would keep calling for you?`,
          hashtags: [
            "#SomeoneIsListening",
            "#HumanConnection",
            "#Loneliness",
            "#Static",
            "#HopefulSciFi",
            "#ShortFilm",
            "#CharacterDrama",
            "#Space",
            "#Filmmaking",
          ],
        },
      ],
    },
  },
  {
    type: "song",
    name: "Night flight ballad",
    picture: { image: city, strip: "50% 40%", poster: "45% 50%", ground: "#120b05" },
    topic: "A slow synth ballad about the last look at your city from a night flight out.",
    kit: {
      titles: [
        "Last Look at the City | Slow Synth Ballad",
        "Window Seat, Night Flight",
        "A Ballad for Leaving",
        "Every Light Down There Was Home",
        "The City Got Smaller",
      ],
      details: [
        {
          description: `The plane turns, the wing dips, and for a few seconds your whole city fits in the window.

This is a slow synth ballad about that last look: the streets you can still pick out, and the ones you already can't.

Play it on a late drive or a long flight. Which city did you leave? Tell us in the comments.`,
          hashtags: [
            "#SynthBallad",
            "#Synthwave",
            "#NewMusic",
            "#NightFlight",
            "#CityLights",
            "#LeavingHome",
            "#SlowSongs",
            "#LateNightMusic",
            "#ElectronicMusic",
          ],
        },
        {
          description: `Seat by the window, forehead on the glass, city lights sliding under the wing.

This slow synth ballad is for the part of a night flight when nobody talks. It has soft synths, a lot of space, and one long look down.

Window or aisle, and what were you leaving?`,
          hashtags: [
            "#WindowSeat",
            "#NightFlight",
            "#PlaneViews",
            "#SynthBallad",
            "#AmbientPop",
            "#TravelMusic",
            "#LateNight",
            "#NewMusic",
            "#Dreamy",
          ],
        },
        {
          description: `Some songs are for arriving. This one is for the other direction.

It is a slow synth ballad about leaving a city you love on a night flight, and about how gentle and how final that can feel at the same time.

What is your leaving song?`,
          hashtags: [
            "#LeavingSong",
            "#Goodbye",
            "#SadSongs",
            "#SlowBallad",
            "#SynthBallad",
            "#MovingAway",
            "#Bittersweet",
            "#NewMusic",
            "#FarewellSong",
          ],
        },
        {
          description: `From up here you can't see which light was yours. You only know that one of them was.

This slow synth ballad looks down at a whole city from a night flight and counts everything it meant.

Which light would you look for first?`,
          hashtags: [
            "#CityLights",
            "#Home",
            "#Hometown",
            "#Nostalgia",
            "#SynthBallad",
            "#NightSky",
            "#EmotionalMusic",
            "#NewMusic",
            "#MissingHome",
          ],
        },
        {
          description: `First the streets go, then the river, then the towers. Then it is only a glow under the wing.

This slow synth ballad follows those last few minutes of a night flight out, as a whole life shrinks to something you could cover with your thumb.

What got smaller when you left?`,
          hashtags: [
            "#TheCityGotSmaller",
            "#Takeoff",
            "#LettingGo",
            "#GrowingUp",
            "#SynthBallad",
            "#Synthwave",
            "#MelancholyMusic",
            "#FromAbove",
            "#NewMusic",
          ],
        },
      ],
    },
  },
  {
    type: "film",
    name: "Rival buskers",
    picture: { image: buskers, strip: "50% 12%", poster: "47% 0%", ground: "#1b100a" },
    topic: "A comedy short where two rival street musicians have to share one corner.",
    kit: {
      titles: [
        "Two Buskers, One Corner | Comedy Short Film",
        "This Corner Is Taken",
        "The Pettiest War in Music",
        "Two Buskers. One Hat.",
        "I Was Playing Here First",
      ],
      details: [
        {
          description: `There is one good corner on this street, and two musicians who both think it's theirs.

Neither will leave. Neither will play quietly. This comedy short is about rivalry, stubbornness and very bad harmonies.

Whose side are you on? Pick your busker in the comments.`,
          hashtags: [
            "#ShortFilm",
            "#ComedyShort",
            "#Comedy",
            "#Buskers",
            "#StreetMusicians",
            "#StreetMusic",
            "#IndieFilm",
            "#Rivals",
            "#FunnyShortFilm",
          ],
        },
        {
          description: `One corner. One crowd. One musician who was definitely here first, according to both of them.

This comedy short is about a street corner, two performers and the kind of argument that only gets louder.

Who has the better claim? Make your case below.`,
          hashtags: [
            "#ThisCornerIsTaken",
            "#StreetCorner",
            "#Territorial",
            "#ComedyShort",
            "#Buskers",
            "#Standoff",
            "#ShortFilm",
            "#CityLife",
            "#FunnyFilm",
          ],
        },
        {
          description: `No one is hurt. No one is winning. No one will stop playing.

This comedy short reports from the front line of a very small war between two street musicians, fought entirely with music and terrible looks.

What is the pettiest thing you have ever refused to let go?`,
          hashtags: [
            "#PettyWar",
            "#BattleOfTheBuskers",
            "#MusicComedy",
            "#Rivalry",
            "#ComedyShort",
            "#ShortFilm",
            "#Petty",
            "#StreetMusicians",
            "#Satire",
          ],
        },
        {
          description: `They have two sets of songs, two very large egos and one hat for the coins.

This comedy short puts two rival street musicians on the same corner and lets the spare change decide who is right.

Would you drop a coin in, and for which one?`,
          hashtags: [
            "#OneHat",
            "#SpareChange",
            "#Busking",
            "#UnlikelyPartners",
            "#ComedyShort",
            "#ShortFilm",
            "#StreetPerformers",
            "#BuddyComedy",
            "#IndieComedy",
          ],
        },
        {
          description: `"I was playing here first" is a reasonable thing to say once. By the ninth time, it is practically a chorus.

This short comedy is about two street musicians, one shared corner and the last word, which neither of them will ever get.

When did you last argue about something this small?`,
          hashtags: [
            "#IWasHereFirst",
            "#LastWord",
            "#Arguments",
            "#ComedyShort",
            "#Buskers",
            "#ShortFilm",
            "#Stubborn",
            "#StreetMusic",
            "#ComedyFilm",
          ],
        },
      ],
    },
  },
  {
    type: "song",
    name: "Kitchen radio",
    picture: { image: radio, strip: "50% 62%", poster: "58% 50%", ground: "#2a0f06" },
    topic: "A warm folk song about dancing with my grandmother to the kitchen radio.",
    kit: {
      titles: [
        "Kitchen Radio | Warm Folk Song",
        "She Always Led",
        "Socks on the Kitchen Floor",
        "Turn It Up, Grandma",
        "What Song Was Playing?",
      ],
      details: [
        {
          description: `The kettle is on, the radio is a little out of tune, and my grandmother is already holding out her hand.

This is a warm folk song about dancing in the kitchen with someone who always knew the steps. It is small, bright and made for singing along.

Who taught you to dance? Tell us in the comments, and send this to them.`,
          hashtags: [
            "#FolkSong",
            "#NewMusic",
            "#FolkMusic",
            "#Grandmother",
            "#Family",
            "#KitchenRadio",
            "#AcousticMusic",
            "#FeelGoodMusic",
            "#Memories",
          ],
        },
        {
          description: `She never asked if I knew the steps. She just took my hands and went.

This warm folk song is about dancing in the kitchen with my grandmother, who always led, and about how easy it was to follow.

Who always led in your family?`,
          hashtags: [
            "#SheAlwaysLed",
            "#Grandmother",
            "#DancingTogether",
            "#FolkSong",
            "#FamilyLove",
            "#StrongWomen",
            "#AcousticFolk",
            "#NewMusic",
            "#Storytelling",
          ],
        },
        {
          description: `Shoes off, table pushed back, one good slide from the sink to the door.

This is a bright folk song about dancing in your socks while the kitchen radio plays and your grandmother laughs at you.

What was your kitchen floor like? Tell us everything.`,
          hashtags: [
            "#SocksOnTheFloor",
            "#KitchenDancing",
            "#ChildhoodMemories",
            "#FolkSong",
            "#HappyMusic",
            "#SimpleJoys",
            "#AcousticSong",
            "#NewMusic",
            "#Cosy",
          ],
        },
        {
          description: `There was one rule about the kitchen radio: if a good song came on, it went up.

This warm folk song is for the grandmother who reached the dial first, and for everyone who has danced beside a hot stove.

What song would your grandma turn up?`,
          hashtags: [
            "#TurnItUp",
            "#Grandma",
            "#RadioDays",
            "#FolkSong",
            "#SingAlong",
            "#FeelGoodMusic",
            "#FamilyTime",
            "#NewMusic",
            "#DanceInTheKitchen",
          ],
        },
        {
          description: `I remember the light, the kettle and her hands. I can't remember the song.

This gentle folk song goes looking for it: one afternoon, one kitchen radio and a dance with my grandmother that I would give a lot to hear again.

Is there a song you have been trying to find?`,
          hashtags: [
            "#WhatSongWasPlaying",
            "#Memory",
            "#Remembering",
            "#Nostalgia",
            "#FolkSong",
            "#Grandparents",
            "#GentleMusic",
            "#NewMusic",
            "#LostSongs",
          ],
        },
      ],
    },
  },
  {
    type: "song",
    name: "First band practice",
    picture: { image: band, strip: "50% 22%", poster: "64% 30%", ground: "#3a0a20" },
    topic: "A loud, happy punk song about our first band practice in a garage.",
    kit: {
      titles: [
        "Nobody Can Play Yet | Garage Punk Song",
        "Sorry to the Neighbours",
        "Three Chords and a Lawnmower",
        "Our First Practice Was Awful",
        "Louder Than the Washing Machine",
      ],
      details: [
        {
          description: `Three chords, one working amp and a garage that still smells of cut grass. Nobody can play yet, and nobody cares.

This is a loud, happy punk song about a first band practice: the wrong notes, the right people and the noise that comes out anyway.

Were you ever in a terrible band? Give us its name in the comments.`,
          hashtags: [
            "#PunkRock",
            "#GaragePunk",
            "#NewMusic",
            "#BandPractice",
            "#GarageBand",
            "#PopPunk",
            "#LoudMusic",
            "#FirstBand",
            "#IndieMusic",
          ],
        },
        {
          description: `Dear neighbours: we know. We heard it too.

This is a loud, happy punk song about a first band practice in a garage, and an apology that we don't completely mean. The door was closed. It did not help.

Have your neighbours ever complained about you?`,
          hashtags: [
            "#SorryNeighbours",
            "#NoiseComplaint",
            "#GaragePunk",
            "#PunkRock",
            "#LoudMusic",
            "#BandLife",
            "#FunnySongs",
            "#NewMusic",
            "#Suburbia",
          ],
        },
        {
          description: `We had three chords, a borrowed amp and a lawnmower in the way. The lawnmower had the best timing.

This punk song is a happy, noisy snapshot of our first practice in a garage that was never meant for music.

What was the strangest place you ever rehearsed?`,
          hashtags: [
            "#ThreeChords",
            "#Lawnmower",
            "#GarageBand",
            "#DIYMusic",
            "#PunkSong",
            "#GaragePunk",
            "#Rehearsal",
            "#NewMusic",
            "#LoFiPunk",
          ],
        },
        {
          description: `We started together. We did not finish together. We were not always sure it was the same song.

This loud punk song remembers our first band practice exactly as it was: awful, and the best afternoon of the year.

What were you terrible at the first time, and loved anyway?`,
          hashtags: [
            "#FirstPractice",
            "#AwfulButHappy",
            "#StartingABand",
            "#PunkRock",
            "#BeginnerBand",
            "#BestFriends",
            "#GaragePunk",
            "#NewMusic",
            "#NoTalentNeeded",
          ],
        },
        {
          description: `The washing machine was on spin. We took that personally.

This is a loud, happy punk song about a first practice in the garage, with a band squeezed between the laundry and the tools and turning everything up to win.

What did your first band have to compete with?`,
          hashtags: [
            "#LouderThanLaundry",
            "#TurnItUp",
            "#WashingMachine",
            "#PopPunk",
            "#PunkRock",
            "#GarageBand",
            "#HighEnergy",
            "#NewMusic",
            "#LoudAndHappy",
          ],
        },
      ],
    },
  },
  {
    type: "film",
    name: "The last bus",
    picture: { image: bus, strip: "50% 22%", poster: "38% 30%", ground: "#141629" },
    topic: "A quiet drama about a bus driver on the final night shift before retirement.",
    kit: {
      titles: [
        "Last Stop | Short Drama Film",
        "The Driver Knows Your Name",
        "One More Night on Route 9",
        "Who Drives the Driver Home?",
        "Thirty Years of Goodnight",
      ],
      details: [
        {
          description: `The same route, the same faces, one last time. Tomorrow someone else will be driving.

This quiet short drama follows a bus driver through a final night shift, and the passengers who may not know it is the last one.

Who do you see every day and never talk to? Tell us in the comments.`,
          hashtags: [
            "#ShortFilm",
            "#Drama",
            "#ShortDrama",
            "#NightShift",
            "#BusDriver",
            "#Retirement",
            "#IndieFilm",
            "#QuietCinema",
            "#Filmmaking",
          ],
        },
        {
          description: `A nod, a ticket, the same seat every night. You might never have asked the driver's name, but the driver knows yours.

This quiet short drama is about small kindnesses on a late bus, and one driver's final shift before retirement.

Who remembers your name when they don't have to?`,
          hashtags: [
            "#TheDriverKnowsYourName",
            "#Kindness",
            "#EverydayHeroes",
            "#Community",
            "#ShortDrama",
            "#ShortFilm",
            "#BusDriver",
            "#Humanity",
            "#IndieFilm",
          ],
        },
        {
          description: `Route 9 has the same stops, the same corners and the same broken street light. Tonight each one gets a goodbye.

This quiet drama rides along with a bus driver on the final night shift before retirement, one stop at a time.

Which route do you know by heart?`,
          hashtags: [
            "#Route9",
            "#NightBus",
            "#OneMoreNight",
            "#CityAtNight",
            "#ShortFilm",
            "#ShortDrama",
            "#Routine",
            "#FinalShift",
            "#SlowCinema",
          ],
        },
        {
          description: `Every night the driver gets everyone home. Tonight, when the bus is empty, there is one person left.

This short drama is about a bus driver's last shift before retirement, and what happens to the people who look after the rest of us.

Who takes care of the one who takes care of you?`,
          hashtags: [
            "#WhoDrivesTheDriver",
            "#Caretakers",
            "#Loneliness",
            "#Empathy",
            "#ShortDrama",
            "#ShortFilm",
            "#NightShift",
            "#CharacterStudy",
            "#EmotionalFilm",
          ],
        },
        {
          description: `Say goodnight to enough strangers and it adds up to a working life.

This quiet short drama follows a bus driver through one final night shift, and through all the small goodnights that came before it.

What will you miss about your job on the last day?`,
          hashtags: [
            "#Goodnight",
            "#Retirement",
            "#LifetimeOfWork",
            "#LastDay",
            "#WorkingLife",
            "#ShortFilm",
            "#QuietDrama",
            "#Farewell",
            "#IndieDrama",
          ],
        },
      ],
    },
  },
];
