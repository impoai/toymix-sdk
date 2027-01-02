'use strict';

const WIDTH = 320, HEIGHT = 200;
const look = {
  ink: '#202840', paper: '#fffdf6', line: '#8d94a8', good: '#168a5b', bad: '#d8453b', hint: '#f08a00', soft: '#dfe6ea',
  red: '#d8453b', black: '#202840', gold: '#f2b632', wood: '#e9c98f',
};
const clampByte = (n) => Math.max(0, Math.min(255, Math.round(n)));
function shade(color, by) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return color;
  const n = parseInt(color.slice(1), 16), to = by > 0 ? 255 : 0, k = Math.abs(by);
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((c) => clampByte(c + (to - c) * k).toString(16).padStart(2, '0')).join('');
}
function bright(color) {
  if (!/^#[0-9a-f]{6}/i.test(color)) return true;
  const n = parseInt(color.slice(1, 7), 16);
  return (n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 > 150;
}

const icons = {
  apple: ['#e2483d', ['o', 9, 14, 6.5, '*'], ['o', 15, 14, 6.5, '*'], ['l', 'M12 8 Q12 4 15 3', '#7a4b2a', 1.6], ['e', 17, 5.5, 3, 1.6, '#4c9a3f'], ['o', 7.5, 12, 1.6, '+']],
  arrow: ['#f08a00', ['p', 'M3 9 L13 9 L13 4 L21 12 L13 20 L13 15 L3 15 Z', '*']],
  balloon: ['#e2483d', ['e', 12, 9, 6.5, 7.5, '*'], ['p', 'M10.5 18 L13.5 18 L12 16 Z', '-'], ['l', 'M12 18 Q10 21 12 24', '#68708a', 1], ['e', 9.5, 6.5, 1.5, 2.2, '+']],
  bean: ['#c98d4a', ['p', 'M6 6 Q12 2 17 7 Q22 14 16 19 Q10 22 9 16 Q8 13 5 12 Q3 9 6 6 Z', '*'], ['l', 'M9 7 Q14 9 15 15', '-', 1.4]],
  bell: ['#f2b632', ['p', 'M4 18 Q7 16 7 10 Q7 4 12 4 Q17 4 17 10 Q17 16 20 18 Z', '*'], ['o', 12, 20, 2.3, '-'], ['o', 12, 3.3, 1.6, '-']],
  bird: ['#3f8fd2', ['e', 11, 13, 7, 5.4, '*'], ['o', 17, 9, 4, '*'], ['p', 'M20.5 8.5 L24 10 L20.5 11 Z', '#f2b632'], ['p', 'M8 12 Q3 6 2 13 Q6 17 11 15 Z', '-'], ['o', 18, 8.3, 0.9, '#202840']],
  boat: ['#c9673f', ['p', 'M2 15 L22 15 L18 21 L6 21 Z', '*'], ['l', 'M12 15 L12 3', '#6b4a33', 1.5], ['p', 'M13 4 L20 13 L13 13 Z', '#fffdf6'], ['p', 'M11 6 L5 13 L11 13 Z', '#e8eef4']],
  bolt: ['#f2b632', ['p', 'M13 2 L4 14 L11 14 L9 22 L19 9 L12 9 Z', '*']],
  bomb: ['#353c52', ['o', 11, 14, 8, '*'], ['b', 13.5, 4.5, 4, 4, 1, '-'], ['l', 'M16 5 Q18 1 21 4', '#a8713c', 1.5], ['star', 21, 4, 3, '#f2a13a'], ['o', 8.4, 11, 2, '+']],
  book: ['#3f78c9', ['p', 'M12 6 Q7 3 2 5 L2 19 Q7 17 12 20 Z', '*'], ['p', 'M12 6 Q17 3 22 5 L22 19 Q17 17 12 20 Z', '+'], ['l', 'M12 6 L12 20', '-', 1]],
  bottle: ['#5cae8c', ['b', 9.5, 2, 5, 5, 1, '-'], ['p', 'M9.5 7 L14.5 7 Q18 10 18 13 L18 20 Q18 22 16 22 L8 22 Q6 22 6 20 L6 13 Q6 10 9.5 7 Z', '*'], ['b', 8.5, 13, 7, 5, 1, '#fffdf6']],
  box: ['#c9935a', ['p', 'M2 8 L12 3 L22 8 L12 13 Z', '+'], ['p', 'M2 8 L12 13 L12 23 L2 18 Z', '*'], ['p', 'M22 8 L12 13 L12 23 L22 18 Z', '-']],
  brush: ['#d8453b', ['p', 'M15 9 L21 2 L23 4 L17 11 Z', '#a8713c'], ['p', 'M13 9 L17 13 L14 15 L11 12 Z', '#aab2c4'], ['p', 'M11 12 L14 15 Q12 22 3 22 Q7 19 7 16 Q8 12 11 12 Z', '*']],
  bug: ['#4b9b57', ['e', 12, 14, 6, 7.5, '*'], ['o', 12, 6, 3.6, '-'], ['l', 'M12 7 L12 21', '-', 1], ['l', 'M6 11 L2 9 M6 15 L2 16 M18 11 L22 9 M18 15 L22 16', '-', 1.3]],
  button: ['#d8453b', ['e', 12, 17, 10, 4.5, '#68708a'], ['e', 12, 14, 7, 4.2, '-'], ['e', 12, 12, 7, 4.2, '*']],
  cake: ['#f3b7c0', ['b', 3, 12, 18, 9, 2, '*'], ['p', 'M3 14 L3 11 Q3 9 5 9 L19 9 Q21 9 21 11 L21 14 Q18 17 16.5 14 Q14 17 12 14 Q9.5 17 7.5 14 Q5 17 3 14 Z', '#fffdf6'], ['b', 11, 4, 2, 5, 0.5, '#3f8fd2'], ['o', 12, 3, 1.3, '#f2a13a']],
  candy: ['#e25d93', ['o', 12, 12, 6, '*'], ['p', 'M6.5 12 L1 7 L1 17 Z', '-'], ['p', 'M17.5 12 L23 7 L23 17 Z', '-'], ['l', 'M9 8 Q12 12 9 16 M14 7 Q17 12 14 17', '+', 1.5]],
  car: ['#3f78c9', ['p', 'M6 11 L8 6 L16 6 L19 11 Z', '+'], ['b', 2, 11, 20, 7, 2, '*'], ['o', 7, 18, 2.7, '#202840'], ['o', 17, 18, 2.7, '#202840'], ['o', 7, 18, 1, '#dfe6ea'], ['o', 17, 18, 1, '#dfe6ea']],
  cat: ['#f2a13a', ['p', 'M4 11 L4 2 L10 7 Z', '*'], ['p', 'M20 11 L20 2 L14 7 Z', '*'], ['e', 12, 14, 9, 8, '*'], ['o', 8.5, 13, 1.2, '#202840'], ['o', 15.5, 13, 1.2, '#202840'], ['p', 'M10.8 16 L13.2 16 L12 17.5 Z', '#d8453b']],
  chest: ['#a8713c', ['p', 'M3 11 Q3 5 8 5 L16 5 Q21 5 21 11 Z', '+'], ['b', 3, 11, 18, 9, 1, '*'], ['b', 10, 9, 4, 5, 1, '#f2b632']],
  cloud: ['#ffffff', ['o', 7, 14, 4.6, '*'], ['o', 12, 10, 5.6, '*'], ['o', 17.5, 13.5, 4.4, '*'], ['b', 6, 13, 12, 5.6, 2, '*']],
  coin: ['#f2b632', ['o', 12, 12, 9.5, '-'], ['o', 12, 12, 7.6, '*'], ['star', 12, 12, 4.5, '+']],
  cross: ['#d8453b', ['l', 'M5 5 L19 19 M19 5 L5 19', '*', 4]],
  crown: ['#f2b632', ['p', 'M3 19 L2 7 L8 12 L12 4 L16 12 L22 7 L21 19 Z', '*'], ['b', 3, 18, 18, 3, 1, '-'], ['o', 12, 15, 1.4, '#d8453b']],
  cup: ['#e9e1d0', ['l', 'M17 9 Q23 9 22 13 Q21 16 16 15', '*', 2], ['p', 'M4 7 L18 7 Q18 19 13 20 L9 20 Q4 19 4 7 Z', '*'], ['e', 11, 7, 7, 1.8, '#8a5a3a']],
  dog: ['#b98250', ['e', 5, 10, 3, 5.6, '-'], ['e', 19, 10, 3, 5.6, '-'], ['e', 12, 12, 8, 8.5, '*'], ['e', 12, 16, 4.4, 3.4, '+'], ['o', 9, 11, 1.2, '#202840'], ['o', 15, 11, 1.2, '#202840'], ['e', 12, 14.4, 1.8, 1.2, '#202840']],
  door: ['#a8713c', ['b', 5, 2, 14, 21, 1.5, '-'], ['b', 7, 4, 10, 19, 1, '*'], ['o', 15, 14, 1.2, '#f2b632']],
  drop: ['#3f9fd8', ['p', 'M12 2 Q20 12 19 16 Q18 22 12 22 Q6 22 5 16 Q4 12 12 2 Z', '*'], ['e', 9, 16, 1.6, 2.8, '+']],
  drum: ['#d8453b', ['b', 3, 9, 18, 10, 2, '*'], ['e', 12, 19, 9, 3, '-'], ['e', 12, 9, 9, 3.4, '#fffdf6'], ['l', 'M4 2 L11 8 M20 2 L13 8', '#a8713c', 1.6]],
  egg: ['#fff3dc', ['e', 12, 13, 7.5, 9.5, '#e6cfa4'], ['e', 12, 12.6, 6.9, 8.9, '*']],
  eye: ['#3f78c9', ['p', 'M1 12 Q12 1 23 12 Q12 23 1 12 Z', '#fffdf6'], ['l', 'M1 12 Q12 1 23 12 Q12 23 1 12 Z', '#202840', 1.4], ['o', 12, 12, 4.6, '*'], ['o', 12, 12, 2, '#202840']],
  fire: ['#f0702c', ['p', 'M12 2 Q20 9 19 15 Q18 22 12 22 Q6 22 5 15 Q5 11 9 8 Q9 12 11 12 Q13 8 12 2 Z', '*'], ['p', 'M12 11 Q16 15 15 18 Q14 21 12 21 Q9 21 9 17 Q9 15 12 11 Z', '#ffd25a']],
  fish: ['#3a9cb6', ['p', 'M16 12 L23 6 L23 18 Z', '-'], ['e', 10, 12, 8.5, 5.8, '*'], ['o', 6, 10.6, 1.2, '#202840'], ['l', 'M11 9 Q13 12 11 15', '+', 1.3]],
  flag: ['#d8453b', ['l', 'M5 2 L5 23', '#68708a', 2], ['p', 'M6 3 L21 7 L6 12 Z', '*']],
  flower: ['#e25d93', ['o', 12, 5.4, 4, '*'], ['o', 18, 10, 4, '*'], ['o', 15.6, 17, 4, '*'], ['o', 8.4, 17, 4, '*'], ['o', 6, 10, 4, '*'], ['o', 12, 12, 3.6, '#f2b632']],
  frog: ['#58a548', ['o', 7, 7, 3.6, '*'], ['o', 17, 7, 3.6, '*'], ['e', 12, 14, 9.5, 7, '*'], ['o', 7, 6.6, 1.5, '#202840'], ['o', 17, 6.6, 1.5, '#202840'], ['l', 'M7 15 Q12 19 17 15', '-', 1.5]],
  gear: ['#7c8699', ['gear', 12, 12, 10, '*'], ['o', 12, 12, 3.4, '#fffdf6']],
  gem: ['#3aa6c9', ['p', 'M6 4 L18 4 L23 10 L12 22 L1 10 Z', '*'], ['p', 'M6 4 L9 10 L1 10 Z', '+'], ['p', 'M18 4 L15 10 L23 10 Z', '-'], ['p', 'M9 10 L15 10 L12 22 Z', '+']],
  ghost: ['#f4f1ff', ['p', 'M4 22 L4 11 Q4 2 12 2 Q20 2 20 11 L20 22 L16 19 L12 22 L8 19 Z', '*'], ['o', 9, 10, 1.6, '#202840'], ['o', 15, 10, 1.6, '#202840']],
  glass: ['#8fd0e6', ['p', 'M5 3 L19 3 L17 22 L7 22 Z', '#eaf6fb'], ['p', 'M6 10 L18 10 L17 22 L7 22 Z', '*'], ['l', 'M5 3 L7 22 L17 22 L19 3', '#7c8699', 1.2]],
  heart: ['#e2483d', ['p', 'M12 21 Q1 13 2 8 Q3 3 7 3 Q11 3 12 7 Q13 3 17 3 Q21 3 22 8 Q23 13 12 21 Z', '*']],
  house: ['#d99a5b', ['b', 4, 11, 16, 11, 0.5, '*'], ['p', 'M1 12 L12 2 L23 12 Z', '#b6503f'], ['b', 10, 15, 4, 7, 0.5, '-']],
  key: ['#f2b632', ['o', 7, 12, 5.5, '*'], ['o', 7, 12, 2.2, '#fffdf6'], ['b', 12, 10.6, 11, 2.8, 0.5, '*'], ['b', 18, 13, 2, 3.5, 0.3, '*'], ['b', 21, 13, 2, 3, 0.3, '*']],
  kite: ['#8a5cc7', ['p', 'M12 1 L20 9 L12 18 L4 9 Z', '*'], ['p', 'M12 1 L12 18 L4 9 Z', '+'], ['l', 'M12 18 Q16 20 12 22 Q9 23 11 24', '#68708a', 1.2]],
  lamp: ['#ffd25a', ['b', 8, 2, 8, 2.5, 1, '#6b4a33'], ['b', 6, 4.5, 12, 15, 3, '*'], ['b', 8, 19.5, 8, 2.5, 1, '#6b4a33'], ['e', 12, 12, 2.6, 4.6, '#fff6cf']],
  leaf: ['#4c9a3f', ['p', 'M3 21 Q2 6 21 3 Q21 20 8 18 Z', '*'], ['l', 'M4 21 Q10 12 17 7', '-', 1.4]],
  lock: ['#7c8699', ['l', 'M7 11 L7 7 Q7 2 12 2 Q17 2 17 7 L17 11', '-', 2.6], ['b', 4, 10, 16, 12, 2.5, '*'], ['o', 12, 15, 2, '#202840'], ['b', 11.2, 15, 1.6, 4, 0.5, '#202840']],
  magnet: ['#d8453b', ['l', 'M6 4 L6 12 Q6 19 12 19 Q18 19 18 12 L18 4', '*', 5], ['b', 3.5, 2, 5, 4, 0.5, '#dfe6ea'], ['b', 15.5, 2, 5, 4, 0.5, '#dfe6ea']],
  moon: ['#f5df9b', ['p', 'M15 2 Q5 4 5 12 Q5 20 15 22 Q23 21 22 15 Q12 17 12 10 Q12 5 15 2 Z', '*']],
  mouse: ['#9aa2b4', ['o', 7, 7, 4.4, '*'], ['o', 17, 7, 4.4, '*'], ['e', 12, 14, 8, 7.5, '*'], ['o', 9, 13, 1.2, '#202840'], ['o', 15, 13, 1.2, '#202840'], ['o', 12, 17, 1.4, '#e25d93']],
  mountain: ['#7f93a6', ['p', 'M1 21 L9 6 L17 21 Z', '*'], ['p', 'M10 21 L17 10 L23 21 Z', '-'], ['p', 'M9 6 L6.4 11 L9 10 L11.6 11 Z', '#fffdf6']],
  note: ['#202840', ['e', 8, 19, 4.4, 3.2, '*'], ['b', 11, 3, 1.8, 16, 0.3, '*'], ['p', 'M12 3 Q19 5 18 11 Q17 8 12 8 Z', '*']],
  paw: ['#a8713c', ['e', 12, 16, 5.6, 4.8, '*'], ['e', 5, 10.5, 2.2, 3, '*'], ['e', 9.5, 6.5, 2.2, 3, '*'], ['e', 14.5, 6.5, 2.2, 3, '*'], ['e', 19, 10.5, 2.2, 3, '*']],
  pen: ['#3f78c9', ['p', 'M15 3 L21 9 L9 21 L3 15 Z', '*'], ['p', 'M3 15 L9 21 L1 23 Z', '#f0dcb8'], ['p', 'M1.9 20 L4 22.3 L1 23 Z', '#202840']],
  person: ['#3f78c9', ['o', 12, 6, 4.6, '#f3c8a0'], ['p', 'M3 23 Q3 12 12 12 Q21 12 21 23 Z', '*']],
  pin: ['#d8453b', ['p', 'M12 23 Q3 13 4 8 Q5 2 12 2 Q19 2 20 8 Q21 13 12 23 Z', '*'], ['o', 12, 9, 3.2, '#fffdf6']],
  plane: ['#3f78c9', ['p', 'M2 11 L22 3 L15 21 L11 14 Z', '*'], ['p', 'M22 3 L11 14 L9 20 L8 13 Z', '-']],
  plate: ['#ffffff', ['o', 12, 12, 11, '-'], ['o', 12, 12, 10.2, '*'], ['ring', 12, 12, 6.6, '-', 0.9]],
  play: ['#168a5b', ['o', 12, 12, 11, '*'], ['p', 'M9 7 L18 12 L9 17 Z', '#fffdf6']],
  rabbit: ['#e9e4de', ['e', 8.5, 6, 2.4, 6, '*'], ['e', 15.5, 6, 2.4, 6, '*'], ['e', 12, 15, 7.6, 7, '*'], ['o', 9, 14, 1.2, '#202840'], ['o', 15, 14, 1.2, '#202840'], ['o', 12, 17, 1.2, '#e25d93']],
  rock: ['#8a8f9a', ['p', 'M3 19 L5 10 L11 5 L18 7 L22 15 L20 20 Z', '*'], ['p', 'M5 10 L11 5 L13 12 Z', '+']],
  rocket: ['#e9eef4', ['p', 'M12 1 Q18 7 17 17 L7 17 Q6 7 12 1 Z', '*'], ['o', 12, 9, 2.4, '#3f8fd2'], ['p', 'M7 12 L3 19 L7 18 Z', '#d8453b'], ['p', 'M17 12 L21 19 L17 18 Z', '#d8453b'], ['p', 'M9 18 L15 18 L12 24 Z', '#f2a13a']],
  saw: ['#aab2c4', ['gear', 12, 12, 11, '*'], ['o', 12, 12, 5, '+'], ['o', 12, 12, 1.8, '#202840']],
  scissors: ['#7c8699', ['l', 'M7 16 L18 3 M17 16 L6 3', '*', 2.4], ['ring', 6, 19, 3, '#d8453b', 2], ['ring', 18, 19, 3, '#d8453b', 2]],
  shell: ['#f0a58c', ['p', 'M12 21 L2 11 Q4 3 12 3 Q20 3 22 11 Z', '*'], ['l', 'M12 20 L6 6 M12 20 L12 4 M12 20 L18 6', '-', 1.2]],
  shield: ['#3f78c9', ['p', 'M12 2 L21 5 Q21 17 12 22 Q3 17 3 5 Z', '*'], ['p', 'M12 2 L12 22 Q3 17 3 5 Z', '+']],
  skull: ['#e9eef4', ['o', 12, 10, 8.4, '*'], ['b', 8, 15, 8, 6, 1.5, '*'], ['o', 8.8, 10, 2.2, '#202840'], ['o', 15.2, 10, 2.2, '#202840']],
  snail: ['#c98d4a', ['p', 'M2 20 Q3 17 8 18 L18 18 L19 9 Q23 9 22 14 Q22 21 16 21 L3 21 Z', '#e6cf9f'], ['o', 11, 12, 6.6, '*'], ['ring', 11, 12, 3.4, '-', 1.5]],
  snow: ['#8cc8e8', ['l', 'M12 2 L12 22 M3.4 7 L20.6 17 M20.6 7 L3.4 17', '*', 2], ['l', 'M9 4 L12 7 L15 4 M9 20 L12 17 L15 20', '*', 1.6]],
  sound: ['#3f78c9', ['p', 'M2 9 L7 9 L13 4 L13 20 L7 15 L2 15 Z', '*'], ['l', 'M16 8 Q19 12 16 16 M19 5 Q24 12 19 19', '*', 1.8]],
  star: ['#f2b632', ['star', 12, 12.6, 11, '*']],
  sun: ['#f2b632', ['l', 'M12 1 L12 23 M1 12 L23 12 M4 4 L20 20 M20 4 L4 20', '+', 2], ['o', 12, 12, 6.4, '*']],
  sword: ['#c6cede', ['p', 'M20 2 L22 4 L11 16 L8 13 Z', '*'], ['l', 'M6 11 L13 18', '#a8713c', 2.4], ['l', 'M8 16 L3 21', '#6b4a33', 2.8]],
  target: ['#d8453b', ['o', 12, 12, 11, '*'], ['o', 12, 12, 7.6, '#fffdf6'], ['o', 12, 12, 4.2, '*']],
  tick: ['#168a5b', ['l', 'M4 13 L10 19 L21 5', '*', 4]],
  train: ['#c9473f', ['b', 4, 3, 16, 15, 3.5, '*'], ['b', 6.5, 6, 11, 5.5, 1, '#dff0f8'], ['o', 8, 14.6, 1.4, '#f2e08a'], ['o', 16, 14.6, 1.4, '#f2e08a'], ['l', 'M7 18 L4 22 M17 18 L20 22', '#68708a', 1.8]],
  trash: ['#7c8699', ['b', 4, 5, 16, 2.4, 1, '-'], ['b', 9, 2.5, 6, 3, 1, '-'], ['p', 'M5.5 8 L18.5 8 L17 22 L7 22 Z', '*']],
  tree: ['#4c9a3f', ['b', 10.4, 15, 3.2, 8, 0.5, '#8a5a3a'], ['o', 12, 9, 7, '*'], ['o', 7.5, 12.5, 4.5, '-'], ['o', 16.5, 12.5, 4.5, '*']],
  trophy: ['#f2b632', ['l', 'M6 5 Q1 5 3 10 Q4 12 8 12 M18 5 Q23 5 21 10 Q20 12 16 12', '-', 1.8], ['p', 'M6 2 L18 2 Q18 14 12 15 Q6 14 6 2 Z', '*'], ['b', 10.8, 14, 2.4, 5, 0.3, '-'], ['b', 7, 19, 10, 3, 1, '-']],
  umbrella: ['#d8453b', ['l', 'M12 4 L12 19 Q12 22 15 21', '#6b4a33', 1.6], ['p', 'M1 13 Q2 3 12 3 Q22 3 23 13 Q20 10.5 17.5 13 Q15 10.5 12 13 Q9 10.5 6.5 13 Q4 10.5 1 13 Z', '*']],
  wave: ['#3a9cb6', ['p', 'M1 13 Q5 7 9 12 Q13 17 17 12 Q20 8 23 11 L23 21 L1 21 Z', '*']],
  wheel: ['#3f78c9', ['ring', 12, 12, 9.4, '*', 2.6], ['l', 'M12 3 L12 21 M3 12 L21 12 M5.6 5.6 L18.4 18.4 M18.4 5.6 L5.6 18.4', '*', 1.4], ['o', 12, 12, 2.4, '-']],
};

function steps(path) {
  const out = [];
  let at = [0, 0], start = [0, 0];
  for (const [, op, rest] of String(path).matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)) {
    const n = (rest.match(/-?\d*\.?\d+/g) || []).map(Number);
    const size = { M: 2, L: 2, H: 1, V: 1, Q: 4, C: 6, Z: 0 }[op];
    if (op === 'Z') { out.push(['Z']); at = start; continue; }
    for (let i = 0; i + size <= n.length; i += size) {
      const part = n.slice(i, i + size);
      if (op === 'H') at = [part[0], at[1]];
      else if (op === 'V') at = [at[0], part[0]];
      else at = part.slice(-2);
      if (op === 'M') start = i ? start : at;
      out.push(op === 'M' && !i ? ['M', ...at] : op === 'Q' || op === 'C' ? [op, ...part] : ['L', ...at]);
    }
  }
  return out;
}
function trace(ctx, path) {
  ctx.beginPath();
  for (const [op, ...n] of steps(path)) {
    if (op === 'M') ctx.moveTo(...n);
    else if (op === 'L') ctx.lineTo(...n);
    else if (op === 'Q') ctx.quadraticCurveTo(...n);
    else if (op === 'C') ctx.bezierCurveTo(...n);
    else ctx.closePath();
  }
}
function stroke(ctx, color, width, dash) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (dash) ctx.setLineDash?.(dash);
  ctx.stroke();
  if (dash) ctx.setLineDash?.([]);
}

