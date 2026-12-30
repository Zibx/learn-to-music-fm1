/* SPDX-License-Identifier: MPL-2.0 */
/* The music course: lessons, ear questions, a glossary and songs with falling notes. The course is gen_course.h
 * (from ../course/lessons.js); the piano is Erik37's engine (dsp/). Same screens as ../course/index.html. */
#include "dsp/erk.h"
#include "erk_bank_data.h"
#include "course_fonts.h"

enum { K_READ, K_PLAY, K_FREE, K_TAP, K_EAR, K_FALL };
typedef struct {
    uint8_t kind, per, click, meter, bpm, npool;
    uint8_t any, drill, vary;             /* any: only the names matter, every octave counts; drill: Full only; vary: see make_page */
    const char *text, *sound, *fig, *extra;   /* extra: the keys to improvise on, or a falling page's chords, one every per beats */
    const char *const *pool;                  /* answer, its sound (or "staff:"), answer, ... */
} step_t;
typedef struct { const char *title; const step_t *steps; uint8_t n, key, sol; } lesson_t;   /* sol: do re mi on its keys */
typedef struct { const char *title; const lesson_t *lessons; uint8_t n; } chapter_t;
typedef struct { const char *w, *d; uint8_t c, l; } word_t;
typedef struct { const char *title, *notes, *chords; uint8_t bpm, meter, per; } song_t;
#include "gen_course.h"

#define BEAT 96                          /* ticks a beat */
#define KEY0 53                          /* the leftmost key, F3 */
#define KEYN 79

/* ------------------------------------------------------------------ notes --- */
#define EVMAX 160
#define EVN 5
typedef struct {
    uint16_t t, d;
    uint8_t n, note[EVN], flat;          /* flat: bit i, note i is spelled with a flat */
    uint8_t left, state;                 /* left: bit i, note i still to be played; state: N_* */
} ev_t;
enum { N_NONE, N_HIT, N_MISS };

static int s_len(const char *s) { int n = 0; while (s[n]) n++; return n; }
static int starts(const char *s, const char *p) { while (*p) if (*s++ != *p++) return 0; return 1; }

/* "C4+E4:1.5 r Bb4:.5" -> events; spaces apart, a beat when no length is given */
static int parse(const char *s, ev_t *e, int max)
{
    static const uint8_t PC[7] = {9, 11, 0, 2, 4, 5, 7};
    int n = 0;
    uint32_t t = 0;
    while (s && *s && n < max) {
        ev_t *v = &e[n];
        uint32_t milli = 1000;
        memset(v, 0, sizeof *v);
        while (*s == ' ')
            s++;
        if (!*s)
            break;
        while (*s && *s != ' ' && *s != ':') {
            if (*s >= 'A' && *s <= 'G' && v->n < EVN) {
                int p = PC[*s++ - 'A'];
                if (*s == '#') { p++; s++; }
                else if (*s == 'b') { p--; s++; v->flat |= (uint8_t)(1u << v->n); }
                v->note[v->n++] = (uint8_t)(p + 12 * (*s - '0' + 1));
            }
            s++;
        }
        if (*s == ':') {
            uint32_t w = 0, f = 0, sc = 1000;
            for (s++; *s >= '0' && *s <= '9'; s++)
                w = w * 10u + (uint32_t)(*s - '0');
            if (*s == '.')
                for (s++; *s >= '0' && *s <= '9'; s++)
                    f += (uint32_t)(*s - '0') * (sc /= 10u);
            milli = w * 1000u + f;
        }
        v->t = (uint16_t)t;
        v->d = (uint16_t)((milli * BEAT + 500u) / 1000u);
        v->left = (uint8_t)((1u << v->n) - 1u);
        t += v->d;
        n++;
    }
    return n;
}
static int is_black(int m) { return 0x54A >> (m % 12) & 1; }   /* C# D# F# G# A# */

/* ------------------------------------------------------------- the audio side --- */
/* The main loop fills pn and pl while pl.on is 0, then sets it; the audio interrupt owns pl.pos and what sounds. */
#define SUB 64u
#define PNMAX 480
typedef struct { uint16_t on, off; uint8_t note, vel; } pn_t;
static pn_t pn[PNMAX];
static struct {
    volatile uint8_t on, ended, loop, click;
    uint8_t meter;
    int32_t n, idx, end, beat;           /* end: ticks */
    volatile int32_t pos, inc, gate;     /* ticks, Q16; gate: the position waits here */
} pl;
#define ACT 32
static struct { uint8_t note; uint16_t off; } act[ACT];
static uint32_t nact;
static uint8_t ref[128];                 /* who holds each note: the player and the keys may share one */

enum { Q_ON, Q_OFF, Q_QUIET };
#define QN 64u
static volatile uint32_t q[QN], q_w, q_r;
static void q_put(uint32_t type, uint32_t note, uint32_t vel)
{
    if (q_w - q_r < QN) {
        q[q_w % QN] = type << 16 | note << 8 | vel;
        q_w = q_w + 1u;
    }
}
static void nt_on(int m, int v) { if (ref[m] < 255) ref[m]++; erk_note_on(m, v); }
static void nt_off(int m) { if (ref[m] && !--ref[m]) erk_note_off(m); }
static void act_off(void) { while (nact) nt_off(act[--nact].note); }

static void player(void)
{
    int32_t p, b;
    uint32_t i;
    if (!pl.on)
        return;
    p = pl.pos + pl.inc;
    if (p > pl.gate)
        p = pl.gate > pl.pos ? pl.gate : pl.pos;
    pl.pos = p;
    b = p >= 0 ? (p >> 16) / BEAT : -((-(p >> 16) + BEAT - 1) / BEAT);
    if (b != pl.beat) {
        pl.beat = b;
        if (b * BEAT < pl.end && (pl.click || b < 0))
            erk_click((b + 64 * pl.meter) % pl.meter == 0);
    }
    for (i = 0; i < nact;)
        if (p >= (int32_t)act[i].off << 16) {
            nt_off(act[i].note);
            act[i] = act[--nact];
        } else {
            i++;
        }
    while (pl.idx < pl.n && p >= 0 && p >= (int32_t)pn[pl.idx].on << 16) {
        const pn_t *e = &pn[pl.idx++];
        if (nact < ACT) {
            act[nact].note = e->note;
            act[nact++].off = e->off;
            nt_on(e->note, e->vel);
        }
    }
    if (p >= pl.end << 16) {
        act_off();
        if (pl.loop) {
            pl.pos = 0;
            pl.idx = 0;
            pl.beat = -1000;
        } else {
            pl.on = 0;
            pl.ended = 1;
        }
    }
}

/* the piano twice as loud (its own level leaves room for 20 hard notes), held under full scale when many sound at once */
#define LOUD 2.0f
#define FULL 7900000.0f                  /* of 2^23 */
static void louder(int32_t *lr)
{
    static float g = LOUD;
    int32_t pk = 1, i;
    float to, st_;
    for (i = 0; i < 2 * (int32_t)SUB; i++) {
        int32_t a = lr[i] < 0 ? -lr[i] : lr[i];
        if (a > pk)
            pk = a;
    }
    to = FULL / (float)pk;
    if (to > LOUD)
        to = LOUD;
    if (to > g)
        to = g + (to - g) * 0.01f;       /* back up over about 0.15 s */
    st_ = (to - g) / (float)SUB;
    for (i = 0; i < (int32_t)SUB; i++) {
        g += st_;
        lr[2 * i] = clamp((int32_t)((float)lr[2 * i] * g), -8388607, 8388607);
        lr[2 * i + 1] = clamp((int32_t)((float)lr[2 * i + 1] * g), -8388607, 8388607);
    }
    g = to;
}

void app_render(int32_t *lr, uint32_t n, uint32_t master_q12)
{
    uint32_t s;
    for (s = 0; s < n; s += SUB) {
        while (q_r != q_w) {
            uint32_t e = q[q_r % QN];
            q_r = q_r + 1u;
            if (e >> 16 == Q_ON)
                nt_on((int)(e >> 8 & 127u), (int)(e & 127u));
            else if (e >> 16 == Q_OFF)
                nt_off((int)(e >> 8 & 127u));
            else
                act_off();
        }
        player();
        erk_render_gain(lr + 2u * s, (int)SUB, (int32_t)master_q12);
        louder(lr + 2u * s);
    }
}
void app_panic(void) { pl.on = 0; nact = 0; memset(ref, 0, sizeof ref); erk_panic(); }
void app_overload(void) { erk_shed(); }

/* --------------------------------------------------------------- settings --- */
#define SET_MAGIC 0x3143534Du            /* "MSC1" */
static struct {
    uint32_t magic;
    uint8_t c, l, names, tone, rate;     /* the lesson left at; rate: tempo, tenths */
    uint8_t flags;                       /* F_* */
    uint16_t known;                      /* bit: a chapter the player knows: turning pages goes past it */
    uint8_t done[16];                    /* bit: a lesson read to its last page */
} set;
_Static_assert(NLESSONS <= 128 && NCHAPTERS <= 16, "set.done, set.known");
enum { F_FULL = 1, F_TIME = 2, F_ARP = 4, F_LANG = 4 };   /* every page and ten rounds; falling notes keep time; chords one by one; bits 4, 5: the language */
#define LANG (set.flags >> F_LANG & 3)
static uint32_t dirty_at;
static void changed(void) { dirty_at = plat_ms() | 1u; }
/* an English text in the language set. txt() and the like call it, so only texts put together from parts need it by hand;
   never on a text already translated (the Spanish "si" is not the English one) */
