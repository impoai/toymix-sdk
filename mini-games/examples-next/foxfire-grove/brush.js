'use strict';
module.exports = function make(c, CanvasPainter2D) {
  const cream = '#fff2c6', gold = '#ffdd83', ink = '#261720';
  const painter = new CanvasPainter2D(c, {
    palette: { cream, gold, ink },
    text: {
      color: '$cream', max_width: 460, weight: 850, outline_color: '#2b1820', outline_offset_y: 0.35,
      family: '"Avenir Next","PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif',
      serif_family: '"Songti SC","STSong","Yu Mincho",Georgia,serif',
    },
    star: { points: 4, inner_ratio: 0.23 },
    pattern: {
      spacing_x: 32, spacing_y: 9, stagger: 16, radii: [5, 9, 13], line_width: 0.65,
      offset_y: 9, start_angle: Math.PI, end_angle: Math.PI * 2,
      overdraw_left: 18, overdraw_right: 20, overdraw_bottom: 12,
    },
    rim: 'carved',
    panels: {
      carved: {
        shape: 'bevel', fill: ['#f4c675', '#945031', '#ffd887'], active_fill: ['#fff3aa', '#ff8e27', '#ffd950'],
        stroke: '#321f25', width: 1.65,
        shadow: { y: 2.6, fill: '#1a141d', stroke: '#160f18', width: 2 },
        inner: { x: 2.6, y: 2.7, radius_offset: -1, stroke: '#55352b', width: 1.4 },
      },
    },
    button: {
      radius: 10, inset: 3, face_radius: 8, press_y: 2, text_color: '#fff8d9', text_inset: 23, text_outline: 3,
      decorate(p, x, y, width, height) {
        p.line(x + 12, y + 4, x + width - 12, y + 4, '#fff6bc91', 1.5);
        for (const edge of [x + 8, x + width - 8]) p.gem(edge, y + height / 2, 2, '#fff2aa80');
      },
    },
    buttons: {
      red: { active: true, fill: ['#ffb037', '#f15824', '#b3261b'] },
      blue: { fill: ['#5498aa', '#23667c', '#154051'] },
      jade: { active: true, fill: ['#a7cf3f', '#449741', '#216052'] },
      brown: { fill: ['#795041', '#50333a', '#302534'] },
      gray: { fill: ['#725854', '#594949', '#35303a'] },
    },
  });
  const button = painter.button;
  painter.button = (x, y, width, height, label, hue = 'red', pressed = false, size = 17) =>
    button(x, y, width, height, label, hue, pressed, size);
  return Object.assign(painter, { cream, gold, ink });
};