function icon(d, name, x, y, size, color) {
  const [base, ...layers] = icons[name], main = color || base, { ctx } = d;
  const tone = (c) => c === '*' ? main : c === '+' ? shade(main, 0.38) : c === '-' ? shade(main, -0.24) : c;
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 24, size / 24);
  for (const [kind, ...a] of layers) {
    if (kind === 'o') d.ball(a[0], a[1], a[2], tone(a[3]));
    else if (kind === 'e') d.oval(a[0], a[1], a[2], a[3], tone(a[4]));
    else if (kind === 'b') d.box(a[0], a[1], a[2], a[3], tone(a[5]), a[4]);
    else if (kind === 'p') { trace(ctx, a[0]); ctx.fillStyle = tone(a[1]); ctx.fill(); }
    else if (kind === 'l') { trace(ctx, a[0]); stroke(ctx, tone(a[1]), a[2]); }
    else if (kind === 'ring') d.ring(a[0], a[1], a[2], tone(a[3]), a[4]);
    else if (kind === 'star') d.star(a[0], a[1], a[2], tone(a[3]));
    else if (kind === 'gear') {
      const teeth = [];
      for (let i = 0; i < 32; i++) {
        const r = i % 4 < 2 ? a[2] : a[2] * 0.76, t = (i * Math.PI) / 16;
        teeth.push(a[0] + Math.cos(t) * r, a[1] + Math.sin(t) * r);
      }
      d.poly(teeth, tone(a[3]));
    }
  }
  ctx.restore();
}