static const char *T(const char *s)
{
    int lo = 0, hi = NTR - 1;
    while (LANG && lo <= hi) {
        int mid = (lo + hi) / 2, i = 0, d;
        const char *e = TR[mid][0];
        while (s[i] && s[i] == e[i])
            i++;
        if (!(d = (uint8_t)s[i] - (uint8_t)e[i]))
            return TR[mid][LANG];
        if (d < 0) hi = mid - 1; else lo = mid + 1;
    }
    return s;
}
static const word_t *gloss(int i) { return &WORDS[ORDER[LANG][i]]; }   /* the glossary's row i */

/* ------------------------------------------------------------------ state --- */
enum { V_LESSON, V_COURSE, V_SONGS, V_GLOSS, V_SONG, V_SET, V_KNOW };
enum { SET_LANG, SET_FUN, SET_KNOW, SET_NAMES, SET_TONE, SET_TEMPO, SET_FALL, SET_ARP, NSET };   /* the settings' rows */
enum { MSG_NONE, MSG_WRONG, MSG_DONE };
static struct {
    uint8_t view, c, l, s, song, msg, marked, mc, ml, ms;
    uint8_t mix, xc, xl, xs, letters;    /* mixed pages, and the page they were started from; letters: KNOB4 turned here */
    int32_t cur, cur_c;                  /* the row picked in a list; the chapter the course list shows */
    uint8_t pick, asked, said;           /* a question: the sound picked, how many so far, the answer shown */
    uint8_t pass, lit;                   /* a page to play: times played again; its light is on */
    uint32_t at;                         /* and since when this key is waited for */
    int32_t shift;
    int32_t pos;                         /* a page to play: the event waited for */
    uint32_t keys, btn;                  /* held at the last look */
    uint8_t redraw, fig;                 /* the whole screen, or its moving part */
    char toast[48];
    uint32_t toast_until;
} S;
static ev_t cur_ev[EVMAX];               /* the page's own notes, without rests */
static int cur_n;
/* what runs: listening (auto), a rhythm page or a song */
static struct {
    uint8_t on, automatic, any, wait, over;
    int32_t n, bpm, meter, hits, misses, stray, streak, best;
    ev_t ev[EVMAX];
} R;

static const chapter_t *chap(void) { return &COURSE[S.c]; }
static const lesson_t *les(void) { return &COURSE[S.c].lessons[S.l]; }
static step_t page_;                     /* the page shown: the course's, or what make_page made of it */
static const step_t *stp(void) { return &page_; }
static int hidden(int c, int l, int s) { return !(set.flags & F_FULL) && COURSE[c].lessons[l].steps[s].drill; }
static int known(int c) { return set.known >> c & 1; }
static int is_fig(const char *v) { return starts(v, "staff:"); }
static int lesson_id(int c, int l) { int i, n = l; for (i = 0; i < c; i++) n += COURSE[i].n; return n; }

static int in_fall(void) { return S.view == V_LESSON && stp()->kind == K_FALL; }
static song_t tune(void)                 /* what falls: the song, or the page */
{
    const step_t *p = stp();
    if (S.view == V_SONG)
        return SONGS[S.song];
    return (song_t){les()->title, p->sound, p->extra ? p->extra : "", p->bpm, p->meter, p->per};
}
static const char *asked(void)           /* the notes of the question: a staff's too, without its signature */
{
    const char *v = stp()->pool[2 * S.pick + 1];
    if (is_fig(v))
        v += v[6] >= '1' && v[6] <= '7' ? 9 : 6;
    return v;
}
#define LATE 1500u                       /* played again, a key lights only after this long, ms */
static int lit_now(void) { return !S.pass || !S.at || plat_ms() - S.at >= LATE; }

static uint32_t rnd(uint32_t n)
{
    static uint32_t x = 2463534242u;
    x ^= plat_ms() << 7;
    x ^= x << 13; x ^= x >> 17; x ^= x << 5;
    return (x >> 8) % n;
}

/* ---------------------------------------------------------------- running --- */
static void run_stop(void)
{
    pl.on = 0;
    R.on = R.over = 0;
    q_put(Q_QUIET, 0, 0);
    S.redraw = 1;
}
static void pn_add(int32_t *n, int32_t on, int32_t off, int note, int vel)
{
    int32_t i = *n;
    if (i >= PNMAX || note < 21 || note > 108)
        return;
    for (; i > 0 && pn[i - 1].on > on; i--)  /* kept in order of their starts */
        pn[i] = pn[i - 1];
    pn[i].on = (uint16_t)on;
    pn[i].off = (uint16_t)(off > on ? off : on + 1);
    pn[i].note = (uint8_t)note;
    pn[i].vel = (uint8_t)vel;
    ++*n;
}
static int32_t run_inc(void) { return R.bpm * set.rate * 1522 / 100; }   /* ticks Q16 a SUB frames: bpm x 152.2 x rate */

/* chords: "C Am - G", one every per beats, a low triad each */
static void add_chords(const char *s, int per, int32_t *n)
{
    static const uint8_t PC[7] = {9, 11, 0, 2, 4, 5, 7};
    int32_t t = 0;
    for (; *s; t += per * BEAT) {
        if (*s != '-') {
            int r = PC[*s - 'A'], third = 4;
            if (s[1] == '#')
                r++;
            r += 48;
            if (r > 53)
                r -= 12;
            if (s[1] == 'm' || (s[1] == '#' && s[2] == 'm'))
                third = 3;
            pn_add(n, t, t + per * BEAT * 19 / 20, r, 46);
            pn_add(n, t, t + per * BEAT * 19 / 20, r + third, 40);
            pn_add(n, t, t + per * BEAT * 19 / 20, r + 7, 40);
        }
        while (*s && *s != ' ')
            s++;
        while (*s == ' ')
            s++;
    }
}

/* automatic: the FM-1 plays; else the player does, from a bar's count in */
static void run_start(const char *sound, int bpm, int meter, int automatic, int any, int click, int loop, int shift,
                      const song_t *song)
{
    int32_t i, k, n = 0, end;
    run_stop();
    R.n = parse(sound, R.ev, EVMAX);
    R.automatic = (uint8_t)automatic;
    R.any = (uint8_t)any;
    R.wait = (uint8_t)(song && !automatic && !(set.flags & F_TIME));
    R.over = 0;
    R.bpm = bpm;
    R.meter = meter;
    R.hits = R.misses = R.stray = R.streak = R.best = 0;
    for (i = 0; i < R.n; i++)
        for (k = 0; k < R.ev[i].n; k++) {
            ev_t *e = &R.ev[i];
            e->note[k] = (uint8_t)(e->note[k] + shift);
            if (automatic)
                pn_add(&n, e->t + (set.flags & F_ARP ? k * BEAT / 5 : 0), e->t + e->d * 19 / 20, e->note[k], 84);
        }
    if (song)
        add_chords(song->chords, song->per, &n);
    end = R.ev[R.n - 1].t + R.ev[R.n - 1].d;
    pl.n = n;
    pl.idx = 0;
    pl.end = end + (automatic ? 0 : BEAT / 2);
    pl.beat = -1000;
    pl.loop = (uint8_t)loop;
    pl.click = (uint8_t)(click && !R.wait);
    pl.meter = (uint8_t)meter;
    pl.pos = automatic ? 0 : -(meter * BEAT << 16);
    pl.inc = run_inc();
    pl.gate = 0x7FFFFFFF;
    pl.ended = 0;
    R.on = 1;
    __asm__ volatile("" ::: "memory");   /* everything above is written before the interrupt may look */
    pl.on = 1;
}

/* 0.15 s in ticks at this tempo */
static int32_t window(void) { return R.bpm * set.rate * BEAT / 4000; }
static ev_t *next_ev(void)
{
    int32_t i;
    for (i = 0; i < R.n; i++)
        if (R.ev[i].n && R.ev[i].state == N_NONE)
            return &R.ev[i];
    return 0;
}
static int bits(uint32_t v) { int n = 0; for (; v; v &= v - 1u) n++; return n; }

static void run_tick(void)
{
    int32_t i, p = pl.pos >> 16;
    ev_t *e;
    if (!R.on || R.over)
        return;
    if (!R.automatic) {
        for (i = 0; i < R.n && !R.wait; i++) {
            e = &R.ev[i];
            if (e->n && e->state == N_NONE && p > e->t + window()) {
                e->state = N_MISS;
                R.misses += R.any ? e->n : bits(e->left);
                R.streak = 0;
            }
        }
        if (R.wait)
            pl.gate = (e = next_ev()) ? (int32_t)e->t << 16 : 0x7FFFFFFF;
    }
    if (pl.ended) {
        if (R.automatic) {
            run_stop();
        } else {
            R.over = 1;
            S.redraw = 1;
        }
    }
    S.fig = 1;
}
static int run_score(void) { int t = R.hits + R.misses + R.stray; return t ? (100 * R.hits + t / 2) / t : 0; }

static void run_key(int m)               /* a key while a rhythm or a song waits for it */
{
    int32_t i, k, p = pl.pos >> 16, win = window(), best = 0x7FFFFFFF;
    ev_t *hit = 0, *nx = next_ev();
    if (p < -win)
        return;
    for (i = 0; i < R.n; i++) {
        ev_t *e = &R.ev[i];
        int32_t far = e->t > p ? e->t - p : p - e->t;
        int has = R.any;
        for (k = 0; k < e->n; k++)
            has |= (e->left >> k & 1) && e->note[k] == m;
        if (!e->n || e->state != N_NONE || !has || (R.wait ? e != nx || far >= 2 * win : far > win) || far >= best)
            continue;
        best = far;
        hit = e;
    }
    if (!hit) {
        R.stray++;
        R.streak = 0;
        return;
    }
    R.hits += R.any ? hit->n : 1;
    for (k = 0; k < hit->n; k++)
        if (R.any || hit->note[k] == m)
            hit->left &= (uint8_t)~(1u << k);
    if (!hit->left) {
        hit->state = N_HIT;
        if (++R.streak > R.best)
            R.best = R.streak;
    }
    run_tick();                          /* the gate moves on at once */
}

