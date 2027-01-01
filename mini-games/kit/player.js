'use strict';
const art = require('./art');
const labels = require('./player-labels.json');

module.exports = function player(options) {
  const { wx, metadata, audio } = options;
  const language = wx.getExtConfigSync().language;
  const words = labels[language] || labels.en;
  const source = typeof metadata.rules === 'string' ? options.rules : metadata.rules;
  const localized = source?.[language] || source?.en;
  const rules = Array.isArray(localized) ? localized : localized?.[metadata.rulesKey || 'rules'] || [];
  let panel = null, page = 0, finger = false, bounds, rows = [], controls = [], stamp = '';
  let discovered = false, hostActions = [];
  const invalidate = () => options.invalidate?.();
  const local = metadata.mode === 'local';
  function close(reason) {
    if (!panel) return;
    panel = null;
    options.closed?.(reason === 'action' ? 'action' : 'cancel');
    if (local) options.resume?.();
    invalidate();
  }
  function open() {
    if (panel) return close();
    if (local) options.pause?.();
    panel = 'menu';
    page = 0;
    invalidate();
  }
  function resize(info) {
    const w = info.windowWidth, h = info.windowHeight;
    const safe = info.safeArea || { left: 0, top: 0, right: w, bottom: h };
    bounds = {
      menu: { x: safe.left + 8, y: safe.top + 8, width: 44, height: 44 },
      close: { x: safe.right - 52, y: safe.top, width: 52, height: 52 },
      content: { x: safe.left, y: safe.top + 60, width: safe.right - safe.left, height: Math.max(1, safe.bottom - safe.top - 60) },
      safe, w, h,
    };
    stamp = '';
  }
  function button(x, y, width, label, run, enabled = true) {
    controls.push({ x, y, width, height: 44, label, run, enabled });
  }
  function actions() {
    const result = options.actions?.();
    const own = result ? result.map((item) => ({ ...item, run() {
      const current = options.actions?.().find((entry) => entry.label === item.label && entry.enabled !== false);
      if (!current) return;
      close('action'); current.run();
    } }))
      : options.finish ? [{ label: words.finish, run() { close('action'); options.finish(); } }] : [];
    return [...own, ...hostActions.map((action) => ({ label: words[action], run() {
      wx.invoke('playerAction', { action }, () => {});
    } }))];
  }
  function wrap(ctx, text, width) {
    const lines = [''];
    for (const token of String(text).match(/[A-Za-zÀ-ÿ0-9'’]+\s*|./gu) || []) {
      if (lines.at(-1) && ctx.measureText(lines.at(-1) + token).width > width) lines.push('');
      lines[lines.length - 1] += token;
    }
    return lines;
  }
  function draw(ctx) {
    if (!discovered) {
      discovered = true;
      wx.invoke?.('playerActions', {}, (reply) => {
        hostActions = Array.isArray(reply?.actions) ? reply.actions.filter((action) => ['shareGame', 'sendGame'].includes(action)) : [];
        invalidate();
      });
    }
    if (!bounds) resize(wx.getWindowInfo());
    const d = art(ctx), { menu, safe, w, h } = bounds;
    ctx.save();
    ctx.setTransform(ctx.canvas.width / w, 0, 0, ctx.canvas.height / h, 0, 0);
    controls = [];
    d.box(menu.x, menu.y, 44, 44, '#202840', 22);
    d.text('···', menu.x + 22, menu.y + 21, 27, '#fff8e6', 38);
    button(menu.x, menu.y, 44, words.menu, open);
    if (panel) {
      d.box(0, 0, w, h, '#101428bb');
      const width = Math.min(380, safe.right - safe.left - 16);
      const x = safe.left + (safe.right - safe.left - width) / 2;
      const top = safe.top + 8;
      const height = Math.max(1, safe.bottom - top - 8);
      const available = Math.max(44, height - 112);
      const y = top + 60;
      d.box(x, top, width, height, '#fff8e6', 20);
      d.text(panel === 'rules' ? words.rules : words.menu, x + width / 2, top + 28, 21, '#202840', width - 32);
      if (panel === 'rules') {
        ctx.font = '600 16px sans-serif';
        rows = rules.flatMap((rule, index) => [...wrap(ctx, (index + 1) + '. ' + rule, width - 36), '']);
        const count = Math.max(1, Math.floor(available / 22));
        const pages = Math.max(1, Math.ceil(rows.length / count));
        page = Math.min(page, pages - 1);
        rows.slice(page * count, (page + 1) * count).forEach((row, i) => d.text(row.trim(), x + 18, y + i * 22, 16, '#202840', width - 36, 'left', 600));
        const third = (width - 32) / 3;
        button(x + 8, top + height - 52, third, words.back, () => { if (page) page--; else panel = 'menu'; });
        button(x + 16 + third, top + height - 52, third, (page + 1) + '/' + pages, () => {}, false);
        button(x + 24 + third * 2, top + height - 52, third, page + 1 < pages ? words.next : words.continue,
          () => { if (page + 1 < pages) page++; else close(); });
      } else {
        const items = [
          { label: words.rules, run() { panel = 'rules'; page = 0; wx.experimental?.progress?.({ help: true }); } },
          { label: words.continue, run: close },
          ...actions(),
          ...(audio ? [
            { label: audio.music ? words.musicOn : words.musicOff, run() { audio.set('music', !audio.music); } },
            ...(options.effects === false ? [] : [{ label: audio.effects ? words.effectsOn : words.effectsOff, run() { audio.set('effects', !audio.effects); } }]),
          ] : []),
        ];
        const count = Math.max(1, Math.floor((height - 116) / 50));
        const pages = Math.max(1, Math.ceil(items.length / count));
        page = Math.min(page, pages - 1);
        items.slice(page * count, (page + 1) * count).forEach((item, i) => button(x + 16, y + i * 50 - 8, width - 32, item.label, item.run, item.enabled !== false));
        if (pages > 1) {
          button(x + 16, top + height - 52, (width - 40) / 2, words.back, () => { page = Math.max(0, page - 1); }, page > 0);
          button(x + 24 + (width - 40) / 2, top + height - 52, (width - 40) / 2, words.next, () => { page = Math.min(pages - 1, page + 1); }, page + 1 < pages);
        }
      }
      for (const control of controls.slice(1)) {
        d.box(control.x, control.y, control.width, 44, control.enabled ? '#e7e9df' : '#f1eee3', 14);
        d.text(control.label, control.x + control.width / 2, control.y + 22, 16, control.enabled ? '#202840' : '#808477', control.width - 16);
      }
    }
    d.box(menu.x, menu.y, 44, 44, '#202840', 22);
    d.text('···', menu.x + 22, menu.y + 21, 27, '#fff8e6', 38);
    const next = JSON.stringify(controls.map(({ run, ...value }) => value));
    if (next !== stamp) {
      stamp = next;
      wx.setPlayerControls?.(controls.filter((c) => c.enabled).map((c) => ({ ...c, run: () => {
        const current = controls.find((value) => value.label === c.label && value.x === c.x && value.y === c.y);
        if (current?.enabled) current.run();
        invalidate();
      } })));
    }
    ctx.restore();
  }
  function touch(kind, x, y) {
    if (kind === 'down') {
      const hit = controls.find((c) => c.enabled && x >= c.x && x <= c.x + c.width && y >= c.y && y <= c.y + c.height);
      finger = !!panel || !!hit;
      if (hit) { hit.run(); invalidate(); }
      return finger;
    }
    const consumed = finger || !!panel;
    if (kind === 'up' || kind === 'cancel') finger = false;
    return consumed;
  }
  resize(wx.getWindowInfo());
  wx.onKeyDown?.((event) => { if (event.key === 'Escape' && !event.repeat) open(); });
  return { resize, draw, touch, open, close, get blocked() { return local && !!panel; }, get opened() { return !!panel; }, get bounds() { return bounds; } };
};