const suits = {
  h: ['M12 21 Q1 13 2 8 Q3 3 7 3 Q11 3 12 7 Q13 3 17 3 Q21 3 22 8 Q23 13 12 21 Z', look.red],
  d: ['M12 1 L21 12 L12 23 L3 12 Z', look.red],
  s: ['M12 2 Q22 10 21 15 Q20 19 16 18.6 Q14 18 13 16.5 L15 22 L9 22 L11 16.5 Q10 18 8 18.6 Q4 19 3 15 Q2 10 12 2 Z', look.black],
  c: ['M12 2 Q17 2 17 7 Q17 9 16 10.5 Q22 9.6 22 15 Q21 20 17 19 Q14 18.6 13 16.5 L15 22 L9 22 L11 16.5 Q10 18.6 7 19 Q3 20 2 15 Q2 9.6 8 10.5 Q7 9 7 7 Q7 2 12 2 Z', look.black],
};
function suit(d, name, x, y, size) {
  const [path, color] = suits[name], { ctx } = d;
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 24, size / 24);
  trace(ctx, path);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}
function card(d, face, x, y, w) {
  const h = w * 1.4, left = x - w / 2, top = y - h / 2, own = face && typeof face === 'object';
  d.box(left - 1, top - 1, w + 2, h + 2, '#4a526855', w * 0.16 + 1);
  if (face === 'back') {
    d.box(left, top, w, h, '#fffdf6', w * 0.15);
    d.box(left + w * 0.1, top + w * 0.1, w * 0.8, h - w * 0.2, '#3f6fb0', w * 0.1);
    d.line([left + w * 0.28, y, x, top + w * 0.32, left + w * 0.72, y, x, top + h - w * 0.32, left + w * 0.28, y], '#9cc0ea', w * 0.06);
    return;
  }
  if (own) {
    const fill = face.fill || '#fffdf6';
    d.box(left, top, w, h, fill, w * 0.15);
    if (face.icon) icon(d, face.icon, x, face.text == null ? y : y - h * 0.12, w * 0.66, face.color);
    if (face.text != null) d.text(face.text, x, face.icon ? top + h * 0.82 : y, face.size || w * (face.icon ? 0.34 : 0.5), face.ink || (bright(fill) ? look.ink : look.paper), w - 4, 'center', 800);
    return;
  }
  d.box(left, top, w, h, '#fffdf6', w * 0.15);
  if (face === '*' || face === '**') {
    d.star(x, y - w * 0.1, w * 0.34, face === '**' ? look.red : '#68708a');
    d.text('J', left + w * 0.2, top + w * 0.24, w * 0.3, face === '**' ? look.red : '#68708a', 0);
    return;
  }
  const name = face.slice(-1), rank = face.slice(0, -1), color = suits[name][1];
  d.text(rank, left + w * (rank.length > 1 ? 0.35 : 0.28), top + h * 0.22, w * 0.46, color, w * 0.6, 'center', 800);
  suit(d, name, x + w * 0.1, y + h * 0.17, w * 0.56);
}