/* ------------------------------------------------------------------ pages --- */
static void ask(void)
{
    uint8_t last = S.pick, n = stp()->npool;
    S.pick = (uint8_t)rnd(n);
    if (S.asked && S.pick == last && rnd(2))
        S.pick = (uint8_t)((last + 1u) % n);
    S.shift = is_fig(stp()->pool[1]) ? 0 : (int32_t)rnd(8) - 2;
    S.said = 0;
    S.asked++;
}
/* a page that varies: in Full its tune up to ten times; in Fun new notes each time, from the lesson's own (page_.fig):
 * names to find, or four bars twice: an idea, one note of it changed, the whole idea a step away, a new ending.
 * The same as newPattern and newNames in ../course/lessons.js */
static char made[2400];
static int n_made;                       /* different keys in the pattern made last */
static uint32_t ev_keys(const ev_t *e, uint32_t *flats);
static char *cat(char *b, const char *s);
static void set_turn(int d, int press);
static const char *still_of;             /* the falling tune parsed last (draw_song) */
static int fold(int i, int n) { while (i < 0 || i >= n) i = i < 0 ? -i : 2 * n - 2 - i; return i; }
static char *word(char *o, const char *s) { while (*s && *s != ' ') *o++ = *s++; *o = 0; return o; }
static void make_page(void)
{
    static const int8_t STEP[4] = {-2, -1, 1, 2};
    static ev_t t[EVMAX];
    const char *f[32], *s, *len[8];
    int n = 0, i, k, b, m = 0, tries = 0, slow, last = -1, at[8];
    char *o;
    still_of = 0;
    if (!page_.vary)
        return;
    if (set.flags & F_FULL) {
        page_.fig = page_.extra = 0;
        if (page_.any)
            return;
        n = parse(page_.sound, t, EVMAX);
        k = clamp(150 / (n + 1), 1, 10);
        for (o = made, i = 0; i < k && (int)(o - made) + 2 * s_len(page_.sound) + 8 < (int)sizeof made; i++)
            o = cat(o == made ? o : cat(o, " r "), page_.sound);
        page_.sound = made;
        return;
    }
    for (s = page_.fig; *s && n < 32; ) {
        f[n++] = s;
        while (*s && *s != ' ') s++;
        while (*s == ' ') s++;
    }
    page_.sound = made;
    page_.text = page_.any ? FUN_FIND : FUN_FALL;
    if (page_.any) {
        for (o = made, i = 0; i < 10; i++) {
            do k = (int)rnd((uint32_t)n); while (k == last);
            last = k;
            o = cat(word(o, f[k]), " ");
        }
        return;
    }
    for (slow = 0, s = f[0]; *s && *s != ' '; s++)
        slow |= *s == '+';
    do {
        uint32_t seen = 0, fl = 0;
        for (o = made, b = 0; b < 8; b++) {
            if (b % 4 == 0) {
                s = slow ? SLOW[rnd(NSLOW)] : BARS[rnd(NBARS)];
                for (m = 0; *s; m++) {
                    len[m] = s;
                    at[m] = m ? fold(at[m - 1] + STEP[rnd(4)], n) : (int)rnd((uint32_t)n);
                    while (*s && *s != ' ') s++;
                    while (*s == ' ') s++;
                }
            } else if (b % 4 == 1) {
                k = (int)rnd((uint32_t)m);
                at[k] = fold(at[k] + (rnd(2) ? 1 : -1), n);
            } else if (b % 4 == 2) {
                for (k = rnd(2) ? 1 : -1, i = 0; i < m; i++)
                    at[i] = fold(at[i] + k, n);
            } else {
                at[m - 1] = fold(at[m - 1] + (rnd(2) ? 2 : -2), n);
            }
            for (i = 0; i < m; i++)
                o = cat(word(cat(word(o, f[at[i]]), ":"), len[i]), " ");
        }
        n_made = parse(made, t, EVMAX);
        for (i = 0; i < n_made; i++)
            seen |= ev_keys(&t[i], &fl);
        n_made = bits(seen);
    } while (n_made < 6 && ++tries < 50);
}
static void open_page(int c, int l, int s)
{
    int32_t i, k;
    run_stop();
    if (S.c != c || S.l != l)
        S.letters = 0;
    S.view = V_LESSON;
    S.c = (uint8_t)c;
    S.l = (uint8_t)l;
    S.s = (uint8_t)s;
    S.pos = 0;
    S.msg = MSG_NONE;
    S.asked = S.said = S.pass = 0;
    page_ = les()->steps[s];
    make_page();
    if (page_.vary && page_.any && !(set.flags & F_FULL)) {   /* names to find: the light waits */
        S.pass = 1;
        S.at = plat_ms();
    }
    cur_n = parse(stp()->sound, cur_ev, EVMAX);
    for (i = k = 0; i < cur_n; i++)
        if (cur_ev[i].n)
            cur_ev[k++] = cur_ev[i];
    cur_n = k;
    for (i = 0; stp()->any && i < cur_n; i++) {   /* the same name in every octave the keys have */
        ev_t *e = &cur_ev[i];
        int m = e->note[0];
        while (m - 12 >= KEY0)
            m -= 12;
        for (e->n = 0; m <= KEYN; m += 12)
            e->note[e->n++] = (uint8_t)m;
        e->left = (uint8_t)((1u << e->n) - 1u);
        e->flat = e->flat ? e->left : 0;
    }
    if (stp()->kind == K_EAR)
        ask();
}
static int next_seen(int c, int l, int s, int d)   /* the page itself, or the next one that way that is shown; -1: none */
{
    while (s >= 0 && s < COURSE[c].lessons[l].n && hidden(c, l, s))
        s += d;
    return s < 0 || s >= COURSE[c].lessons[l].n ? -1 : s;
}
static void go(int c, int l, int s)
{
    int t = next_seen(c, l, s, 1);
    s = t < 0 ? next_seen(c, l, s, -1) : t;
    S.mix = 0;
    open_page(c, l, s);
    set.c = S.c;
    set.l = S.l;
    if (next_seen(c, l, s + 1, 1) < 0) {
        int id = lesson_id(c, l);
        set.done[id >> 3] |= (uint8_t)(1u << (id & 7));
    }
    changed();
}
static void mix_next(void)               /* a page to do something on, from the lessons up to the one we are at and the known chapters */
{
    int tries, c = S.xc, l = S.xl, s = S.xs, id, k;
    for (tries = 0; tries < 4000; tries++) {
        id = (int)rnd(NLESSONS);
        for (c = 0; id >= COURSE[c].n; c++)
            id -= COURSE[c].n;
        l = id;
        s = (int)rnd(COURSE[c].lessons[l].n);
        if (!known(c) && (c > S.xc || (c == S.xc && l > S.xl)))
            continue;
        k = COURSE[c].lessons[l].steps[s].kind;
        if (k != K_READ && !(k == K_TAP && known(c)) && !hidden(c, l, s) && (c != S.c || l != S.l || s != S.s))
            break;
        c = S.xc;
        l = S.xl;
        s = S.xs;
    }
    open_page(c, l, s);
}
static void mix_end(void)
{
    if (S.mix) {
        S.mix = 0;
        S.c = S.xc;
        S.l = S.xl;
        S.s = S.xs;
        page_ = les()->steps[S.s];
    }
}
static void to_view(int v)
{
    int32_t i;
    run_stop();
    mix_end();
    S.view = (uint8_t)v;
    S.cur_c = S.c;
    S.cur = v == V_COURSE ? S.l : v == V_SONGS ? S.song : 0;
    if (v == V_GLOSS)
        for (i = 0; i < NWORDS; i++)
            if (gloss(i)->c == S.c && gloss(i)->l == S.l) {
                S.cur = i;
                break;
            }
}
static void turn(int d)                  /* a page on or back, through lessons and chapters */
{
    int c = S.c, l = S.l, s = S.s + d;
    if (S.mix) {
        if (d > 0)
            mix_next();
        else
            go(S.xc, S.xl, S.xs);
        return;
    }
    s = next_seen(c, l, s, d);
    while (s < 0) {
        l += d;
        if (l < 0 || l >= COURSE[c].n) {
            do c += d; while (c >= 0 && c < NCHAPTERS && known(c));
            if (c < 0)
                return;
            if (c >= NCHAPTERS) {
                to_view(V_COURSE);
                return;
            }
            l = d > 0 ? 0 : COURSE[c].n - 1;
        }
        s = next_seen(c, l, d > 0 ? 0 : COURSE[c].lessons[l].n - 1, d);
    }
    go(c, l, s);
}
static void step_lesson(int d, int *c, int *l)   /* a lesson on or back, through chapters */
{
    *l += d;
    if (*l >= COURSE[*c].n) {
        if (*c + 1 < NCHAPTERS) { ++*c; *l = 0; } else *l = COURSE[*c].n - 1;
    } else if (*l < 0) {
        if (*c > 0) { --*c; *l = COURSE[*c].n - 1; } else *l = 0;
    }
}
static int rows(void) { return S.view == V_COURSE ? COURSE[S.cur_c].n : S.view == V_SONGS ? NSONGS : S.view == V_SET ? NSET : S.view == V_KNOW ? NCHAPTERS : NWORDS; }

