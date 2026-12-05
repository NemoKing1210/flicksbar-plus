const store = new Map();
let broken = false;

export function GM_getValue(key, fallback) {
  if (broken) throw new Error('GM storage is unavailable');
  return store.has(key) ? store.get(key) : fallback;
}

export function GM_setValue(key, value) {
  if (broken) throw new Error('GM storage is unavailable');
  store.set(key, value);
}

export function GM_registerMenuCommand() {}

export function __reset() {
  store.clear();
  broken = false;
}

export function __break(value = true) {
  broken = value;
}

export function __get(key) {
  return store.get(key);
}

export function __set(key, value) {
  store.set(key, value);
}
