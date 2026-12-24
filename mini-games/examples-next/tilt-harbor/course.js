'use strict';
const courses = [
  { start: [0, 2.1], docks: [[0, -1.9]], blocks: [], ramp: false },
  { start: [-1.9, 2], docks: [[-1.8, -1.7], [1.8, -1.7]], blocks: [[0.25, 0.6, 3.1, 0.35]], ramp: false },
  { start: [-1.8, 2.1], docks: [[1.8, 1.8], [1.8, -1.8], [-1.8, -1.8]], blocks: [[0, 0.1, 0.45, 2.8], [-1.5, -0.3, 1.9, 0.35]], ramp: true },
];
function readProgress(value) {
  const result = [];
  if (!Array.isArray(value)) return result;
  for (let i = 0; i < courses.length; i++) {
    if (value[i] !== true) break;
    result.push(true);
  }
  return result.length === courses.length ? [] : result;
}
function settled(inDock, speed, delta, previous) {
  return inDock && speed < 0.8 ? Math.min(0.5, previous + delta) : 0;
}
module.exports = { courses, readProgress, settled };