static void toast(const char *a, const char *b)
{
    int i = 0;
    S.redraw = 1;
    if (S.view == V_SET)                 /* the row says it */
        return;
    a = T(a);
    b = T(b);
    for (; *a && i < 46; a++)
        S.toast[i++] = *a;
    if (*b && i < 46)
        S.toast[i++] = ' ';
    for (; *b && i < 47; b++)
        S.toast[i++] = *b;
    S.toast[i] = 0;
    S.toast_until = plat_ms() + 1200u;
    S.redraw = 1;
}
void app_say(const char *a, const char *b) { toast(a, b); }

static char *num(char *b, int v)
{
    char t[8];
    int n = 0;
    if (v < 0) { *b++ = '-'; v = -v; }
    do t[n++] = (char)('0' + v % 10); while ((v /= 10) && n < 7);
    while (n) *b++ = t[--n];
    *b = 0;
    return b;
}
static char *cat(char *b, const char *s) { while (*s) *b++ = *s++; *b = 0; return b; }

/* what a button does now: its word, 0 when nothing (its light is off); press: do it */
static const char *button(int b, int press)
{
    const step_t *p = stp();
    int v = S.view;
    song_t g = tune();
    switch (b) {
    case B_HOME: if (press) to_view(V_COURSE); return "Course";
    case B_SEQ:  if (press) to_view(V_SONGS); return "Songs";
    case B_FX:                           /* pages mixed from what was learnt so far */
        if (press) {
            if (!S.mix) { S.mix = 1; S.xc = S.c; S.xl = S.l; S.xs = S.s; }
            mix_next();
            toast("Mix", "");
        }
        return "Mix";
    case B_ENV:  if (press) to_view(V_SET); return "Settings";
    case B_GLO:  if (press) to_view(V_GLOSS); return "Glossary";
    case B_SAVE:
        if (S.marked) {
            if (press) { S.marked = 0; go(S.mc, S.ml, S.ms); }
            return "Go to mark";
        }
        if (v != V_LESSON || S.mix)
            return 0;
        if (press) { S.marked = 1; S.mc = S.c; S.ml = S.l; S.ms = S.s; toast("Page marked", ""); }
        return "Mark page";
    default: break;
    }
    if (v == V_SONG || in_fall()) {
        switch (b) {
        case B_PLAY: if (press) { if (R.on) run_stop(); else run_start(g.notes, g.bpm, g.meter, 1, 0, 0, 0, 0, &g); } return "Listen";
        case B_REC:
            if (press) {
                if (R.over && v == V_LESSON && p->vary) {   /* another round */
                    page_ = les()->steps[S.s];
                    make_page();
                }
                g = tune();
                run_start(g.notes, g.bpm, g.meter, 0, 0, 1, 0, 0, &g);
            }
            return "Play";
        case B_EDIT: if (press) { set.flags ^= F_TIME; changed(); run_stop(); } return "Mode";
        case B_OCTDN: if (v == V_LESSON) break; if (press) to_view(V_SONGS); return "Back";
        default: if (v == V_SONG) return 0;
        }
    }
    if (v == V_LESSON) {
        switch (b) {
        case B_OCTUP: if (press) turn(1); return "Next";
        case B_OCTDN: if (!(S.c | S.l | S.s | S.mix)) return 0; if (press) turn(-1); return "Back";
        case B_ARP:
            if (!p->sound && !p->npool) return 0;
            if (press) { set.flags ^= F_ARP; changed(); toast("Chords", set.flags & F_ARP ? "one by one" : "together"); }
            return "Chords";
        case B_PLAY: {
            const char *q_ = p->kind == K_EAR ? asked() : p->sound;
            if (!q_) return 0;
            if (press) {
                if (R.on && R.automatic) run_stop();
                else run_start(q_, p->bpm, p->meter, 1, 0, p->click, p->kind == K_FREE, p->kind == K_EAR ? S.shift : 0, 0);
            }
            return "Listen";
        }
        case B_REC:
            if (p->kind == K_PLAY) {
                if (press && p->vary && !(set.flags & F_FULL))
                    open_page(S.c, S.l, S.s);   /* new names */
                else if (press) {
                    run_stop();
                    S.pos = 0;
                    S.msg = MSG_NONE;
                    S.pass = 1;
                    S.at = plat_ms();
                    if (cur_n) cur_ev[0].left = (uint8_t)((1u << cur_ev[0].n) - 1u);
                    toast("Lights come if you wait", "");
                }
                return "Again";
            }
            if (p->kind == K_TAP) { if (press) run_start(p->sound, p->bpm, p->meter, 0, 1, 1, 0, 0, 0); return "Your turn"; }
            return 0;
        case B_SEL:
            if (p->kind != K_EAR) return 0;
            if (press) {
                if (S.said) { run_stop(); ask(); if (is_fig(p->pool[1])) return "Show"; }
                else S.said = 1;
                run_start(asked(), p->bpm, p->meter, 1, 0, p->click, 0, S.shift, 0);
            }
            return S.said ? "Try again" : "Show";
        default: return 0;
        }
    }
    if (b == B_OCTDN) {
        if (press) {
            if (v == V_KNOW) { to_view(V_SET); S.cur = SET_KNOW; }
            else go(S.c, S.l, S.s);
        }
        return "Back";
    }
    if ((v == V_SET || v == V_KNOW) && (b == B_SEL || b == B_OCTUP)) {
        if (press) set_turn(1, 1);
        return "Change";
    }
    if (b == B_SEL || b == B_OCTUP) {
        if (press) {
            if (v == V_COURSE) go(S.cur_c, S.cur, 0);
            else if (v == V_GLOSS) go(gloss(S.cur)->c, gloss(S.cur)->l, 0);
            else { S.song = (uint8_t)S.cur; run_stop(); S.view = V_SONG; }
        }
        return "Open";
    }
    return 0;
}

static const char *const NAMES[4] = {"C D E", "do re mi", "1 2 3", "off"};
static const char *const TONES[4] = {"concert", "studio", "vintage", "jazz"};
static const uint8_t ROOM[4][3] = {{2, 45, 24}, {1, 35, 18}, {1, 55, 26}, {1, 25, 14}};   /* room, size %, amount % */
static void tone_set(void)
{
    erk_set_tone(set.tone, 16384, 16384);
    erk_set_room(ROOM[set.tone][0], ROOM[set.tone][1] * 327, ROOM[set.tone][2] * 200);
}
static int names(void) { return S.view == V_LESSON && les()->sol && !S.letters ? 1 : set.names; }
static int wrap(int v, int n) { return (v % n + n) % n; }

static void dial(int k, int d)
{
    char t[12];
    int c, l, list = S.view != V_LESSON && S.view != V_SONG;
    S.redraw = 1;
    switch (k) {
    case EN_PRESET:                      /* the chapter, in a lesson and in the list */
        if (S.view == V_COURSE) { S.cur_c = wrap(S.cur_c + d, NCHAPTERS); S.cur = S.cur_c == S.c ? S.l : 0; }
        else if (S.view == V_LESSON) go(wrap(S.c + d, NCHAPTERS), 0, 0);
        else if (S.view == V_SONGS || S.view == V_GLOSS) S.cur = clamp(S.cur + d * 7, 0, rows() - 1);   /* a screen of songs */
        else set_turn(d, 0);
        break;
    case EN_SELECT:
        if (S.view == V_LESSON) {
            turn(d > 0 ? 1 : -1);
            break;
        }
        /* fall through */
    case EN_ALGO:                        /* the lesson, in a lesson and in the list */
        if (S.view == V_COURSE) { c = S.cur_c; l = S.cur; step_lesson(d > 0 ? 1 : -1, &c, &l); S.cur_c = c; S.cur = l; }
        else if (list) S.cur = clamp(S.cur + d, 0, rows() - 1);
        else if (S.view == V_LESSON) { c = S.c; l = S.l; step_lesson(d > 0 ? 1 : -1, &c, &l); if (c != S.c || l != S.l) go(c, l, 0); }
        else if (k == EN_ALGO) { run_stop(); S.song = (uint8_t)wrap(S.song + d, NSONGS); }
        break;
    case EN_K1:
        set.tone = (uint8_t)wrap(set.tone + d, 4);
        tone_set();
        toast("Piano", TONES[set.tone]);
        changed();
        break;
    case EN_K2:
        set.flags = (uint8_t)(d > 0 ? set.flags | F_FULL : set.flags & ~F_FULL);
        if (S.view == V_LESSON) { c = S.mix; go(S.c, S.l, S.s); S.mix = (uint8_t)c; }
        toast("Practice", set.flags & F_FULL ? "full" : "fun");
        changed();
        break;
    case EN_K3:
        set.rate = (uint8_t)clamp(set.rate + d, 4, 15);
        pl.inc = run_inc();
        cat(num(t, set.rate * 10), " %");
        toast("Tempo", t);
        changed();
        break;
    case EN_K4:
        set.names = (uint8_t)wrap(names() + d, 4);
        S.letters = 1;
        toast("Key names", NAMES[set.names]);
        changed();
        break;
    default: break;
    }
}

