// The course as data: the review page draws it now, the firmware's tables are generated from it later.
// Notes: "C4", "F#4", "Bb4:2" (beats, default 1), "C4+E4+G4" a chord, "r:1" a rest. The FM-1's keys are F3..G5.
// Figures: "keys:C4 E4", "row:W W *H" (* = marked), "beat:1 .5 .5", "staff:1# C4 G4" (1# = key signature), "circle:C G".
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = n => {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(n);
  if (!m) throw new Error('bad note ' + n);
  return PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1);
};
const parse = seq => {
  let t = 0;
  return seq.trim().split(/\s+/).map(tok => {
    const [p, d = '1'] = tok.split(':'), names = p === 'r' ? [] : p.split('+');
    const e = { t, d: +d, names, notes: names.map(midi) };
    if (!(e.d > 0)) throw new Error('bad length ' + tok);
    t += e.d;
    return e;
  });
};

const R = (text, sound, fig, o) => ({ kind: 'read', text, sound, fig, ...o });       // read, PLAY to hear
const P = (text, sound, o) => ({ kind: 'play', text, sound, ...o });                 // lit keys, waits for the right one; any: only the names matter, every octave counts
const F = (text, keys, backing) => ({ kind: 'free', text, keys, sound: backing });   // improvise on the lit keys
const T = (text, sound, bpm, o) => ({ kind: 'tap', text, sound, bpm, meter: 4, ...o }); // in time, any key
const E = (text, pool) => ({ kind: 'ear', text, pool });                             // answer -> sound or figure: one at random plays, SEL tells which
const G = (text, sound, chords, o) => ({ kind: 'fall', text, sound, chords, per: 4, ...o }); // falling notes, as in Songs; chords: one every per beats
const L = (title, words, steps, key = 'C', sol) => ({ title, words, steps, key, sol }); // sol: do re mi on the keys

const BLACK = 'F#3 G#3 A#3 C#4 D#4 F#4 G#4 A#4 C#5 D#5 F#5', FIVE = 'G3 A3 C4 D4 E4 G4 A4 C5 D5 E5 G5';
const CMAJ = 'C4 D4 E4 F4 G4 A4 B4 C5';
const I = 'C4+E4+G4', IV = 'C4+F4+A4', V = 'B3+D4+G4', VI = 'C4+E4+A4';
const HOME = `${I} ${IV} ${V} ${I}:2 r:.5 `; // sets the ear in the key before a question

