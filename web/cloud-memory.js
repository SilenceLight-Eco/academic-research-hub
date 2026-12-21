// No browser persistence. The embedded pipeline shares only its parent's current map.
(function () {
  class Memory {
    constructor(values) { this.values = values || new Map(); }
    getItem(key) { return this.values.get(key) ?? null; }
    setItem(key,value) { this.values.set(key,String(value)); }
    removeItem(key) { this.values.delete(key); }
    reset() { this.values.clear(); this.values = new Map(); }
  }
  const pipeline = document.currentScript.hasAttribute('data-pipeline');
  if (pipeline && window.parent === window) location.replace('workbench.html');
  window.workbenchMemory = new Memory(pipeline ? window.parent.workbenchMemory?.values : null);
})();
