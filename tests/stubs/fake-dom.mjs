/**
 * A tiny DOM good enough for `el()`, `iconNode()` and the buttons' unit
 * tests. Real browser behavior is checked in the built userscript; this keeps
 * element structure from drifting.
 */

export function makeElement(localName) {
  const attributes = new Map();
  const classes = new Set();
  const listeners = new Map();
  const node = {
    localName,
    nodeType: 1,
    children: [],
    parentElement: null,
    textContent: '',
    hidden: false,
    disabled: false,
    value: '',
    href: '',
    target: '',
    rel: '',
    type: '',
    title: '',
    style: {},
    append(...nodes) {
      for (const child of nodes) {
        if (typeof child === 'string') {
          this.textContent += child;
          continue;
        }
        child.parentElement = this;
        this.children.push(child);
      }
    },
    remove() {
      const parent = this.parentElement;
      if (!parent) return;
      const index = parent.children.indexOf(this);
      if (index >= 0) parent.children.splice(index, 1);
      this.parentElement = null;
    },
    setAttribute(name, value) {
      attributes.set(name, String(value));
      if (name === 'class') {
        for (const name of String(value).split(/\s+/).filter(Boolean)) classes.add(name);
      }
    },
    getAttribute(name) {
      return attributes.has(name) ? attributes.get(name) : null;
    },
    hasAttribute(name) {
      return attributes.has(name);
    },
    removeAttribute(name) {
      attributes.delete(name);
    },
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(listener);
    },
    removeEventListener(type, listener) {
      const list = listeners.get(type);
      if (!list) return;
      const index = list.indexOf(listener);
      if (index >= 0) list.splice(index, 1);
    },
    dispatchEvent(event) {
      const list = listeners.get(event.type) || [];
      for (const listener of [...list]) listener.call(this, event);
      return !event.defaultPrevented;
    },
    focus() {},
    select() {},
    click() {},
    closest(selector) {
      let current = this;
      while (current) {
        if (selector === '[data-fp-ui]' && current.getAttribute('data-fp-ui') !== null) {
          return current;
        }
        current = current.parentElement;
      }
      return null;
    },
  };
  Object.defineProperty(node, 'className', {
    get: () => [...classes].join(' '),
    set: (value) => {
      classes.clear();
      for (const name of String(value).split(/\s+/).filter(Boolean)) classes.add(name);
    },
  });
  node.classList = {
    add: (...names) => names.forEach((name) => classes.add(name)),
    remove: (...names) => names.forEach((name) => classes.delete(name)),
    toggle: (name, force) => {
      const on = force === undefined ? !classes.has(name) : Boolean(force);
      if (on) classes.add(name);
      else classes.delete(name);
      return on;
    },
    contains: (name) => classes.has(name),
  };
  return node;
}

/** Install the fake `document` as a global before importing UI modules. */
export function installFakeDom() {
  globalThis.document = {
    createElement: makeElement,
    createElementNS: (_namespace, localName) => makeElement(localName),
  };
}