/* the settings, a row each: PRESETS turns a value either way, SEL steps it on round */
static void set_turn(int d, int press)
{
    if (S.view == V_KNOW) {
        uint16_t b = (uint16_t)(1u << S.cur);
        set.known = (uint16_t)(press ? set.known ^ b : d > 0 ? set.known | b : set.known & ~b);
        changed();
        S.redraw = 1;
    } else if (S.view == V_SET) {
        switch (S.cur) {
        case SET_LANG: set.flags = (uint8_t)((set.flags & ~(3 << F_LANG)) | wrap(LANG + d, NLANGS) << F_LANG); changed(); break;
        case SET_FUN: dial(EN_K2, press && set.flags & F_FULL ? -1 : d); break;
        case SET_KNOW: if (press) to_view(V_KNOW); break;
        case SET_NAMES: dial(EN_K4, d); break;
        case SET_TONE: dial(EN_K1, d); break;
        case SET_TEMPO: dial(EN_K3, press && set.rate == 15 ? -11 : d); break;
        case SET_FALL: set.flags ^= F_TIME; changed(); break;
        case SET_ARP: set.flags ^= F_ARP; changed(); break;
        default: break;
        }
        S.redraw = 1;
    }
}
static const char *set_row(int i, char *t)   /* -> its name; t: its value */
{
    static const char *const N[NSET] = {"Language", "Practice", "What I know", "Key names", "Piano", "Tempo", "Falling notes", "Chords"};
    if (i == SET_LANG) cat(t, LANGS[LANG]);
    else if (i == SET_FUN) cat(t, set.flags & F_FULL ? "full" : "fun");
    else if (i == SET_KNOW) num(cat(num(t, bits(set.known)), T(" of ")), NCHAPTERS);
    else if (i == SET_NAMES) cat(t, NAMES[set.names]);
    else if (i == SET_TONE) cat(t, TONES[set.tone]);
    else if (i == SET_TEMPO) cat(num(t, set.rate * 10), " %");
    else if (i == SET_FALL) cat(t, set.flags & F_TIME ? "keep time" : "wait for me");
    else cat(t, set.flags & F_ARP ? "one by one" : "together");
    return N[i];
}

/* ------------------------------------------------------------------ input --- */
static void lights(void);
#define KEY_VEL 100u                     /* every press alike: the keys' force sensing misses light presses, or plays them near silent */
static void key_down(int k)
{
    const step_t *p = stp();
    int m = KEY0 + k, i, has = 0;
    q_put(Q_ON, (uint32_t)m, KEY_VEL);
    S.fig = 1;
    if (R.on && !R.automatic && !R.over) {
        run_key(m);
        return;
    }
    if (S.view != V_LESSON || p->kind != K_PLAY || R.on || S.pos >= cur_n)
        return;
    for (i = 0; i < cur_ev[S.pos].n; i++)
        if (cur_ev[S.pos].note[i] == m) {
            cur_ev[S.pos].left &= (uint8_t)~(1u << i);   /* a chord may be built one key at a time */
            has = 1;
        }
    if (has) {
        S.msg = MSG_NONE;
        if (p->any || !cur_ev[S.pos].left) {
            cur_ev[S.pos].left = (uint8_t)((1u << cur_ev[S.pos].n) - 1u);
            S.at = plat_ms();
            if (++S.pos == cur_n)
                S.msg = MSG_DONE;
        }
    } else {
        cur_ev[S.pos].left = (uint8_t)((1u << cur_ev[S.pos].n) - 1u);
        S.msg = MSG_WRONG;
        S.at = 0;                        /* lost: the light at once */
    }
    S.redraw = 1;
}

static void keys_input(void)              /* also between the strips of a drawing, so that no short press is missed */
{
    uint32_t keys = plat_keys(), was = S.keys, k;
    S.keys = keys;
    for (k = 0; k < NKEYS; k++) {
        if (keys & ~was & 1u << k)
            key_down((int)k);
        if (was & ~keys & 1u << k)
            q_put(Q_OFF, KEY0 + k, 0);
    }
}

static void input(void)
{
    uint32_t btn = plat_buttons(), k, e;
    int32_t d;
    keys_input();
    for (e = btn & ~S.btn, k = 0; k < NB; k++)
        if ((e >> k & 1u) && button((int)k, 1))
            S.redraw = 1;
    S.btn = btn;
    for (k = 0; k < NE; k++)
        if ((d = plat_enc((int)k)))
            dial((int)k, (int)d);
    run_tick();
    lights();
}
void app_input_only(void) { input(); }

/* the notes the device shows now, as key bits; flats: those spelled with a flat */
static uint32_t ev_keys(const ev_t *e, uint32_t *flats)
{
    uint32_t b = 0;
    int i;
    for (i = 0; i < e->n; i++)
        if (e->note[i] >= KEY0 && e->note[i] <= KEYN) {
            b |= 1u << (e->note[i] - KEY0);
            if (e->flat >> i & 1)
                *flats |= 1u << (e->note[i] - KEY0);
        }
    return b;
}
static uint32_t run_lit(uint32_t *flats)
{
    int32_t i, p = pl.pos >> 16;
    uint32_t b = 0;
    ev_t *nx = R.wait ? next_ev() : 0;
    for (i = 0; i < R.n; i++) {
        const ev_t *e = &R.ev[i];
        if (!e->n)
            continue;
        if (R.automatic ? p >= e->t && p < e->t + e->d * 9 / 10
                        : !R.any && e->state == N_NONE && (R.wait ? e == nx && p > e->t - BEAT / 2
                                                                   : p > e->t - BEAT / 2 && p < e->t + BEAT / 2))
            b |= ev_keys(e, flats);
    }
    return b;
}
static uint32_t str_keys(const char *s, uint32_t *flats)
{
    static ev_t t[40];
    int i, n = parse(s, t, 40);
    uint32_t b = 0;
    for (i = 0; i < n; i++)
        b |= ev_keys(&t[i], flats);
    return b;
}
static uint32_t ear_keys(uint32_t *flats)   /* the answer: its notes, or only where it ends when they are many */
{
    static ev_t t[40];
    int i, k, n = parse(asked(), t, 40);
    uint32_t b = 0, last = 0;
    for (i = 0; i < n; i++) {
        for (k = 0; k < t[i].n; k++)
            t[i].note[k] = (uint8_t)(t[i].note[k] + S.shift);
        if (t[i].n)
            b |= last = ev_keys(&t[i], flats);
    }
    return bits(b) > 5 ? last : b;
}
static uint32_t was_key = ~0u;           /* the keys lit */
static void lights(void)
{
    static uint32_t was_btn = ~0u;
    const step_t *p = stp();
    uint32_t k = 0, b = 0, f = 0, i;
    if (S.view == V_LESSON && p->kind == K_EAR && !S.said)
        k = 0;                           /* the question stays dark */
    else if (R.on && !R.over && !(S.view == V_LESSON && p->kind == K_FREE))
        k = run_lit(&f);
    else if (S.view == V_LESSON) {
        if (p->kind == K_EAR)
            k = ear_keys(&f);
        else if (p->kind == K_FREE)
            k = str_keys(p->extra, &f);
        else if (p->kind == K_PLAY)
            k = lit_now() && S.pos < cur_n ? ev_keys(&cur_ev[S.pos], &f) : 0;
        else if (p->fig && starts(p->fig, "keys:"))
            k = str_keys(p->fig + 5, &f);
    }
    for (i = 0; i < NB; i++)
        if (button((int)i, 0))
            b |= 1u << i;
    if (k == was_key && b == was_btn)
        return;
    was_key = k;
    was_btn = b;
    plat_leds(b, k);
}

/* ---------------------------------------------------------------- drawing --- */
#define STRIP 40
#define X0 16
#define W0 208
#define C_BG RGB(18, 19, 21)
#define C_SURF RGB(53, 55, 57)
#define C_TXT RGB(204, 204, 204)
#define C_BRIGHT RGB(238, 238, 238)
#define C_MUTE RGB(162, 162, 162)
#define C_RULE RGB(74, 76, 80)
#define C_READ RGB(91, 141, 239)
#define C_PLAYC RGB(66, 168, 122)
#define C_EAR RGB(200, 80, 192)
#define C_SONG RGB(212, 96, 58)
static int32_t st_y, st_h;               /* the strip being drawn */
static uint16_t area(int kind) { return kind == K_READ ? C_READ : kind == K_EAR ? C_EAR : kind == K_FALL ? C_SONG : C_PLAYC; }
static uint16_t half(uint16_t c)         /* a colour a third of the way up from the background */
{
    uint32_t r = c >> 11, g = c >> 5 & 63u, b = c & 31u;
    return (uint16_t)((r * 9 / 25 + 1) << 11 | (g * 9 / 25 + 3) << 5 | (b * 9 / 25 + 1));
}
static void rect(int x, int y, int w, int h, uint16_t c) { cv_rect(x, y, w, h, c); }
static void rbox(int x, int y, int w, int h, uint16_t c)   /* corners of about 3 px */
{
    if (h < 7 || w < 7) { rect(x, y, w, h, c); return; }
    rect(x + 2, y, w - 4, 1, c);
    rect(x + 1, y + 1, w - 2, 1, c);
    rect(x, y + 2, w, h - 4, c);
    rect(x + 1, y + h - 2, w - 2, 1, c);
    rect(x + 2, y + h - 1, w - 4, 1, c);
}
typedef struct { const felucca_font_t *f; int up; } face_t;
#define FACE(n) ((face_t){&n, n##_UP})
enum { LEFT, MID, RIGHT };
static int ink(face_t f, const char *s, int x, int base, uint16_t c, int al)   /* by its baseline; -> its end */
{
    int w = text_w(f.f, s), y = base - f.up;
    x -= al == MID ? w / 2 : al == RIGHT ? w : 0;
    if (y < st_y + st_h && y + f.f->h > st_y)
        cv_text(x, y, f.f, s, c);
    return x + w;
}
static int txt(face_t f, const char *s, int x, int base, uint16_t c, int al) { return ink(f, T(s), x, base, c, al); }
static face_t fit(const char *s, int w)
{
    s = T(s);
    return text_w(&F16B, s) <= w ? FACE(F16B) : text_w(&F13B, s) <= w ? FACE(F13B) : FACE(F10B);
}
static int wrap_text(face_t f, const char *s, int x, int base, int w, int lh, uint16_t c)   /* -> lines */
{
    char ln[64];
    int n = 0, len = 0, i, k;
    s = T(s);
    while (*s) {
        for (i = 0; s[i] && s[i] != ' '; i++);
        for (k = 0; k < i && len + k + 1 < 62; k++)
            ln[len + (len > 0) + k] = s[k];
        if (len)
            ln[len] = ' ';
        ln[len + (len > 0) + k] = 0;
        if (len && text_w(f.f, ln) > w) {
            ln[len] = 0;
            ink(f, ln, x, base + n++ * lh, c, LEFT);
            len = 0;
            continue;
        }
        len += (len > 0) + k;
        s += i;
        while (*s == ' ')
            s++;
    }
    if (len)
        ink(f, ln, x, base + n++ * lh, c, LEFT);
    return n;
}

