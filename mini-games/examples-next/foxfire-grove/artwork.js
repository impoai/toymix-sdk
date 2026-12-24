'use strict';
module.exports = function artwork(api, host) {
  const row = (y, height) => ({
    regions: api.SpriteLibrary2D.row([0, 362, 722], y, 358, height),
    frames: [0, 1, 2, 1],
  });
  const library = new api.SpriteLibrary2D(host, {
    valley: 'assets/valley.webp',
    crossing: 'assets/crossing.webp',
    night: 'assets/night.webp',
    guardians: {
      path: 'assets/guardians.webp', design_width: 1254,
      regions: [
        [12, 8, 408, 413],
        [424, 28, 412, 392],
        [837, 12, 410, 408],
        [31, 477, 363, 296],
        [435, 432, 388, 342],
        [851, 478, 366, 292],
        [6, 793, 413, 454],
        [422, 795, 405, 450],
        [832, 797, 410, 453],
      ],
    },
    parade: {
      path: 'assets/parade.webp', design_width: 1086,
      animations: { 0: row(0, 335), 1: row(354, 362), 2: row(733, 325), 3: row(1064, 384) },
    },
    relics: {
      path: 'assets/relics.webp', design_width: 1254,
      regions: [
        [20, 42, 389, 355],
        [436, 29, 365, 378],
        [827, 35, 414, 370],
        [19, 425, 375, 409],
        [416, 455, 411, 331],
        [886, 419, 314, 423],
        [21, 852, 365, 364],
        [392, 896, 420, 300],
        [830, 850, 413, 387],
      ],
    },
  });
  const units = library.get_regions('guardians'), icons = library.get_regions('relics');
  return {
    sheets: library.images,
    units,
    icons,
    walk: library.get_frames('parade'),
    put: library.draw,
    loaded: library.loaded,
    get ready() { return library.ready; },
    get warning() { return library.warning; },
    dispose() { library.dispose(); },
    icon(c, id, x, y, w, h, angle = 0) {
      library.draw(c, icons[id], x, y, w, h, false, angle);
    },
    unit(c, id, x, y, w, h, flip = false, angle = 0) {
      library.draw(c, units[id], x, y, w, h, flip, angle);
    },
    monster(c, id, frame, x, y, w, h, flip = false, angle = 0) {
      library.draw_frame(c, 'parade', String(id), frame, x, y, w, h, flip, angle);
    },
  };
};