const pips = { 0: [], 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8], 7: [0, 2, 3, 4, 5, 6, 8], 8: [0, 1, 2, 3, 5, 6, 7, 8], 9: [0, 1, 2, 3, 4, 5, 6, 7, 8] };
function dots(d, n, x, y, size, color) {
  for (const i of pips[n]) d.ball(x + (i % 3 - 1) * size * 0.27, y + (Math.floor(i / 3) - 1) * size * 0.27, size * 0.095, color);
}
function die(d, value, x, y, size, fill = '#fffdf6') {
  d.box(x - size / 2 - 1, y - size / 2 - 1, size + 2, size + 2, '#4a526855', size * 0.22 + 1);
  d.box(x - size / 2, y - size / 2, size, size, fill, size * 0.22);
  const ink = bright(fill) ? look.ink : look.paper;
  if (typeof value === 'number' && pips[value]) dots(d, value, x, y, size, ink);
  else d.text(value, x, y, size * 0.55, ink, size - 4);
}
function domino(d, [a, b], x, y, size, stand) {
  d.at(x, y, 1, 0, () => {
    const w = stand ? size : size * 2, h = stand ? size * 2 : size;
    d.box(-w / 2 - 1, -h / 2 - 1, w + 2, h + 2, '#4a526866', size * 0.18);
    d.box(-w / 2, -h / 2, w, h, '#fffdf6', size * 0.16);
    d.line(stand ? [-size * 0.36, 0, size * 0.36, 0] : [0, -size * 0.36, 0, size * 0.36], look.line, 1.3);
    dots(d, a, stand ? 0 : -size / 2, stand ? -size / 2 : 0, size, look.ink);
    dots(d, b, stand ? 0 : size / 2, stand ? size / 2 : 0, size, look.ink);
  });
}
const numerals = '一二三四五六七八九', honors = { E: ['東', look.ink], S: ['南', look.ink], W: ['西', look.ink], N: ['北', look.ink], C: ['中', look.red], F: ['發', look.good], P: ['', '#3f78c9'] };
function mahjong(d, face, x, y, w) {
  const h = w * 1.36, left = x - w / 2, top = y - h / 2;
  d.box(left - 0.5, top + 1.5, w + 1, h + 1.5, '#4f9a78', w * 0.14);
  d.box(left, top, w, h, face === 'back' ? '#4f9a78' : '#fffdf3', w * 0.14);
  if (face === 'back') return;
  if (honors[face]) {
    const [text, color] = honors[face];
    if (text) d.text(text, x, y, w * 0.72, color, 0, 'center', 800);
    else { d.ctx.beginPath(); d.ctx.rect(left + w * 0.2, top + h * 0.17, w * 0.6, h * 0.66); stroke(d.ctx, color, 1.6); }
    return;
  }
  const n = Number(face[0]), kind = face[1];
  if (kind === 'm') {
    d.text(numerals[n - 1], x, y - h * 0.2, w * 0.5, look.ink, 0, 'center', 800);
    d.text('萬', x, y + h * 0.2, w * 0.5, look.red, 0, 'center', 800);
  } else if (kind === 'f') {
    icon(d, 'flower', x, y, w * 0.72, ['#e25d93', '#f2b632', '#8a5cc7', '#3f8fd2'][(n - 1) % 4]);
  } else {
    for (const i of pips[n]) {
      const px = x + (i % 3 - 1) * w * 0.27, py = y + (Math.floor(i / 3) - 1) * h * 0.27;
      if (kind === 'p') { d.ball(px, py, w * 0.125, '#3f78c9'); d.ball(px, py, w * 0.05, '#fffdf3'); }
      else d.box(px - w * 0.055, py - h * 0.115, w * 0.11, h * 0.23, i === 4 ? look.red : look.good, w * 0.05);
    }
  }
}
const men = {
  P: 'M12 4 Q16 4 16 8 Q16 10 14.4 11.4 Q15 15 18 19 L6 19 Q9 15 9.6 11.4 Q8 10 8 8 Q8 4 12 4 Z',
  R: 'M5 4 L8 4 L8 6 L10.5 6 L10.5 4 L13.5 4 L13.5 6 L16 6 L16 4 L19 4 L19 9 L16.5 11 L17 19 L7 19 L7.5 11 L5 9 Z',
  N: 'M9 3 L12 5 Q19 7 18 19 L7 19 Q7 15 11 12 L7 13.5 L4.5 11 Q6 8 8.4 6.4 Z',
  B: 'M12 2 Q13.5 2 13.3 4 Q17.5 8 16 12 Q15 14 14 14.6 L16 19 L8 19 L10 14.6 Q9 14 8 12 Q6.5 8 10.7 4 Q10.5 2 12 2 Z',
  Q: 'M3 7 L7.5 12 L8 4 L12 11 L16 4 L16.5 12 L21 7 L17.5 19 L6.5 19 Z',
  K: 'M10.8 1 L13.2 1 L13.2 3 L15.2 3 L15.2 5.2 L13.2 5.2 L13.2 7.5 Q20 7 20 12 Q19 16 17 19 L7 19 Q5 16 4 12 Q4 7 10.8 7.5 L10.8 5.2 L8.8 5.2 L8.8 3 L10.8 3 Z',
};
function man(d, code, x, y, size) {
  const { ctx } = d, white = code[0] === 'w';
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.fillStyle = white ? '#fffdf6' : '#2b3247';
  trace(ctx, men[code[1]]);
  ctx.fill();
  stroke(ctx, white ? '#3a4157' : '#0f1424', 1.1);
  ctx.beginPath();
  ctx.roundRect(4.5, 19, 15, 3, 1);
  ctx.fillStyle = white ? '#fffdf6' : '#2b3247';
  ctx.fill();
  stroke(ctx, white ? '#3a4157' : '#0f1424', 1.1);
  ctx.restore();
}
function shape(d, kind, x, y, r, color) {
  if (kind === 'ball') { d.ball(x, y, r, shade(color, -0.2)); d.ball(x, y - r * 0.05, r * 0.92, color); d.ball(x - r * 0.3, y - r * 0.35, r * 0.2, shade(color, 0.55)); }
  else if (kind === 'stone') { d.ball(x, y, r, shade(color, color === '#fffdf6' ? -0.35 : -0.3)); d.ball(x, y, r * 0.9, color); }
  else if (kind === 'ring') d.ring(x, y, r * 0.8, color, Math.max(2, r * 0.26));
  else if (kind === 'star') d.star(x, y, r, color);
  else if (kind === 'square') d.box(x - r * 0.82, y - r * 0.82, r * 1.64, r * 1.64, color, r * 0.25);
  else if (kind === 'diamond') d.poly([x, y - r, x + r, y, x, y + r, x - r, y], color);
  else if (kind === 'up') d.poly([x, y - r, x + r * 0.95, y + r * 0.75, x - r * 0.95, y + r * 0.75], color);
  else if (kind === 'down') d.poly([x, y + r, x + r * 0.95, y - r * 0.75, x - r * 0.95, y - r * 0.75], color);
  else if (kind === 'left') d.poly([x - r, y, x + r * 0.75, y - r * 0.95, x + r * 0.75, y + r * 0.95], color);
  else if (kind === 'right') d.poly([x + r, y, x - r * 0.75, y - r * 0.95, x - r * 0.75, y + r * 0.95], color);
  else if (kind === 'x') { d.line([x - r * 0.6, y - r * 0.6, x + r * 0.6, y + r * 0.6], color, r * 0.34); d.line([x + r * 0.6, y - r * 0.6, x - r * 0.6, y + r * 0.6], color, r * 0.34); }
  else if (kind === 'dot') d.ball(x, y, r * 0.36, color);
}
const shapes = ['ball', 'stone', 'ring', 'star', 'square', 'diamond', 'up', 'down', 'left', 'right', 'x', 'dot'];