static const char *const SH[12] = {"C", "C\240", "D", "D\240", "E", "F", "F\240", "G", "G\240", "A", "A\240", "B"};
static const char *const FL[12] = {"C", "D\241", "D", "E\241", "E", "F", "G\241", "G", "A\241", "A", "B\241", "B"};
static const char *key_name(int m, int flat)
{
    static const char *const DO[12] = {"do", "di", "re", "ri", "mi", "fa", "fi", "sol", "si", "la", "li", "ti"};
    static const char *const DF[12] = {"do", "ra", "re", "me", "mi", "fa", "se", "sol", "le", "la", "te", "ti"};
    static const char *const NU[12] = {"1", "\2401", "2", "\2402", "3", "4", "\2404", "5", "\2405", "6", "\2406", "7"};
    static const char *const NF[12] = {"1", "\2412", "2", "\2413", "3", "4", "\2415", "5", "\2416", "6", "\2417", "7"};
    int i = (m - les()->key - (stp()->kind == K_EAR ? S.shift : 0) + 120) % 12, nm = names();
    if (nm == 0) return (flat ? FL : SH)[m % 12];
    if (nm == 1) return (flat ? DF : DO)[i];
    if (nm == 2) return (flat ? NF : NU)[i];
    return "";
}

static int kb_x[128], kb_w;              /* each key's middle, a white key's width (tenths of a pixel) */
static void keyboard(uint32_t lit, uint32_t flats, uint16_t col, int y, int h, int lo, int hi, int names)
{
    int m, n = 0, i = 0, w, top = y + 14, bw, small;
    for (m = lo; m <= hi; m++)
        n += !is_black(m);
    kb_w = w = W0 * 10 / n;
    small = n > 10;
    for (m = lo; m <= hi; m++) {
        int on = lit >> (m - KEY0) & 1u, x = X0 * 10 + i * w;
        if (is_black(m)) {
            kb_x[m] = x;
            continue;
        }
        kb_x[m] = x + w / 2;
        rect(x / 10, top, (x + w) / 10 - x / 10 - 1, h - 14, on ? col : RGB(216, 216, 216));
        if (on && names)
            txt(small ? FACE(F10B) : FACE(F13B), key_name(m, flats >> (m - KEY0) & 1u), kb_x[m] / 10, y + h - 5, C_WHITE, MID);
        i++;
    }
    bw = w * 62 / 1000;
    for (m = lo; m <= hi; m++)
        if (is_black(m)) {
            int on = lit >> (m - KEY0) & 1u;
            rect(kb_x[m] / 10 - bw / 2 - 1, top, bw + 2, (h - 14) * 58 / 100 + 1, C_BG);   /* apart from a lit neighbour */
            rect(kb_x[m] / 10 - bw / 2, top, bw, (h - 14) * 58 / 100, on ? col : RGB(38, 39, 42));
            if (on && names)
                txt(small || s_len(T(key_name(m, flats >> (m - KEY0) & 1u))) > 2 ? FACE(F10B) : FACE(F13B), key_name(m, flats >> (m - KEY0) & 1u), kb_x[m] / 10, y + 10, C_BRIGHT, MID);
        }
}

static int staff_pos(int m, int flat)    /* lines and spaces up from the bottom line, E4 */
{
    static const uint8_t DS[12] = {0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6}, DF[12] = {0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6};
    return (flat ? DF : DS)[m % 12] + 7 * (m / 12 - 1) - 30;
}
static void staff(const char *s, uint16_t col, int y, int h)
{
    static const uint8_t PS[7] = {8, 5, 9, 6, 3, 7, 4}, PF[7] = {4, 7, 3, 6, 2, 5, 1};
    static const uint8_t HEAD[9][2] = {{5, 4}, {3, 7}, {2, 9}, {1, 10}, {0, 11}, {0, 10}, {0, 9}, {1, 7}, {3, 4}};   /* left, width */
    ev_t e[12];
    int i, n, base = y + h / 2 + 16, x = 48, sig = 0, sflat = 0, gap;
    if (s[0] >= '1' && s[0] <= '7') {
        sig = s[0] - '0';
        sflat = s[1] == 'b';
        s += 3;
    }
    n = parse(s, e, 12);
    for (i = 0; i < 5; i++)
        rect(X0, base - i * 8, W0, 1, C_MUTE);
    txt(FACE(FCLEF), "A", 18, base - 8 + 8, C_BRIGHT, LEFT);
    for (i = 0; i < sig; i++, x += 9)
        txt(FACE(F16B), sflat ? "\241" : "\240", x, base - (sflat ? PF : PS)[i] * 4 + 5, C_BRIGHT, LEFT);
    x += sig ? 4 : 0;
    gap = (220 - x) * 10 / n;
    for (i = 0; i < n; i++) {
        int m = e[i].note[0], fl = e[i].flat & 1, p = staff_pos(m, fl), cx = x + (gap * i + gap / 2) / 10, cy = base - p * 4, k;
        for (k = -2; k >= p; k -= 2)
            rect(cx - 9, base - k * 4, 19, 1, C_MUTE);
        for (k = 0; k < 9; k++)
            rect(cx - 5 + HEAD[k][0], cy - 4 + k, HEAD[k][1], 1, col);
        rect(p < 4 ? cx + 5 : cx - 5, p < 4 ? cy - 26 : cy, 1, 26, col);
        if (is_black(m) && !(sig && sflat == fl))
            txt(FACE(F13B), fl ? "\241" : "\240", cx - 16, cy + 5, col, LEFT);
    }
}

static int word_at(const char **s, char *b, int max)   /* the next word of *s into b */
{
    int n = 0;
    while (**s == ' ')
        ++*s;
    while (**s && **s != ' ') {
        if (n < max - 1)
            b[n++] = **s;
        ++*s;
    }
    b[n] = 0;
    return n;
}

static void beats(const step_t *p, const char *fig)
{
    static ev_t e[24];
    char t[8];
    int i, n = 0, total, b, live = R.on, tap = p->kind == K_TAP;
    uint16_t col = area(p->kind);
    if (tap) {
        n = parse(p->sound, e, 24);
    } else {                             /* "1 .5 r1": lengths; as "C4:1 C4:.5 r:1" */
        char s[96], w[8], *o = s;
        while (word_at(&fig, w, sizeof w)) {
            o = cat(o, w[0] == 'r' ? "r:" : "C4:");
            o = cat(o, w[0] == 'r' ? w + 1 : w);
            o = cat(o, " ");
        }
        n = parse(s, e, 24);
    }
    total = e[n - 1].t + e[n - 1].d;
    for (b = 0; b * BEAT <= total + 2; b++)
        rect(clamp(X0 + b * BEAT * W0 / total, X0, 223), 146, 1, 46, b % p->meter ? C_RULE : C_MUTE);
    for (i = 0; i < n; i++) {
        int x = X0 + e[i].t * W0 / total + 2, w = e[i].d * W0 / total - 3;
        int st = live && tap && !R.automatic ? R.ev[i].state : N_NONE;
        if (!e[i].n) {                   /* a rest: an empty frame */
            rect(x, 158, w, 1, C_RULE); rect(x, 179, w, 1, C_RULE); rect(x, 158, 1, 22, C_RULE); rect(x + w - 1, 158, 1, 22, C_RULE);
        } else {
            rbox(x, 158, w, 22, st == N_HIT ? C_WHITE : st == N_MISS ? C_RULE : col);
        }
    }
    for (b = 0; b * BEAT < total; b++) {
        num(t, b % p->meter + 1);
        txt(total > 8 * BEAT ? FACE(F10B) : FACE(F13), t, X0 + b * BEAT * W0 / total + 3, 206, C_MUTE, LEFT);
    }
    if (live) {
        int32_t q_ = pl.pos >> 16;
        char s[24];
        if (q_ >= 0 && !R.over)
            rect(X0 + (int)(q_ % total) * W0 / total, 140, 2, 52, C_BRIGHT);
        if (q_ < 0) {
            num(cat(s, T("Count ")), (q_ + R.meter * BEAT) / BEAT + 1);
            txt(FACE(F13B), s, 224, 138, C_BRIGHT, RIGHT);
        } else if (R.over) {
            cat(num(s, run_score()), T(" % in time"));
            txt(FACE(F13B), s, 224, 138, C_BRIGHT, RIGHT);
        }
    }
}

