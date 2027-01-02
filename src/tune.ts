/*
 * The music, as data: an original tune in the style of a huayno, in A minor pentatonic.
 * `music.ts` plays it.
 */

/** Two beats of four sixteenths. */
export const STEPS = 8;
/** Beats a minute. */
export const BPM = 108;

/** The bass note, then the charango's strings. All in the scale, so G and Em go without their B. */
export const CHORDS: Record<string, string> = {
  Am: "A2 A4 E4 C5 E5",
  C: "C3 G4 E4 C5 E5",
  G: "G2 G4 D4 D5 G5",
  Em: "E2 G4 E4 D5 E5",
};

/** Bars split by `|`, with a note for each sixteenth: `.` rests, `-` holds the note before. */
export const PARTS = {
  verse: {
    chords: "Am Am C C G Em Am Am",
    melody: `E5 - D5 E5 G5 - E5 - | D5 - C5 D5 A4 - - . | C5 - D5 E5 G5 - A5 - | G5 - E5 D5 E5 - - . |
             D5 - E5 D5 G4 - D5 - | E5 - G5 E5 D5 - C5 - | A4 - C5 D5 C5 - A4 G4 | A4 - - - A4 - . .`,
  },
  chorus: {
    chords: "C C G Em C G Am Am",
    melody: `G5 - A5 G5 C6 - A5 - | G5 - E5 G5 A5 - - . | A5 - G5 E5 D5 - G5 - | E5 - - - . . D5 E5 |
             G5 - A5 G5 C6 - D6 - | C6 - A5 G5 D5 - E5 G5 | E5 - D5 C5 A4 - C5 D5 | A4 - - - A4 - . .`,
  },
  bridge: {
    chords: "Am Am G Em Am C G Em",
    melody: `A4 . A4 C5 D5 - C5 . | . . E5 D5 C5 - A4 . | G4 . G4 A4 D5 - C5 . | . . D5 C5 G4 - - . |
             A4 . C5 D5 E5 - G5 . | E5 . D5 C5 D5 - E5 . | D5 . C5 A4 G4 - A4 C5 | D5 - - E5 G5 - - .`,
  },
};

/** The quena is a clear flute and the zampoña is breathy panpipes. Both is panpipes an octave below. */
type Lead = "quena" | "zampona" | "both";
export const ORDER: [part: keyof typeof PARTS, lead: Lead][] = [
  ["verse", "quena"],
  ["verse", "zampona"],
  ["chorus", "both"],
  ["bridge", "zampona"],
  ["verse", "both"],
  ["chorus", "quena"],
];

/** One bar each, a place for each sixteenth. All but the bombo share the long-short-short beat. */
export const BEAT = {
  /** Which of the chord's strings. */
  charango: "1.234.32",
  /** `B` is the skin, `b` is a softer tap. */
  bombo: "B..bb.b.",
  shaker: "x.xxx.xx",
};
