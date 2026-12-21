/**
 * world.js — the 88-Key Kingdom: districts, NPCs, hotspots, collectibles.
 *
 * Each district maps to one Grade 5 chapter. Exploring a district means
 * tapping hotspots; each hotspot is an encounter (a question embedded in a
 * small scene with dialogue). Contributors can add hotspots/dialogue here
 * without touching the question generators.
 */

export const DISTRICTS = [
  {
    chapter: 1, name: 'Metronome Market', landmark: 'Dance-hall grand piano',
    tagline: 'Rhythm, irregular time & tuplets',
    colour: '#e4572e', collectible: 'Brass metronome',
    intro: 'The market stalls bounce out of time and the dance hall piano has lost its beat.',
    hotspots: [
      { id: 'busker', label: "Busker's piano", npc: 'Pip the busker', kind: 'beat',
        line: 'My left hand keeps the bass, my right hand fills the group — can you hear how it groups?' },
      { id: 'stall', label: 'Sheet-music stall', npc: 'Mabel', kind: 'text',
        line: 'These bars are all muddled. Help me sort the writing before the festival!' },
      { id: 'gate', label: 'Drum gate', npc: 'Gatekeeper Gus', kind: 'beat',
        line: 'The gate opens for pianists who can tap its rhythm back. Pitch does not matter — timing does.' },
      { id: 'tuner', label: 'Tuning corner', npc: 'Tuner Tam', kind: 'note',
        line: 'I will give you a reference note first. Everything is measured from there.' },
    ],
  },
  {
    chapter: 2, name: 'Clef Towers', landmark: 'Octave lifts',
    tagline: 'Tenor & alto clefs, octaves, enharmonics',
    colour: '#7b5ea7', collectible: 'C-clef key',
    intro: 'Two towers, four clefs, and lifts that move notes by octaves.',
    hotspots: [
      { id: 'lift', label: 'Octave lift', npc: 'Lift operator Lou', kind: 'text',
        line: 'Same letter, one floor up. Mind the ledger lines!' },
      { id: 'alto', label: 'Alto balcony', npc: 'Viola player Vera', kind: 'text',
        line: 'My C clef points at middle C. Can you read my part?' },
      { id: 'tenor', label: 'Tenor turret', npc: 'Cellist Theo', kind: 'note',
        line: 'Listen first, then name what you hear from the reference.' },
      { id: 'mirror', label: 'Enharmonic mirror', npc: 'Mirror keeper', kind: 'text',
        line: 'Same piano key, two spellings. Which one is mine?' },
    ],
  },
  {
    chapter: 3, name: 'Transpose Station', landmark: 'Key-signature tickets',
    tagline: 'B♭, A & F instruments vs concert piano',
    colour: '#2a9d8f', collectible: 'Concert-pitch ticket',
    intro: 'Trains of clarinets, trumpets and horns arrive sounding lower than written.',
    hotspots: [
      { id: 'clarinet', label: 'Clarinet platform', npc: 'Clara (B♭ clarinet)', kind: 'note',
        line: 'I read one note and sound another. The piano has to match me!' },
      { id: 'horn', label: 'Horn siding', npc: 'Hector (horn in F)', kind: 'text',
        line: 'A perfect fifth lower, every time. Check my ticket.' },
      { id: 'tickets', label: 'Ticket office', npc: 'Stationmaster', kind: 'text',
        line: 'New key signatures for every transposed part, please.' },
      { id: 'piccolo', label: 'Piccolo perch', npc: 'Pippa (piccolo)', kind: 'text',
        line: 'I sound an octave higher than I look!' },
    ],
  },
  {
    chapter: 4, name: 'Key Signature Gardens', landmark: 'Circle-of-fifths portal',
    tagline: 'Scales to six sharps/flats',
    colour: '#43aa5b', collectible: 'Fifths compass',
    intro: 'Flower beds in every key, and a portal that turns by fifths.',
    hotspots: [
      { id: 'portal', label: 'Fifths portal', npc: 'Gardener Fern', kind: 'text',
        line: 'Clockwise adds a sharp, anticlockwise adds a flat. Which way are we facing?' },
      { id: 'beds', label: 'Scale beds', npc: 'Gardener Fern', kind: 'text',
        line: 'A note is missing from this scale bed. Plant the right one at X.' },
      { id: 'fountain', label: 'Minor fountain', npc: 'Singer Sadie', kind: 'note',
        line: 'Major, harmonic minor or melodic minor? Listen to the top of the scale.' },
      { id: 'signs', label: 'Garden signs', npc: 'Gardener Fern', kind: 'text',
        line: 'Tonic, dominant, leading note — the signs name every degree.' },
    ],
  },
  {
    chapter: 5, name: 'Interval Bridges', landmark: 'Bracketed spans',
    tagline: 'Intervals, chromatic & compound',
    colour: '#3e7cb1', collectible: 'Bridge span ruler',
    intro: 'Each bridge spans an interval; the brackets show the distance.',
    hotspots: [
      { id: 'span', label: 'Bracket bridge', npc: 'Engineer Ida', kind: 'text',
        line: 'Bracket 1 marks the span. Count letters, then semitones.' },
      { id: 'echo', label: 'Echo arch', npc: 'Tuner Tam', kind: 'note',
        line: 'Reference note first — then echo the note that answers it.' },
      { id: 'tall', label: 'Tall span', npc: 'Engineer Ida', kind: 'text',
        line: 'This one is compound: more than an octave. Take the octave away first.' },
      { id: 'listen', label: 'Listening post', npc: 'Engineer Ida', kind: 'note',
        line: 'Hear the interval from the reference, then name it.' },
    ],
  },
  {
    chapter: 6, name: 'Grand Staff Castle', landmark: 'Cadence doors',
    tagline: 'Chords I/II/IV/V, inversions, cadences',
    colour: '#b5651d', collectible: 'Cadence crown',
    intro: 'Doors open only for the right cadence; the royal piano score marks its chords.',
    hotspots: [
      { id: 'door', label: 'Cadence door', npc: 'Door warden', kind: 'note',
        line: 'Two chords guard this door. Perfect, plagal or imperfect?' },
      { id: 'score', label: 'Royal score', npc: 'Court pianist', kind: 'text',
        line: 'Chord A is marked in the grand staff. Name it with its inversion letter.' },
      { id: 'boxes', label: 'Chord boxes', npc: 'Court pianist', kind: 'text',
        line: 'Write I, II, IV or V in the box under the bracketed melody.' },
      { id: 'bass', label: 'Bass stair', npc: 'Court pianist', kind: 'note',
        line: 'Left hand plays the bass; right hand fills the chord. Which chord is it?' },
    ],
  },
  {
    chapter: 7, name: 'Piano & Friends Bazaar', landmark: 'Voice theatre',
    tagline: 'Terms, ornaments, instruments, voices',
    colour: '#c94f7c', collectible: 'Ornament ribbon',
    intro: 'Stalls of harps and celestas, a choir warming up, inscriptions in Italian and German.',
    hotspots: [
      { id: 'inscription', label: 'Inscription wall', npc: 'Bazaar guide', kind: 'text',
        line: 'A niente, morendo, sotto voce… what do the signs ask the pianist to do?' },
      { id: 'ornament', label: 'Ornament stall', npc: 'Bazaar guide', kind: 'text',
        line: 'The ornament is written out in bracket 1. How is it played?' },
      { id: 'choir', label: 'Voice theatre', npc: 'Choirmaster', kind: 'text',
        line: 'Soprano to bass — who sings which line?' },
      { id: 'friends', label: 'Instrument friends', npc: 'Harpist Hana', kind: 'text',
        line: 'Definite pitch or indefinite? Reed or no reed? Sort my friends.' },
    ],
  },
  {
    chapter: 8, name: 'Music-Desk Library', landmark: 'Grand Recital stage',
    tagline: 'Music in context — the finale',
    colour: '#5a4fcf', collectible: 'Festival programme',
    intro: 'The full score of the Grand Recital. Read it like a pianist: bars, dynamics, degrees.',
    hotspots: [
      { id: 'score', label: 'Recital score', npc: 'Conductor', kind: 'text',
        line: 'Study the extract. TRUE or FALSE — check tempo and dynamics markings.' },
      { id: 'bars', label: 'Numbered bars', npc: 'Conductor', kind: 'text',
        line: 'Compare the bars and count the tonic notes.' },
      { id: 'finale', label: 'Finale rehearsal', npc: 'Rival pianist Rex', kind: 'note',
        line: 'One last listen before the recital. Reference note first, as always.' },
      { id: 'stage', label: 'Recital stage', npc: 'Conductor', kind: 'beat',
        line: 'Feel the two-hand pattern and tap the finale rhythm back.' },
    ],
  },
];

export const districtByChapter = (chapter) => DISTRICTS.find((d) => d.chapter === chapter);

/** Encounters needed to restore a district (half opens the next gate). */
export const ENCOUNTERS_PER_DISTRICT = 6;