static void figure(const step_t *p)
{
    uint16_t col = area(p->kind);
    uint32_t lit = 0, fl = 0, all = 0, one;
    int i, k;
    const char *f = p->fig;
    if (f && starts(f, "staff:")) {
        staff(f + 6, col, 132, 76);
        return;
    }
    if (f && starts(f, "row:")) {
        char w[16];
        const char *s = f + 4;
        int n = 0, per, cw, h, y;
        while (word_at(&s, w, sizeof w))
            n++;
        per = n > 8 ? 4 : n;
        cw = W0 / per;
        h = n > 8 ? 24 : 34;
        y = n > 8 ? 134 : 152;
        for (s = f + 4, i = 0; word_at(&s, w, sizeof w); i++) {
            int on = w[0] == '*', x = X0 + i % per * cw, yy = y + i / per * (h + 2);
            face_t t = fit(w + on, cw - 3);
            rbox(x + 1, yy, cw - 2, h, on ? col : C_SURF);
            txt(t, w + on, x + cw / 2, yy + h / 2 + 5, on ? C_WHITE : C_TXT, MID);
        }
        return;
    }
    if (f && starts(f, "circle:")) {
        static const char *const K[12] = {"C", "G", "D", "A", "E", "B", "F\240", "D\241", "A\241", "E\241", "B\241", "F"};
        static const int16_t XY[12][2] = {{0, -50}, {43, -43}, {74, -25}, {86, 0}, {74, 25}, {43, 43}, {0, 50}, {-43, 43}, {-74, 25}, {-86, 0}, {-74, -25}, {-43, -43}};
        for (i = 0; i < 12; i++) {
            char w[16];
            const char *s = f + 7;
            int on = 0, x = 120 + XY[i][0], y = 144 + XY[i][1];
            while (word_at(&s, w, sizeof w))
                on |= s_len(w) == s_len(K[i]) && starts(w, K[i]);
            if (on)
                rbox(x - 14, y - 10, 28, 21, col);
            txt(FACE(F13B), K[i], x, y + 5, on ? C_WHITE : C_MUTE, MID);
        }
        return;
    }
    if (p->kind == K_TAP || (f && starts(f, "beat:"))) {
        beats(p, f ? f + 5 : 0);
        return;
    }
    if (f && starts(f, "keys:"))
        lit = str_keys(f + 5, &fl);
    else if (p->kind == K_FREE)
        lit = str_keys(p->extra, &fl);
    else if (p->kind == K_EAR)
        lit = S.said ? ear_keys(&fl) : 0;
    else if (p->kind == K_PLAY) {
        if (S.pos < cur_n && lit_now())
            lit = ev_keys(&cur_ev[S.pos], &fl);
    } else if (p->kind == K_READ)
        for (i = 0; i < cur_n; i++)
            lit |= ev_keys(&cur_ev[i], &fl);
    if (R.on && R.automatic && (p->kind != K_EAR || S.said) && p->kind != K_FREE) {
        fl = 0;
        lit = run_lit(&fl);
    }
    /* one octave, with larger keys, when the whole page fits in it */
    one = p->kind != K_FREE && (p->sound || f);
    for (i = 0; i < cur_n && p->kind != K_FREE; i++)
        for (k = 0; k < cur_ev[i].n; k++)
            one &= cur_ev[i].note[k] >= 60 && cur_ev[i].note[k] <= 72;
    all = lit;
    one = one && !(all & ~(0x1FFFu << (60 - KEY0)));
    keyboard(lit, fl, col, 134, 70, one ? 60 : KEY0, one ? 72 : KEYN, 1);
}

static int chip_y(const char *name, const char *what, int x, int y)
{
    int w = text_w(&F10B, name) + 10;
    rect(x, y, w, 1, C_MUTE); rect(x, y + 17, w, 1, C_MUTE); rect(x, y, 1, 18, C_MUTE); rect(x + w - 1, y, 1, 18, C_MUTE);
    txt(FACE(F10B), name, x + 5, y + 13, C_BRIGHT, LEFT);
    return txt(FACE(F13), what, x + w + 5, y + 14, C_TXT, LEFT) + 10;
}
static int chip(const char *name, const char *what, int x) { return chip_y(name, what, x, 217); }
static void header(const char *t, const char *right)
{
    int room;
    if (plat_ms() < S.toast_until) {
        ink(FACE(F13B), S.toast, X0, 19, C_BRIGHT, LEFT);
        return;
    }
    room = W0 - 8 - text_w(&F13, T(right));   /* a long title goes smaller, and gives way to a score */
    if (text_w(&F13B, T(t)) <= room)
        txt(FACE(F13B), t, X0, 19, C_BRIGHT, LEFT);
    else if (text_w(&F10B, T(t)) <= room)
        txt(FACE(F10B), t, X0, 18, C_BRIGHT, LEFT);
    txt(FACE(F13), right, 224, 19, C_MUTE, RIGHT);
}

static void chip_r(const char *name, const char *what)   /* against the right edge */
{
    chip(name, what, 224 - 15 - text_w(&F10B, name) - text_w(&F13, T(what)));
}
static void page_header(const lesson_t *l)   /* the title, where we are in the lesson */
{
    char t[24];
    int i, k, n = 0, at = 0;
    for (i = 0; i < l->n; i++)
        if (!hidden(S.c, S.l, i)) {
            at += i < S.s;
            n++;
        }
    num(cat(num(t, at + 1), "/"), n);
    header(l->title, S.mix ? "Mix" : t);
    for (i = k = 0; i < l->n && !S.mix; i++) {
        int x = X0 + k * W0 / n, x1 = X0 + (k + 1) * W0 / n;
        uint16_t c = area(l->steps[i].kind);
        if (hidden(S.c, S.l, i))
            continue;
        k++;
        rect(x + 1, 26, x1 - x - 2, 3, i == S.s ? c : half(c));
    }
}
static int body_lines;                   /* the test's: lines the text took */
static void draw_page(void)
{
    const lesson_t *l = les();
    const step_t *p = stp();
    uint16_t col = area(p->kind);
    int figs = p->npool && is_fig(p->pool[1]);
    page_header(l);
    body_lines = wrap_text(FACE(F16), p->text, X0, 50, W0, 19, C_BRIGHT);
    if (figs)
        staff(p->pool[2 * S.pick + 1] + 6, col, 88, 76);
    else
        figure(p);
    if (p->kind == K_EAR) {
        const char *k = p->pool[2 * S.pick];
        if (S.said)
            txt(fit(k, W0), k, X0, figs ? 192 : 120, col, LEFT);
        if (S.said) {
            chip("SEL", "Try again", X0);
            chip_r("OCT+", "Next");
        } else {
            chip("PLAY", "Listen", X0);
            chip_r("SEL", "Show");
        }
        return;
    }
    if (p->vary && p->any && !(set.flags & F_FULL) && S.pos < cur_n)   /* the name to find */
        txt(FACE(F16B), (cur_ev[S.pos].flat ? FL : SH)[cur_ev[S.pos].note[0] % 12], 120, 118, col, MID);
    if (S.msg == MSG_WRONG) {
        txt(FACE(F13), "Look for the light", X0, 231, C_BRIGHT, LEFT);
        return;
    }
    if (S.msg == MSG_DONE)
        chip("REC", "Again", X0);
    else if (p->kind == K_TAP)
        chip("REC", "Your turn", X0);
    else if (p->sound)
        chip("PLAY", p->kind == K_FREE ? "Backing" : "Listen", X0);
    chip_r("OCT+", "Next");
}

static void draw_list(void)
{
    char t[40];
    int i, n = rows(), g = S.view == V_GLOSS, show = g ? 3 : 7, from = clamp(S.cur - show / 2, 0, n > show ? n - show : 0);
    if (S.view == V_COURSE) {
        char r[12];
        cat(cat(num(t, S.cur_c + 1), "  "), T(COURSE[S.cur_c].title));
        num(cat(num(r, S.cur_c + 1), "/"), NCHAPTERS);
        header(t, r);
    } else if (S.view == V_SET) {
        header("Settings", "");
    } else if (S.view == V_KNOW) {
        num(cat(num(t, bits(set.known)), T(" of ")), NCHAPTERS);
        header("What I know", t);
    } else {
        num(cat(num(t, S.cur + 1), "/"), n);
        header(g ? "Glossary" : "Songs", t);
    }
    for (i = from; i < n && i < from + show; i++) {
        int y = 32 + (i - from) * 26, on = i == S.cur;
        const char *s = g ? gloss(i)->w : S.view == V_SONGS ? SONGS[i].title : S.view == V_SET ? set_row(i, t) : S.view == V_KNOW ? COURSE[i].title : COURSE[S.cur_c].lessons[i].title;
        if (on)
            rbox(8, y, 224, 25, C_SURF);
        txt(on ? FACE(F16B) : FACE(F16), s, X0, y + 18, on ? C_BRIGHT : C_MUTE, LEFT);
        if (S.view == V_KNOW)
            cat(t, known(i) ? "I know it" : "");
        if (S.view == V_SET || S.view == V_KNOW)
            txt(FACE(F13), t, 224, y + 17, on ? C_BRIGHT : C_MUTE, RIGHT);
        if (S.view == V_COURSE) {        /* a lesson read to its end: a small green square */
            int id = lesson_id(S.cur_c, i);
            if (set.done[id >> 3] >> (id & 7) & 1)
                rect(218, y + 10, 6, 6, C_PLAYC);
        }
    }
    if (g)
        wrap_text(FACE(F16), gloss(S.cur)->d, X0, 130, W0, 19, C_BRIGHT);
    if (S.view == V_SET || S.view == V_KNOW) {
        chip("OCT-", "Back", chip("SEL", S.view == V_SET && S.cur == SET_KNOW ? "Open" : "Change", X0));
        return;
    }
    i = chip("SEL", "Open", X0);
    if (S.view == V_COURSE)
        chip("PRESETS", "Chapter", i);
    else
        chip("ALGORITHM", "Move", i);
}

