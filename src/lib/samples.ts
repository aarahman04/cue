import type { StaticImageData } from "next/image";
import type { Brief, Kit } from "./kit";
import astronaut from "../../public/examples/astronaut.jpg";
import brawl from "../../public/examples/brawl.jpg";
import city from "../../public/examples/city.jpg";

type Sample = Pick<Brief, "type" | "topic"> & {
  name: string;
  image: StaticImageData;
  kit: Kit;
};

/** Written in advance, so people can try Cue without an API key. Always shown as samples. */
export const SAMPLES: Sample[] = [
  {
    type: "film",
    name: "Lonely astronaut",
    topic: "A cinematic short about a lonely astronaut finding a signal from Earth.",
    image: astronaut,
    kit: {
      titles: [
        "The Last Voice From Earth | Sci-Fi Short Film",
        "An Astronaut Alone in Orbit Finally Hears From Home",
        "Signal From Home",
        "What If Earth Called and You Couldn't Answer?",
        "Someone Down There Is Still Talking",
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
    topic: "A slow synth ballad about the last look at your city from a night flight out.",
    image: city,
    kit: {
      titles: [
        "Last Look at the City | Slow Synth Ballad",
        "Window Seat, Night Flight",
        "A Synth Ballad for Leaving the City You Love",
        "Every Light Down There Was Home",
        "For Anyone Who Watched Their City Get Smaller",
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
    topic: "A comedy short where two rival street musicians have to share one corner.",
    image: brawl,
    kit: {
      titles: [
        "Two Buskers, One Corner | Comedy Short Film",
        "This Corner Is Taken",
        "The Pettiest Music War on the Street",
        "What Happens When Rival Buskers Have to Share?",
        "I Was Playing Here First",
      ],
      description: `There is one good corner on this street, and two musicians who both think it's theirs.

Neither will leave. Neither will play quietly. This comedy short is about rivalry, stubbornness and very bad harmonies.

Whose side are you on? Pick your busker in the comments.`,
      hashtags: ["#ShortFilm", "#ComedyShort", "#Comedy", "#Buskers", "#StreetMusicians", "#StreetMusic", "#IndieFilm", "#Rivals", "#FunnyShortFilm"],
    },
  },
];
