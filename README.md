# Formo: learn to music

It started 2 weeks ago. RCN gifted an [M-VAVE FM-1](https://www.m-vave.com) to me. It is a tiny synth that could fit in a pocket. It has just two octaves, but it has a colorful screen, a battery, and hundreds of firmwares that [you can install right from your browser](https://thefirmwarehub.com).

When I was 5, my father brought me a Casio MA-120 for my birthday. I did not have many toys, so I spent a lot of time trying to play different melodies, and writing them down as just numbers of keys.

I tried a bunch of firmwares, and at some point I realised that I finally want to learn the basics of piano, solfeggio, and other stuff that I missed with my first synth.

I fed Claude with instructions and some Formo guidelines, and it made this firmware.

**[Install on your FM-1](https://blog.form.dev/fm1/install/)** · [Try it in the browser first](#playground)

Version 0.9, a beta. It is free and open source. This text is also [a post on my blog](https://blog.form.dev/sound/formo-learn-to-music).

## Playground

This is the same firmware, running in your browser. Press **Switch on**, then **SEQ** for the songs or **HOME** for the lessons.

**[Open the playground](https://blog.form.dev/fm1/emu/)**

[![A song in the playground: notes falling onto the keys](app/docs/img/song.png)](https://blog.form.dev/fm1/emu/)

Click the keys and buttons, and drag the knobs up and down. Your computer keyboard works too:

| Computer keys | On the FM-1 |
|---|---|
| Q W E R T Y U I, then A S D F G H J K | white keys, from low to high |
| 1 to 9, 0 and − | black keys, from low to high |
| P | PLAY: listen |
| O | REC: your turn |
| Z and X | page before, next page |
| Esc | HOME: the list of lessons |

The page can also read the screen aloud. You can also [read the whole course as a web page](https://blog.form.dev/fm1/course/).

## First five minutes

1. Press **HOME**. You see the list of lessons. Turn the **ALGORITHM** knob to choose one and press **SEL** to open it.
2. Press **PLAY** to listen. The keys on the screen show what sounds.
3. Press **OCT+** for the next page, **OCT−** for the page before.
4. When keys light up on the FM-1, press them. A wrong key is not a problem: the lesson waits.
5. Tired of lessons? Press **SEQ** and play a song.

A lit button does something now. A dark button does nothing. The piano keys only play notes, they never change the page.

## Lessons

There are 14 chapters with 87 short lessons: first sounds, rhythm, scales, chords, harmony, blues, reading notes, solfège and more. The colour shows what kind of page you are on:

| Colour | Page | What you do |
|---|---|---|
| Blue | read | read a little and press PLAY to hear it |
| Green | play | press the lit keys |
| Pink | listen | guess, then press SEL to see the answer |
| Orange | falling notes | press each key when its note comes down |

<img src="app/docs/img/lesson.png" alt="A page with a short text and the keys C, E and G in blue" title="Read and listen" width="240"> <img src="app/docs/img/lesson2.png" alt="The next page: the keys C, E and G in green" title="Now play it" width="240"> <img src="app/docs/img/question.png" alt="Up, down, or did it stay? The answer: It went up" title="A question and its answer" width="240">

There are no scores and no exams. For a question, say your answer to yourself, then press **SEL**. Press it again to try another one.

Lessons can go in any order. If you know some of this already, open **ENV**, then **What I know**, and mark the chapters to skip.

## Songs

**SEQ** opens 59 songs, from easy to hard: the first ones need only a few notes, the last ones are Für Elise and the Turkish March. Turn **ALGORITHM** to choose, press **SEL** to open.

<img src="app/docs/img/songs.png" alt="The list of songs" title="The list of songs" width="240"> <img src="app/docs/img/song.png" alt="Orange notes falling onto a keyboard" title="Notes fall onto the keys" width="240">

- **PLAY** plays the song for you.
- **REC** starts your turn.
- **EDIT** changes how it goes: the song waits until you press the right key, or it keeps time and does not wait.
- Too fast? Turn **KNOB 3** to make it slower.

## All the controls

| Control | What it does |
|---|---|
| HOME | list of lessons |
| SEQ | songs |
| PLAY | listen, stop |
| REC | your turn, or again |
| OCT− and OCT+ | page before, next page |
| SEL | open a row; show the answer |
| PRESETS | chapter |
| ALGORITHM | lesson; in a list, up and down |
| SELECT | page |
| EDIT | falling notes: wait for me, or keep time |
| ARP | chords: notes together, or one by one |
| FX | mix: random pages from what you have done |
| SAVE | mark a page; press again to come back to it |
| GLO | what the words mean |
| ENV | settings |
| KNOB 1 to 4 | piano sound, practice, tempo, key names |

LFO is not used.

## Settings

**ENV** opens the settings. Choose a row with **ALGORITHM** and press **SEL** to change it.

<img src="app/docs/img/settings.png" alt="The settings: language, practice, what I know, key names, piano, tempo, falling notes" title="All settings in one list" width="240">

- **Language:** English, Spanish, Portuguese (Brazil) or Russian.
- **Practice:** *fun* skips the repeating pages and gives you a new pattern each time. *Full* has every page.
- **What I know:** chapters to skip.
- **Key names:** how the notes are written on the keys.
- **Piano:** how the piano sounds.
- **Tempo:** slower or faster.
- **Falling notes:** wait for me, or keep time.
- **Chords:** notes together, or one by one.

## Install it

You need an FM-1, a USB cable that carries data, and Chrome or Edge on a computer.

1. If your FM-1 has another firmware with work you want to keep, back it up first. It may be lost.
2. Connect the FM-1 to the computer.
3. Open the [installer](https://blog.form.dev/fm1/install/) and press **Install**. Do not unplug the FM-1 until it is done.

**[Install on your FM-1](https://blog.form.dev/fm1/install/)**

**To go back,** open the same page and use *Back to the stock firmware*. You can also install any other firmware over this one.

This is not an official M-VAVE firmware, and you install it at your own risk.

## Found a mistake?

This is a beta. Claude wrote the songs from memory and made the translations. Nobody has compared every song with sheet music, and native speakers have not read the translations yet. If you find a wrong note or a strange sentence, [please tell me](https://github.com/Zibx/learn-to-music-fm1/issues).

## Thanks

- Charles Vestal for [fm1-base](https://github.com/charlesvestal/fm1-base), and Leo Kuroshita (Hügelton Instruments) for [felucca-bsp](https://github.com/hugelton/felucca-bsp). Formo is built on both.
- M. Geisler for the piano engine from Erik37.
- Alexander Holm for the piano samples, Salamander Grand Piano V3 ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)), cut and compressed here.

## Build

    git clone --recurse-submodules https://github.com/Zibx/learn-to-music-fm1 && cd learn-to-music-fm1
    base/tools/setup_toolchain.sh      # the JieLi toolchain (Linux x86-64)
    app/build.sh --host                # the simulator, then the tests:
    app/tests/run.sh
    app/build.sh                       # app/build/formo.fwsc

It needs Node.js and Python 3 with Pillow. The course and the songs are `course/lessons.js`, the translations are
`course/lang.js`. `node course/check.js` checks both, and `course/index.html` shows the same course in a browser.

## Licence and credits

MPL-2.0 (`LICENSE`). The Formo name and logo are not covered by it: a changed version needs its own name.

- [fm1-base](https://github.com/charlesvestal/fm1-base) by Charles Vestal and felucca-bsp by Leo Kuroshita, Hügelton
  Instruments (MPL-2.0)
- The piano engine (`app/dsp/`) is from Erik37 by M. Geisler (MPL-2.0)
- The piano's sound is Salamander Grand Piano V3 by Alexander Holm,
  [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), cut and compressed for Erik37
- Fonts: Plus Jakarta Sans, Manrope, Noto Music, Noto Sans Math (SIL OFL 1.1, `LICENSES/`)
- The songs are traditional or out of copyright

M-VAVE and FM-1 are trademarks of their owner. This project is not affiliated with M-VAVE.