static void draw_song(void)
{
    static ev_t still[EVMAX];            /* the tune while nothing runs */
    static int still_n;
    const song_t g_ = tune(), *g = &g_;
    const ev_t *e = R.ev;
    int n = R.n, i, k, lo = 127, hi = 0;
    int32_t p = R.on ? pl.pos >> 16 : 0;
    uint32_t fl = 0;
    char t[32];
    if (!R.on) {
        if (still_of != g->notes) {
            still_n = parse(g->notes, still, EVMAX);
            still_of = g->notes;
        }
        e = still;
        n = in_fall() ? 0 : still_n;     /* a page's panel covers them */
    }
    for (i = 0; i < (R.on ? n : still_n); i++)
        for (k = 0; k < e[i].n; k++) {
            if (e[i].note[k] < lo) lo = e[i].note[k];
            if (e[i].note[k] > hi) hi = e[i].note[k];
        }
    lo -= is_black(lo);
    hi += is_black(hi);
    keyboard(R.on && !R.over ? run_lit(&fl) : 0, 0, C_SONG, 176, 60, lo, hi, 0);
#define FALL(tk) (186 - (int)((tk) - p) * 34 / BEAT)
    for (i = p > 0 ? p / BEAT / g->meter : 0; FALL(i * g->meter * BEAT) > 30; i++)
        if (i * g->meter * BEAT >= p)
            rect(X0, FALL(i * g->meter * BEAT), W0, 1, RGB(42, 43, 46));
    for (i = 0; i < n; i++)
        for (k = 0; k < e[i].n; k++) {
            int m = e[i].note[k], y1 = FALL(e[i].t), y0 = FALL(e[i].t + e[i].d) + 3, w = kb_w * (is_black(m) ? 62 : 86) / 1000;
            uint16_t c = e[i].state == N_HIT || (R.automatic && R.on && p >= e[i].t) ? C_WHITE : e[i].state == N_MISS ? C_RULE : C_SONG;
            if (y0 > 185 || y1 < 30)
                continue;
            if (y1 > 186) y1 = 186;
            if (y1 - y0 < 6) y0 = y1 - 6;
            if (y1 > 186 - 1 && y0 > 180) y0 = 180;
            if (y0 < 30) y0 = 30;
            rbox(kb_x[m] / 10 - w / 2, y0, w, y1 - y0, c);
            if (w > 12 && y1 - y0 > 14)
                txt(FACE(F10B), key_name(m, e[i].flat >> k & 1), kb_x[m] / 10, y1 - 4, c == C_WHITE ? C_BG : C_WHITE, MID);
        }
    if (!R.on)
        cat(t, set.flags & F_TIME ? "Keeps time" : "Waits for you");
    else if (p < 0)
        num(cat(t, T("Count ")), (p + R.meter * BEAT) / BEAT + 1);
    else if (R.automatic)
        cat(t, "Listening");
    else
        cat(num(cat(num(t, run_score()), " %   "), R.streak), T(" in a row"));
    rect(0, 0, 240, 30, C_BG);
    if (in_fall() && !R.on)
        page_header(les());
    else
        header(in_fall() && !R.automatic && p >= 0 ? "" : g->title, t);   /* a page's title may be too long for both */
    if (R.over) {
        rbox(24, 66, 192, 104, C_SURF);
        cat(num(t, run_score()), " %");
        txt(FACE(F24B), t, 120, 98, C_BRIGHT, MID);
        num(cat(t, T("Longest run ")), R.best);
        txt(FACE(F13), t, 120, 121, C_TXT, MID);
        i = chip_y("REC", "Again", 36, 138);
        if (in_fall())
            chip_y("OCT+", "Next", i + 4, 138);
        else
            chip_y("OCT-", "Back", i + 4, 138);
    } else if (!R.on) {
        int fall = in_fall(), y = 70;
        rbox(16, fall ? 38 : 60, 208, fall ? 146 : 92, C_SURF);
        if (fall) {
            body_lines = wrap_text(FACE(F16), stp()->text, 26, 58, 188, 19, C_BRIGHT);
            y = 106;
        }
        i = chip_y("REC", "Play", 26, y);
        chip_y("PLAY", "Listen", i + 4, y);
        chip_y("EDIT", set.flags & F_TIME ? "Wait for me" : "Keep time", 26, y + 26);
        if (fall)
            chip_y("OCT+", "Next", 26, y + 52);
        else
            chip_y("OCT-", "Back", 26, y + 52);
    }
}

/* rows y0 .. y1 of the screen, a strip at a time; the keys are read between strips */
static void draw(int y0, int y1)
{
    for (st_y = y0; st_y < y1; st_y += STRIP) {
        st_h = y1 - st_y < STRIP ? y1 - st_y : STRIP;
        cv_begin(240, (uint32_t)st_h, C_BG);
        cv_oy = -st_y;
        if (S.view == V_SONG || in_fall())
            draw_song();
        else if (S.view == V_LESSON)
            draw_page();
        else
            draw_list();
        cv_blit(0, (uint32_t)st_y);
        keys_input();
    }
}

/* the logo, "learn to music" below, a staff and notes behind; before app_init, so no keys are read here */
void app_splash(void)
{
    static const struct { char n[2]; int16_t x, y; } NOTE[] = {{"B", 4, -24}, {"C", 110, -18}, {"C", 196, 4}, {"A", 140, 98}, {"C", 14, 176}};
    uint32_t i;
    for (st_y = 0, st_h = STRIP; st_y < 240; st_y += STRIP) {
        cv_begin(240, STRIP, C_BG);
        cv_oy = -st_y;
        for (i = 0; i < 5; i++)          /* a staff, the words on it from left to right as notes */
            rect(0, 116 + (int)i * 25, 240, 2, RGB(41, 40, 41));
        for (i = 0; i < sizeof NOTE / sizeof *NOTE; i++)
            txt(FACE(FNOTE), NOTE[i].n, NOTE[i].x, NOTE[i].y, RGB(41, 40, 41), LEFT);
        txt(FACE(FLOGO), "A", 28, 24, C_BRIGHT, LEFT);
        txt(FACE(FWORDS), "A", 22, 139, C_PLAYC, LEFT);
        txt(FACE(FWORDS), "B", 112, 143, C_PLAYC, LEFT);
        txt(FACE(FWORDS), "C", 70, 173, C_PLAYC, LEFT);
        cv_blit(0, (uint32_t)st_y);
    }
}

void app_init(void)
{
    static const erk_cfg CFG = {ERK_REV_HALL, 5000, 1300, 28000, 3000, ERK_SAMPLED, 0};
    static erk_bank bank;
    if (plat_store_load(OBJ_SETTINGS, &set, sizeof set) != (int)sizeof set || set.magic != SET_MAGIC || set.c >= NCHAPTERS ||
        set.l >= COURSE[set.c].n || set.names > 3 || set.tone > 3 || set.rate < 4 || set.rate > 15) {
        memset(&set, 0, sizeof set);
        set.magic = SET_MAGIC;
        set.rate = 10;
    }
    erk_bank_open(&bank, ERK_BANK);
    erk_init(&bank, &CFG);
    tone_set();
}

void app_ui_init(void)
{
    plat_glow(0);                        /* a dark button does nothing */
    go(set.c, set.l, 0);
    dirty_at = 0;
    app_splash();
    S.redraw = S.fig = 0;
    lights();
}

void app_frame(void)
{
    static int splash_done;
    uint32_t now = plat_ms();
    input();
    if (!splash_done) {                  /* the boot screen stays 1.5 s, or until something is touched */
        if (now < 1500u && !S.redraw && !S.fig)
            return;
        splash_done = S.redraw = 1;
    }
    if (S.toast_until && now >= S.toast_until) {
        S.toast_until = 0;
        S.redraw = 1;
    }
    if (S.lit != lit_now()) {            /* a light that waited comes on */
        S.lit = (uint8_t)lit_now();
        S.redraw = 1;
    }
    if (S.redraw) {
        S.redraw = S.fig = 0;
        draw(0, 240);
    } else if (S.fig) {
        S.fig = 0;
        if (S.view == V_SONG || in_fall())
            draw(0, 240);
        else if (S.view == V_LESSON)
            draw(120, 212);
    }
    if (dirty_at && !R.on && now - dirty_at > 3000u && !erk_active()) {   /* saved in a quiet moment */
        dirty_at = 0;
        if (plat_store_save(OBJ_SETTINGS, &set, sizeof set))
            toast("Progress not saved", "");
    }
}

int app_expect(const char *what, int *got)   /* the host simulator's checks (tests/) */
{
    static const char *const N[] = {"view", "chapter", "lesson", "page", "mix", "said", "pos", "msg", "row", "running",
                                    "score", "over", "lines", "lit", "keys", "full", "known", "lang"};
    int v[] = {S.view, S.view == V_COURSE ? S.cur_c : S.c, S.l, S.s, S.mix, S.said, S.pos, S.msg, S.cur, R.on, run_score(), R.over, body_lines, (int)was_key, n_made, set.flags & F_FULL, (int)set.known, LANG};
    uint32_t i;
    for (i = 0; i < sizeof v / sizeof *v; i++)
        if (s_len(what) == s_len(N[i]) && starts(what, N[i])) {
            *got = v[i];
            return 1;
        }
    return 0;
}
