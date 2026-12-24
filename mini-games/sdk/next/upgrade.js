'use strict';
const { Control, Button } = require('./gui');
const { Vector2 } = require('./math');
const { Signal } = require('./signals');
class UpgradePanel extends Control {
  constructor() {
    super();
    this.chosen = new Signal();
    this.options = [];
    this.locked = true;
    this.row_height = 52;
  }
  set_options(options, wallet = null) {
    const ids = new Set();
    for (const option of options) {
      if (typeof option.id !== 'string' || !option.id || ids.has(option.id) ||
          typeof option.label !== 'string' || !Number.isFinite(option.cost ?? 0) || (option.cost ?? 0) < 0)
        throw TypeError('Invalid upgrade option');
      ids.add(option.id);
    }
    for (const child of this.get_children()) child.free();
    this.options = options.map((option) => ({ ...option }));
    this.wallet = wallet;
    this.locked = false;
    this.options.forEach((option, index) => {
      const button = new Button(option.label);
      button.position = new Vector2(0, index * this.row_height);
      button.size = new Vector2(this.size.x || 240, 46);
      button.pressed.connect(() => this.choose(option.id));
      this.add_child(button);
    });
    this.size = new Vector2(this.size.x || 240, options.length * this.row_height);
  }
  choose(id) {
    const option = this.options.find((item) => item.id === id);
    const cost = option?.cost ?? 0;
    if (this.locked || !option || (option.can_choose && !option.can_choose()) ||
        (cost && (!this.wallet || !Number.isFinite(this.wallet.balance) || this.wallet.balance < cost))) return false;
    this.locked = true;
    if (this.wallet) this.wallet.balance -= cost;
    try {
      if (option.apply?.() === false) {
        if (this.wallet) this.wallet.balance += cost;
        this.locked = false;
        return false;
      }
    } catch (error) {
      if (this.wallet) this.wallet.balance += cost;
      this.locked = false;
      throw error;
    }
    for (const child of this.get_children()) child.disabled = true;
    this.chosen.emit(id, cost);
    return true;
  }
}
module.exports = { UpgradePanel };