function badge(d, good, x, y, r = 13) {
  d.ball(x, y, r + 1.5, '#fffdf6');
  d.ball(x, y, r, good ? look.good : look.bad);
  if (good) d.line([x - r * 0.45, y + r * 0.05, x - r * 0.1, y + r * 0.4, x + r * 0.5, y - r * 0.38], '#fffdf6', r * 0.26);
  else { d.line([x - r * 0.4, y - r * 0.4, x + r * 0.4, y + r * 0.4], '#fffdf6', r * 0.26); d.line([x + r * 0.4, y - r * 0.4, x - r * 0.4, y + r * 0.4], '#fffdf6', r * 0.26); }
}
function hand(d, x, y, size = 30) {
  const { ctx } = d;
  ctx.save();
  ctx.translate(x - size * 0.37, y - size * 0.04);
  ctx.scale(size / 24, size / 24);
  trace(ctx, 'M7 2 Q9 0 11 2 L11 10 Q12 8.6 13.6 9.6 L13.8 10.6 Q15.2 9.4 16.6 10.6 L16.8 11.6 Q19.6 10.8 19.8 13.6 L19.4 18 Q18.6 23 13.6 23 Q9.6 23 7.6 20 L3.6 14.4 Q3.4 12 5.6 12.4 L7 13.8 Z');
  ctx.fillStyle = '#fffdf6';
  ctx.fill();
  stroke(ctx, look.ink, 1.5);
  ctx.restore();
}
function head(d, x1, y1, x2, y2, color, width) {
  const a = Math.atan2(y2 - y1, x2 - x1), n = width * 2.6 + 3, s = 0.5;
  d.poly([x2, y2, x2 - Math.cos(a - s) * n, y2 - Math.sin(a - s) * n, x2 - Math.cos(a + s) * n, y2 - Math.sin(a + s) * n], color);
}
function arrow(d, points, color, width, dash, bend) {
  const { ctx } = d, [x1, y1] = points[0], [x2, y2] = points.at(-1);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  let from = points.at(-2);
  const back = (fx, fy) => { const a = Math.atan2(y2 - fy, x2 - fx), n = width * 1.6 + 2; return [x2 - Math.cos(a) * n, y2 - Math.sin(a) * n]; };
  if (bend && points.length === 2) {
    const length = Math.hypot(x2 - x1, y2 - y1) || 1;
    from = [(x1 + x2) / 2 + ((y2 - y1) / length) * bend, (y1 + y2) / 2 - ((x2 - x1) / length) * bend];
    ctx.quadraticCurveTo(...from, ...back(...from));
  } else {
    for (const p of points.slice(1, -1)) ctx.lineTo(...p);
    ctx.lineTo(...back(...from));
  }
  stroke(ctx, color, width, dash);
  head(d, ...from, x2, y2, color, width);
}

