/* Android-only file exports. The native bridge is restricted to our HTTPS origin. */
(function () {
  'use strict';
  if (!window.AcademicAndroid || typeof window.AcademicAndroid.postMessage !== 'function') return;
  var jobs = new Map();
  function send(value) { window.AcademicAndroid.postMessage(JSON.stringify(value)); }
  function id() { return 'save-' + crypto.randomUUID(); }
  function save(blob, name) {
    var key = id();
    jobs.set(key, { blob: blob, offset: 0, reading: false });
    send({ type: 'save', id: key, name: name || '学术工作台导出文件', mime: blob.type || 'application/octet-stream', size: blob.size });
  }
  window.AcademicAndroid.onmessage = function (event) {
    var value;
    try { value = JSON.parse(event.data); } catch (_) { return; }
    var job = jobs.get(value.id);
    if (!job) return;
    if (value.type !== 'pull') { jobs.delete(value.id); return; }
    if (job.reading || !Number.isSafeInteger(value.offset) || value.offset !== job.offset || value.offset >= job.blob.size) return;
    job.reading = true;
    job.blob.slice(value.offset, value.offset + 65536).arrayBuffer().then(function (buffer) {
      var bytes = new Uint8Array(buffer), binary = '';
      for (var i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
      job.reading = false; job.offset += bytes.length;
      send({ type: 'chunk', id: value.id, offset: value.offset, data: btoa(binary) });
    }).catch(function () { jobs.delete(value.id); send({ type: 'save-error', id: value.id }); });
  };
  // Keep a reference to each Blob before the application revokes its temporary URL.
  var blobs = new Map(), originalCreate = URL.createObjectURL.bind(URL), originalRevoke = URL.revokeObjectURL.bind(URL);
  URL.createObjectURL = function (blob) { var url = originalCreate(blob); if (blob instanceof Blob) blobs.set(url, blob); return url; };
  URL.revokeObjectURL = function (url) { blobs.delete(url); originalRevoke(url); };
  document.addEventListener('click', function (event) {
    var link = event.target.closest && event.target.closest('a[download]');
    if (!link) return;
    var blob = blobs.get(link.href);
    if (!blob) return;
    event.preventDefault(); event.stopImmediatePropagation();
    save(blob, link.download);
  }, true);
  // Some modules click detached anchors, which do not bubble to document.
  var click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    var blob = this.hasAttribute('download') && blobs.get(this.href);
    if (blob) { save(blob, this.download); return; }
    return click.call(this);
  };
  if (!navigator.clipboard || !navigator.clipboard.writeText) {
    var clipboard = navigator.clipboard || {};
    clipboard.writeText = function (text) { send({ type: 'clipboard', id: id(), text: String(text) }); return Promise.resolve(); };
    try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: clipboard }); } catch (_) { }
  }
})();