const COURSE = [
{ title: 'First sounds', goal: 'Make music in the first minute, before any theory', lessons: [
  L('Black keys are friends', { pentatonic: 'A scale of five notes. Safe to improvise with, because no two of them rub.' }, [
    F('Play any black keys, in any order. There are no wrong notes here.', BLACK, 'F#2+C#3:4'),
    R('Why does it work? There is always at least one key between two of these notes, so nothing rubs.', 'F#4 G#4 A#4 C#5 D#5 F#5:2'),
    P('Climb the black keys. Follow the light.', 'F#4 G#4 A#4 C#5 D#5 F#5'),
    F('Now make a tune. Leave some silence between your ideas.', BLACK, 'F#2+C#3:4 D#2+A#2:4'),
  ], 'F#'),
  L('Finished or not', { home: 'The note a tune wants to end on. Also called the tonic.' }, [
    R('This tune stops too early. You want to hear more.', 'F#4 G#4 A#4 G#4:3'),
    R('This one sounds finished. It ends on its home note.', 'A#4 G#4 D#4 F#4:3'),
    E('Did the tune sound finished?', { 'No, it wanted more': 'F#4 A#4 C#5 G#4:3', 'Yes, it was finished': 'F#4 A#4 G#4 F#4:3' }),
    P('Play both: first the unfinished tune, then the finished one.', 'F#4 G#4 A#4 G#4:2 A#4 G#4 D#4 F#4:2'),
    F('Make your own tune. To finish it, press the left key of any three black keys. That is home.', BLACK, 'F#2+C#3:4'),
  ], 'F#'),
  L('High and low', { pitch: 'How high or low a note is.' }, [
    R('Keys on the left sound low. Keys on the right sound high.', 'F3 C4 G4 C5 G5:2'),
    E('Up, down, or did it stay?', { 'It went up': 'C4 G4:2', 'It went down': 'G4 C4:2', 'It stayed': 'E4 E4:2' }),
    E('A much smaller move. Up or down?', { 'It went up': 'E4 F4:2', 'It went down': 'F4 E4:2' }),
    P('Low, middle, high. Climb with the light.', 'C4 E4 G4:2'),
  ]),
  L('The same note, higher', { octave: 'The distance from a note to the next one with the same name. Eight white keys, counting both.' }, [
    R('These two keys are both C. They sound alike, one higher than the other.', 'C4 C5 C4+C5:2'),
    P('Play every C on this keyboard.', 'C4 C5'),
    P('Now every G. There are three.', 'G3 G4 G5'),
    E('Same note an octave up, or a different note?', { 'It was an octave': 'C4 C5:2', 'It was a different note': 'C4 A4:2' }),
    R('The pattern of keys repeats every octave. Learn one octave and you know them all.', 'C4 D4 E4 C5 D5 E5:2'),
  ]),
  L('Five white friends', { 'C pentatonic': 'C D E G A. The black key pattern moved to white keys.' }, [
    R('White keys have five friends too: C D E G A. We leave out F and B.', 'C4 D4 E4 G4 A4 C5:2'),
    P('Go up and come back home.', 'C4 D4 E4 G4 A4 G4 E4 D4 C4:2'),
    F('Improvise over two chords. Any lit key fits.', FIVE, 'C3+E3+G3:4 A2+C3+E3:4'),
    R('Thousands of folk songs use only these five notes. Amazing Grace, in Songs, is one of them.', 'G3 C4:2 E4:.5 C4:.5 E4:2 D4 C4:2'),
  ]),
  L('Notes that rub', { tension: 'A sound that wants to move on.', release: 'The calm when it gets where it wanted to go.' }, [
    R('Neighbours rub against each other. It is not wrong, it is tension.', 'B4+C5:3'),
    R('Notes further apart can be calm.', 'C4+G4:3'),
    E('Did it sound calm or tense?', { 'It was calm': 'C4+G4:3', 'It was tense': 'B3+C4:3' }),
    P('Play the tension, then let it go.', 'F4+B4:2 E4+C5:3', { keep: 1 }),
    R('Music breathes this way: tension, then release. Everything later in this course is built on it.', 'B3+D4+F4+G4:2 C4+E4+G4:3'),
  ]),
]},
{ title: 'Find your way', goal: 'Name any key without thinking', lessons: [
  L('Twos and threes', {}, [
    R('Black keys come in groups of two and three. They are your map.', null, 'keys:C#4 D#4 F#4 G#4 A#4'),
    P('Find every group of two.', 'C#4 D#4 C#5 D#5'),
    P('Now the full groups of three.', 'F#3 G#3 A#3 F#4 G#4 A#4'),
    R('Look for the groups, not for single keys. Your eyes will do it alone in a few days.', null, 'keys:C#4 D#4'),
  ]),
  L('C and F', {}, [
    R('C is the white key just left of the two black keys.', 'C4 C5', 'keys:C4 C5'),
    R('F is the white key just left of the three black keys.', 'F4', 'keys:F4'),
    P('Play C, then F, twice. Any C and any F will do.', 'C4 F4 C4 F4', { any: 1 }),
    P('The same idea in another order. Press REC after it: the lights then wait for you to think.', 'F4 C4 C4 F4', { any: 1 }),
  ]),
  L('Seven letters', { 'note names': 'C D E F G A B, then C again.' }, [
    R('White keys use seven letters: C D E F G A B. After B it starts again.', CMAJ),
    P('Say each name out loud as you play it.', CMAJ),
    P('Four of them, out of order. High or low, both are right.', 'D4 A4 E4 B4', { any: 1 }),
    P('Notes can spell words.', 'C4 A4 B4 B4 A4 G4 E4', { any: 1 }),
  ]),
  L('Sharps and flats', { sharp: 'One key to the right, written ♯.', flat: 'One key to the left, written ♭.' }, [
    R('A sharp ♯ is the very next key to the right. F♯ is the key right after F.', 'F4 F#4:2'),
    R('A flat ♭ is the very next key to the left. G♭ is the key just before G.', 'G4 Gb4:2'),
    R('So F♯ and G♭ are one key with two names. The name depends on where the music is going.', 'F#4:2', 'keys:F#4'),
    P('Play C♯, E♭, F♯, B♭.', 'C#4 Eb4 F#4 Bb4', { any: 1 }),
    P('Again, out of order.', 'Eb4 Bb4 C#4 F#4', { any: 1 }),
  ]),
  L('Half steps and whole steps', { 'half step': 'From one key to the very next one, black or white.', 'whole step': 'Two half steps. One key is skipped.' }, [
    R('A half step goes to the very next key, black or white.', 'C4 C#4:2'),
    R('A whole step skips one key.', 'C4 D4:2'),
    R('E to F and B to C are half steps: there is no black key between them.', 'E4 F4 r B4 C5:2'),
    P('Half, half, whole, whole.', 'C4 C#4 D4 E4 F#4'),
    E('Half step or whole step?', { 'It was a half step': 'C4 C#4:2', 'It was a whole step': 'C4 D4:2' }),
    P('One half step up from E, then a whole step up from there.', 'E4 F4 G4'),
  ]),
]},
{ title: 'Rhythm', goal: 'Keep a beat, read lengths, feel the bar', lessons: [
  L('The beat', { beat: 'The steady pulse you tap your foot to.', tempo: 'How fast the beat goes, in beats per minute.' }, [
    R('Music has a pulse, like a heart. Tap your foot with it.', 'C4 C4 C4 C4 C4 C4 C4 C4', 'beat:1 1 1 1', { click: 1 }),
    T('One tap on each beat. Any key. Four clicks count you in.', 'C4 C4 C4 C4', 80),
    T('The same, faster.', 'C4 C4 C4 C4 C4 C4 C4 C4', 120),
    R('The speed is called tempo. KNOB3 changes it in every lesson and song.', null, 'row:60 90 *120 160'),
  ]),
  L('Long and short', { 'quarter note': 'One beat.', 'half note': 'Two beats.', 'whole note': 'Four beats.' }, [
    R('A quarter note lasts one beat, a half note two, a whole note four.', 'C4 C4 C4:2 C4:4', 'beat:1 1 2 4', { click: 1 }),
    T('Long, short, short.', 'C4:2 C4 C4 C4:2 C4 C4', 90),
    T('Short, short, long.', 'C4 C4 C4:2 C4 C4 C4:2', 90),
    E('Where is the long note: first, last, or nowhere?', { 'It came first': 'C4:2 C4 C4', 'It came last': 'C4 C4 C4:2', 'They were all the same': 'C4 C4 C4 C4' }),
  ]),
  L('Silence counts', { rest: 'A silence with an exact length.' }, [
    R('A rest is a beat you do not play. You still count it.', 'C4 C4 r C4', 'beat:1 1 r1 1', { click: 1 }),
    T('Leave the third beat empty.', 'C4 C4 r C4 C4 C4 r C4', 90),
    T('Now the first beat is empty. Feel it, do not play it.', 'r C4 C4 C4 r C4 C4 C4', 90),
  ]),
  L('Bars of four and three', { bar: 'A group of beats. The first one is the strongest.', meter: 'How many beats a bar has. 4/4 has four.' }, [
    R('Beats come in groups called bars. In 4/4 you count one, two, three, four.', 'C5 C4 C4 C4 C5 C4 C4 C4', 'beat:1 1 1 1', { click: 1 }),
    R('In 3/4 you count one, two, three. This is the waltz.', 'C5 C4 C4 C5 C4 C4', 'beat:1 1 1', { click: 1, meter: 3 }),
    E('Four or three beats in a bar?', { 'It was four': 'C5 C4 C4 C4 C5 C4 C4 C4', 'It was three': 'C5 C4 C4 C5 C4 C4 C5 C4 C4' }),
    T('Tap a waltz.', 'C4 C4 C4 C4 C4 C4', 110, { meter: 3 }),
  ]),
  L('Two to a beat', { 'eighth note': 'Half a beat. Two fit in one beat.' }, [
    R('An eighth note is half a beat. Count one and two and.', 'C4:.5 C4:.5 C4:.5 C4:.5 C4 C4', 'beat:.5 .5 .5 .5 1 1', { click: 1 }),
    T('Quarter, quarter, then two eighths and a quarter.', 'C4 C4 C4:.5 C4:.5 C4 C4 C4 C4:.5 C4:.5 C4', 80),
    T('Start with the eighths.', 'C4:.5 C4:.5 C4 C4:.5 C4:.5 C4', 80),
  ]),
  L('The dot', { dot: 'Makes a note half as long again: a dotted quarter is one and a half beats.' }, [
    R('A dot makes a note half as long again. One beat becomes one and a half.', 'C4:1.5 C4:.5 C4:1.5 C4:.5', 'beat:1.5 .5 1.5 .5', { click: 1 }),
    T('Long, short. The short one comes just before the next beat.', 'C4:1.5 C4:.5 C4:1.5 C4:.5', 80),
    P('You know this from Ode to Joy.', 'E4:1.5 D4:.5 D4:2'),
  ]),
  L('Off the beat', { syncopation: 'Playing where the ear does not expect it, between the beats.', swing: 'Long and short eighths instead of equal ones.' }, [
    R('Play between the beats and the music starts to push. This is syncopation.', 'r:.5 C4 C4 C4 C4:.5', 'beat:r.5 1 1 1 .5', { click: 1 }),
    T('Tap only between the clicks.', 'r:.5 C4 C4 C4 C4:.5', 70),
    R('Swing makes the first eighth longer than the second. Jazz and blues live here.', 'C4:.67 C4:.33 D4:.67 E4:.33 G4:.67 E4:.33 C4', 'beat:.67 .33 .67 .33 .67 .33 1', { click: 1 }),
    E('Straight or swing?', { 'It was straight': 'C4:.5 D4:.5 E4:.5 G4:.5 A4:.5 G4:.5 E4', 'It was swing': 'C4:.67 D4:.33 E4:.67 G4:.33 A4:.67 G4:.33 E4' }),
  ]),
]},
{ title: 'The major scale', goal: 'Build a major scale from any key, and meet do re mi', lessons: [
  L('The recipe', { 'major scale': 'Seven notes built as whole whole half whole whole whole half.' }, [
    R('Play the white keys from C to C. This is the C major scale.', CMAJ),
    R('Its steps are always the same: whole, whole, half, whole, whole, whole, half.', CMAJ, 'row:W W *H W W W *H'),
    P('Play it and feel the two half steps, E to F and B to C.', CMAJ),
    P('And back down.', 'C5 B4 A4 G4 F4 E4 D4 C4:2'),
    E('Is this the major scale?', { 'Yes, it was major': CMAJ, 'No, it was not major': 'C4 D4 Eb4 F4 G4 Ab4 Bb4 C5' }),
  ]),
  L('Do re mi', { solfège: 'Singing notes with names: do re mi fa sol la ti.', 'movable do': 'Do is always home, whatever key you are in.' }, [
    R('Solfège gives every step of the scale a name you can sing. Do is home.', CMAJ, 'row:*do re mi fa sol la ti *do'),
    P('Three names are enough to start: do re mi.', 'C4 D4 E4 D4 C4:2'),
    P('Two more: fa and sol. KNOB4 changes the names on the keys.', 'C4 D4 E4 F4 G4 F4 E4 D4 C4:2'),
    G('Catch them as they fall. Say the names if you like.', 'C4 D4 E4 F4 G4:2 G4:2 G4 F4 E4 D4 C4:4', 'C C G C'),
  ], 'C', 1),
  L('Every note has a character', { 'stable notes': 'do mi sol. You can stop on them.', 'leading note': 'ti. It leans up to do.' }, [
    R('Do, mi and sol are places to rest.', 'C4 E4 G4 C4+E4+G4:2'),
    R('Ti leans up to do. Stop on it and it feels unfinished.', 'C4 E4 G4 A4 B4:3 r C5:2'),
    R('Fa leans down to mi.', 'C4+G4 F4:3 E4:3'),
    E('Did the tune sound finished?', { 'Yes, it ended on do': 'G4 A4 B4 C5:3', 'No, it stopped on ti': 'G4 A4 C5 B4:3' }),
    P('Send each one where it leans.', 'B4 C5 F4 E4 D4 C4:2'),
  ]),
  L('G major', { key: 'The scale a piece is built on, and the note it calls home.' }, [
    R('Use the same recipe from G. The last whole step lands on F♯.', 'G3 A3 B3 C4 D4 E4 F#4 G4:2'),
    P('Play G major. One black key.', 'G3 A3 B3 C4 D4 E4 F#4 G4:2'),
    R('With a plain F it is not major any more. Listen to the end.', 'G3 A3 B3 C4 D4 E4 F4 G4:2'),
    P('The same tune in two homes: first C, then G.', 'C4 D4 E4 C4:2 G4 A4 B4 G4:2'),
  ], 'G'),
  L('F major', { transpose: 'Move a tune to another key, keeping every step the same.' }, [
    R('From F the recipe needs one flat: B♭.', 'F3 G3 A3 Bb3 C4 D4 E4 F4:2'),
    P('Play F major.', 'F3 G3 A3 Bb3 C4 D4 E4 F4:2'),
    P('do re mi do, starting on F.', 'F4 G4 A4 F4:2'),
    R('Do moved to F, but do re mi sounds the same. That is why do can move.', 'C4 D4 E4 C4 F4 G4 A4 F4:2'),
  ], 'F'),
  L('Build your own', {}, [
    R('Pick any key, count W W H W W W H, and you have its major scale.', null, 'row:W W *H W W W *H'),
    P('D major. Count the recipe as you go.', 'D4 E4 F#4 G4 A4 B4 C#5 D5'),
    P('B♭ major. Two flats.', 'Bb3 C4 D4 Eb4 F4 G4 A4 Bb4'),
    F('Improvise in D major. Come home to D.', 'D4 E4 F#4 G4 A4 B4 C#5 D5', 'D3+F#3+A3:4 G2+B2+D3:4'),
  ], 'D'),
]},
{ title: 'Intervals', goal: 'Hear and name the distance between two notes', lessons: [
  L('Measuring distance', { interval: 'The distance between two notes, counted in letters.' }, [
    R('Count the letters, both ends included. C to E is C D E: a third.', 'C4 E4 C4+E4:2'),
    R('C to G is C D E F G: a fifth.', 'C4 G4 C4+G4:2'),
    P('A second, a third, a fourth and a fifth from C.', 'C4 D4 C4 E4 C4 F4 C4 G4'),
    R('A bigger number is a wider jump. An octave is eight.', 'C4 D4 C4 E4 C4 F4 C4 G4 C4 A4 C4 B4 C4 C5:2', 'row:2 3 4 5 6 7 8'),
  ]),
  L('Seconds and thirds', { third: 'Two scale steps. Major has 4 half steps, minor has 3.' }, [
    R('A second is a step. It walks.', 'C4 D4 C4+D4:2'),
    R('A third is a skip. It already sounds like harmony.', 'C4 E4 C4+E4:2'),
    R('Thirds come in two sizes. Major: 4 half steps, bright.', 'C4 E4 C4+E4:2'),
    R('Minor: 3 half steps, darker.', 'C4 Eb4 C4+Eb4:2'),
    E('Major third or minor third?', { 'It was a major third': 'C4 E4 C4+E4:2', 'It was a minor third': 'C4 Eb4 C4+Eb4:2' }),
    P('Major, then minor, from three keys.', 'C4+E4 C4+Eb4 F4+A4 F4+Ab4 G4+B4 G4+Bb4'),
  ]),
  L('Fourths and fifths', { 'perfect fifth': '7 half steps. The calmest interval after the octave.', 'perfect fourth': '5 half steps.' }, [
    R('A fifth is open and strong: 7 half steps.', 'C4 G4 C4+G4:2'),
    R('A fourth is 5 half steps. Amazing Grace starts with one.', 'G3 C4:2 E4:.5 C4:.5 E4:2'),
    E('Fourth or fifth?', { 'It was a fourth': 'C4 F4 C4+F4:2', 'It was a fifth': 'C4 G4 C4+G4:2' }),
    P('Turn a fifth upside down and you get a fourth.', 'C4+G4:2 G4+C5:2'),
    P('A fifth up from D.', 'D4 A4'),
  ]),
  L('Sixths and sevenths', { sixth: 'Major has 9 half steps, minor has 8.', seventh: 'Major has 11 half steps, minor has 10.' }, [
    R('A sixth is wide and warm.', 'C4 A4 C4+A4:2'),
    R('A major seventh almost reaches the octave. It is sharp and dreamy.', 'C4 B4 C4+B4:2'),
    R('A minor seventh is softer. It wants to move.', 'C4 Bb4 C4+Bb4:2'),
    E('Sixth, seventh or octave?', { 'It was a sixth': 'C4 A4:2', 'It was a seventh': 'C4 B4:2', 'It was an octave': 'C4 C5:2' }),
    P('Sixth, minor seventh, major seventh, octave.', 'C4+A4 C4+Bb4 C4+B4 C4+C5'),
  ]),
  L('The tritone', { tritone: '6 half steps: exactly half an octave. The most restless interval.' }, [
    R('Between the fourth and the fifth lies the tritone: 6 half steps.', 'F4 B4 F4+B4:2'),
    P('It wants out. Move both notes by a half step.', 'F4+B4:2 E4+C5:3'),
    E('Fourth, tritone or fifth?', { 'It was a fourth': 'C4+F4:3', 'It was a tritone': 'C4+F#4:3', 'It was a fifth': 'C4+G4:3' }),
    R('This little push drives most of the harmony you know. We meet it again in chapter 7.', 'B3+D4+F4+G4:2 C4+E4+G4:3'),
  ]),
  L('Tunes as rulers', {}, [
    R('Tie each interval to a tune you know. Major second: Frère Jacques.', 'C4 D4 E4 C4:2'),
    R('Perfect fourth: Amazing Grace.', 'G3 C4:2 E4:.5 C4:.5 E4:2'),
    R('Perfect fifth: Twinkle, twinkle. Listen to the jump.', 'C4 C4 G4 G4 A4 A4 G4:2'),
    R('Major third: the first three notes of The Saints begin with it.', 'C4 E4 F4 G4:3'),
    E('How far was the jump: second, third, fourth or fifth?', { 'It was a second': 'C4 D4:2', 'It was a third': 'C4 E4:2', 'It was a fourth': 'C4 F4:2', 'It was a fifth': 'C4 G4:2' }),
  ]),
]},
{ title: 'Chords', goal: 'Build triads anywhere, tell major from minor', lessons: [
  L('Three notes make a chord', { chord: 'Three or more notes at once.', triad: 'A chord of three notes stacked in thirds: root, third, fifth.' }, [
    R('Take a key, skip one, take one, skip one, take one. C E G is a chord.', 'C4 E4 G4 C4+E4+G4:3'),
    P('Build it one note at a time and keep them down.', 'C4+E4+G4:3', { keep: 1 }),
    R('The lowest note gives the name. It is the root. Then the third and the fifth.', 'C4 E4 G4', 'row:*root third fifth'),
    P('Keep the shape and move it: C, F, G.', 'C4+E4+G4 F4+A4+C5 G4+B4+D5'),
  ]),
  L('Major and minor', { major: 'Third of 4 half steps, then 3. Bright.', minor: 'Third of 3 half steps, then 4. Dark.' }, [
    R('Major is 4 half steps, then 3.', 'C4+E4+G4:3'),
    R('Move the middle note down one key and it is minor: 3, then 4.', 'C4+Eb4+G4:3'),
    E('Major or minor?', { 'It was major': 'C4+E4+G4:3', 'It was minor': 'C4+Eb4+G4:3' }),
    P('C major, C minor, D major, D minor.', 'C4+E4+G4 C4+Eb4+G4 D4+F#4+A4 D4+F4+A4'),
    P('A minor. 3 half steps, then 4.', 'A3+C4+E4'),
  ]),
  L('The odd two', { diminished: 'Two minor thirds. Nervous.', augmented: 'Two major thirds. Floating.' }, [
    R('Two small thirds: diminished. It is nervous.', 'B3+D4+F4:3'),
    R('Two large thirds: augmented. It floats.', 'C4+E4+G#4:3'),
    P('Calm the nervous one.', 'B3+D4+F4:2 C4+E4+G4:3'),
    E('Major, minor, diminished or augmented?', { 'It was major': 'C4+E4+G4:3', 'It was minor': 'C4+Eb4+G4:3', 'It was diminished': 'C4+Eb4+Gb4:3', 'It was augmented': 'C4+E4+G#4:3' }),
  ]),
  L('The family of a key', { 'roman numerals': 'Chords numbered by scale step. Large is major, small is minor.' }, [
    R('Build a triad on every white key and you get the seven chords of C major.', 'C4+E4+G4 D4+F4+A4 E4+G4+B4 F4+A4+C5 G4+B4+D5 A4+C5+E5 B4+D5+F5'),
    R('We number them. Large numerals are major, small ones minor, ° is diminished.', null, 'row:*I ii iii *IV *V vi vii°'),
    P('Play the whole family.', 'C4+E4+G4 D4+F4+A4 E4+G4+B4 F4+A4+C5 G4+B4+D5 A4+C5+E5 B4+D5+F5 C5+E5+G5'),
    R('The pattern is the same in every major key. Learn it once.', null, 'row:I ii iii IV V vi vii°'),
  ]),
  L('Upside down', { inversion: 'The same chord with another note at the bottom.' }, [
    R('Put the C on top. Still C major, now in first inversion.', 'C4+E4+G4:2 E4+G4+C5:2'),
    R('Again: second inversion, with G at the bottom.', 'E4+G4+C5:2 G4+C5+E5:2'),
    P('Climb through all of them.', 'C4+E4+G4 E4+G4+C5 G4+C5+E5 C5+E5+G5'),
    P('Inversions keep the hand still. C to F by moving two fingers.', 'C4+E4+G4 C4+F4+A4 C4+E4+G4'),
    E('Hear the root, then the chord. Is the root, the third or the fifth at the bottom?', { 'The root was at the bottom': 'C4 r:.5 C4+E4+G4:3', 'The third was at the bottom': 'C4 r:.5 E4+G4+C5:3', 'The fifth was at the bottom': 'C4 r:.5 G3+C4+E4:3' }),
  ]),
  L('Broken chords', { arpeggio: 'The notes of a chord one after another.' }, [
    R('Play the notes of a chord one by one: an arpeggio. ARP does this to any example.', 'C4:.5 E4:.5 G4:.5 C5:.5 G4:.5 E4:.5 C4'),
    P('Roll through C, A minor, F and G.', 'C4 E4 G4 A3 C4 E4 F3 A3 C4 G3 B3 D4'),
    P('C minor, broken: up and back down.', 'C4 Eb4 G4 Eb4 C4:2'),
    F('Keep the chord notes at the start of each bar and wander between them.', CMAJ, 'C3+E3+G3:4 F2+A2+C3:4 G2+B2+D3:4 C3+E3+G3:4'),
  ]),
]},
{ title: 'Harmony', goal: 'Know why chords follow each other', lessons: [
  L('Home, away, back', { tonic: 'I. Home.', subdominant: 'IV. Away.', dominant: 'V. Pulls back home.' }, [
    R('Three chords tell a story. I is home, IV goes away, V wants to return.', `${I}:2 ${IV}:2 ${V}:2 ${I}:3`, 'row:*I IV V *I'),
    P('Play the story.', `${I}:2 ${IV}:2 ${V}:2 ${I}:3`),
    E('Did it sound finished?', { 'Yes, it ended on I': `${I} ${IV} ${V} ${I}:3`, 'No, it stopped on V': `${I} ${IV} ${I} ${V}:3` }),
    R('With these three you can play Jingle Bells, The Saints and most folk songs.', `${I}:2 ${IV}:2 ${I}:2 ${V}:2 ${I}:3`),
  ]),
  L('Smooth hands', { 'voice leading': 'Moving each note of a chord to the nearest note of the next one.' }, [
    R('Jumping from chord to chord is heavy.', 'C4+E4+G4:2 F4+A4+C5:2 G4+B4+D5:2 C4+E4+G4:3'),
    R('Move each finger as little as you can. The same chords, but they flow.', `${I}:2 ${IV}:2 ${V}:2 ${I}:3`),
    P('Keep C down for the first two. Then everything slides one step.', `${I}:2 ${IV}:2 ${V}:2 ${I}:3`),
    E('Smooth or jumping?', { 'It was smooth': `${I} ${IV} ${V} ${I}:2`, 'It was jumping': 'C4+E4+G4 F4+A4+C5 G4+B4+D5 C4+E4+G4:2' }),
  ]),
  L('Endings', { cadence: 'The chords that close a phrase.', 'deceptive cadence': 'V goes to vi instead of home.' }, [
    R('V to I sounds finished, like the end of a story.', `${V}:2 ${I}:3`, 'row:V *I'),
    R('IV to I is a softer ending. Choirs sing Amen on it.', `${IV}:2 ${I}:3`, 'row:IV *I'),
    R('Stopping on V sounds unfinished. You wait for more.', `${I}:2 ${IV}:2 ${V}:3`, 'row:I IV *V'),
    R('V to vi: a surprise.', `${V}:2 ${VI}:3`, 'row:V *vi'),
    E('Which ending was it: V to I, IV to I, or V to vi?', { 'It was V to I': `${HOME}${V}:2 ${I}:3`, 'It was IV to I': `${HOME}${IV}:2 ${I}:3`, 'It was V to vi, the surprise': `${HOME}${V}:2 ${VI}:3` }),
    P('Play all three.', `${V} ${I}:2 ${IV} ${I}:2 ${V} ${VI}:2`),
  ]),
  L('Four chords, many songs', { progression: 'A row of chords that repeats.' }, [
    R('I V vi IV. Half of the radio is built on it.', `${I}:2 ${V}:2 ${VI}:2 ${IV}:2`, 'row:*I V vi IV'),
    P('Play it with smooth hands.', `${I}:2 ${V}:2 ${VI}:2 ${IV}:2`),
    R('Start from vi and the mood changes. The chords are the same.', `${VI}:2 ${IV}:2 ${I}:2 ${V}:2`, 'row:*vi IV I V'),
    F('Improvise over it with your five friends.', FIVE, 'C3+E3+G3:4 G2+B2+D3:4 A2+C3+E3:4 F2+A2+C3:4'),
  ]),
  L('Two five one', { 'ii V I': 'The main road home in jazz.' }, [
    R('ii prepares V, and V falls home. Jazz walks this road all night.', 'D4+F4+A4:2 D4+G4+B4:2 C4+E4+G4:3', 'row:ii V *I'),
    P('D minor, G, C.', 'D4+F4+A4:2 D4+G4+B4:2 C4+E4+G4:3'),
    P('In G major: A minor, D, G.', 'A3+C4+E4:2 A3+D4+F#4:2 G3+B3+D4:3'),
    R('Look at the roots: D, G, C. Each falls by a fifth.', 'D3:2 G2:2 C3:3', 'row:D G *C'),
  ]),
  L('Bass and chord', { bass: 'The lowest note. It decides how the whole chord feels.' }, [
    R('A different bass note under the same chord changes its weight.', 'C3+E4+G4+C5:2 E3+E4+G4+C5:2 G2+E4+G4+C5:2'),
    P('Bass, chord, chord: a waltz.', 'G3 C4+E4 C4+E4 G3 B3+D4 B3+D4'),
    P('Walk the bass down while the chord stays.', 'C4+E4+G4 B3+E4+G4 A3+E4+G4 G3+E4+G4'),
    P('Only the bass. Start on C.', 'C4 A3 F3 G3 C4:2', { any: 1 }),
  ]),
  L('Which chord fits the tune', { harmonise: 'To find chords for a melody.' }, [
    R('Look at the long notes of the tune. Pick a chord that contains them.', 'C4 C4 G4 G4 A4 A4 G4:2'),
    R('C and G live in I. A lives in IV. So Twinkle starts I, IV, I.', 'C3+E3+G3+C4 C4 G4 G4 F3+A3+C4+A4 A4 C3+E3+G3+G4:2', 'row:*I I IV I'),
    E('The tune rests on one long note. Does V hold it, or IV?', { 'It was V, with B on top': `${HOME}G3+B3+D4+B4:3`, 'It was IV, with A on top': `${HOME}F3+A3+C4+A4:3` }),
    P('Chords for the first line of Twinkle.', `${I}:4 ${IV}:2 ${I}:2`),
  ]),
]},
{ title: 'Minor and blues', goal: 'Play the darker half of music', lessons: [
  L('The other home', { 'natural minor': 'The white keys from A to A. W H W W H W W.', 'relative minor': 'The minor key that shares its notes with a major key.' }, [
    R('Play the white keys from A to A. The same notes as C major, but a new home.', 'A3 B3 C4 D4 E4 F4 G4 A4:2'),
    P('A minor, up.', 'A3 B3 C4 D4 E4 F4 G4 A4:2'),
    R('C major and A minor are relatives. Every major key has one, 3 half steps below.', 'C4+E4+G4:2 A3+C4+E4:3'),
    E('Major or minor scale?', { 'It was major': CMAJ, 'It was minor': 'C4 D4 Eb4 F4 G4 Ab4 Bb4 C5' }),
    R('In solfège minor starts on la: la ti do re mi fa sol la.', 'A3 B3 C4 D4 E4 F4 G4 A4:2', 'row:*la ti do re mi fa sol *la'),
  ]),
  L('Harmonic minor', { 'harmonic minor': 'Minor with a raised seventh note.' }, [
    R('Natural minor has no strong pull home: G to A is a whole step.', 'E4 F4 G4 A4:3'),
    R('Raise G to G♯ and it leans into A.', 'E4 F4 G#4 A4:3'),
    P('A harmonic minor. Mind the wide gap from F to G♯.', 'A3 B3 C4 D4 E4 F4 G#4 A4:2'),
    P('Now V is a major chord, E G♯ B. It pulls.', 'B3+E4+G#4:2 A3+C4+E4+A4:3'),
    R('Für Elise and Korobeiniki, in Songs, both live on this note.', 'E4 G#4 B4 C5:2'),
  ]),
  L('Melodic minor', { 'melodic minor': 'Raised sixth and seventh going up, natural going down.' }, [
    R('To smooth the gap, raise F as well. Going up: F♯ G♯.', 'A3 B3 C4 D4 E4 F#4 G#4 A4:2'),
    R('Coming down we do not need the pull, so the notes go back.', 'A4 G4 F4 E4 D4 C4 B3 A3:2'),
    P('Up one way, down the other.', 'A3 B3 C4 D4 E4 F#4 G#4 A4 G4 F4 E4 D4 C4 B3 A3:2'),
    E('Natural, harmonic or melodic minor?', { 'It was natural': 'A3 B3 C4 D4 E4 F4 G4 A4:2', 'It was harmonic': 'A3 B3 C4 D4 E4 F4 G#4 A4:2', 'It was melodic': 'A3 B3 C4 D4 E4 F#4 G#4 A4:2' }),
  ]),
  L('Minor pentatonic', { 'minor pentatonic': 'A C D E G. The five friends with A as home.' }, [
    R('Take the five white friends and call A home: A C D E G.', 'A3 C4 D4 E4 G4 A4:2'),
    P('Up and down.', 'A3 C4 D4 E4 G4 A4 G4 E4 D4 C4 A3:2'),
    F('This is the scale of rock solos. Try it.', 'G3 A3 C4 D4 E4 G4 A4 C5 D5 E5 G5', 'A2+C3+E3:4 F2+A2+C3:4 G2+B2+D3:4 A2+C3+E3:4'),
  ]),
  L('The blue note', { 'blue note': 'The extra note between the fourth and the fifth.' }, [
    R('Add D♯ between D and E. It is the blue note. Pass through it, do not stay.', 'A3 C4 D4 D#4 E4 G4 A4:2'),
    P('Play the blues scale.', 'A3 C4 D4 D#4 E4 G4 A4:2'),
    P('A classic lick.', 'E4 G4 A4 G4 E4 D#4 D4 C4 A3:2'),
    F('Solo in A. Lean on the blue note, then leave it.', 'G3 A3 C4 D4 D#4 E4 G4 A4 C5 D5 D#5 E5 G5', 'A2+C#3+G3:4 A2+C#3+G3:4 D3+F#3+C4:4 A2+C#3+G3:4'),
  ]),
  L('Twelve bars', { 'twelve-bar blues': 'Twelve bars of I, IV and V. The form of blues and early rock.' }, [
    R('The blues is a form of twelve bars. Learn it by heart.', null, 'row:*I I I I IV IV I I V IV I V'),
    P('Play only the roots, one key for each bar, in C.', 'C4 C4 C4 C4 F4 F4 C4 C4 G4 F4 C4 G4', { any: 1 }),
    R('Each chord gets a seventh. That is the blues colour.', 'C4+E4+G4+Bb4:2 F4+A4+C5+Eb5:2 G3+B3+D4+F4:2 C4+E4+G4+Bb4:2'),
    F('Solo over all twelve bars.', 'C4 Eb4 F4 F#4 G4 Bb4 C5 Eb5 F5 F#5 G5', 'C3+E3+Bb3:4 C3+E3+Bb3:4 C3+E3+Bb3:4 C3+E3+Bb3:4 F2+A2+Eb3:4 F2+A2+Eb3:4 C3+E3+Bb3:4 C3+E3+Bb3:4 G2+B2+F3:4 F2+A2+Eb3:4 C3+E3+Bb3:4 G2+B2+F3:4'),
  ]),
]},
{ title: 'Reading music', goal: 'Read a melody from the staff and know its key', lessons: [
  L('Five lines', { staff: 'Five lines. Notes sit on the lines and between them.', 'treble clef': 'Curls around the line of G4.' }, [
    R('A staff is five lines. Higher on the page is higher in sound.', 'E4 F4 G4 A4 B4 C5 D5 E5 F5', 'staff:E4 F4 G4 A4 B4 C5 D5 E5 F5'),
    R('The treble clef curls around the second line. That line is G.', 'G4', 'staff:G4'),
    P('G, then one step up, one step down.', 'G4 A4 G4 F4 G4', { fig: 'staff:G4 A4 G4 F4 G4' }),
    R('C4 has a little line of its own, below the staff.', 'C4', 'staff:C4'),
  ]),
  L('Lines and spaces', {}, [
    R('The spaces spell FACE, from the bottom up.', 'F4 A4 C5 E5', 'staff:F4 A4 C5 E5'),
    R('The lines are E G B D F.', 'E4 G4 B4 D5 F5', 'staff:E4 G4 B4 D5 F5'),
    E('Which note is it?', { 'It is F': 'staff:F4', 'It is A': 'staff:A4', 'It is C': 'staff:C5', 'It is E': 'staff:E5' }),
    E('And on the lines?', { 'It is E': 'staff:E4', 'It is G': 'staff:G4', 'It is B': 'staff:B4', 'It is D': 'staff:D5' }),
    P('Read and play.', 'E4 G4 C5 A4 F4 D4 C4', { fig: 'staff:E4 G4 C5 A4 F4 D4 C4' }),
  ]),
  L('Key signatures', { 'key signature': 'The sharps or flats at the start of the staff. They count for the whole piece.' }, [
    R('One sharp at the start means every F is F♯. The key is G major.', 'G4 A4 B4 C5 D5 E5 F#5 G5', 'staff:1# G4'),
    R('One flat means every B is B♭. The key is F major.', 'F4 G4 A4 Bb4 C5 D5 E5 F5', 'staff:1b F4'),
    R('With sharps, home is one half step above the last sharp. Here: C♯, so D major.', 'D4 F#4 A4', 'staff:2# D4'),
    R('With two or more flats, home is the flat before the last. Here: B♭ major.', 'Bb4 D5 F5', 'staff:2b Bb4'),
    E('Which key?', { 'It is C major': 'staff:C4', 'It is G major': 'staff:1# G4', 'It is F major': 'staff:1b F4', 'It is D major': 'staff:2# D4' }),
  ]),
  L('Circle of fifths', { 'circle of fifths': 'All twelve keys in a ring, each a fifth from the next.' }, [
    R('A fifth up adds a sharp. A fifth down adds a flat.', 'C4 G4 D5', 'circle:C G F'),
    R('Neighbours share all notes but one.', 'C4+E4+G4 G3+B3+D4 C4+E4+G4', 'circle:C G'),
    R('I, IV and V always sit side by side.', `${I} ${IV} ${V} ${I}:2`, 'circle:F C G'),
    P('Walk the circle by fifths, folded into our keys.', 'C4 G4 D4 A4 E4 B4 F#4 C#4 G#4 D#4 A#4 F4 C4', { any: 1, fig: 'circle:C G D A E B F♯' }),
  ]),
  L('Read a real tune', { 'sight reading': 'Playing music you see for the first time.' }, [
    R('Look before you play: the key, the first note, the biggest jump.', null, 'staff:E4 E4 F4 G4 G4 F4 E4 D4'),
    P('Play it from the staff.', 'E4 E4 F4 G4 G4 F4 E4 D4', { fig: 'staff:E4 E4 F4 G4 G4 F4 E4 D4' }),
    P('One you have not seen. In G, so mind F♯.', 'G4 B4 A4 F#4 G4 D4 G4:2', { fig: 'staff:1# G4 B4 A4 F#4 G4 D4 G4' }),
  ]),
]},
{ title: 'Solfège', goal: 'Get the names into your fingers, one small tune at a time', lessons: [
  L('Do re mi tunes', {}, [
    R('A whole tune can live on do re mi. Watch the keys.', 'E4 D4 C4 D4 E4 E4 E4:2'),
    P('Your turn. Follow the light.', 'E4 D4 C4 D4 E4 E4 E4:2'),
    G('Mary had a little lamb.', 'E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 E4 E4:2 E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4:4', 'C C G C C C G C'),
    G('Au clair de la lune. The same three names.', 'C4 C4 C4 D4 E4:2 D4:2 C4 E4 D4 D4 C4:4 C4 C4 C4 D4 E4:2 D4:2 C4 E4 D4 D4 C4:4', 'C C G C C C G C'),
  ], 'C', 1),
  L('Pillars', {}, [
    R('Do, mi and sol are pillars. The rest hang between them.', 'C4 E4 G4 E4 C4:2', 'row:*do re *mi fa *sol la ti *do'),
    P('Climb the pillars and come back.', 'C4 E4 G4 C5 G4 E4 C4:2'),
    G('A bugle call. Pillars only.', 'C4 C4 E4 E4 G4 E4 C4:2 E4 E4 G4 G4 C5:2 G4:2 C5 G4 E4 G4 C4:4', 'C C C C C C'),
    E('Which note came after the chords: do, mi or sol?', { 'It was do': `${HOME}C5:2`, 'It was mi': `${HOME}E4:2`, 'It was sol': `${HOME}G4:2` }),
  ], 'C', 1),
  L('Leaning notes', {}, [
    R('Re, fa, la and ti lean on a pillar. Hear each one fall into place.', 'D4 C4:2 F4 E4:2 A4 G4:2 B4 C5:2', 'row:re *do fa *mi la *sol ti *do'),
    P('Lean, then rest.', 'D4 C4:2 F4 E4:2 A4 G4:2 B4 C5:2'),
    G('Lean and rest, falling.', 'C4 D4 C4:2 E4 F4 E4:2 G4 A4 G4:2 C5 B4 C5:2 A4 G4 F4 E4 D4 B3 C4:2', 'C C C C F C'),
    E('Which note came after the chords: re, fa, la or ti?', { 'It was re': `${HOME}D4:3`, 'It was fa': `${HOME}F4:3`, 'It was la': `${HOME}A4:3`, 'It was ti': `${HOME}B4:3` }),
  ], 'C', 1),
  L('Another do', {}, [
    R('Do moves to G. Everything else moves with it.', 'G3 A3 B3 C4 D4:2'),
    P('The same names from the new do.', 'G3 A3 B3 C4 D4 C4 B3 A3 G3:2'),
    P('Jump to the pillars, walk home.', 'G3 B3 D4 C4 B3 A3 G3:2'),
    G('Frère Jacques, with do on G.', 'G3 A3 B3 G3 G3 A3 B3 G3 B3 C4 D4:2 B3 C4 D4:2 D4:.5 E4:.5 D4:.5 C4:.5 B3 G3 D4:.5 E4:.5 D4:.5 C4:.5 B3 G3', 'G G G G G G'),
  ], 'G', 1),
  L('Between the steps', { 'chromatic solfège': 'Raised notes end in i: di ri fi si li. Lowered ones: ra me se le te.' }, [
    R('Raised notes get an i. Fa becomes fi, sol becomes si.', 'F4 F#4 G4:2 G4 G#4 A4:2'),
    R('Lowered notes: mi becomes me, la becomes le, ti becomes te.', 'E4 Eb4 D4:2 A4 Ab4 G4:2 B4 Bb4 A4:2'),
    P('Sol fi sol, la si la.', 'G4 F#4 G4:2 A4 G#4 A4:2'),
    G('Little slides, falling.', 'G4 F#4 G4 E4 G4 F#4 G4:2 A4 G#4 A4 F4 A4 G#4 A4:2 G4 F#4 G4 E4 D4 D#4 E4 D4 C4:4', 'C C F F C G C'),
    E('Fa or fi?', { 'It was fa': 'C4 E4 G4 F4 G4:2', 'It was fi': 'C4 E4 G4 F#4 G4:2' }),
  ], 'C', 1),
  L('From the page', {}, [
    R('Do is C, on its own little line. Follow the notes.', 'C4 D4 E4 C4 F4 E4 D4 C4:2', 'staff:C4 D4 E4 C4 F4 E4 D4 C4'),
    P('Play it from the page.', 'C4 D4 E4 C4 F4 E4 D4 C4:2', { fig: 'staff:C4 D4 E4 C4 F4 E4 D4 C4' }),
    P('A jump: do sol, then walk home.', 'C4 G4 F4 E4 D4 C4:2', { fig: 'staff:C4 G4 F4 E4 D4 C4' }),
    G('Both together, falling.', 'C4 D4 E4 C4 F4 E4 D4:2 C4 G4 F4 E4 D4:2 C4:2', 'C F C G'),
  ], 'C', 1),
  L('Whole tunes', {}, [
    R('Joy to the World starts by walking down all seven names.', 'C5:2 B4:1.5 A4:.5 G4:3 F4 E4:2 D4:2 C4:4'),
    P('Walk it yourself.', 'C5:2 B4:1.5 A4:.5 G4:3 F4 E4:2 D4:2 C4:4'),
    G('Joy to the World.', 'C5:2 B4:1.5 A4:.5 G4:3 F4 E4:2 D4:2 C4:3 G4 A4:3 A4 B4:3 B4 C5:4', 'C C G C F G C', { bpm: 120 }),
    G('London Bridge.', 'G4:1.5 A4:.5 G4 F4 E4 F4 G4:2 D4 E4 F4:2 E4 F4 G4:2 G4:1.5 A4:.5 G4 F4 E4 F4 G4:2 D4:2 G4:2 E4 C4:3', 'C C G C C C G C', { bpm: 120 }),
  ], 'C', 1),
]},
{ title: 'Colours', goal: 'Sevenths, ninths, and the modes', lessons: [
  L('Four-note chords', { 'seventh chord': 'A triad with one more third on top.' }, [
    R('Add one more third on top of C E G. C major seven: soft and dreamy.', 'C4+E4+G4+B4:3'),
    R('On D it gives D minor seven: warm.', 'D4+F4+A4+C5:3'),
    R('On G it gives G seven: it has a tritone inside, and it pulls.', 'G3+B3+D4+F4:3'),
    P('Play the three.', 'C4+E4+G4+B4:2 D4+F4+A4+C5:2 G3+B3+D4+F4:2'),
    E('Major 7, minor 7 or plain 7?', { 'It was major 7': 'C4+E4+G4+B4:3', 'It was minor 7': 'C4+Eb4+G4+Bb4:3', 'It was a plain 7': 'C4+E4+G4+Bb4:3' }),
  ]),
  L('Two five one, in colour', { 'guide tones': 'The third and the seventh. They carry the chord.' }, [
    R('ii7 V7 Imaj7. The road home with sevenths.', 'D4+F4+A4+C5:2 D4+F4+G4+B4:2 C4+E4+G4+B4:3', 'row:ii7 V7 *Imaj7'),
    P('Only two notes tell the story: third and seventh.', 'F4+C5:2 F4+B4:2 E4+B4:3'),
    P('Now the full chords.', 'D4+F4+A4+C5:2 D4+F4+G4+B4:2 C4+E4+G4+B4:3'),
    F('Improvise in C while the chords turn.', 'C4 D4 E4 F4 G4 A4 B4 C5 D5 E5', 'D3+F3+A3+C4:4 G2+F3+B3:4 C3+E3+B3:4 C3+E3+B3:4'),
  ]),
  L('Suspended and added', { sus: 'The third is replaced by a second or a fourth.', add9: 'A triad with the ninth added.' }, [
    R('Swap the third for a fourth: sus4. It waits.', 'C4+F4+G4:2 C4+E4+G4:3'),
    R('Swap it for a second: sus2. Open, neither happy nor sad.', 'C4+D4+G4:3'),
    R('Keep the third and add D on top: add9. It sparkles.', 'C4+E4+G4+D5:3'),
    P('sus4, major, sus2, major.', 'C4+F4+G4 C4+E4+G4 C4+D4+G4 C4+E4+G4:2'),
    E('Sus4, sus2 or major?', { 'It was sus4': 'C4+F4+G4:3', 'It was sus2': 'C4+D4+G4:3', 'It was major': 'C4+E4+G4:3' }),
  ]),
  L('Same keys, new home', { mode: 'A scale made by starting a known scale on another note.' }, [
    R('White keys from C are major, from A minor. Every other start is a mode.', null, 'row:C D E F G A B'),
    R('D to D: Dorian. Minor, with one bright note, the sixth.', 'D4 E4 F4 G4 A4 B4 C5 D5:2'),
    P('Play Dorian. Notice the B.', 'D4 E4 F4 G4 A4 B4 C5 D5:2'),
    F('Improvise in Dorian. Home is D.', 'D4 E4 F4 G4 A4 B4 C5 D5 E5 F5', 'D3+F3+A3:4 G2+B2+D3:4'),
  ]),
  L('Mixolydian and Lydian', { Mixolydian: 'Major with a flat seventh. G to G.', Lydian: 'Major with a raised fourth. F to F.' }, [
    R('G to G: Mixolydian. Major, but the seventh is low. Folk and rock.', 'G3 A3 B3 C4 D4 E4 F4 G4:2'),
    R('F to F: Lydian. Major, but the fourth is high. Film magic.', 'F3 G3 A3 B3 C4 D4 E4 F4:2'),
    P('Lydian from F. The B is the magic one.', 'F3 G3 A3 B3 C4 D4 E4 F4:2'),
    E('Major, Mixolydian or Lydian?', { 'It was major': CMAJ, 'It was Mixolydian': 'C4 D4 E4 F4 G4 A4 Bb4 C5', 'It was Lydian': 'C4 D4 E4 F#4 G4 A4 B4 C5' }),
  ]),
  L('Phrygian and Locrian', { Phrygian: 'Minor with a low second. E to E.', Locrian: 'Its fifth is low, so it never rests. B to B.' }, [
    R('E to E: Phrygian. The second step is only a half step up. Spain and metal.', 'E4 F4 G4 A4 B4 C5 D5 E5:2'),
    P('Rock between E and F.', 'E4 F4 E4 D4 E4 G4 F4 E4:2'),
    R('B to B: Locrian. Even its home chord is restless, so it is rarely used.', 'B3 C4 D4 E4 F4 G4 A4 B4:2 B3+D4+F4:2'),
    E('Minor, Dorian or Phrygian?', { 'It was minor': 'C4 D4 Eb4 F4 G4 Ab4 Bb4 C5', 'It was Dorian': 'C4 D4 Eb4 F4 G4 A4 Bb4 C5', 'It was Phrygian': 'C4 Db4 Eb4 F4 G4 Ab4 Bb4 C5' }),
  ]),
]},
{ title: 'Going further', goal: 'Leave the key on purpose, and write your own piece', lessons: [
  L('A dominant for everyone', { 'secondary dominant': 'The V of a chord that is not home. Written V/V.' }, [
    R('Any chord can have its own V. D major pulls to G, though F♯ is not in C.', 'C4+E4+G4:2 C4+D4+F#4+A4:2 B3+D4+G4:2 C4+E4+G4:3', 'row:I V/V V *I'),
    P('Play it. F♯ leans up to G.', 'C4+E4+G4:2 C4+D4+F#4+A4:2 B3+D4+G4:2 C4+E4+G4:3'),
    P('A dominant for A minor: E major.', 'C4+E4+G4:2 B3+E4+G#4:2 C4+E4+A4:3'),
    R('Jingle Bells uses one, just before the second half: D, then G.', 'E4 D4 D4 E4 D4:2 G4:2'),
  ]),
  L('Borrowed chords', { 'borrowed chord': 'A chord taken from the minor key with the same home.' }, [
    R('Borrow F minor from C minor. One note falls, A to A♭, and the light changes.', 'C4+F4+A4:2 C4+F4+Ab4:2 C4+E4+G4:3', 'row:IV *iv I'),
    P('IV, iv, I.', 'C4+F4+A4:2 C4+F4+Ab4:2 C4+E4+G4:3'),
    P('Two more borrowed ones: A♭, B♭, C.', 'C4+Eb4+Ab4:2 D4+F4+Bb4:2 E4+G4+C5:3'),
    E('All in key, or a borrowed chord?', { 'It was all in key': `${I} ${IV} ${I}:2`, 'It was borrowed': `${I} C4+F4+Ab4 ${I}:2` }),
  ]),
  L('Change the home', { modulation: 'Moving to a new key inside a piece.', 'pivot chord': 'A chord that belongs to both keys.' }, [
    R('To move from C to G, use a chord that lives in both. A minor is vi in C and ii in G.', 'C4+E4+G4:2 C4+E4+A4:2 C4+D4+F#4+A4:2 B3+D4+G4:3', 'row:I *vi/ii V I'),
    P('Cross the bridge.', 'C4+E4+G4:2 C4+E4+A4:2 C4+D4+F#4+A4:2 B3+D4+G4:3'),
    E('Same home at the end, or a new one?', { 'It was the same home': `${I} ${IV} ${V} ${I}:3`, 'It was a new home': 'C4+E4+G4 C4+E4+A4 C4+D4+F#4+A4 B3+D4+G4:3' }),
    P('Or just jump up a half step. Pop does it for the last chorus.', 'C4+E4+G4:2 C#4+F4+G#4:3'),
  ]),
  L('Tritone substitution', { 'tritone substitution': 'Swapping V7 for the 7 chord a tritone away.' }, [
    R('G7 and D♭7 share the same tritone, F and B. So one can stand in for the other.', 'G3+B3+D4+F4:2 Db4+F4+Ab4+B4:2 F4+B4:2'),
    R('The bass now slides D, D♭, C.', 'D4+F4+A4+C5:2 Db4+F4+Ab4+B4:2 C4+E4+G4+B4:3', 'row:ii7 *♭II7 I'),
    P('Slide home.', 'D4+F4+A4+C5:2 Db4+F4+Ab4+B4:2 C4+E4+G4+B4:3'),
  ]),
  L('Three against two', { polyrhythm: 'Two steady pulses at once that do not divide each other.' }, [
    R('One hand plays three while the other plays two. Together, right, left, right.', 'C4+G4:.67 G4:.33 C4:.33 G4:.67 C4+G4:.67 G4:.33 C4:.33 G4:.67', 'beat:.67 .33 .33 .67', { bpm: 60 }),
    T('Tap the combined rhythm on one key.', 'C4:.67 C4:.33 C4:.33 C4:.67 C4:.67 C4:.33 C4:.33 C4:.67', 50),
    P('Now with two hands: C on the left, G on the right.', 'C4+G4 G4 C4 G4 C4+G4 G4 C4 G4'),
  ]),
  L('Form', { form: 'The plan of a piece: which parts repeat and which are new.', AABA: 'Say it, say it again, something new, say it once more.' }, [
    R('Repeat, and people remember. Change, and they listen. Form is the balance.', null, 'row:*A *A B *A'),
    R('Ode to Joy is A A B A. Listen to it in Songs and count the parts.', 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:.5 D4:2'),
    E('AABA or ABAB?', { 'It was AABA': 'C4 E4 G4:2 C4 E4 G4:2 A4 F4 D4:2 C4 E4 G4:2', 'It was ABAB': 'C4 E4 G4:2 A4 F4 D4:2 C4 E4 G4:2 A4 F4 D4:2' }),
  ]),
  L('Write your own', { motif: 'A small idea, a few notes long, that a piece grows from.' }, [
    R('Take three notes. That is a motif. This one goes up.', 'C4 E4 G4:2'),
    R('Repeat it higher, turn it over, slow it down. One idea is enough.', 'C4 E4 G4:2 D4 F4 A4:2 G4 E4 C4:4'),
    F('Find your motif over four chords. Play it, change it, bring it back.', CMAJ + ' D5 E5', 'C3+E3+G3:4 A2+C3+E3:4 F2+A2+C3:4 G2+B2+D3:4'),
    R('You started with five black keys. Now you know why they worked. Go and play.', 'F#4 G#4 A#4 C#5 D#5 F#5:3'),
  ]),
]},
{ title: 'Grooves', goal: 'Make a small pattern go round and feel good', lessons: [
  L('One note is enough', { groove: 'A rhythm that makes you want to move.' }, [
    R('The rhythm makes the groove, not the number of notes.', 'C4:.5 r:.5 C4:.5 C4:.5 r:.5 C4:.5 C4 C4:.5 r:.5 C4:.5 C4:.5 r:.5 C4:.5 C4'),
    G('One key, all rhythm. The chords move under you.', 'C4:.5 r:.5 C4:.5 C4:.5 r:.5 C4:.5 C4 C4:.5 r:.5 C4:.5 C4:.5 r:.5 C4:.5 C4 C4:.5 r:.5 C4:.5 C4:.5 r:.5 C4:.5 C4 D4:.5 r:.5 D4:.5 D4:.5 r:.5 D4:.5 D4', 'Am F C G'),
    F('Now with a few notes of your own. Leave gaps.', 'A3 C4 D4 E4 G4 A4', 'A2+C3+E3:4 F2+A2+C3:4 C3+E3+G3:4 G2+B2+D3:4'),
  ]),
  L('Bass lines', { 'bass line': 'The low tune under everything. It usually starts on the root.' }, [
    R('A bass line lands on the root of each chord, then moves to the fifth.', 'A3:1.5 A3:.5 A3 E4 F3:1.5 F3:.5 F3 C4'),
    P('Root, root, root, fifth.', 'A3 A3 A3 E4 F3 F3 F3 C4'),
    G('You are the bass player now.', 'A3:1.5 A3:.5 A3 E4 F3:1.5 F3:.5 F3 C4 C4:1.5 C4:.5 C4 G4 G3:1.5 G3:.5 G3 D4', 'Am F C G'),
  ]),
  L('Riffs', { riff: 'A short pattern that repeats until you cannot forget it.' }, [
    R('A riff is one good idea, again and again.', 'A3 C4:.5 D4:.5 E4 D4 A3 C4:.5 D4:.5 E4 G4'),
    P('Learn the shape.', 'A3 C4 D4 E4 D4 A3 C4 D4 E4 G4'),
    G('Keep it going. The end changes a little each time.', 'A3 C4:.5 D4:.5 E4 D4 A3 C4:.5 D4:.5 E4 G4 A3 C4:.5 D4:.5 E4 D4 G4 E4:.5 D4:.5 C4 A3', 'Am Am F Am'),
    F('Make your own riff. Three notes, then repeat it.', 'A3 C4 D4 E4 G4 A4', 'A2+C3+E3:4 A2+C3+E3:4 F2+A2+C3:4 G2+B2+D3:4'),
  ]),
  L('Boogie', { boogie: 'A walking pattern of chord notes, up and back.' }, [
    R('Walk up the chord, touch the flat seventh, walk back.', 'C4:.5 E4:.5 G4:.5 A4:.5 Bb4:.5 A4:.5 G4:.5 E4:.5 C4:2'),
    P('Slowly first.', 'C4 E4 G4 A4 Bb4 A4 G4 E4 C4:2'),
    P('The same shape from F.', 'F4 A4 C5 D5 Eb5 D5 C5 A4 F4:2'),
    G('Boogie. Slow it down with KNOB3 if it runs away.', 'C4 E4 G4 A4 Bb4 A4 G4 E4 F4 A4 C5 D5 Eb5 D5 C5 A4 C4 E4 G4 A4 Bb4 A4 G4 E4 C4:4', 'C C F F C C C', { bpm: 150 }),
  ]),
  L('Chords off the beat', { offbeat: 'The and between two beats.' }, [
    R('Reggae and ska put the chord where the foot is up.', 'C3:.5 C4+E4+G4:.5 r:.5 C4+E4+G4:.5 A2:.5 C4+E4+A4:.5 r:.5 C4+E4+A4:.5'),
    P('Two shapes. Only the top finger moves.', 'C4+E4+G4 C4+E4+G4 C4+E4+A4 C4+E4+A4'),
    G('Play in the gaps.', 'r C4+E4+G4 r C4+E4+G4 r C4+E4+A4 r C4+E4+A4 r C4+F4+A4 r C4+F4+A4 r B3+D4+G4 r B3+D4+G4', null, { bpm: 120 }),
  ]),
  L('Rolling chords', { 'Alberti bass': 'A chord rolled low, high, middle, high. Mozart loved it.' }, [
    R('Low, high, middle, high: one hand sounds like a whole piano piece.', 'C4:.5 G4:.5 E4:.5 G4:.5 C4:.5 G4:.5 E4:.5 G4:.5'),
    P('The pattern on C, then on F.', 'C4 G4 E4 G4 C4 A4 F4 A4'),
    G('Roll through three chords.', 'C4:.5 G4:.5 E4:.5 G4:.5 C4:.5 G4:.5 E4:.5 G4:.5 C4:.5 A4:.5 F4:.5 A4:.5 C4:.5 A4:.5 F4:.5 A4:.5 B3:.5 G4:.5 D4:.5 G4:.5 B3:.5 G4:.5 D4:.5 G4:.5 C4:.5 G4:.5 E4:.5 G4:.5 C4:2', 'C F G C', { bpm: 80 }),
  ]),
]},
{ title: 'Around the world', goal: 'Other scales, other homes, other counting', lessons: [
  L('The drone', { drone: 'One long note under the whole tune.' }, [
    R('Much of the world plays over one held note: a drone. Every key changes colour against it.', 'D3+A3+D4:2 D3+A3+E4:2 D3+A3+F4:2 D3+A3+A4:3'),
    F('Stay on each key and listen to how it sits.', 'D4 E4 F4 G4 A4 B4 C5 D5', 'D3+A3:4'),
    F('Now wander. Come back to D when you like.', 'D4 E4 F4 G4 A4 B4 C5 D5 E5 F5', 'D3+A3:4'),
  ], 'D'),
  L('Japan', { 'in scale': 'Five notes with two half steps: E F A B C.' }, [
    R('Five notes again, but with two half steps in them.', 'E4 F4 A4 B4 C5 E5:2'),
    P('Up and down. Notice E to F and B to C.', 'E4 F4 A4 B4 C5 B4 A4 F4 E4:2'),
    G('Sakura, cherry blossoms. An old song from Edo.', 'A4 A4 B4:2 A4 A4 B4:2 A4 B4 C5 B4 A4 B4:.5 A4:.5 F4:2 E4 C4 E4 F4 E4 E4:.5 C4:.5 B3:2', null, { bpm: 80 }),
    F('Paint something quiet.', 'E4 F4 A4 B4 C5 E5 F5', 'E3+B3:4 A2+E3:4'),
  ], 'E'),
  L('Spain', { 'Andalusian cadence': 'Am G F E. Four chords walking down.', 'Phrygian dominant': 'Phrygian with a major third.' }, [
    R('Four chords walk down the stairs: the sound of flamenco.', 'A4+C5+E5:2 G4+B4+D5:2 F4+A4+C5:2 E4+G#4+B4:3'),
    P('Walk down. The hand keeps its shape until the last step.', 'A4+C5+E5 G4+B4+D5 F4+A4+C5 E4+G#4+B4:2'),
    P('The scale for the last chord. F and G♯ sit far apart.', 'E4 F4 G#4 A4 B4 A4 G#4 F4 E4:2'),
    G('Down the stairs, falling.', 'A4 C5 E5 C5 G4 B4 D5 B4 F4 A4 C5 A4 E4 G#4 B4 G#4 A4 G#4 F4 G#4 E4:4', 'Am G F E E E'),
    F('Solo like a guitar: quick runs, long stops on E.', 'E4 F4 G#4 A4 B4 C5 D5 E5', 'E3+G#3+B3:4 F3+A3+C4:4'),
  ], 'E'),
  L('Middle East', { hijaz: 'A scale with a wide gap between its second and third notes.' }, [
    R('A narrow step, then a wide one. This gap is the whole colour.', 'D4 Eb4 F#4 G4 A4:2'),
    P('Down feels even stronger than up.', 'D4 Eb4 F#4 G4 A4 G4 F#4 Eb4 D4:2'),
    G('Circle around the gap.', 'D4 Eb4 F#4 G4 F#4 Eb4 D4:2 F#4 G4 A4 Bb4 A4 G4 F#4:2 G4 F#4 Eb4 F#4 D4:4', 'D D D D D D'),
    F('Slide through the gap over the drone.', 'D4 Eb4 F#4 G4 A4 Bb4 C5 D5', 'D3+A3:4'),
  ], 'D'),
  L('India', { raga: 'More than a scale: which notes to climb, which to fall, and a mood.', Bhairav: 'A morning raga. Low second and low sixth.' }, [
    R('Bhairav, a raga for the morning. Same notes as the scale C D♭ E F G A♭ B.', 'C4 Db4 E4 F4 G4 Ab4 B4 C5:3'),
    P('Climb it slowly.', 'C4 Db4 E4 F4 G4 Ab4 B4 C5:2'),
    P('Indian names: sa re ga ma pa dha ni. The same idea as do re mi.', 'C5 B4 Ab4 G4 F4 E4 Db4 C4:2'),
    F('No hurry. Let each key finish before the next.', 'C4 Db4 E4 F4 G4 Ab4 B4 C5', 'C3+G3:4'),
  ]),
  L('Sea songs', { shanty: 'A work song from sailing ships.' }, [
    R('Dorian, one of the modes, is home to many songs from the sea.', 'D4 E4 F4 G4 A4 B4 C5 D5:2'),
    P('Two chords, broken: D minor and C.', 'A4 D4 F4 A4 G4 C4 E4 G4'),
    G('Drunken Sailor.', 'A4 A4:.5 A4:.5 A4 A4:.5 A4:.5 A4 D4 F4 A4 G4 G4:.5 G4:.5 G4 G4:.5 G4:.5 G4 C4 E4 G4 A4 A4:.5 A4:.5 A4 A4:.5 A4:.5 A4 B4 C5 D5 C5 A4 G4 E4 D4:2 D4:2', 'Dm Dm C C Dm Dm C Dm'),
  ], 'D'),
  L('Counting to seven', { 'odd meter': 'Bars that do not split into twos or threes alone.' }, [
    R('Balkan dances count seven: short, short, long. Two, two, three.', 'D4:2 D4:2 D4:3 D4:2 D4:2 D4:3', 'beat:2 2 3', { click: 1, meter: 7, bpm: 200 }),
    T('Tap short, short, long.', 'C4:2 C4:2 C4:3 C4:2 C4:2 C4:3', 200, { meter: 7 }),
    G('Dance in seven.', 'D4:2 F4:2 A4 G4 F4 G4:2 E4:2 C4:3 D4:2 F4:2 A4 G4 F4 E4:2 C4:2 D4:3', 'Dm C Dm Dm', { meter: 7, per: 7, bpm: 200 }),
  ], 'D'),
]},
];

// Songs. All traditional or out of copyright. chords: one every `per` beats, "-" = none.
const TW = 'C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2 ';
const OJ = 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 ', OJ2 = 'D4:1.5 C4:.5 C4:2 ';
const JB = 'E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:.5 E4:4 F4 F4 F4:1.5 F4:.5 F4 E4 E4 E4:.5 E4:.5 ';
const GA = 'C5:2 D5 E5:1.5 F#5:.5 E5 D5:2 B4 G4:1.5 A4:.5 B4 ', GB = 'C5:2 A4 A4:1.5 G#4:.5 A4 B4:2 G#4 ';
const GC = 'C5:1.5 B4:.5 A4 G#4:1.5 F#4:.5 G#4 A4:3 A4:3 ', GD = 'G5:3 G5:1.5 F#5:.5 E5 D5:2 B4 G4:1.5 A4:.5 B4 ';
const FE = 'E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4 r:.5 C4:.5 E4:.5 A4:.5 B4 r:.5 ';
const MK = 'B3:.5 C#4:.5 D4:.5 E4:.5 F#4:.5 D4:.5 F#4 F4:.5 C#4:.5 F4 E4:.5 C4:.5 E4 B3:.5 C#4:.5 D4:.5 E4:.5 F#4:.5 D4:.5 F#4:.5 B4:.5 A4:.5 F#4:.5 D4:.5 F#4:.5 ';
const MK2 = 'F#4:.5 G#4:.5 A#4:.5 B4:.5 C#5:.5 A#4:.5 C#5 ';
const SONGS = [
  { title: 'Twinkle, twinkle', by: 'French tune, 1761', bpm: 90, meter: 4, per: 2, teaches: 'the fifth, I and IV', notes: TW + 'G4 G4 F4 F4 E4 E4 D4:2 G4 G4 F4 F4 E4 E4 D4:2 ' + TW,
    chords: 'C C F C F C G C C F C G C F C G C C F C F C G C' },
  { title: 'Frère Jacques', by: 'French round, 18th century', bpm: 100, meter: 4, per: 4, teaches: 'eighth notes, one chord', notes: 'C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4:2 E4 F4 G4:2 G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 C4 G3 C4:2 C4 G3 C4:2',
    chords: 'C C C C C C C C' },
  { title: 'Ode to Joy', by: 'Beethoven, 1824', bpm: 110, meter: 4, per: 2, teaches: 'the dot, AABA form', notes: OJ + 'E4:1.5 D4:.5 D4:2 ' + OJ + OJ2 + 'D4 D4 E4 C4 D4 E4:.5 F4:.5 E4 C4 D4 E4:.5 F4:.5 E4 D4 C4 D4 G3:2 ' + OJ + OJ2,
    chords: 'C C G G C C C G C C G G C C G C G C G C G C C G C C G G C C G C' },
  { title: 'Jingle Bells', by: 'Pierpont, 1857', bpm: 130, meter: 4, per: 4, teaches: 'repeated notes, a secondary dominant', notes: JB + 'E4 D4 D4 E4 D4:2 G4:2 ' + JB + 'G4 G4 F4 D4 C4:4',
    chords: 'C C C C F C D G C C C C F C G C' },
  { title: 'When the Saints', by: 'American spiritual', bpm: 130, meter: 4, per: 4, teaches: 'a pickup, I IV V', notes: 'r C4 E4 F4 G4:4 r C4 E4 F4 G4:4 r C4 E4 F4 G4:2 E4:2 C4:2 E4:2 D4:4 r E4 E4 D4 C4:3 C4 E4:2 G4 G4 G4 F4:3 r:2 E4 F4 G4:2 E4:2 C4:2 D4:2 C4:4',
    chords: 'C C C C C C C G C C C F F C G C' },
  { title: 'Amazing Grace', by: 'American tune, 1829', bpm: 90, meter: 3, per: 3, teaches: 'pentatonic, 3/4', notes: 'r:2 G3 C4:2 E4:.5 C4:.5 E4:2 D4 C4:2 A3 G3:2 G3 C4:2 E4:.5 C4:.5 E4:2 D4 G4:3 G4:2 E4 G4:2 E4:.5 C4:.5 E4:2 D4 C4:2 A3 G3:2 G3 C4:2 E4:.5 C4:.5 E4:2 D4 C4:3 C4:3',
    chords: '- C C F C C C G G C C F C C G C C' },
  { title: 'Greensleeves', by: 'English, 1580', bpm: 130, meter: 3, per: 3, teaches: 'minor, Dorian and G♯', notes: 'r:2 A4 ' + GA + GB + 'E4:2 A4 ' + GA + GC + GD + GB + 'E4:3 ' + GD + GC,
    chords: '- Am Am G G Am Am E E Am Am G G Am E Am Am C C G G Am Am E E C C G G Am E Am Am' },
  { title: 'Korobeiniki', by: 'Russian folk, 1861', bpm: 130, meter: 4, per: 4, teaches: 'harmonic minor, the dot', notes: 'B4 F#4:.5 G4:.5 A4 G4:.5 F#4:.5 E4 E4:.5 G4:.5 B4 A4:.5 G4:.5 F#4:1.5 G4:.5 A4 B4 G4 E4 E4:2 r:.5 A4 C5:.5 E5 D5:.5 C5:.5 B4:1.5 G4:.5 B4 A4:.5 G4:.5 F#4 F#4:.5 G4:.5 A4 B4 G4 E4 E4:2 B4:2 G4:2 A4:2 F#4:2 G4:2 E4:2 D#4:2 F#4:2 B4:2 G4:2 A4:2 F#4:2 G4 B4 E5:2 D#5:4',
    chords: 'B Em B Em Am G B Em Em B Em B Em B Em B' },
  { title: 'Für Elise', by: 'Beethoven, 1810', bpm: 110, meter: 3, per: 3, teaches: 'arpeggios, half steps', notes: 'r:2 E5:.5 D#5:.5 ' + FE + 'E4:.5 G#4:.5 B4:.5 C5 r:.5 E4:.5 E5:.5 D#5:.5 ' + FE + 'E4:.5 C5:.5 B4:.5 A4 r:.5 B4:.5 C5:.5 D5:.5 E5:1.5 G4:.5 F5:.5 E5:.5 D5:1.5 F4:.5 E5:.5 D5:.5 C5:1.5 E4:.5 D5:.5 C5:.5 B4 r:.5 E4:.5 E5:.5 D#5:.5 ' + FE + 'E4:.5 C5:.5 B4:.5 A4:3',
    chords: '- - Am E Am - Am E Am C G Am E - Am E Am' },
  { title: 'Mountain King', by: 'Grieg, 1875', bpm: 110, meter: 4, per: 4, teaches: 'speed, chromatic moves', notes: MK + 'A4:2 ' + MK2 + 'D5:.5 A#4:.5 D5 C#5:.5 A#4:.5 C#5 ' + MK2 + 'D5:.5 A#4:.5 D5:.5 A#4:.5 C#5:2 ' + MK + 'B4:2',
    chords: 'Bm - Bm D F# - F# F# Bm - Bm Bm' },
  { title: 'Mary had a little lamb', by: 'American, 1830', bpm: 110, meter: 4, per: 4, teaches: 'three neighbouring notes', notes: 'E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2 E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4:4',
    chords: 'C C G C C C G C' },
  { title: 'Row your boat', by: 'American round, 1852', bpm: 170, meter: 3, per: 3, teaches: 'three beats, a big jump down', notes: 'C4:3 C4:3 C4:2 D4 E4:3 E4:2 D4 E4:2 F4 G4:3 r:3 C5 C5 C5 G4 G4 G4 E4 E4 E4 C4 C4 C4 G4:2 F4 E4:2 D4 C4:3 r:3',
    chords: 'C C C C C C C C C C C C G G C C' },
  { title: 'Old MacDonald', by: 'American folk', bpm: 130, meter: 4, per: 2, teaches: 'repeated notes', notes: 'C5 C5 C5 G4 A4 A4 G4:2 E5 E5 D5 D5 C5:3 G4 C5 C5 C5 G4 A4 A4 G4:2 E5 E5 D5 D5 C5:3 G4:.5 G4:.5 C5 C5 C5 G4:.5 G4:.5 C5 C5 C5:2 C5:.5 C5:.5 C5 C5:.5 C5:.5 C5 C5:.5 C5:.5 C5:.5 C5:.5 C5 C5 C5 C5 C5 G4 A4 A4 G4:2 E5 E5 D5 D5 C5:4',
    chords: 'C C F C C G C C C C F C C G C C C C C C C C C C C C F C C G C C' },
  { title: 'This old man', by: 'English folk', bpm: 120, meter: 4, per: 4, teaches: 'jumps of a third', notes: 'G4 E4 G4:2 G4 E4 G4:2 A4 G4 F4 E4 D4 E4 F4 E4:.5 F4:.5 G4 C4 C4 C4 C4:.5 D4:.5 E4:.5 F4:.5 G4:2 G4 D4 D4 F4 E4 D4 C4:2 G4 E4 G4:2 G4 E4 G4:2 A4 G4 F4 E4 D4 E4 F4 E4:.5 F4:.5 G4 C4 C4 C4 C4:.5 D4:.5 E4:.5 F4:.5 G4:2 G4 D4 D4 F4 E4 D4 C4:2',
    chords: 'C C F G C C G C C C F G C C G C' },
  { title: 'Hänschen klein', by: 'German, 19th century', bpm: 120, meter: 4, per: 4, teaches: 'small steps and thirds', notes: 'G4 E4 E4:2 F4 D4 D4:2 C4 D4 E4 F4 G4 G4 G4:2 G4 E4 E4:2 F4 D4 D4:2 C4 E4 G4 G4 C4:4 D4 D4 D4 D4 D4 E4 F4:2 E4 E4 E4 E4 E4 F4 G4:2 G4 E4 E4:2 F4 D4 D4:2 C4 E4 G4 G4 C4:4',
    chords: 'C G C C C G C C G G C C C G C C' },
  { title: 'Aunt Rhody', by: 'American folk', bpm: 110, meter: 4, per: 4, teaches: 'long and short', notes: 'E4:2 E4 D4 C4:2 C4:2 D4:2 D4 F4 E4 D4 C4:2 G4:2 G4 F4 E4:2 E4:2 D4 C4 D4 E4 C4:4 E4:2 E4 D4 C4:2 C4:2 D4:2 D4 F4 E4 D4 C4:2 G4:2 G4 F4 E4:2 E4:2 D4 C4 D4 E4 C4:4',
    chords: 'C C G C C C G C C C G C C C G C' },
  { title: 'Yankee Doodle', by: 'American, 18th century', bpm: 160, meter: 4, per: 4, teaches: 'quick steps', notes: 'C5 C5 D5 E5 C5 E5 D5 G4 C5 C5 D5 E5 C5:2 B4:2 C5 C5 D5 E5 F5 E5 D5 C5 B4 G4 A4 B4 C5:2 C5:2 A4:1.5 B4:.5 A4 G4 A4 B4 C5:2 G4:1.5 A4:.5 G4 F4 E4:2 G4:2 A4:1.5 B4:.5 A4 G4 A4 B4 C5 A4 G4 C5 B4 D5 C5:2 C5:2',
    chords: 'C G C G C F G C F F C C F F G C' },
  { title: 'Oh! Susanna', by: 'Foster, 1848', bpm: 140, meter: 4, per: 4, teaches: 'a pickup, the dot', notes: 'r:3 C4:.5 D4:.5 E4 G4 G4:1.5 A4:.5 G4 E4 C4:1.5 D4:.5 E4 E4 D4 C4 D4:3 C4:.5 D4:.5 E4 G4 G4:1.5 A4:.5 G4 E4 C4:1.5 D4:.5 E4 E4 D4 D4 C4:3 r F4:2 F4:2 A4 A4:2 A4 G4 G4 E4 C4 D4:3 C4:.5 D4:.5 E4 G4 G4:1.5 A4:.5 G4 E4 C4:1.5 D4:.5 E4 E4 D4 D4 C4:4',
    chords: '- C C C G C C G C F F C G C C G C' },
  { title: 'Camptown Races', by: 'Foster, 1850', bpm: 140, meter: 4, per: 4, teaches: 'call and reply', notes: 'G4 G4 E4 G4 A4 G4 E4:2 E4 D4:3 E4 D4:3 G4 G4 E4 G4 A4 G4 E4:2 D4:1.5 E4:.5 D4:2 C4:4 C4:1.5 C4:.5 E4 G4 C5:4 A4:1.5 A4:.5 C5 A4 G4:4 G4 G4 E4 G4 A4 G4 E4:2 D4 E4:.5 F4:.5 E4 D4 C4:4',
    chords: 'C C G G C C G C C C F C C C G C' },
  { title: 'Clementine', by: 'American, 1884', bpm: 100, meter: 3, per: 3, teaches: 'short and long in 3/4', notes: 'r:2 F4:.75 F4:.25 F4 C4 A4:.75 A4:.25 A4 F4 F4:.75 A4:.25 C5 C5 Bb4:.75 A4:.25 G4:2 G4:.75 A4:.25 Bb4 Bb4 A4:.75 G4:.25 A4 F4 F4:.75 A4:.25 G4 C4 E4:.75 G4:.25 F4:2 F4:.75 F4:.25 F4 C4 A4:.75 A4:.25 A4 F4 F4:.75 A4:.25 C5 C5 Bb4:.75 A4:.25 G4:2 G4:.75 A4:.25 Bb4 Bb4 A4:.75 G4:.25 A4 F4 F4:.75 A4:.25 G4 C4 E4:.75 G4:.25 F4:3',
    chords: '- F F F C C F C F F F F C C F C F' },
  { title: 'Aura Lee', by: 'Poulton, 1861', bpm: 90, meter: 4, per: 4, teaches: 'a slow tune with wide steps', notes: 'G3 C4 B3 C4 D4 A3 D4:2 C4 B3 A3 B3 C4:4 G3 C4 B3 C4 D4 A3 D4:2 C4 B3 A3 B3 C4:4 E4 E4 E4:2 E4 E4 E4:2 E4 D4 C4 D4 E4:4 E4 E4 F4 E4 D4 A3 D4:2 C4 B3 A3 B3 C4:4',
    chords: 'C D G C C D G C C Am F C C D G C' },
  { title: 'Michael, row', by: 'American spiritual', bpm: 100, meter: 4, per: 4, teaches: 'a calm pickup', notes: 'r:2 C4 E4 G4:1.5 E4:.5 G4 A4 G4:2 E4 G4 A4:4 G4:2 E4 G4 G4:1.5 E4:.5 F4 E4 D4:2 C4 D4 E4:2 D4:2 C4:4',
    chords: '- C C F C C G G C' },
  { title: 'Pop goes the weasel', by: 'English, 1850s', bpm: 180, meter: 3, per: 3, teaches: 'a surprise in 3/4', notes: 'C4:2 C4 D4:2 D4 E4 G4 E4 C4:2 G3 C4:2 C4 D4:2 D4 E4:3 C4:2 G3 C4:2 C4 D4:2 D4 E4 G4 E4 C4:2 r A4:3 D4:2 F4 E4:3 C4:3',
    chords: 'C G C C C G C C C G C C F G C C' },
  { title: 'Home on the Range', by: 'American, 1870s', bpm: 120, meter: 3, per: 3, teaches: 'a long line in 3/4', notes: 'r:2 C4 C4 F4 G4 A4:2 F4:.5 E4:.5 D4 Bb4 Bb4 Bb4:2 A4:.5 Bb4:.5 C5 F4 F4 F4 E4 F4 G4:3 r:2 C4 C4 F4 G4 A4:2 F4:.5 E4:.5 D4 Bb4 Bb4 Bb4:2 Bb4:.5 Bb4:.5 A4 G4 F4 E4 F4 G4 F4:3 r:3 C5:3 Bb4 A4 G4 A4:3 r:2 C4 F4 F4 F4 F4 E4 F4 G4:3 r:2 C4 C4 F4 G4 A4:2 F4:.5 E4:.5 D4 Bb4 Bb4 Bb4:2 Bb4:.5 Bb4:.5 A4 G4 F4 E4 F4 G4 F4:3',
    chords: '- F F A# A# F G C C F F A# A# F C F F F C F F F G C C F F A# A# F C F' },
  { title: 'Auld Lang Syne', by: 'Scottish, 18th century', bpm: 100, meter: 4, per: 4, teaches: 'five notes, the dot', notes: 'r:3 C4 F4:1.5 F4:.5 F4 A4 G4:1.5 F4:.5 G4 A4 F4:1.5 F4:.5 A4 C5 D5:3 D5 C5:1.5 A4:.5 A4 F4 G4:1.5 F4:.5 G4 A4 F4:1.5 D4:.5 D4 C4 F4:3 D5 C5:1.5 A4:.5 A4 F4 G4:1.5 F4:.5 G4 D5 C5:1.5 A4:.5 A4 C5 D5:3 D5 C5:1.5 A4:.5 A4 F4 G4:1.5 F4:.5 G4 A4 F4:1.5 D4:.5 D4 C4 F4:4',
    chords: '- F C F A# F C A# F F C F A# F C A# F' },
  { title: 'Londonderry Air', by: 'Irish, 1855', bpm: 75, meter: 4, per: 4, teaches: 'a wide, singing tune', notes: 'r B3 C4 D4 E4:1.5 D4:.5 E4 A4 G4 E4 D4:.5 C4:.5 A3 r C4 E4 F4 G4:1.5 A4:.5 G4 E4 C4 E4 D4:2 r B3 C4 D4 E4:1.5 D4:.5 E4 A4 G4 E4 D4:.5 C4:.5 A3 r B3 C4 D4 E4:1.5 F4:.5 E4 D4 C4 D4 C4:2 r G4 A4 B4 C5:1.5 B4:.5 B4 A4 G4 A4 G4:.5 E4:.5 C4 r G4 A4 B4 C5:1.5 B4:.5 B4 A4 G4 E4 D4:2 r G4 G4 G4 E5:1.5 D5:.5 D5 C5 A4 C5 G4:.5 E4:.5 C4 r B3 C4 D4 E4 A4 G4 E4 D4:.5 C4:.5 A3 B3:2 C4:4',
    chords: '- C F C C G G C F G C C C F C C F G C C F G C G C' },
  { title: 'Scarborough Fair', by: 'English folk', bpm: 120, meter: 3, per: 3, teaches: 'Dorian, 3/4', notes: 'D4:2 D4 A4:2 A4 E4:1.5 F4:.5 E4 D4:3 r A4 C5 D5:2 C5 A4 B4 G4 A4:3 r:2 D5 D5:2 D5 C5:2 A4 A4 G4 F4 E4 C4:2 D4:2 A4 G4:2 F4 E4 D4 C4 D4:3',
    chords: 'Dm Dm C Dm F Dm G Dm Dm Dm F F C Dm C C Dm' },
  { title: 'Drunken Sailor', by: 'Sea song, 1830s', bpm: 140, meter: 4, per: 4, teaches: 'Dorian, quick repeats', notes: 'A4 A4:.5 A4:.5 A4 A4:.5 A4:.5 A4 D4 F4 A4 G4 G4:.5 G4:.5 G4 G4:.5 G4:.5 G4 C4 E4 G4 A4 A4:.5 A4:.5 A4 A4:.5 A4:.5 A4 B4 C5 D5 C5 A4 G4 E4 D4:2 D4:2 A4:2 A4:2 A4 D4 F4 A4 G4:2 G4:2 G4 C4 E4 G4 A4:2 A4:2 A4 B4 C5 D5 C5 A4 G4 E4 D4:2 D4:2',
    chords: 'Dm Dm C C Dm Dm C Dm Dm Dm C C Dm Dm C Dm' },
  { title: 'Bella ciao', by: 'Italian folk', bpm: 160, meter: 4, per: 4, teaches: 'minor, a rest on one', notes: 'r E4 A4 B4 C5 A4:3 r E4 A4 B4 C5 A4:3 r E4 A4 B4 C5:2 B4 A4 C5:2 B4 A4 E5:2 E5:2 E5:2 D5 E5 F5 F5:3 r F5 E5 D5 F5 E5:3 r E5 D5 C5 B4:2 E5:2 B4:2 C5:2 A4:4',
    chords: 'Am Am Am Am Am Am Am Am Am Dm Dm Am E E E Am' },
  { title: 'La cucaracha', by: 'Mexican folk', bpm: 130, meter: 4, per: 4, teaches: 'a rolling pickup', notes: 'r:2.5 C4:.5 C4:.5 C4:.5 F4:1.5 A4 C4:.5 C4:.5 C4:.5 F4:1.5 A4:2.5 F4 F4:.5 E4:.5 E4:.5 D4:.5 D4 C4:2.5 C4:.5 C4:.5 C4:.5 E4:1.5 G4 C4:.5 C4:.5 C4:.5 E4:1.5 G4:2.5 C5 D5:.5 C5:.5 Bb4:.5 A4:.5 G4 F4:2.5 C4:.5 C4:.5 C4:.5 F4:1.5 A4 C4:.5 C4:.5 C4:.5 F4:1.5 A4:2.5 F4 F4:.5 E4:.5 E4:.5 D4:.5 D4 C4:2.5 C4:.5 C4:.5 C4:.5 E4:1.5 G4 C4:.5 C4:.5 C4:.5 E4:1.5 G4:2.5 C5 D5:.5 C5:.5 Bb4:.5 A4:.5 G4 F4:4',
    chords: '- F F F C C C C F F F F C C C C F' },
  { title: 'Kalinka', by: 'Larionov, 1860', bpm: 100, meter: 2, per: 2, teaches: 'minor, it wants to speed up', notes: 'r E5 D5 B4:.5 C5:.5 D5 B4:.5 C5:.5 D5 C5:.5 B4:.5 A4 E5 D5 B4:.5 C5:.5 D5 B4:.5 C5:.5 D5 C5:.5 B4:.5 A4 E5 D5 B4:.5 C5:.5 D5 B4:.5 C5:.5 D5 C5:.5 B4:.5 A4 E5 D5 B4:.5 C5:.5 D5 B4:.5 C5:.5 D5 C5:.5 B4:.5 A4:2',
    chords: '- E E E Am E E E Am E E E Am E E E Am' },
  { title: 'Yolochka', by: 'Bekman, 1905', bpm: 110, meter: 4, per: 4, teaches: 'a jump up to begin', notes: 'r:3 C4 A4 A4 G4 A4 F4 C4 C4 C4 A4 A4 Bb4 G4 C5:3 C4 D4 D4 Bb4 A4 G4 F4 C4 C4 A4 A4 G4 A4 F4:3 C4 A4 A4 G4 A4 F4 C4 C4 C4 A4 A4 Bb4 G4 C5:3 C4 D4 D4 Bb4 A4 G4 F4 C4 C4 A4 A4 G4 A4 F4:4',
    chords: '- F F C C A# F C F F F C C A# F C F' },
  { title: 'Hava nagila', by: 'Hasidic tune, 19th century', bpm: 120, meter: 4, per: 4, teaches: 'the wide gap of hijaz', notes: 'E4 E4:1.5 G#4:.5 F4:.5 E4:.5 G#4 G#4:1.5 B4:.5 A4:.5 G#4:.5 A4 A4:1.5 C5:.5 B4:.5 A4:.5 G#4 F4 E4:2 E4 E4:1.5 G#4:.5 F4:.5 E4:.5 G#4 G#4:1.5 B4:.5 A4:.5 G#4:.5 A4 A4:1.5 C5:.5 B4:.5 A4:.5 G#4 F4 E4:2',
    chords: 'E E Am E E E Am E' },
  { title: 'Silent Night', by: 'Gruber, 1818', bpm: 90, meter: 3, per: 3, teaches: 'a slow 3/4', notes: 'G4:1.5 A4:.5 G4 E4:3 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 F5:1.5 D5:.5 B4 C5:3 E5:3 C5 G4 E4 G4:1.5 F4:.5 D4 C4:3 r:3',
    chords: 'C C C C G G C C F F C C F F C C G G C C C G C C' },
  { title: 'Joy to the World', by: 'Mason, 1839', bpm: 110, meter: 4, per: 4, teaches: 'the whole scale down', notes: 'C5:2 B4:1.5 A4:.5 G4:3 F4 E4:2 D4:2 C4:3 G4 A4:3 A4 B4:3 B4 C5:3 C5 C5 B4 A4 G4 G4:1.5 F4:.5 E4 C5 C5 B4 A4 G4 G4:1.5 F4:.5 E4 E4 E4 E4 E4 E4:.5 F4:.5 G4:3 F4:.5 E4:.5 D4 D4 D4 D4:.5 E4:.5 F4:3 E4:.5 D4:.5 C4 C5:2 A4 G4:1.5 F4:.5 E4 F4 E4:2 D4:2 C4:4',
    chords: 'C C G C F G C C C C C C C G G C C G C' },
  { title: 'Deck the Halls', by: 'Welsh, 16th century', bpm: 130, meter: 4, per: 4, teaches: 'quick steps down', notes: 'G4:1.5 F4:.5 E4 D4 C4 D4 E4 C4 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4 B3 C4:2 G4:1.5 F4:.5 E4 D4 C4 D4 E4 C4 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4 B3 C4:2 D4:1.5 E4:.5 F4 D4 E4:1.5 F4:.5 G4 D4 E4:.5 F#4:.5 G4 A4:.5 B4:.5 C5 B4 A4 G4:2 G4:1.5 F4:.5 E4 D4 C4 D4 E4 C4 A4:.5 A4:.5 A4:.5 A4:.5 G4:1.5 F4:.5 E4 D4 C4:2',
    chords: 'C C G C C C G C G C G G C C F C' },
  { title: 'We wish you', by: 'English carol', bpm: 140, meter: 3, per: 3, teaches: 'eighth notes in 3/4', notes: 'r:2 C4 F4 F4:.5 G4:.5 F4:.5 E4:.5 D4 D4 D4 G4 G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 C4 A4 A4:.5 Bb4:.5 A4:.5 G4:.5 F4 D4 C4:.5 C4:.5 D4 G4 E4 F4:2 C4 F4 F4 F4 E4:2 E4 F4 E4 D4 C4:2 G4 A4 G4 F4 C5 C4 C4:.5 C4:.5 D4 G4 E4 F4:2 r',
    chords: '- F A# G C A Dm C F F C G C F C C F' },
  { title: 'O Tannenbaum', by: 'German, 16th century', bpm: 90, meter: 3, per: 3, teaches: 'short and long', notes: 'r:2 C4 F4:.75 F4:.25 F4 G4 A4:.75 A4:.25 A4:1.5 A4:.5 G4:.5 A4:.5 Bb4 E4 G4 F4 C4 F4:.75 F4:.25 F4 G4 A4:.75 A4:.25 A4:1.5 A4:.5 G4:.5 A4:.5 Bb4 E4 G4 F4 C5:.5 C5:.5 A4 D5:1.5 C5:.5 C5 Bb4 Bb4:.5 Bb4:.5 G4 C5:1.5 Bb4:.5 Bb4 A4 C4 F4:.75 F4:.25 F4 G4 A4:.75 A4:.25 A4:1.5 A4:.5 G4:.5 A4:.5 Bb4 E4 G4 F4 r',
    chords: '- F F C F F F C F A# C C F F F C F' },
  { title: 'King Wenceslas', by: '13th century tune', bpm: 130, meter: 4, per: 4, teaches: 'even steps', notes: 'G4 G4 G4 A4 G4 G4 D4:2 E4 D4 E4 F#4 G4:2 G4:2 G4 G4 G4 A4 G4 G4 D4:2 E4 D4 E4 F#4 G4:2 G4:2 D5 C5 B4 A4 B4 A4 G4:2 E4 D4 E4 F#4 G4:2 G4:2 D4 D4 E4 F#4 G4 G4 A4:2 D5 C5 B4 A4 G4:2 C5:2 G4:4',
    chords: 'G G C G G G C G G G C G D D G C G' },
  { title: 'God rest ye merry', by: 'English carol', bpm: 140, meter: 4, per: 4, teaches: 'minor, walking steps', notes: 'r:3 E4 E4 B4 B4 A4 G4 F#4 E4 D4 E4 F#4 G4 A4 B4:3 E4 E4 B4 B4 A4 G4 F#4 E4 D4 E4 F#4 G4 A4 B4:3 B4 C5 A4 B4 C5 D5 E5 B4 A4 G4 E4 F#4 G4 A4:2 G4 A4 B4:2 C5 B4 B4 A4 G4 F#4 E4:2 G4:.5 F#4:.5 E4 A4:2 G4 A4 B4 C5 D5 E5 B4 A4 G4 F#4 E4:4',
    chords: '- Em Em C B Em Em C B Am G Em D G Em Em D G B Em' },
  { title: 'Carol of the Bells', by: 'Leontovych, 1916', bpm: 160, meter: 3, per: 3, teaches: 'one small pattern, new chords', notes: 'Bb4 A4:.5 Bb4:.5 G4 Bb4 A4:.5 Bb4:.5 G4 Bb4 A4:.5 Bb4:.5 G4 Bb4 A4:.5 Bb4:.5 G4 D5 C5:.5 D5:.5 Bb4 D5 C5:.5 D5:.5 Bb4 D5 C5:.5 D5:.5 Bb4 D5 C5:.5 D5:.5 Bb4 Bb4 A4:.5 Bb4:.5 G4 Bb4 A4:.5 Bb4:.5 G4 Bb4 A4:.5 Bb4:.5 G4 Bb4 A4:.5 Bb4:.5 G4 G4:3',
    chords: 'Gm F D# D Gm F D# D Gm F D# D Gm' },
  { title: 'Minuet in G', by: 'Petzold, 1725', bpm: 130, meter: 3, per: 3, teaches: 'scale runs, 3/4', notes: 'D5 G4:.5 A4:.5 B4:.5 C5:.5 D5 G4 G4 E5 C5:.5 D5:.5 E5:.5 F#5:.5 G5 G4 G4 C5 D5:.5 C5:.5 B4:.5 A4:.5 B4 C5:.5 B4:.5 A4:.5 G4:.5 F#4 G4:.5 A4:.5 B4:.5 G4:.5 A4:3 D5 G4:.5 A4:.5 B4:.5 C5:.5 D5 G4 G4 E5 C5:.5 D5:.5 E5:.5 F#5:.5 G5 G4 G4 C5 D5:.5 C5:.5 B4:.5 A4:.5 B4 C5:.5 B4:.5 A4:.5 G4:.5 A4 B4:.5 A4:.5 G4:.5 F#4:.5 G4:3',
    chords: 'G G C G Am G D D G G C G Am G D G' },
  { title: 'Canon in D', by: 'Pachelbel, 1690s', bpm: 80, meter: 4, per: 2, teaches: 'eight chords that go round', notes: 'F#5:2 E5:2 D5:2 C#5:2 B4:2 A4:2 B4:2 C#5:2 D5:2 C#5:2 B4:2 A4:2 G4:2 F#4:2 G4:2 E4:2 D4 F#4 A4 G4 F#4 D4 F#4 E4 D4 B3 D4 A4 G4 B4 A4 G4 F#4 D4 E4 C#4 D4:4',
    chords: 'D A Bm F#m G D G A D A Bm F#m G D G A D A Bm F#m G D G A D A D D' },
  { title: 'Jesu, joy', by: 'Bach, 1723', bpm: 220, meter: 3, per: 3, teaches: 'an even, flowing line', notes: 'r G4 A4 B4 D5 C5 C5 E5 D5 D5 G5 F#5 G5 D5 B4 G4 A4 B4 C5 D5 E5 D5 C5 B4 A4 B4 G4 F#4 G4 A4 D4 F#4 A4 C5 B4 A4 B4 G4 A4 B4 D5 C5 C5 E5 D5 D5 G5 F#5 G5 D5 B4 G4 A4 B4 E4 D5 C5 B4 A4 G4 D4 G4 F#4 G4:3',
    chords: 'G G Am G G Em C G Em D D D G G Am G G Em C G D G' },
  { title: 'Prelude in A', by: 'Bach, 1722 (from C)', bpm: 80, meter: 4, per: 4, teaches: 'broken chords', notes: 'A3:.5 C#4:.5 E4:.5 A4:.5 C#5:.5 E4:.5 A4:.5 C#5:.5 A3:.5 B3:.5 F#4:.5 B4:.5 D5:.5 F#4:.5 B4:.5 D5:.5 G#3:.5 B3:.5 E4:.5 B4:.5 D5:.5 E4:.5 B4:.5 D5:.5 A3:.5 C#4:.5 E4:.5 A4:.5 C#5:.5 E4:.5 A4:.5 C#5:.5 A3:.5 C#4:.5 F#4:.5 C#5:.5 F#5:.5 F#4:.5 C#5:.5 F#5:.5 A3:.5 B3:.5 D#4:.5 F#4:.5 B4:.5 D#4:.5 F#4:.5 B4:.5 G#3:.5 B3:.5 E4:.5 B4:.5 E5:.5 E4:.5 B4:.5 E5:.5 G#3:.5 A3:.5 C#4:.5 E4:.5 A4:.5 C#4:.5 E4:.5 A4:.5 F#3:.5 A3:.5 C#4:.5 E4:.5 A4:.5 C#4:.5 E4:.5 A4:.5 A3:4',
    chords: '- - - - - - - - - A' },
  { title: 'Little night music', by: 'Mozart, 1787', bpm: 130, meter: 4, per: 4, teaches: 'a chord as a call', notes: 'G4 r:.5 D4:.5 G4 r:.5 D4:.5 G4:.5 D4:.5 G4:.5 B4:.5 D5 r C5 r:.5 A4:.5 C5 r:.5 A4:.5 C5:.5 A4:.5 F#4:.5 A4:.5 D4 r G4 G4:1.5 B4:.5 A4:.5 G4:.5 G4:.5 F#4:.5 F#4:1.5 A4:.5 C5:.5 F#4:.5 A4:.5 G4:.5 G4:1.5 B4:.5 A4:.5 G4:.5 G4:.5 F#4:.5 F#4:1.5 A4:.5 C5:.5 F#4:.5 G4:4 G4 r:.5 D4:.5 G4 r:.5 D4:.5 G4:.5 D4:.5 G4:.5 B4:.5 D5 r C5 r:.5 A4:.5 C5 r:.5 A4:.5 C5:.5 A4:.5 F#4:.5 A4:.5 D4 r G4 G4:1.5 B4:.5 A4:.5 G4:.5 G4:.5 F#4:.5 F#4:1.5 A4:.5 C5:.5 F#4:.5 A4:.5 G4:.5 G4:1.5 B4:.5 A4:.5 G4:.5 G4:.5 F#4:.5 F#4:1.5 A4:.5 C5:.5 F#4:.5 G4:4',
    chords: 'G G D D G D G D G G G D D G D G D G' },
  { title: 'Symphony 40', by: 'Mozart, 1788', bpm: 130, meter: 4, per: 4, teaches: 'a sigh of two notes', notes: 'r:3 Bb4:.5 A4:.5 A4 Bb4:.5 A4:.5 A4 Bb4:.5 A4:.5 A4 F5 r F5:.5 E5:.5 D5 D5:.5 C5:.5 Bb4 Bb4:.5 A4:.5 G4 G4 r A4:.5 G4:.5 G4 A4:.5 G4:.5 G4 A4:.5 G4:.5 G4 E5 r E5:.5 D5:.5 C#5 C#5:.5 Bb4:.5 A4 A4:.5 G4:.5 F4 F4 r Bb4:.5 A4:.5 A4 Bb4:.5 A4:.5 A4 Bb4:.5 A4:.5 A4 F5 r F5:.5 E5:.5 D5 D5:.5 C5:.5 Bb4 Bb4:.5 A4:.5 G4 G4 r A4:.5 G4:.5 G4 A4:.5 G4:.5 G4 A4:.5 G4:.5 G4 E5 r E5:.5 D5:.5 C#5 C#5:.5 Bb4:.5 A4 A4:.5 G4:.5 F4 F4 r:2',
    chords: '- Dm Dm Gm Gm A A A Dm Dm Dm Gm Gm A A A Dm' },
  { title: 'Turkish March', by: 'Mozart, 1783', bpm: 80, meter: 2, per: 2, teaches: 'fast fingers', notes: 'r E4:.25 D4:.25 C#4:.25 D4:.25 F4 G4:.25 F4:.25 E4:.25 F4:.25 A4 Bb4:.25 A4:.25 G#4:.25 A4:.25 E5:.25 D5:.25 C#5:.25 D5:.25 E5:.25 D5:.25 C#5:.25 D5:.25 F5 D5:.5 F5:.5 E5:.5 D5:.5 C5:.5 D5:.5 E5:.5 D5:.5 C5:.5 D5:.5 E5:.5 D5:.5 C5:.5 B4:.5 A4 E4:.25 D4:.25 C#4:.25 D4:.25 F4 G4:.25 F4:.25 E4:.25 F4:.25 A4 Bb4:.25 A4:.25 G#4:.25 A4:.25 E5:.25 D5:.25 C#5:.25 D5:.25 E5:.25 D5:.25 C#5:.25 D5:.25 F5 D5:.5 F5:.5 E5:.5 D5:.5 C5:.5 D5:.5 E5:.5 D5:.5 C5:.5 D5:.5 E5:.5 D5:.5 C5:.5 B4:.5 A4:2',
    chords: '- Dm Dm Dm Dm Am Am E Am Dm Dm Dm Dm Am Am E Am' },
  { title: 'Surprise Symphony', by: 'Haydn, 1791', bpm: 110, meter: 4, per: 4, teaches: 'a chord walked up and down', notes: 'C4 C4 E4 E4 G4 G4 E4:2 F4 F4 D4 D4 B3 B3 G3:2 C4 C4 E4 E4 G4 G4 E4:2 C5 C5 F#4 F#4 G4:4 C4 C4 E4 E4 G4 G4 E4:2 F4 F4 D4 D4 B3 B3 G3:2 C4 C4 E4 E4 G4 G4 E4:2 C5 C5 F#4 F#4 G4:4',
    chords: 'C C G G C C D G C C G G C C D G' },
  { title: 'Moonlight Sonata', by: 'Beethoven, 1801', bpm: 160, meter: 3, per: 3, teaches: 'slow broken chords', notes: 'G#3 C#4 E4 G#3 C#4 E4 G#3 C#4 E4 G#3 C#4 E4 G#3 C#4 E4 G#3 C#4 E4 G#3 C#4 E4 G#3 C#4 E4 A3 C#4 E4 A3 C#4 E4 A3 D4 F#4 A3 D4 F#4 G#3 C4 F#4 G#3 C#4 E4 G#3 C#4 D#4 F#3 C4 D#4 G#3 C#4 E4 G#3:3',
    chords: 'C#m C#m C#m C#m C#m C#m C#m C#m A A D D G# C#m G# G# C#m C#m' },
  { title: 'William Tell', by: 'Rossini, 1829', bpm: 90, meter: 2, per: 2, teaches: 'a gallop', notes: 'r:1.5 C4:.25 C4:.25 C4:.5 C4:.25 C4:.25 C4:.5 C4:.25 C4:.25 F4:.5 G4:.5 A4:.5 C4:.25 C4:.25 C4:.5 C4:.25 C4:.25 F4:.5 A4:.25 A4:.25 G4:.5 E4:.5 C4:.5 C4:.25 C4:.25 C4:.5 C4:.25 C4:.25 C4:.5 C4:.25 C4:.25 F4:.5 G4:.5 A4:.5 F4:.25 A4:.25 C5 Bb4:.25 A4:.25 G4:.5 F4:.5 A4:.5 F4:.5 C4:.25 C4:.25 C4:.5 C4:.25 C4:.25 C4:.5 C4:.25 C4:.25 F4:.5 G4:.5 A4:.5 C4:.25 C4:.25 C4:.5 C4:.25 C4:.25 F4:.5 A4:.25 A4:.25 G4:.5 E4:.5 C4:.5 C4:.25 C4:.25 C4:.5 C4:.25 C4:.25 C4:.5 C4:.25 C4:.25 F4:.5 G4:.5 A4:.5 F4:.25 A4:.25 C5 Bb4:.25 A4:.25 G4:.5 F4:.5 A4:.5 F4',
    chords: '- F F F C F F C F F F F C F F C F' },
  { title: 'Can-can', by: 'Offenbach, 1858', bpm: 220, meter: 4, per: 4, teaches: 'a fast dance', notes: 'C4:4 D4 F4 E4 D4 G4:2 G4:2 G4 A4 E4 F4 D4:2 D4:2 D4 F4 E4 D4 C4 C5 B4 A4 G4 F4 E4 D4 C4:4 D4 F4 E4 D4 G4:2 G4:2 G4 A4 E4 F4 D4:2 D4:2 D4 F4 E4 D4 C4 G4 D4 E4 C4:4',
    chords: 'C G C C G G C G C G C C G G G C' },
  { title: 'Blue Danube', by: 'Strauss, 1867', bpm: 170, meter: 3, per: 3, teaches: 'a chord across two octaves', notes: 'r:2 G3 G3 B3 D4 D4:2 D5 D5:2 B4 B4:2 G3 G3 B3 D4 D4:2 D5 D5:2 C5 C5:2 F#3 F#3 A3 E4 E4:2 E5 E5:2 C5 C5:2 F#3 F#3 A3 E4 E4:2 E5 E5:2 B4 B4:2 G3 G3 B3 D4 G4:2 G5 G5:2 D5 D5:2 G3 G3 B3 D4 G4:2 G5 G5:2 E5 E5:2 A3 A3 C4 E4 E4:3 E4 C#4 D4 B4:3 B4 G4 B3 B3:2 A3 E4:2 D4 G3:3',
    chords: '- G G G G G G D D D D D D D D G G G G G G G G C C Am Am G G G D D G' },
  { title: 'Lullaby', by: 'Brahms, 1868', bpm: 80, meter: 3, per: 3, teaches: 'a rocking 3/4', notes: 'r:2 E4:.5 E4:.5 G4:1.5 E4:.5 E4 G4:2 E4:.5 G4:.5 C5 B4:1.5 A4:.5 A4 G4 D4:.5 E4:.5 F4 D4 D4:.5 E4:.5 F4:2 D4:.5 F4:.5 B4:.5 A4:.5 G4 B4 C5:2 C4:.5 C4:.5 C5:2 A4:.5 F4:.5 G4:2 E4:.5 C4:.5 F4 G4 A4 G4:2 C4:.5 C4:.5 C5:2 A4:.5 F4:.5 G4:2 E4:.5 C4:.5 F4 E4 D4 C4:3',
    chords: '- C C C C G G G C F C G C F C G C' },
  { title: 'Morning Mood', by: 'Grieg, 1875', bpm: 150, meter: 3, per: 3, teaches: 'five notes that rise and fall', notes: 'G4 E4 D4 C4 D4 E4 G4 E4 D4 C4 D4:.5 E4:.5 D4:.5 E4:.5 G4 E4 G4 A4 E4 A4 G4 E4 D4 C4:3 G4 E4 D4 C4 D4 E4 G4 E4 D4 C4 D4:.5 E4:.5 D4:.5 E4:.5 G4 E4 G4 A4 E4 A4 G4 E4 D4 C4:3',
    chords: 'C C C C C Am C C C C C C C Am C C' },
  { title: 'Swan Lake', by: 'Tchaikovsky, 1876', bpm: 90, meter: 4, per: 4, teaches: 'minor, a long arch', notes: 'E5:2 A4:.5 B4:.5 C5:.5 D5:.5 E5:1.5 C5:.5 E5:1.5 C5:.5 E5:1.5 A4:.5 C5:.5 A4:.5 F4:.5 C5:.5 A4:2 r:.5 D5:.5 C5:.5 B4:.5 E5:2 A4:.5 B4:.5 C5:.5 D5:.5 E5:1.5 C5:.5 E5:1.5 C5:.5 E5:1.5 A4:.5 C5:.5 A4:.5 F4:.5 C5:.5 A4:4 E5:2 A4:.5 B4:.5 C5:.5 D5:.5 E5:1.5 C5:.5 E5:1.5 C5:.5 E5:1.5 A4:.5 C5:.5 A4:.5 F4:.5 C5:.5 A4:2 r:.5 D5:.5 C5:.5 B4:.5 E5:2 A4:.5 B4:.5 C5:.5 D5:.5 E5:1.5 C5:.5 E5:1.5 C5:.5 E5:1.5 A4:.5 C5:.5 A4:.5 F4:.5 C5:.5 A4:4',
    chords: 'Am Am F Am Am Am F Am Am Am F Am Am Am F Am' },
  { title: 'Gymnopédie', by: 'Satie, 1888', bpm: 80, meter: 3, per: 3, teaches: 'slow, with much silence', notes: 'r E5 G5 F5 E5 B4 A4 B4 C5 G4:3 E4:3 r:3 r:3 r:3 r E5 G5 F5 E5 B4 A4 B4 C5 G4:3 E4:3 r:3 r:3 r:3',
    chords: 'F C F C F C F C F C F C F C F C' },
  { title: 'New World, Largo', by: 'Dvořák, 1893', bpm: 70, meter: 4, per: 4, teaches: 'five notes, very slow', notes: 'E4:1.5 G4:.5 G4:2 E4:1.5 D4:.5 C4:2 D4:1.5 E4:.5 G4:1.5 E4:.5 D4:4 E4:1.5 G4:.5 G4:2 E4:1.5 D4:.5 C4:2 D4 E4 D4:1.5 C4:.5 C4:4 A4:1.5 C5:.5 C5:2 B4:1.5 G4:.5 A4:2 A4 C5 B4 G4 A4:4 A4:1.5 C5:.5 C5:2 B4:1.5 G4:.5 A4:2 A4 C5 B4 G4 A4:4 E4:1.5 G4:.5 G4:2 E4:1.5 D4:.5 C4:2 D4:1.5 E4:.5 G4:1.5 E4:.5 D4:4 E4:1.5 G4:.5 G4:2 E4:1.5 D4:.5 C4:2 D4 E4 D4:1.5 C4:.5 C4:4',
    chords: 'C C G G C C G C F G F Am F G F Am C C G G C C G C' },
  { title: 'The Entertainer', by: 'Joplin, 1902', bpm: 140, meter: 4, per: 4, teaches: 'ragtime, off the beat', notes: 'r:3 D4:.5 D#4:.5 E4:.5 C5 E4:.5 C5 E4:.5 C5:.5 r:2.5 C5:.5 D5:.5 D#5:.5 E5:.5 C5:.5 D5:.5 E5 B4:.5 D5 C5:3 D4:.5 D#4:.5 E4:.5 C5 E4:.5 C5 E4:.5 C5:.5 r:2.5 A4:.5 G4:.5 F#4:.5 A4:.5 C5:.5 E5 D5:.5 C5:.5 A4 D5:3 D4:.5 D#4:.5 E4:.5 C5 E4:.5 C5 E4:.5 C5:.5 r:2.5 C5:.5 D5:.5 D#5:.5 E5:.5 C5:.5 D5:.5 E5 B4:.5 D5 C5:3 C5:.5 D5:.5 E5:.5 C5:.5 D5:.5 E5 C5:.5 D5:.5 C5:.5 E5:.5 C5:.5 D5:.5 E5 C5:.5 D5:.5 C5:.5 E5:.5 C5:.5 D5:.5 E5 B4:.5 D5 C5:4',
    chords: '- C C G C C C D G C C G C C F G C' },
];
// easiest first: how many notes a second, and how many different keys
const hard = g => { const e = parse(g.notes).filter(x => x.notes.length); return e.length / (parse(g.notes).at(-1).t * 60 / g.bpm) + new Set(e.flatMap(x => x.notes)).size / 4; };
SONGS.sort((a, b) => hard(a) - hard(b));
const chordNotes = name => { // "Am" -> a low triad under the tune
  const m = /^([A-G]#?)(m?)$/.exec(name), r = midi(m[1] + '3') - (midi(m[1] + '3') > 53 ? 12 : 0);
  return [r, r + (m[2] ? 3 : 4), r + 7];
};
// Fun and Full (settings). Fun leaves out the drills (drill: 1) and makes its rounds anew each time from the lesson's
// notes (vary: 1, from: what it may use); Full shows every page and plays the round's own tune ten times.
const keysOf = q => parse(q).flatMap(e => e.notes), onKeyboard = n => n >= 53 && n <= 79;
const tuneOf = q => parse(q).map(e => e.notes.join('+')).join(' ');
const MAJOR = [0, 2, 4, 5, 7, 9, 11], NAME = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const nameOf = n => NAME[n % 12] + (Math.floor(n / 12) - 1);
const named = {}; // the note names met so far, as spelled
COURSE.forEach(c => c.lessons.forEach(l => {
  const reads = l.steps.filter(s => s.kind === 'read' && s.sound).map(s => tuneOf(s.sound)), plays = l.steps.filter(s => s.kind === 'play');
  let finds = 0;
  plays.forEach(s => {
    if (s.any && c.title === 'Find your way' && !finds++) { // one page of names to find, in place of the lights
      plays.filter(p => p.any).forEach(p => p.sound.split(' ').forEach(t => named[t] = 1));
      s.vary = 1; s.from = Object.keys(named).join(' ');
      return;
    }
    const n = parse(s.sound).map(e => e.notes[0]), d = n.slice(1).map((x, i) => x - n[i]), run = n.length > 6 && (d.slice(0, 6).every(x => x > 0 && x < 4) || d.slice(0, 6).every(x => x < 0 && x > -4));
    if (!s.keep && (run || reads.includes(tuneOf(s.sound)) || new Set(keysOf(s.sound)).size < 6)) s.drill = 1;
  });
  if (l.steps.some(s => s.kind === 'fall' || s.kind === 'tap')) return;
  const long = plays.filter(s => parse(s.sound).length >= 3);
  if (!long.length) return;
  const best = long.reduce((a, b) => parse(b.sound).length > parse(a.sound).length ? b : a), last = Math.max(...long.map(p => l.steps.indexOf(p)));
  // what a new pattern is made of: the lesson's chords when it has three or more, else its notes, at least six keys
  const shapes = [...new Set(plays.flatMap(s => s.sound.split(' ').map(t => t.split(':')[0])).filter(t => t.split('+').length > 2))];
  const root = midi(l.key + '4') % 12, scale = MAJOR.map(x => (x + root) % 12);
  let from = shapes, chords;
  if (shapes.length < 3 || new Set(shapes.flatMap(keysOf)).size < 6) {
    const all = l.steps.filter(s => s.kind !== 'ear' && s.sound).flatMap(s => keysOf(s.sound)).filter(onKeyboard), pcs = new Set(plays.flatMap(s => keysOf(s.sound)).map(n => n % 12));
    if (pcs.size > 7) { pcs.clear(); scale.forEach(x => pcs.add(x)); }
    let lo = Math.min(...all), hi = Math.max(...all);
    if (pcs.size < 5) (plays.some(s => /#|b/.test(s.sound)) ? [] : [0, 2, 4, 7, 9]).forEach(x => pcs.add((x + root) % 12));
    const pick = () => { const r = []; for (let n = lo; n <= hi; n++) if (pcs.has(n % 12)) r.push(n); return r; };
    while (pick().length < 7 && (lo > 55 || hi < 79)) { if (hi < 79) hi++; if (lo > 55) lo--; }
    const flats = new Set(plays.flatMap(s => s.sound.match(/[A-G]b/g) || []));
    from = pick().map(n => { const f = 'CDEFGAB'.split('').map(x => x + 'b').find(x => flats.has(x) && midi(x + '4') % 12 === n % 12); return f ? f + (Math.floor((n + (f === 'Cb' ? 1 : 0)) / 12) - 1) : nameOf(n); });
    if ([...pcs].every(x => scale.includes(x))) { const N = k => NAME[(root + k) % 12]; chords = c.title === 'Minor and blues' ? 'Am F C G Am F G Am' : `${N(0)} ${N(9)}m ${N(5)} ${N(7)} ${N(0)} ${N(9)}m ${N(5)} ${N(0)}`; }
  }
  l.steps.splice(last + 1, 0, { ...G('Play it up to ten times. OCT+ moves on when you have had enough.', best.sound), vary: 1, from: from.join(' '), chords });
}));

const rand = n => Math.floor(Math.random() * n);
const TEN = 'r', EVENTS = 150; // the FM-1 has room for this many notes of a page
const tenTimes = q => Array(Math.max(1, Math.min(10, Math.floor(EVENTS / (q.split(' ').length + 1))))).fill(q).join(` ${TEN} `);
// four bars, twice: an idea, one note of it changed, the whole idea a step away, a new ending; then another idea
const BARS = ['1 1 1 1', '1 1 2', '.5 .5 1 1 1', '2 1 1', '1 .5 .5 2', '1.5 .5 1 1', '1 1 .5 .5 1'], SLOW = ['2 2', '1 1 2', '2 1 1'];
function newPattern(from) {
  const f = from.split(' '), n = f.length, slow = f[0].includes('+'), fold = i => { while (i < 0 || i >= n) i = i < 0 ? -i : 2 * n - 2 - i; return i; };
  for (let tries = 1; ; tries++) {
    const out = []; let at = [], len = [];
    for (let b = 0; b < 8; b++) {
      if (b % 4 === 0) { len = (slow ? SLOW : BARS)[rand((slow ? SLOW : BARS).length)].split(' '); at = [rand(n)]; while (at.length < len.length) at.push(fold(at.at(-1) + [-2, -1, 1, 2][rand(4)])); }
      else if (b % 4 === 1) { const k = rand(at.length); at[k] = fold(at[k] + (rand(2) ? 1 : -1)); }
      else if (b % 4 === 2) { const d = rand(2) ? 1 : -1; at = at.map(i => fold(i + d)); }
      else at[at.length - 1] = fold(at.at(-1) + (rand(2) ? 2 : -2));
      at.forEach((i, k) => out.push(f[i] + ':' + len[k]));
    }
    if (new Set(keysOf(out.join(' '))).size >= 6 || tries === 50) return out.join(' ');
  }
}
function newNames(from) { const f = from.split(' '), out = []; while (out.length < 10) { const t = f[rand(f.length)]; if (t !== out.at(-1)) out.push(t); } return out.join(' '); }
// the page as it is shown: a page that varies gets its notes now
const FUN_FALL = 'A new pattern every time. It changes as it goes.', FUN_FIND = 'Find the key. Any octave is right. The light helps if you wait.';
const shown = (s, full) => !s.vary ? s : full ? { ...s, chords: undefined, sound: s.any ? s.sound : tenTimes(s.sound) }
  : s.any ? { ...s, find: 1, text: FUN_FIND, sound: newNames(s.from) } : { ...s, text: FUN_FALL, sound: newPattern(s.from) };
if (typeof module !== 'undefined') module.exports = { COURSE, SONGS, parse, midi, chordNotes, shown, tenTimes, newPattern, FUN_FALL, FUN_FIND, BARS, SLOW };