const letters = 'CDEFGAB';
const note = (name) => { const m = /^([A-G])([#b]?)(\d)$/.exec(name); return m && { step: letters.indexOf(m[1]) + Number(m[3]) * 7, sharp: m[2] }; };

function paint(d, items, { words = {}, own = {} } = {}) {
  const spots = new Map(), { ctx } = d;
  const say = (text) => { const s = String(text); return s[0] === '@' ? words[s.slice(1)] ?? s : s; };
  function spot(ref) {
    const [, id, at] = /^([a-z][\w-]*)(?:@(.+))?$/i.exec(ref) || [];
    if (!spots.has(id)) throw Error('Unknown spot ' + ref);
    const found = spots.get(id)(at);
    if (!found || !found.every(Number.isFinite)) throw Error('Unknown spot ' + ref);
    return found;
  }
  function point(at) {
    if (typeof at === 'string') return spot(at).slice(0, 2);
    if (Array.isArray(at) && typeof at[0] === 'string') { const [x, y] = spot(at[0]); return [x + (at[1] || 0), y + (at[2] || 0)]; }
    if (Array.isArray(at) && at.length === 2 && at.every(Number.isFinite)) return at;
    throw Error('Expected a point, got ' + JSON.stringify(at));
  }
  function area(at) {
    if (Array.isArray(at) && at.length === 4 && at.every(Number.isFinite)) return at;
    if (typeof at !== 'string') throw Error('Expected [x, y, width, height] or cells, got ' + JSON.stringify(at));
    const [first, last] = at.split(':'), id = first.split('@')[0];
    const a = spot(first), b = last === undefined ? a : spot(id + '@' + last);
    const left = Math.min(a[0] - a[2] / 2, b[0] - b[2] / 2), top = Math.min(a[1] - a[3] / 2, b[1] - b[3] / 2);
    return [left, top, Math.max(a[0] + a[2] / 2, b[0] + b[2] / 2) - left, Math.max(a[1] + a[3] / 2, b[1] + b[3] / 2) - top];
  }
  const name = (item, find) => { if (item.id) spots.set(item.id, find); };
  const plain = (item, x, y, w, h = w) => name(item, () => [x, y, w, h]);
  function finish(item, path) {
    if (item.fill) { path(); ctx.fillStyle = item.fill; ctx.fill(); }
    if (item.line) { path(); stroke(ctx, item.line, item.width || 2, item.dash && [item.dash === true ? 5 : item.dash, 5]); }
  }
  function line(item, count, size, high, each) {
    const [x, y] = point(item.at), gap = item.gap ?? 4, across = count * size + (count - 1) * gap, left = x - across / 2 + size / 2;
    const lift = (i) => (item.lift || []).includes(i) ? size * 0.34 : 0;
    const place = (i) => [left + i * (size + gap), y - lift(i), size, high];
    name(item, (at) => at === undefined ? [x, y, across, high] : Number(at) < count ? place(Number(at)) : null);
    for (let i = 0; i < count; i++) each(i, ...place(i));
  }
  function cell(token, x, y, w, h) {
    const r = Math.min(w, h) / 2, fill = token.fill;
    if (fill) d.box(x - w / 2, y - h / 2, w, h, fill, token.r ?? Math.min(5, r * 0.3));
    const size = token.scale || 1;
    if (token.shape) shape(d, token.shape, x, y, r * 0.8 * size, token.color || look.ink);
    if (token.icon) icon(d, token.icon, x, y, r * 1.64 * size, token.color);
    if (token.piece) man(d, token.piece, x, y, r * 1.8 * size);
    if (token.die !== undefined) die(d, token.die, x, y, r * 1.6 * size);
    const under = token.shape && token.shape !== 'ring' ? token.color || look.ink : fill || '#ffffff';
    if (token.text !== undefined) d.text(say(token.text), x, y, token.size || r * (String(token.text).length > 2 ? 0.78 : 1.02), token.ink || (bright(under) ? look.ink : look.paper), w - 3, 'center', 800);
    if (token.line) { ctx.beginPath(); ctx.roundRect(x - w / 2 + 1, y - h / 2 + 1, w - 2, h - 2, 4); stroke(ctx, token.line, token.width || 2); }
    if (token.dim) d.box(x - w / 2, y - h / 2, w, h, '#ffffff99', 4);
  }

  const kinds = {
    box(item) {
      const [x, y, w, h] = area(item.box);
      if (item.fill) d.box(x, y, w, h, item.fill, item.r || 0);
      if (item.line) { ctx.beginPath(); ctx.roundRect(x, y, w, h, item.r || 0); stroke(ctx, item.line, item.width || 2, item.dash && [5, 5]); }
      plain(item, x + w / 2, y + h / 2, w, h);
    },
    ball(item) {
      const [x, y] = point(item.ball), r = item.r ?? 12;
      if (item.fill || !item.line) shape(d, item.flat ? 'flat' : 'ball', x, y, r, item.fill || look.red);
      if (item.flat && item.fill) d.ball(x, y, r, item.fill);
      if (item.line) d.ring(x, y, r, item.line, item.width || 2);
      if (item.text !== undefined) d.text(say(item.text), x, y, item.size || r, item.ink || (bright(item.fill || look.red) ? look.ink : look.paper), r * 1.8);
      plain(item, x, y, r * 2);
    },
    oval(item) {
      const [x, y, rx, ry] = item.oval;
      finish(item, () => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, d.tau); });
      plain(item, x, y, rx * 2, ry * 2);
    },
    poly(item) {
      finish(item, () => { ctx.beginPath(); ctx.moveTo(item.poly[0], item.poly[1]); for (let i = 2; i < item.poly.length; i += 2) ctx.lineTo(item.poly[i], item.poly[i + 1]); ctx.closePath(); });
    },
    path(item) { finish(item, () => trace(ctx, item.path)); },
    lines(item) {
      ctx.beginPath();
      ctx.moveTo(item.lines[0], item.lines[1]);
      for (let i = 2; i < item.lines.length; i += 2) ctx.lineTo(item.lines[i], item.lines[i + 1]);
      stroke(ctx, item.color || look.ink, item.width || 3, item.dash && [item.dash === true ? 5 : item.dash, 6]);
    },
    join(item) {
      const points = item.join.map(point);
      ctx.beginPath();
      points.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p));
      stroke(ctx, item.color || look.ink, item.width || 3, item.dash && [5, 6]);
    },
    ring(item) {
      const [x, y] = point(item.ring), turn = (v) => (v * Math.PI) / 180;
      ctx.beginPath();
      ctx.arc(x, y, item.r || 14, turn(item.from ?? 0), turn(item.to ?? 360));
      stroke(ctx, item.color || look.ink, item.width || 3, item.dash && [5, 6]);
      plain(item, x, y, (item.r || 14) * 2);
    },
    text(item) {
      const [x, y] = point(item.at);
      d.text(say(item.text), x, y, item.size || 16, item.color || look.ink, item.max ?? 300, item.align || 'center', item.weight || 700);
      plain(item, x, y, item.size || 16);
    },
    say(item) {
      const [x, y] = point(item.at), text = say(item.say), size = item.size || 14;
      ctx.font = '700 ' + size + 'px sans-serif';
      const most = item.max || 150, w = Math.min(most, ctx.measureText(text).width) + 16, h = size + 12;
      const left = Math.max(3, Math.min(WIDTH - w - 3, x - w / 2));
      d.box(left, y - h / 2, w, h, item.fill || look.ink, h / 2);
      d.text(text, left + w / 2, y, size, item.ink || (bright(item.fill || look.ink) ? look.ink : look.paper), most, 'center', 700);
      plain(item, left + w / 2, y, w, h);
    },
    icon(item) { const [x, y] = point(item.at), size = item.size || 32; icon(d, item.icon, x, y, size, item.color); plain(item, x, y, size); },
    shape(item) { const [x, y] = point(item.at), r = (item.size || 28) / 2; shape(d, item.shape, x, y, r, item.color || look.ink); plain(item, x, y, r * 2); },
    piece(item) { const [x, y] = point(item.at), size = item.size || 34; man(d, item.piece, x, y, size); plain(item, x, y, size); },
    face(item) {
      const [x, y] = point(item.at), r = item.r || 18;
      d.ball(x, y, r, item.color || look.gold);
      d.face(x, y - r * 0.05, r * 0.8, item.face === 'sad');
      plain(item, x, y, r * 2);
    },
    grid(item) {
      const [x, y, size] = item.grid, [w, h] = Array.isArray(size) ? size : [size, size], rows = item.rows.map((row) => Array.isArray(row) ? row : [...row]);
      const columns = Math.max(...rows.map((row) => row.length)), style = item.style || 'tiles', gap = style === 'tiles' ? item.gap ?? 2 : 0;
      const at = (c, r) => [x + (c + 0.5) * w, y + (r + 0.5) * h, w, h];
      name(item, (ref) => {
        if (ref === undefined) return [x + (columns * w) / 2, y + (rows.length * h) / 2, columns * w, rows.length * h];
        const [c, r] = ref.split(',').map(Number);
        return c >= 0 && r >= 0 && c < columns && r < rows.length ? at(c, r) : null;
      });
      if (item.board) d.box(x - 4, y - 4, columns * w + 8, rows.length * h + 8, item.board, 7);
      rows.forEach((row, r) => row.forEach((mark, c) => {
        if (mark === ' ' || style === 'cross' || style === 'none') return;
        const [cx, cy] = at(c, r), base = style === 'check' && (c + r) % 2 ? item.alt || '#b58863' : item.base || (style === 'check' ? '#f0d9b5' : '#ffffffcc');
        d.box(cx - w / 2 + gap / 2, cy - h / 2 + gap / 2, w - gap, h - gap, base, gap ? Math.min(5, w * 0.16) : 0);
      }));
      if (style === 'cells' || style === 'cross') {
        const inset = style === 'cross' ? 0.5 : 0, color = item.ink || '#6b5b45';
        for (let c = 0; c <= columns - inset * 2; c++) d.line([x + (c + inset) * w, y + inset * h, x + (c + inset) * w, y + (rows.length - inset) * h], color, 1.2);
        for (let r = 0; r <= rows.length - inset * 2; r++) d.line([x + inset * w, y + (r + inset) * h, x + (columns - inset) * w, y + (r + inset) * h], color, 1.2);
      }
      rows.forEach((row, r) => row.forEach((mark, c) => {
        if (mark === ' ' || mark === '.') { if (!item.key?.[mark]) return; }
        const token = item.key?.[mark] ?? { text: mark }, [cx, cy] = at(c, r);
        cell(token, cx, cy, w - gap, h - gap);
      }));
    },
    cards(item) { const w = item.w || 34; line(item, item.cards.length, w, w * 1.4, (i, x, y) => { card(d, item.cards[i], x, y, w); if ((item.dim || []).includes(i)) d.box(x - w / 2, y - w * 0.7, w, w * 1.4, '#ffffffa8', w * 0.15); }); },
    dice(item) { const w = item.size || 32; line(item, item.dice.length, w, w, (i, x, y) => die(d, item.dice[i], x, y, w, (item.keep || []).includes(i) ? '#ffe08a' : item.fill)); },
    mahjong(item) { const w = item.w || 26; line({ gap: 1, ...item }, item.mahjong.length, w, w * 1.36, (i, x, y) => mahjong(d, item.mahjong[i], x, y, w)); },
    domino(item) { const size = item.size || 26, w = item.stand ? size : size * 2; line(item, item.domino.length, w, item.stand ? size * 2 : size, (i, x, y) => domino(d, item.domino[i], x, y, size, item.stand)); },
    tiles(item) {
      const w = item.w || 30, h = item.h || w;
      line(item, item.tiles.length, w, h, (i, x, y) => {
        const face = item.tiles[i], token = face && typeof face === 'object' ? face : { text: face };
        cell({ fill: item.fill || '#fffdf6', line: item.line, width: 1.5, ink: item.ink, ...token }, x, y, w, h);
      });
    },
    icons(item) { const size = item.size || 26; line(item, item.icons.length, size, size, (i, x, y) => { const one = item.icons[i], [name, color] = Array.isArray(one) ? one : [one, item.color]; if (name) icon(d, name, x, y, size, color); }); },
    hearts(item) {
      const [now, most] = item.hearts, size = item.size || 20;
      line(item, most, size, size, (i, x, y) => icon(d, 'heart', x, y, size, i < now ? item.color || look.red : '#c4c9d4'));
    },
    stars(item) {
      const [now, most] = item.stars, size = item.size || 26;
      line(item, most, size, size, (i, x, y) => d.star(x, y, size / 2, i < now ? item.color || look.gold : '#c4c9d4'));
    },
    bar(item) {
      const [x, y] = point(item.at), w = item.w || 120, h = item.h || 14, part = Math.max(0, Math.min(1, item.bar));
      d.box(x - w / 2, y - h / 2, w, h, item.base || '#c9d0da', h / 2);
      if (part) d.box(x - w / 2, y - h / 2, Math.max(h, w * part), h, item.color || look.good, h / 2);
      if (item.goal !== undefined) d.line([x - w / 2 + w * item.goal, y - h / 2 - 4, x - w / 2 + w * item.goal, y + h / 2 + 4], look.ink, 2.4);
      name(item, (at) => at === undefined ? [x, y, w, h] : [x - w / 2 + w * Number(at), y, 4, h]);
    },
    clock(item) {
      const [x, y] = point(item.at), r = item.r || 17, part = Math.max(0, Math.min(1, item.clock));
      d.ball(x, y, r, '#fffdf6');
      d.ring(x, y, r, '#c9d0da', 4);
      if (part) d.ring(x, y, r, item.color || look.hint, 4, -Math.PI / 2, d.tau * part - Math.PI / 2);
      if (item.text !== undefined) d.text(say(item.text), x, y, r * 0.95, look.ink, r * 1.7);
      else { d.line([x, y, x, y - r * 0.6], look.ink, 2); d.line([x, y, x + r * 0.42, y], look.ink, 2); }
      plain(item, x, y, r * 2);
    },
    keys(item) {
      const [x, y] = point(item.at), [first, count] = item.keys, base = note(first).step, w = item.w || 22, h = item.h || 74, down = item.down || [], names = item.names || {};
      const left = x - (count * w) / 2, top = y - h / 2, black = (step) => ![2, 6].includes(step % 7);
      const white = (step) => letters[step % 7] + Math.floor(step / 7);
      const place = (key) => {
        const n = note(key);
        if (!n) return null;
        const step = n.sharp === 'b' ? n.step - 1 : n.step, i = step - base;
        if (i < 0 || i >= count) return null;
        return n.sharp ? [left + (i + 1) * w, top + h * 0.3, w * 0.62, h * 0.6] : [left + (i + 0.5) * w, top + h * 0.78, w, h];
      };
      name(item, (at) => at === undefined ? [x, y, count * w, h] : place(at));
      const paintKey = (key, kx, ky, kw, kh, color) => { d.box(kx, ky, kw, kh, down.includes(key) ? item.color || '#ffc24a' : color, 3); };
      for (let i = 0; i < count; i++) {
        const key = white(base + i);
        d.box(left + i * w, top, w, h, '#5d6578', 3);
        paintKey(key, left + i * w + 0.8, top + 0.8, w - 1.6, h - 1.6, '#fffdf6');
        if (names[key]) d.text(say(names[key]), left + (i + 0.5) * w, top + h - 11, Math.min(12, w * 0.6), look.ink, w);
      }
      for (let i = 0; i < count - 1; i++) {
        if (!black((base + i) % 7)) continue;
        const key = white(base + i).replace(/(\d)$/, '#$1'), flat = white(base + i + 1).replace(/(\d)$/, 'b$1');
        paintKey(down.includes(flat) ? flat : key, left + (i + 1) * w - w * 0.31, top, w * 0.62, h * 0.6, '#262d40');
      }
    },
    staff(item) {
      const [x, y] = point(item.at), w = item.w || 200, gap = item.gap || 9, bass = item.clef === 'bass', bottom = bass ? 18 : 30, notes = item.staff;
      for (let i = -2; i <= 2; i++) d.line([x - w / 2, y + i * gap, x + w / 2, y + i * gap], '#5d6578', 1.2);
      const clef = item.clef === 'none' ? 0 : 26, left = x - w / 2 + clef + 14, span = (w - clef - 22) / Math.max(1, notes.length);
      if (clef) {
        const cx = x - w / 2 + 14;
        if (bass) { ctx.beginPath(); ctx.moveTo(cx - 6, y + gap * 1.2); ctx.quadraticCurveTo(cx + 9, y - gap * 0.1, cx + 5, y - gap * 1.5); ctx.quadraticCurveTo(cx - 2, y - gap * 2.5, cx - 6, y - gap); stroke(ctx, look.ink, 2.2); d.ball(cx - 4, y - gap, 2.6, look.ink); d.ball(cx + 11, y - gap * 1.5, 1.6, look.ink); d.ball(cx + 11, y - gap * 0.5, 1.6, look.ink); }
        else { ctx.beginPath(); ctx.moveTo(cx + 1, y + gap); ctx.quadraticCurveTo(cx - 8, y + gap, cx - 7, y + gap * 1.7); ctx.quadraticCurveTo(cx - 3, y + gap * 2.5, cx + 4, y + gap * 2); ctx.quadraticCurveTo(cx + 10, y + gap * 0.6, cx, y + gap * 0.3); ctx.quadraticCurveTo(cx - 13, y + gap, cx - 9, y + gap * 2.2); ctx.moveTo(cx + 1, y + gap * 3.2); ctx.lineTo(cx - 1, y - gap * 2.2); ctx.quadraticCurveTo(cx + 2, y - gap * 3.4, cx + 4, y - gap * 2.2); ctx.quadraticCurveTo(cx + 3, y - gap * 0.9, cx - 7, y + gap * 0.3); stroke(ctx, look.ink, 1.9); }
      }
      const place = (i) => { const n = note(Array.isArray(notes[i]) ? notes[i][0] : notes[i]); return [left + span * i + span / 2 - 6, n ? y + 2 * gap - (n.step - bottom) * gap / 2 : y, 16, 14]; };
      name(item, (at) => at === undefined ? [x, y, w, gap * 4] : Number(at) < notes.length ? place(Number(at)) : null);
      notes.forEach((value, i) => {
        const [key, beats = 1, color = look.ink] = Array.isArray(value) ? value : [value], n = note(key), [nx, ny] = place(i), r = gap * 0.58;
        if (!n) {
          if (beats >= 2) d.box(nx - 6, beats >= 4 ? y - gap : y - gap / 2, 12, gap / 2, color);
          else { ctx.beginPath(); ctx.moveTo(nx - 3, y - gap * 1.3); ctx.lineTo(nx + 3, y - gap * 0.4); ctx.lineTo(nx - 3, y + gap * 0.3); ctx.lineTo(nx + 4, y + gap * 1.3); stroke(ctx, color, 2.2); }
          return;
        }
        for (let k = y + 3 * gap; k <= ny + 1; k += gap) d.line([nx - 10, k, nx + 10, k], '#5d6578', 1.2);
        for (let k = y - 3 * gap; k >= ny - 1; k -= gap) d.line([nx - 10, k, nx + 10, k], '#5d6578', 1.2);
        if (n.sharp) d.text(n.sharp === '#' ? '♯' : '♭', nx - r * 2.5, ny, gap * 1.7, color, 0);
        ctx.beginPath(); ctx.ellipse(nx, ny, r * 1.25, r * 0.95, -0.35, 0, d.tau);
        if (beats >= 2) stroke(ctx, color, 2); else { ctx.fillStyle = color; ctx.fill(); }
        const up = ny > y;
        if (beats < 4) {
          const sx = nx + (up ? r * 1.1 : -r * 1.1), end = ny + (up ? -1 : 1) * gap * 3.3;
          d.line([sx, ny, sx, end], color, 1.7);
          const way = up ? 1 : -1;
          for (let k = 0; k < (beats < 0.5 ? 2 : beats < 1 ? 1 : 0); k++) {
            const fy = end + way * k * 6;
            ctx.beginPath(); ctx.moveTo(sx, fy); ctx.quadraticCurveTo(sx + 9, fy + way * 5, sx + 6, fy + way * 13); stroke(ctx, color, 2);
          }
        }
        if (beats === 3 || beats === 1.5 || beats === 0.75) d.ball(nx + r * 2.2, ny - 2, 1.8, color);
      });
    },
    button(item) {
      const [x, y] = point(item.at), w = item.w || 92, h = item.h || 30, fill = item.fill || look.ink;
      d.box(x - w / 2, y - h / 2, w, h, fill, item.r ?? h / 2);
      d.text(say(item.button), x, y, item.size || 15, item.ink || (bright(fill) ? look.ink : look.paper), w - 12);
      plain(item, x, y, w, h);
    },
    phone(item) {
      const [x, y] = point(item.at), size = item.size || 60;
      d.at(x, y, 1, ((item.phone || 0) * Math.PI) / 180, () => { d.box(-size * 0.28, -size / 2, size * 0.56, size, look.ink, 7); d.box(-size * 0.23, -size * 0.43, size * 0.46, size * 0.86, item.fill || '#bfe3ef', 4); });
      plain(item, x, y, size);
    },
    tap(item) {
      const [x, y] = point(item.tap);
      d.ring(x, y, 15, '#fffdf6', 5);
      d.ring(x, y, 15, look.hint, 2.6);
      hand(d, x, y, item.size || 30);
    },
    hold(item) {
      const [x, y] = point(item.hold);
      for (const r of [11, 18]) { d.ring(x, y, r, '#fffdf6', 5); d.ring(x, y, r, look.hint, 2.6); }
      hand(d, x, y, item.size || 30);
    },
    drag(item) {
      const points = item.drag.map(point), color = item.color || look.hint;
      d.ring(...points[0], 12, '#fffdf6', 5);
      d.ring(...points[0], 12, color, 2.6);
      arrow(d, points, '#fffdf6', 6.5, null, item.bend);
      arrow(d, points, color, 3.4, [7, 6], item.bend);
      if (item.hand !== false) hand(d, points.at(-1)[0] + 4, points.at(-1)[1] + 4, item.size || 28);
    },
    arrow(item) { arrow(d, item.arrow.map(point), item.color || look.ink, item.width || 3.2, item.dash && [6, 6], item.bend); },
    mark(item) { const [x, y] = point(item.mark), r = item.r || 18; d.ring(x, y, r, '#fffdf6', 5.5); d.ring(x, y, r, item.color || look.hint, 3); },
    frame(item) {
      const [x, y, w, h] = area(item.frame), out = item.out ?? 2, trace = () => { ctx.beginPath(); ctx.roundRect(x - out, y - out, w + out * 2, h + out * 2, item.r ?? 6); };
      trace(); stroke(ctx, '#fffdf6', (item.width || 3.2) + 2.8);
      trace(); stroke(ctx, item.color || look.hint, item.width || 3.2, item.dash && [6, 5]);
    },
    yes(item) { badge(d, true, ...point(item.yes), item.r); },
    no(item) { badge(d, false, ...point(item.no), item.r); },
    then(item) { const [x, y] = point(item.then); d.ball(x, y, 14, '#fffdf6'); d.poly([x - 5, y - 8, x + 8, y, x - 5, y + 8], item.color || look.ink); },
    halves(item) {
      item.halves.forEach((kind, i) => {
        if (kind === 'yes' || kind === 'no') {
          d.box(i * WIDTH / 2 + 3, 3, WIDTH / 2 - 6, HEIGHT - 6, kind === 'yes' ? '#2fae7a2e' : '#e0564c2e', 10);
          badge(d, kind === 'yes', i * WIDTH / 2 + 20, 20, 12);
        }
      });
      if (item.halves[0] === 'before') kinds.then({ then: [WIDTH / 2, HEIGHT / 2] });
      else d.line([WIDTH / 2, 14, WIDTH / 2, HEIGHT - 14], '#5d657855', 1.6);
    },
    row(item) {
      const [dx, dy] = item.step;
      for (let i = 0; i < item.n; i++) d.at(dx * i, dy * i, 1, 0, () => draw(item.row));
    },
    group(item) {
      const [x, y] = point(item.at || [0, 0]);
      d.at(x, y, item.scale || 1, ((item.turn || 0) * Math.PI) / 180, () => { ctx.globalAlpha *= item.alpha ?? 1; item.group.forEach(draw); });
    },
    own(item) {
      const draws = own[item.own];
      if (typeof draws !== 'function') throw Error('Unknown own picture ' + item.own);
      const [x, y] = point(item.at || [0, 0]);
      d.at(x, y, item.scale || 1, ((item.turn || 0) * Math.PI) / 180, () => draws(d, ...(item.with || [])));
      plain(item, x, y, item.size || 30);
    },
  };
  function draw(item) {
    const kind = Object.keys(item).find((key) => Object.hasOwn(kinds, key) && key !== 'text') ?? ('text' in item ? 'text' : null);
    if (!kind) throw Error('Unknown item ' + JSON.stringify(item).slice(0, 80));
    kinds[kind](item);
  }
  items.forEach(draw);
  return spots;
}

module.exports = { WIDTH, HEIGHT, look, icons, suits, men, shapes, paint, icon, hand, badge, card, die, mahjong, domino, man };
