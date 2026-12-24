'use strict';
const { frequency } = require('./synth');
const labels = require('./labels.json');
module.exports = function performanceChart(g, { lanes, point, judge }) {
  const notes = g.song.melody.map((n, i) => ({ ...n, index: i }));
  let cursor = 0,
    combo = 0,
    quality = 0,
    extra = 0,
    held = null,
    grade = '',
    gradeAt = -2,
    longest = 0;
  const barEnd = (n) => n.index === notes.length - 1 || n.bar !== notes[n.index + 1].bar;
  const accuracy = () => Math.round(quality / Math.max(1, cursor + extra));
  function mark(note, rating, sustained = true) {
    if (note !== notes[cursor]) return;
    note.rating = rating;
    cursor++;
    held = null;
    grade = rating === 100 ? 'perfect' : rating ? 'good' : 'miss';
    gradeAt = g.playhead;
    const [x, y] = point(note);
    if (rating) {
      combo++;
      quality += rating;
      longest = Math.max(longest, combo);
      g.gain(
        rating + Math.min(50, 5 * Math.floor(combo / 4)) + (note.hold && sustained ? 50 : 0),
        x,
        y,
        '#baf8ff',
      );
      g.tone(frequency(note.midi));
    } else {
      combo = 0;
      g.hit(x, y);
    }
    judge?.(note, barEnd(note));
  }
  function advance() {
    const now = g.playhead;
    if (held) {
      if (now >= held.at + held.hold) mark(held, held.pending);
      else return;
    }
    while (cursor < notes.length && now > notes[cursor].at + 0.155) mark(notes[cursor], 0);
    if (now >= g.song.duration + 1.6) g.finish(accuracy() >= 80);
  }
  function down(lane) {
    advance();
    let note = notes[cursor];
    if (!note || held || g.over) return;
    const now = g.playhead,
      next = notes[cursor + 1];
    if (
      next &&
      (lanes === 1 || next.lane === lane) &&
      now > (note.at + next.at) / 2 &&
      Math.abs(now - next.at) <= 0.155
    ) {
      mark(note, 0);
      note = next;
    }
    const gap = Math.abs(now - note.at);
    if (gap > 0.155) {
      if (cursor === 0 && now < note.at - 0.4) return;
      combo = 0;
      extra++;
      grade = 'miss';
      gradeAt = now;
      g.tone(146);
      return;
    }
    if (lanes > 1 && lane !== note.lane) {
      mark(note, 0);
      return;
    }
    const rating = gap <= 0.075 ? 100 : 60;
    if (note.hold) {
      note.pending = rating;
      held = note;
      grade = 'hold';
      gradeAt = now;
    } else mark(note, rating);
  }
  function up() {
    if (held) mark(held, g.playhead >= held.at + held.hold - 0.095 ? held.pending : 0);
  }
  function cancel() {
    if (held) mark(held, held.pending, g.playhead >= held.at + held.hold - 0.095);
  }
  return {
    notes,
    down,
    up,
    cancel,
    advance,
    accuracy,
    get result() {
      return (labels[g.language] || labels.en)[accuracy() >= 80 ? 8 : 18];
    },
    get combo() {
      return combo;
    },
    get longest() {
      return longest;
    },
    get cursor() {
      return cursor;
    },
    get held() {
      return held;
    },
    get grade() {
      return g.playhead - gradeAt < 0.4 ? grade : '';
    },
    get ended() {
      return g.playhead >= g.song.duration;
    },
  };
};
