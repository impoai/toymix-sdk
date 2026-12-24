'use strict';
function record(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function own_value(object, key) {
  const descriptor = Object.getOwnPropertyDescriptor(object, key);
  return descriptor && Object.hasOwn(descriptor, 'value') ? descriptor.value : undefined;
}
function places(value) {
  const [fraction, exponent = '0'] = String(value).toLowerCase().split('e');
  return Math.max(0, (fraction.split('.')[1]?.length ?? 0) - Number(exponent));
}
function grid(rule) {
  if (!record(rule)) throw TypeError('Tuning requires a range per key');
  const min = own_value(rule, 'min'), max = own_value(rule, 'max'), step = own_value(rule, 'step');
  const rounding = own_value(rule, 'rounding');
  if (![min, max, step].every(Number.isFinite) || min > max || step <= 0 ||
      (rounding !== undefined && typeof rounding !== 'boolean')) throw RangeError('Invalid tuning range');
  const precision = Math.max(places(min), places(max), places(step));
  if (precision > 15) throw RangeError('Tuning grid exceeds 15 decimal places');
  const scale = 10 ** precision, low = Math.round(min * scale), high = Math.round(max * scale), stride = Math.round(step * scale);
  if (![low, high, stride, high - low].every(Number.isSafeInteger) || stride <= 0 ||
      Math.floor((high - low) / stride) > 1000000000) throw RangeError('Tuning grid exceeds numeric bounds');
  return { min, max, low, stride, scale, last: Math.floor((high - low) / stride), rounding: rounding === true };
}
function selection(value, range) {
  if (!Number.isFinite(value)) return undefined;
  const index = (value * range.scale - range.low) / range.stride;
  if (!range.rounding) return value >= range.min && value <= range.max && Number.isInteger(index) ? value : undefined;
  const nearest = Math.round(index);
  if (nearest < 0 || nearest > range.last) return undefined;
  const canonical = (range.low + nearest * range.stride) / range.scale;
  return Math.abs(value - canonical) <= 16 * Number.EPSILON * Math.max(1, Math.abs(value)) ? canonical : undefined;
}
function read_tuning(source, defaults, schema) {
  if (!record(defaults) || !record(schema)) throw TypeError('Tuning defaults and schema must be records');
  const keys = Object.keys(defaults);
  if (!keys.length || keys.length > 64 || Object.keys(schema).length !== keys.length)
    throw RangeError('Tuning needs 1..64 matching default and schema keys');
  const result = {}, ranges = new Map();
  for (const key of keys) {
    if (!/^[a-zA-Z][a-zA-Z0-9_]{0,63}$/.test(key) || ['constructor', 'prototype'].includes(key))
      throw TypeError('Invalid tuning key');
    const range = grid(own_value(schema, key)), value = own_value(defaults, key);
    if (selection(value, range) === undefined) throw RangeError('Default is outside its tuning grid: ' + key);
    result[key] = value;
    ranges.set(key, range);
  }
  let settings = source;
  try {
    if (record(source) && 'getExtConfigSync' in source) {
      const config = typeof source.getExtConfigSync === 'function' ? source.getExtConfigSync() : null;
      settings = record(config) ? own_value(config, 'tuning') : null;
    }
  } catch { settings = null; }
  if (!record(settings)) return result;
  for (const key of keys) {
    try {
      const value = selection(own_value(settings, key), ranges.get(key));
      if (value !== undefined) result[key] = value;
    } catch {}
  }
  return result;
}
module.exports = { read_tuning };
