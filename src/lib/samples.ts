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

/** Written in advance, so people can try Cue without an API key. Always shown as samples, three for each kind. */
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
      description: `An astronaut has been alone long enough to stop listening. Then the radio picks up a signal from Earth.

This short film stays inside that moment: the static, the voice underneath it, and the hope of being heard again.

Best watched in the dark, with headphones. If you were up there, what would you say first? Tell us in the comments.`,
      hashtags: ["#ShortFilm", "#SciFi", "#SciFiShortFilm", "#Astronaut", "#Space", "#Cinematic", "#IndieFilm", "#Filmmaking", "#Drama", "#Earth"],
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
      description: `The plane turns, the wing dips, and for a few seconds your whole city fits in the window.

This is a slow synth ballad about that last look: the streets you can still pick out, and the ones you already can't.

Play it on a late drive or a long flight. Which city did you leave? Tell us in the comments.`,
      hashtags: ["#SynthBallad", "#Synthwave", "#NewMusic", "#NightFlight", "#CityLights", "#LeavingHome", "#SlowSongs", "#LateNightMusic", "#ElectronicMusic"],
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
      description: `There is one good corner on this street, and two musicians who both think it's theirs.

Neither will leave. Neither will play quietly. This comedy short is about rivalry, stubbornness and very bad harmonies.

Whose side are you on? Pick your busker in the comments.`,
      hashtags: ["#ShortFilm", "#ComedyShort", "#Comedy", "#Buskers", "#StreetMusicians", "#StreetMusic", "#IndieFilm", "#Rivals", "#FunnyShortFilm"],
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
      description: `The kettle is on, the radio is a little out of tune, and my grandmother is already holding out her hand.

This is a warm folk song about dancing in the kitchen with someone who always knew the steps. It is small, bright and made for singing along.

Who taught you to dance? Tell us in the comments, and send this to them.`,
      hashtags: ["#FolkSong", "#NewMusic", "#FolkMusic", "#Grandmother", "#Family", "#KitchenRadio", "#AcousticMusic", "#FeelGoodMusic", "#Memories"],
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
      description: `Three chords, one working amp and a garage that still smells of cut grass. Nobody can play yet, and nobody cares.

This is a loud, happy punk song about a first band practice: the wrong notes, the right people and the noise that comes out anyway.

Were you ever in a terrible band? Give us its name in the comments.`,
      hashtags: ["#PunkRock", "#GaragePunk", "#NewMusic", "#BandPractice", "#GarageBand", "#PopPunk", "#LoudMusic", "#FirstBand", "#IndieMusic"],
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
      description: `The same route, the same faces, one last time. Tomorrow someone else will be driving.

This quiet short drama follows a bus driver through a final night shift, and the passengers who may not know it is the last one.

Who do you see every day and never talk to? Tell us in the comments.`,
      hashtags: ["#ShortFilm", "#Drama", "#ShortDrama", "#NightShift", "#BusDriver", "#Retirement", "#IndieFilm", "#QuietCinema", "#Filmmaking"],
    },
  },
];
