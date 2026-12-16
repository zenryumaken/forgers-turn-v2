// THE FORGER'S TURN — scene catalogue.
// 24 named, illustrated places. Difference counts per scene:
// 6,7,7,7,7,8,8,8,8,9,9,9,9,9,10,10,10,10,10,11,11,11,12,12 = 218.
(function () {
  "use strict";

  // Each scene: a bright palette, a sky body, three large set pieces that
  // make the place recognisable in a thumbnail, and a pool of large props
  // the seeded layout draws from. `hill` tints the distant silhouette band.
  function S(name, diffs, sky, ground, hill, accent, body, sets, props, note) {
    return {
      name: name, diffs: diffs, sky: sky, ground: ground, hill: hill,
      accent: accent, body: body, sets: sets, props: props, note: note
    };
  }

  var SCENES = [
    S("The Turning Gallery", 6, ["#ffe3a3", "#ffb37a"], "#8a5a3b", "#c97b4a", "#7a2e5a", "sun",
      ["arch", "house", "tree"],
      ["vase", "clock", "candle", "gem", "hat", "book", "lantern", "flower"],
      "Portraits watch the twin turn on its easel."),
    S("Dawn Bakery", 7, ["#ffd9a0", "#ff9e7d"], "#b06a42", "#d98a5a", "#a63d40", "sun",
      ["house", "stall", "tree"],
      ["cupcake", "teapot", "candle", "lantern", "flower", "book", "hat", "bottle"],
      "Warm windows, first loaves, one lying copy."),
    S("Harbour of Bells", 7, ["#aee3ff", "#5fb8e8"], "#2e7fa8", "#7fc4dd", "#e4572e", "sun",
      ["lighthouse", "boat", "tower"],
      ["anchor", "bell", "lantern", "starfish", "fish", "bottle", "kite", "hat"],
      "Every bell in the harbour rings a slightly wrong note."),
    S("The Clockmaker", 7, ["#f7d08a", "#e88f5a"], "#7c4a2d", "#b5713f", "#315c7a", "sun",
      ["tower", "house", "arch"],
      ["clock", "gear", "key", "candle", "book", "lantern", "gem", "teapot"],
      "A hundred clocks, and the twin keeps different time."),
    S("Glasshouse Rain", 7, ["#bfe8c9", "#6fc48f"], "#3f7d4e", "#8fd0a4", "#e4572e", "sun",
      ["dome", "tree", "arch"],
      ["flower", "plant", "mushroom", "umbrella", "teapot", "lantern", "vase", "owl"],
      "Rain on glass, orchids in rows, one copy too green."),
    S("Night Observatory", 8, ["#2b3a7a", "#6a5acd"], "#2e2a55", "#4a4a8a", "#ffd166", "moon",
      ["observatory", "mountain", "tree"],
      ["lantern", "gem", "book", "candle", "kite", "owl", "clock", "bottle"],
      "The forger copied the stars and moved three of them."),
    S("Spice Market", 8, ["#ffe0a3", "#ffb35c"], "#c47a3a", "#e0a35c", "#b33a3a", "sun",
      ["stall", "stall", "arch"],
      ["bottle", "vase", "lantern", "hat", "flower", "teapot", "gem", "umbrella"],
      "Saffron, cinnamon, and a twin that smells of paint."),
    S("Snowy Chapel", 8, ["#dcefff", "#a8c8ec"], "#eef4fb", "#c4d8f0", "#b33a3a", "sun",
      ["chapel", "tree", "mountain"],
      ["candle", "bell", "lantern", "book", "gem", "hat", "flower", "key"],
      "Fresh snow, old stone, footprints that do not match."),
    S("Desert Caravan", 8, ["#ffd98a", "#ff9e5e"], "#e8b96a", "#d99a4a", "#8a3b2e", "sun",
      ["tent", "cactus", "mountain"],
      ["bottle", "lantern", "hat", "vase", "gem", "umbrella", "key", "book"],
      "The caravan rests; the twin caravan rests differently."),
    S("The Sunken Reef", 9, ["#7ad4e8", "#2e8fb8"], "#1f6f96", "#4aa8c4", "#ff7a59", "sun",
      ["reef", "boat", "arch"],
      ["starfish", "fish", "anchor", "gem", "bottle", "flower", "lantern", "key"],
      "Coral castles and a copy that bubbles wrong."),
    S("Autumn Library", 9, ["#ffd9a8", "#f09a5a"], "#9a5a33", "#c47a45", "#5a7a3a", "sun",
      ["house", "tree", "arch"],
      ["book", "candle", "owl", "lantern", "teapot", "clock", "hat", "flower"],
      "Leaves in the margins; someone edited the shelves."),
    S("Rainy Tram Street", 9, ["#a8c4dc", "#6a8fb8"], "#4a5a6e", "#7a96b4", "#e4b33a", "sun",
      ["tram", "house", "tower"],
      ["umbrella", "lantern", "hat", "book", "bottle", "clock", "flower", "key"],
      "Wet cobbles double every light — one double is forged."),
    S("The Beekeeper", 9, ["#fff0b3", "#ffd166"], "#7ab84a", "#a8d47a", "#e48a2e", "sun",
      ["house", "tree", "stall"],
      ["flower", "plant", "teapot", "lantern", "hat", "bottle", "mushroom", "kite"],
      "Hives hum in tune; the twin hive hums a forgery."),
    S("Pirate Pantry", 9, ["#aee0d4", "#5ab8a0"], "#8a6a42", "#b8945e", "#b33a3a", "sun",
      ["boat", "tent", "tree"],
      ["bottle", "anchor", "gem", "key", "hat", "candle", "starfish", "lantern"],
      "Salt pork, rum, and a treasure map with extra X's."),
    S("Toy Workshop", 10, ["#ffe3ec", "#ffb3c9"], "#a86a8a", "#d49ab4", "#3a7ab8", "sun",
      ["house", "ferris", "tree"],
      ["kite", "balloon", "clock", "gear", "hat", "cupcake", "book", "lantern"],
      "Wind-up wonders, one of them wound backwards."),
    S("Volcano Observatory", 10, ["#ffb37a", "#e4572e"], "#5a3a33", "#8a5548", "#ffd166", "sun",
      ["volcano", "observatory", "tree"],
      ["lantern", "gem", "bottle", "book", "clock", "hat", "candle", "gear"],
      "The mountain rumbles; the copy rumbles in the wrong key."),
    S("Mushroom Court", 10, ["#c9f0d4", "#7ac48f"], "#3f7d55", "#8fd0a4", "#b33a6e", "sun",
      ["mushroomhouse", "tree", "arch"],
      ["mushroom", "flower", "lantern", "owl", "teapot", "gem", "plant", "candle"],
      "The fairy court is in session and someone forged a decree."),
    S("Ice Cream Pier", 10, ["#bfeaff", "#7ac8f0"], "#e8d9a8", "#a8d8ec", "#ff6e9a", "sun",
      ["ferris", "stall", "lighthouse"],
      ["cupcake", "balloon", "kite", "umbrella", "starfish", "hat", "lantern", "fish"],
      "Sprinkles everywhere — count them twice."),
    S("The Alchemist", 10, ["#d8c9f0", "#9a7ac4"], "#4a3a6e", "#7a64a8", "#3ac48f", "moon",
      ["tower", "house", "arch"],
      ["bottle", "candle", "gem", "book", "key", "lantern", "gear", "vase"],
      "Lead into gold, original into twin."),
    S("Carnival Midway", 11, ["#ffd9ec", "#ff9ec9"], "#7a4a8a", "#b47ac4", "#ffd166", "sun",
      ["carousel", "ferris", "tent"],
      ["balloon", "kite", "hat", "lantern", "cupcake", "gear", "gem", "umbrella"],
      "Calliope music and a midway that mirrors itself wrong."),
    S("Lighthouse Keeper", 11, ["#f7b37a", "#c45a6e"], "#3a5a7a", "#6a86a8", "#ffd166", "sun",
      ["lighthouse", "boat", "house"],
      ["lantern", "anchor", "bell", "book", "teapot", "starfish", "key", "candle"],
      "The lamp turns, the twin turns, the keeper counts both."),
    S("Bamboo Tea House", 11, ["#d4f0c9", "#8fd0a4"], "#5a8a55", "#a4d8a8", "#b85a3a", "sun",
      ["bamboo", "house", "bridge"],
      ["teapot", "plant", "lantern", "flower", "vase", "umbrella", "owl", "book"],
      "Steam curls over the cups; one curl is painted on."),
    S("Mirror Ballroom", 12, ["#f0d8ff", "#c49ae8"], "#6e4a8a", "#a87ac4", "#ffd166", "moon",
      ["arch", "dome", "house"],
      ["candle", "gem", "vase", "clock", "flower", "hat", "lantern", "book"],
      "A thousand reflections, and one of them is the forger's."),
    S("The Forger's Vault", 12, ["#ffe8a3", "#e8a84a"], "#6e4a2a", "#a87a45", "#b33a3a", "sun",
      ["tower", "arch", "mountain"],
      ["gem", "key", "clock", "candle", "vase", "book", "lantern", "gear"],
      "Every stolen original, stacked to the ceiling. End it here.")
  ];

  // The four suspects who haunt every case. One of them forged each twin;
  // their ink colour is the clue left in the case file.
  var FORGERS = [
    {
      id: "violetta", name: "Violetta Vane", ink: "#7a2e8a", inkName: "violet ink",
      skin: "#f2c49b", hair: "#3a2440", style: "bun", accessory: "glasses",
      coat: "#5a2e6e", quote: "I only ever copy masterpieces. This is… adequate."
    },
    {
      id: "marco", name: "Marco Brine", ink: "#1f7a8a", inkName: "teal ink",
      skin: "#c98a5e", hair: "#1f1a17", style: "beard", accessory: "earring",
      coat: "#1f5a6e", quote: "Salt air ruins paint, friend. Ask anyone at the harbour."
    },
    {
      id: "odette", name: "Odette Lark", ink: "#c43a5e", inkName: "rose ink",
      skin: "#f7d7b8", hair: "#e8b33a", style: "waves", accessory: "hat",
      coat: "#a63d5e", quote: "Darling, if I had forged it, it would be prettier."
    },
    {
      id: "silas", name: "Silas Quill", ink: "#3a6e2e", inkName: "green ink",
      skin: "#e0aa7e", hair: "#8a8a8a", style: "bald", accessory: "monocle",
      coat: "#3f5a33", quote: "I catalogue forgeries. I do not commit them. Probably."
    }
  ];

  // Difference kinds applied to props in the twin. Each has a truthful
  // case-file phrasing generated from the actual prop and change.
  var DIFF_KINDS = ["recolour", "vanish", "shrink", "flip", "swap"];

  var PROP_NAMES = {
    lantern: "lantern", vase: "vase", clock: "clock", bell: "bell",
    flower: "flower", mushroom: "mushroom", bottle: "bottle",
    teapot: "teapot", umbrella: "umbrella", kite: "kite", anchor: "anchor",
    candle: "candle", book: "book", cupcake: "cupcake", gear: "gear",
    starfish: "starfish", hat: "hat", balloon: "balloon", plant: "potted plant",
    fish: "fish", owl: "owl", key: "brass key", gem: "gem"
  };

  // Props that live in the sky band rather than on the ground.
  var SKY_PROPS = { kite: true, balloon: true, owl: true };

  window.FT_SCENES = SCENES;
  window.FT_FORGERS = FORGERS;
  window.FT_DIFF_KINDS = DIFF_KINDS;
  window.FT_PROP_NAMES = PROP_NAMES;
  window.FT_SKY_PROPS = SKY_PROPS;
})();
