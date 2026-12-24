'use strict';

const groups = require('./modules.json');
for (const [group, names] of Object.entries(groups)) {
  const api = require('./' + group);
  for (const name of names) exports[name] = api[name];
}
