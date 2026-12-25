/* Static GitHub Pages adapter: keeps the core workbench data in Supabase. */
(function () {
  'use strict';
  const localStorage = window.workbenchMemory, Storage = localStorage.constructor;

  var url = 'https://gqopwqpysoixcgdacurx.supabase.co';
  var key = 'sb_publishable_83K9_IrwPtRpagaYZqEvxw_nOsYpEZs';
  var client = window.supabase.createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    global: { fetch: window.__academicFetchWithTimeout ? window.__academicFetchWithTimeout(window.__nativeFetch) : window.__nativeFetch }
  });
  // Exposed so the workbench waits until the saved session has been restored.
  window.__academicAuthReady = client.auth.getSession();
  // MyMemory uses this contact email to apply its higher daily usage limit.
  // Return an empty string when signed out so callers can use anonymous access.
  window.__academicGetCurrentUserEmail = async function () {
    await window.__academicAuthReady;
    var result = await client.auth.getSession();
    return result && result.data && result.data.session && result.data.session.user
      ? String(result.data.session.user.email || '')
      : '';
  };
  if (window.createMemberAdmin) window.memberAdmin = window.createMemberAdmin(client);
  if (window.createDraftStore) window.cloudDrafts = window.createDraftStore(client);
  if (window.createStoragePanel) window.academicStoragePanel = window.createStoragePanel(client, window.cloudDrafts,
    owner => owner === cacheOwner ? workspaceBasePayload : null);
  window.academicTitles = async function(owner,titles,rows,replace){
    const {data,error}=await client.rpc('tracker_translations_v1',{
      p_owner:owner,p_titles:titles,p_rows:rows,p_replace:replace
    });
    if(error||!Array.isArray(data))throw Error('译文同步失败');
    return data;
  };
  window.academicVault = async function(owner,payload,signal){
    const session=(await client.auth.getSession()).data.session;
    if(!owner||session?.user?.id!==owner)throw Error('请重新登录工作台');
    const r=await window.__nativeFetch(url+'/functions/v1/ai-vault',{
      method:'POST',signal:signal||AbortSignal.timeout(15000),redirect:'error',credentials:'omit',
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token,apikey:key},
      body:JSON.stringify(payload)
    });
    if(!r.ok)throw Error(r.status===401?'登录已失效，请重新登录':r.status===400?'请检查密钥或模型格式':'云端密钥服务暂不可用');
    return r.json();
  };
  window.__academicTrackerHealth = async function (owner) {
    var rows = [];
    for (var offset = 0; ; offset += 500) {
      var result = await client.from('journal_subscriptions')
        .select('id,enabled,created_at,last_success_at,last_checked_at,last_error,last_sync_details')
        .eq('user_id', owner).order('id').range(offset, offset + 499);
      if (result.error) throw result.error;
      rows = rows.concat(result.data);
      if (result.data.length < 500) return rows;
    }
  };
  window.__academicJournalTracker = async function (payload) {
    var sessionResult = await client.auth.getSession();
    var session = sessionResult && sessionResult.data && sessionResult.data.session;
    if (!session) throw new Error('请先登录后使用文献追踪');
    var result = await window.__nativeFetch(url + '/functions/v1/journal-tracker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + session.access_token, 'apikey': key },
      body: JSON.stringify(payload || { action: 'list' })
    });
    var data = await result.json().catch(function () { return {}; });
    if (!result.ok || !data.ok) throw new Error(data.error || '文献追踪服务暂时不可用');
    return data;
  };
  client.auth.onAuthStateChange(function (event) { if (event === 'PASSWORD_RECOVERY') { window.__academicPasswordRecovery = true; window.dispatchEvent(new CustomEvent('academic-password-recovery')); } });
  var workspace = null;
  var workspaceRevision = null;
  var workspaceRevisionKnown = false;
  var workspaceRowExists = false;
  var workspaceBasePayload = null;
  var workspaceSessionGeneration = 0;
  var workspaceLoadPromise = null;
  var workspaceWriteChain = Promise.resolve();
  var pendingWorkspaceConflict = null;
  var activeWritePayload = null;
  var activeWriteRevision = null;
  var applyingBrowserSnapshot = false;
  var saveTimer = null;
  var saveRetryAttempt = 0;
  var focusKeys = ['wb_minutes_by_day','academic-workbench-easyscholar-ranks-v1','academic-workbench-variable-collapsed-v2','academic-workbench-journal-categories-collapsed-v1','academic-workbench-tracker-collapsed-v1','academic-workbench-reference-citation-style-v1','tracker-title-engine','academic-workbench-theme', 'wb_pomo_counts', 'wb_focus_preset', 'wb_focus_log', 'wb_focus_state'];
  var researchHubKeys = ['research-hub-crossref-email', 'research-hub-crossref-citations-v1', 'research-hub-stages-v1', 'research-hub-fields-v1', 'research-hub-cards-v1', 'research-hub-theme', 'research-hub-unassigned-data-code-v1', 'academic-workbench-tracker-display-v1', 'academic-workbench-journal-categories-v1', 'academic-workbench-journal-category-order-v1', 'academic-workbench-journal-category-colors-v1'];
  var cacheOwnerKey = 'academic-workbench-cache-owner-v1';
  var cacheOwner;
  window.__academicStaticAccountIsolation = true;
  function activateAccountCache(user) {
    var nextOwner = user ? String(user.id) : 'guest';
    if (cacheOwner === nextOwner && localStorage.getItem(cacheOwnerKey) === nextOwner) return;
    localStorage.reset();
    var changed = cacheOwner !== undefined && cacheOwner !== nextOwner;
    cacheOwner = nextOwner;
    localStorage.setItem(cacheOwnerKey, nextOwner);
    resetWorkspaceSession();
    if (changed) window.dispatchEvent(new CustomEvent('academic-account-changed'));
  }

  function response(data, status) { return new Response(JSON.stringify(data), { status: status || 200, headers: { 'Content-Type': 'application/json' } }); }
  function nowId() { return Date.now(); }
  function nowText() { return new Date().toLocaleString('sv-SE').slice(0, 16).replace('T', ' '); }
  function variableImportFields(item) {
    var fields = {};
    ['name', 'role', 'paper', 'definition', 'measure', 'measureReferences', 'source'].forEach(function (key) {
      fields[key] = item && Object.prototype.hasOwnProperty.call(item, key) ? cloneValue(item[key]) : { __variableImportMissing: true };
    });
    return fields;
  }
  function variableImportFingerprint(value) {
    var text = JSON.stringify(value);
    var hashA = 2166136261, hashB = 5381;
    for (var i = 0; i < text.length; i += 1) { var code = text.charCodeAt(i); hashA = Math.imul(hashA ^ code, 16777619); hashB = Math.imul(hashB ^ code, 2246822519); }
    return text.length + ':' + (hashA >>> 0).toString(36) + ':' + (hashB >>> 0).toString(36);
  }
  function dateText() { return new Date().toISOString().slice(0, 10); }
  function nextRevision(previous) {
    var timestamp = Date.now();
    var previousTime = Date.parse(previous || '');
    if (!isNaN(previousTime) && timestamp <= previousTime) timestamp = previousTime + 1;
    return new Date(timestamp).toISOString();
  }
  function copyPayload(payload) { return JSON.parse(JSON.stringify(payload || {})); }
  function cloneValue(value) { return value === undefined ? undefined : JSON.parse(JSON.stringify(value)); }
  function variableInstrumentValues(entry) {
    var values = Array.isArray(entry && entry.instrumentVariables)
      ? entry.instrumentVariables.slice(0, 30).map(function (value) { return String(value || '').slice(0, 20000); })
      : [String(entry && entry.instrumentVariable || '').slice(0, 20000)];
    return values.length ? values : [''];
  }
  function variableCitationKey(value) {
    return String(value || '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
  }
  function variableReferenceValues(item) {
    var entries = item && Array.isArray(item.measureReferences) && item.measureReferences.length ? item.measureReferences : [{ paper: item && item.paper }];
    var values = [];
    entries.forEach(function (entry) {
      entry = entry || {};
      var papers = Array.isArray(entry.papers) && entry.papers.length ? entry.papers.slice() : [entry.paper || ''];
      if (!papers[0] && entry.paper) papers[0] = entry.paper;
      papers.forEach(function (paper) { var text = String(paper || '').trim().slice(0, 500); if (text) values.push(text); });
    });
    return values;
  }
  function rememberVariableReferences(library, before, excludedId) {
    var history = Array.isArray(library.referenceRecents) ? library.referenceRecents : [];
    var additions = [];
    library.items.forEach(function (item) {
      if (excludedId != null && String(item.id) === String(excludedId)) return;
      var previous = before.get(String(item.id)) || new Set();
      variableReferenceValues(item).forEach(function (text) {
        if (!previous.has(text)) additions.push({ text: text, savedAt: new Date().toISOString() });
      });
    });
    if (!additions.length) return;
    var seen = new Set();
    library.referenceRecents = additions.reverse().concat(history).filter(function (entry) {
      var key = variableCitationKey(entry && entry.text);
      if (!key || seen.has(key)) return false;
      seen.add(key); return true;
    }).slice(0, 50);
  }
  function samePayload(left, right) { return JSON.stringify(left) === JSON.stringify(right); }
  function payloadModifiedAt(payload) {
    var latest = 0;
    var timestampKeys = ['updated', 'updatedAt', 'updated_at', 'modifiedAt', 'modified_at', 'created', 'createdAt', 'created_at', 'deletedAt', 'deleted_at', 'savedAt', 'saved_at'];
    function visit(value, key) {
      if (!value || typeof value !== 'object') {
        if (timestampKeys.indexOf(key) >= 0 && typeof value === 'string') { var parsed = Date.parse(value); if (!isNaN(parsed)) latest = Math.max(latest, parsed); }
        return;
      }
      Object.keys(value).forEach(function (childKey) { visit(value[childKey], childKey); });
    }
    visit(payload, '');
    return latest;
  }
  function mergeWorkspaceValue(base, local, cloud, localModifiedAt, cloudModifiedAt) {
    if (samePayload(local, base)) return cloneValue(cloud);
    if (samePayload(cloud, base)) return cloneValue(local);
    if (samePayload(local, cloud)) return cloneValue(local);
    if (Array.isArray(local) && Array.isArray(cloud)) {
      var keyed = local.concat(cloud, Array.isArray(base) ? base : []).every(function (item) { return item && typeof item === 'object' && Object.prototype.hasOwnProperty.call(item, 'id'); });
      if (!keyed) return cloneValue(localModifiedAt > cloudModifiedAt ? local : cloud);
      var localItems = Object.create(null); var cloudItems = Object.create(null); var baseItems = Object.create(null);
      local.forEach(function (item) { localItems[String(item.id)] = item; });
      cloud.forEach(function (item) { cloudItems[String(item.id)] = item; });
      (Array.isArray(base) ? base : []).forEach(function (item) { baseItems[String(item.id)] = item; });
      var first = localModifiedAt > cloudModifiedAt ? local : cloud;
      var second = first === local ? cloud : local;
      var ids = [];
      first.concat(second).forEach(function (item) { var id = String(item.id); if (ids.indexOf(id) < 0) ids.push(id); });
      var result = [];
      ids.forEach(function (id) {
        var hasLocal = Object.prototype.hasOwnProperty.call(localItems, id);
        var hasCloud = Object.prototype.hasOwnProperty.call(cloudItems, id);
        var hasBase = Object.prototype.hasOwnProperty.call(baseItems, id);
        if (!hasLocal && !hasCloud) return;
        if (!hasLocal) { if (hasBase && samePayload(cloudItems[id], baseItems[id])) return; result.push(cloneValue(cloudItems[id])); return; }
        if (!hasCloud) { if (hasBase && samePayload(localItems[id], baseItems[id])) return; result.push(cloneValue(localItems[id])); return; }
        result.push(mergeWorkspaceValue(baseItems[id], localItems[id], cloudItems[id], Math.max(localModifiedAt, payloadModifiedAt(localItems[id])), Math.max(cloudModifiedAt, payloadModifiedAt(cloudItems[id]))));
      });
      return result;
    }
    if (local && cloud && typeof local === 'object' && typeof cloud === 'object' && !Array.isArray(local) && !Array.isArray(cloud)) {
      var baseObject = base && typeof base === 'object' && !Array.isArray(base) ? base : {};
      var keys = Array.from(new Set(Object.keys(baseObject).concat(Object.keys(local), Object.keys(cloud))));
      var merged = {};
      keys.forEach(function (key) {
        var hasBase = Object.prototype.hasOwnProperty.call(baseObject, key);
        var hasLocal = Object.prototype.hasOwnProperty.call(local, key);
        var hasCloud = Object.prototype.hasOwnProperty.call(cloud, key);
        if (!hasLocal && !hasCloud) return;
        if (!hasLocal) { if (hasBase && samePayload(cloud[key], baseObject[key])) return; merged[key] = cloneValue(cloud[key]); return; }
        if (!hasCloud) { if (hasBase && samePayload(local[key], baseObject[key])) return; merged[key] = cloneValue(local[key]); return; }
        merged[key] = mergeWorkspaceValue(baseObject[key], local[key], cloud[key], localModifiedAt, cloudModifiedAt);
      });
      return merged;
    }
    return cloneValue(localModifiedAt > cloudModifiedAt ? local : cloud);
  }
  // Only explicit changes are overlaid on a fresh workspace. Legacy imports
  // never replace a cloud field, including a field created on another device.
  var changedPreferences = {};
  window.academicPreferences = {
    set: function(owner, name, value, migrate) {
      if (!owner || owner !== cacheOwner || owner === 'guest' ||
          !['ai','palette','journalCategory','scholarEnvelope'].includes(name)) return false;
      if (migrate && changedPreferences[name]) return false;
      changedPreferences[name] = {value:value, migrate:!!migrate};
      queueSave();
      return true;
    },
    read: function(owner, cloud) {
      if (!owner || owner !== cacheOwner || owner === 'guest') return null;
      return overlayPreferences(cloud,changedPreferences);
    }
  };
  function overlayPreferences(cloud, changes) {
    var result = Object.assign({},cloud);
    Object.keys(changes).forEach(function(name){
      if (!changes[name].migrate || !Object.prototype.hasOwnProperty.call(result,name))
        result[name] = changes[name].value;
    });
    return result;
  }
  function resetWorkspaceSession() {
    changedPreferences = {};
    pendingMemorySave = 0;
    workspaceSessionGeneration += 1;
    clearTimeout(saveTimer);
    saveRetryAttempt = 0;
    workspace = null;
    workspaceRevision = null;
    workspaceRevisionKnown = false;
    workspaceRowExists = false;
    workspaceBasePayload = null;
    workspaceLoadPromise = null;
    pendingWorkspaceConflict = null;
    activeWritePayload = null;
    activeWriteRevision = null;
  }
  function conflictError(localData, cloudUpdatedAt) {
    pendingWorkspaceConflict = { localData: copyPayload(localData), cloudUpdatedAt: cloudUpdatedAt || '' };
    var error = new Error('另一台设备已保存较新的工作台内容，请选择保留本机版本或载入云端版本。');
    error.workspaceConflict = pendingWorkspaceConflict;
    return error;
  }
  function archiveVersion(item, keys, next, force) {
    if (!keys.some(function (key) { return JSON.stringify(item[key] ?? '') !== JSON.stringify(next[key] ?? ''); })) return;
    var versions = Array.isArray(item.versions) ? item.versions.slice() : [];
    var lastEdit = Date.parse(item.updated || '');
    var lastSnapshot = versions.length ? Date.parse(versions[0].savedAt || '') : NaN;
    var recentlyEdited = !isNaN(lastEdit) && Date.now() - lastEdit < 60000;
    var recentlyArchived = !isNaN(lastSnapshot) && Date.now() - lastSnapshot < 60000;
    if (!force && versions.length && recentlyEdited && recentlyArchived) return;
    var snapshot = { savedAt: !isNaN(lastEdit) ? new Date(lastEdit).toISOString() : new Date().toISOString() };
    keys.forEach(function (key) { snapshot[key] = JSON.parse(JSON.stringify(item[key] ?? '')); });
    versions.unshift(snapshot);
    item.versions = versions.slice(0, 10);
  }
  function currentPayload() { return workspace || { todos: [], journal: [], publications: [], academicRecords: { funding: [], awards: [], conferences: [] }, academicRecordDrafts: {}, knowledgeBase: { folders: [], docs: [] }, noteStudio: { notes: [], trash: [] }, promptLibrary: { prompts: [], trash: [] }, researchProjects: { projects: [], trash: [] }, variableLibrary: { items: [], trash: [] }, dataCodeLibrary: { items: [], trash: [] }, studyProgress: {}, graduationConfig: {}, browser: {}, researchHub: {} }; }
  function browserSnapshot() { var result = {}; focusKeys.forEach(function (k) { result[k] = localStorage.getItem(k); }); return result; }
  function researchSnapshot() { var result = {}; researchHubKeys.forEach(function (k) { result[k] = localStorage.getItem(k); }); return result; }
  function graduation(pubs, config) { var items = (pubs || []).filter(function (p) { return p.type === 'c_journal'; }); var settings = config || {}; var required = Math.max(0, Number(settings.required) || 2); var achieved = settings.achieved == null ? items.length : Math.max(0, Number(settings.achieved) || 0); var label = 'C刊/SCI论文'; return { c_journal: { label: label, required: required, achieved: achieved, remaining: Math.max(0, required - achieved), complete: achieved >= required, items: items } }; }
  function calculateStudyProgress(settings, now) {
    var dayMs = 86400000;
    function dateValue(value) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return NaN;
      var timestamp = Date.parse(value + 'T00:00:00Z');
      return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value ? timestamp : NaN;
    }
    var config = settings || {};
    // Calendar days in Beijing avoid partial-day rounding and device timezone drift.
    var today = new Date(new Date(now == null ? Date.now() : now).getTime() + 8 * 3600000).toISOString().slice(0, 10);
    var start = dateValue(config.start), end = dateValue(config.end), current = dateValue(today);
    var result = Object.assign({}, config, { configured: false, label: config.label || '学业进度', stage: config.stage || '',
      start: config.start || '', end: config.end || '', today: today, percent: 0, elapsed_days: 0, remain_days: 0, total_days: 0 });
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return result;
    result.configured = true;
    result.total_days = Math.round((end - start) / dayMs);
    result.elapsed_days = Math.max(0, Math.round((current - start) / dayMs));
    result.remain_days = Math.max(0, Math.round((end - current) / dayMs));
    result.percent = Math.round(Math.min(result.total_days, result.elapsed_days) / result.total_days * 1000) / 10;
    return result;
  }
  window.__academicCalculateStudyProgress = calculateStudyProgress;
  function overview() { var payload = currentPayload(); return { field_name: 'Academic Research Hub', phd: calculateStudyProgress(payload.studyProgress), graduation: graduation(payload.publications, payload.graduationConfig), academic_records: payload.academicRecords || { funding: [], awards: [], conferences: [] }, academic_record_drafts: payload.academicRecordDrafts || {}, sections: [], tree: { name: '浏览器版不访问本地文件', children: [], count: 0 } }; }
  // Read the persisted browser session first. Unlike getUser(), this does not
  // depend on a network round-trip during a page refresh.
  async function getUser() {
    var sessionTask = Promise.resolve(window.__academicAuthReady).then(function () { return client.auth.getSession(); });
    var result = await (window.__academicWaitForSession ? window.__academicWaitForSession(sessionTask) : sessionTask);
    if (result.error) throw result.error;
    var user = result.data.session ? result.data.session.user : null;
    activateAccountCache(user);
    return user;
  }
  var attachmentBucket = 'research-attachments';
  var attachmentTusPromise = null;
  function attachmentContext(kind, id) {
    var validKind = ['knowledge', 'project', 'reference', 'paper'].indexOf(kind) >= 0;
    var validId = /^[A-Za-z0-9_-]{1,120}$/.test(String(id || ''));
    if (!validKind || !validId) throw new Error('请先选择已保存的文档、项目或论文');
    return { kind: kind, id: String(id) };
  }
  async function attachmentSession() {
    await window.__academicAuthReady;
    var result = await client.auth.getSession();
    if (result.error || !result.data || !result.data.session) throw new Error('请先登录后使用云端附件');
    return result.data.session;
  }
  var attachmentR2 = window.__academicR2 && window.__academicR2(async function (body, session) {
    var response = await window.__nativeFetch(url + '/functions/v1/r2-attachments', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token, apikey: key },
      body: JSON.stringify(body), signal: AbortSignal.timeout(60000)
    });
    var data = await response.json().catch(function () { return {}; });
    if (!response.ok) throw Object.assign(new Error(data.error || 'R2 附件服务暂时不可用'), { status: response.status });
    return data;
  }, attachmentSession);
  function loadAttachmentTus() {
    if (window.tus && window.tus.Upload) return Promise.resolve(window.tus);
    if (!attachmentTusPromise) attachmentTusPromise = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/tus-js-client@4.3.1/dist/tus.min.js';
      script.onload = function () { window.tus && window.tus.Upload ? resolve(window.tus) : reject(new Error('大文件上传组件未加载')); };
      script.onerror = function () { reject(new Error('大文件上传组件加载失败，请检查网络')); };
      document.head.appendChild(script);
    }).catch(function (error) { attachmentTusPromise = null; throw error; });
    return attachmentTusPromise;
  }
  async function uploadLargeAttachment(file, path, session, onProgress) {
    var tus = await loadAttachmentTus();
    return new Promise(function (resolve, reject) {
      var upload = new tus.Upload(file, {
        endpoint: 'https://gqopwqpysoixcgdacurx.storage.supabase.co/storage/v1/upload/resumable',
        retryDelays: [0, 3000, 5000, 10000],
        headers: { authorization: 'Bearer ' + session.access_token, apikey: key },
        uploadDataDuringCreation: true,
        removeFingerprintOnSuccess: true,
        chunkSize: 6 * 1024 * 1024,
        metadata: { bucketName: attachmentBucket, objectName: path, contentType: file.type || 'application/octet-stream', cacheControl: '3600' },
        onError: reject,
        onProgress: function (sent, total) { if (onProgress) onProgress(Math.round(sent / Math.max(total, 1) * 100)); },
        onSuccess: resolve
      });
      upload.findPreviousUploads().then(function (previous) {
        if (previous.length) upload.resumeFromPreviousUpload(previous[0]);
        upload.start();
      }).catch(reject);
    });
  }
  window.__academicAttachments = {
    identity: async function () { return (await attachmentSession()).user.id; },
    count: async function (kind, id) {
      var context = attachmentContext(kind, id);
      var session = await attachmentSession();
      var result = await client.from('research_attachments')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', session.user.id)
        .eq('context_kind', context.kind).eq('context_id', context.id);
      if (result.error) throw result.error;
      if (!Number.isSafeInteger(result.count) || result.count < 0) throw new Error('附件数量暂时无法确认，请重试');
      return result.count;
    },
    list: async function (kind, id) {
      var context = attachmentContext(kind, id);
      await attachmentSession();
      if (attachmentR2 && window.__academicR2UploadsEnabled === true) await attachmentR2.recover(context.kind, context.id);
      var result = await client.from('research_attachments')
        .select('id,file_name,file_size,content_type,created_at')
        .eq('context_kind', context.kind).eq('context_id', context.id)
        .order('created_at', { ascending: false }).limit(200);
      if (result.error) throw result.error;
      return result.data || [];
    },
    upload: async function (kind, id, file, onProgress) {
      var context = attachmentContext(kind, id);
      var session = await attachmentSession();
      if (!file || !file.name || !Number.isSafeInteger(file.size) || file.size < 0) throw new Error('请选择有效的文件');
      if (file.name.length > 255) throw new Error('文件名不能超过 255 个字符');
      var capability = attachmentR2 && window.__academicR2UploadsEnabled === true ? await attachmentR2.capabilities() : { ready: false };
      if (capability.ready) {
        if (file.size > capability.maxBytes) throw new Error('文件超出 R2 支持的大小范围（最大5 TB）');
        return attachmentR2.upload(context.kind, context.id, file, session, onProgress);
      }
      if (file.size > 50 * 1024 * 1024) throw new Error('R2 尚未启用，当前存储单文件上限为50 MB；论文复现的大文件可使用 GitHub Releases 关联或保存本地路径');
      var extension = (file.name.match(/\.([A-Za-z0-9]{1,12})$/) || [,'bin'])[1].toLowerCase();
      var path = session.user.id + '/' + context.kind + '/' + crypto.randomUUID() + '.' + extension;
      var storage = client.storage.from(attachmentBucket);
      if (file.size > 6 * 1024 * 1024) {
        await uploadLargeAttachment(file, path, session, onProgress);
      } else {
        var uploaded = await storage.upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false });
        if (uploaded.error) throw uploaded.error;
        if (onProgress) onProgress(100);
      }
      var result = await client.from('research_attachments').insert({
        user_id: session.user.id, context_kind: context.kind, context_id: context.id,
        object_path: path, file_name: file.name, file_size: file.size,
        content_type: file.type || 'application/octet-stream'
      }).select('id,file_name,file_size,content_type,created_at').single();
      if (result.error) {
        await storage.remove([path]).catch(function () {});
        throw result.error;
      }
      return result.data;
    },
    download: async function (id, options) {
      await attachmentSession();
      var record = await client.from('research_attachments').select('*').eq('id', id).single();
      if (record.error) throw record.error;
      if (record.data.storage_provider === 'r2') {
        if (!attachmentR2) throw new Error('R2 附件组件尚未加载，请刷新页面');
        var signed = await attachmentR2.call({ action: 'download', id: id });
        if (!options || !options.blob) return signed;
        var response = await window.__nativeFetch(signed.url);
        if (!response.ok) throw new Error('读取 R2 备份附件失败');
        return { blob: await response.blob(), name: signed.name };
      }
      var downloaded = await client.storage.from(attachmentBucket).download(record.data.object_path);
      if (downloaded.error) throw downloaded.error;
      return { blob: downloaded.data, name: record.data.file_name };
    },
    remove: async function (id, expected) {
      var session = await attachmentSession();
      if (expected && expected.owner !== session.user.id) throw new Error('账号已切换，已停止删除');
      var query = client.from('research_attachments').select('*').eq('id', id).eq('user_id', session.user.id);
      if (expected) { attachmentContext(expected.kind, expected.contextId); query = query.eq('context_kind', expected.kind).eq('context_id', expected.contextId); }
      var record = await query.single();
      if (record.error) throw record.error;
      if (record.data.storage_provider === 'r2') {
        if (!attachmentR2) throw new Error('R2 附件组件尚未加载，请刷新页面');
        await attachmentR2.call({ action: 'remove', id: id });
        return;
      }
      var removed = await client.storage.from(attachmentBucket).remove([record.data.object_path]);
      if (removed.error) throw removed.error;
      var deleted = await client.from('research_attachments').delete().eq('id', id);
      if (deleted.error) throw deleted.error;
    }
  };
  async function readAllOwnRows(table, columns, orderColumn) {
    var rows = [], pageSize = 500;
    for (var offset = 0; ; offset += pageSize) {
      var query = client.from(table).select(columns || '*');
      if (orderColumn) query = query.order(orderColumn, { ascending: true });
      query = query.range(offset, offset + pageSize - 1);
      var result = await query;
      if (result.error) throw result.error;
      rows = rows.concat(result.data || []);
      if (!result.data || result.data.length < pageSize) return rows;
      if (rows.length > 100000) throw new Error('备份数据过多，请联系管理员');
    }
  }
  window.__academicBackup = {
    getAutomaticBackupPreferences: async function () {
      await attachmentSession();
      var result = await client.from('automatic_backup_preferences').select('enabled,updated_at').maybeSingle();
      if (result.error) throw result.error;
      return result.data || { enabled: false, updated_at: null };
    },
    setAutomaticBackupEnabled: async function (enabled) {
      var session = await attachmentSession();
      var result = await client.from('automatic_backup_preferences').upsert({ user_id: session.user.id, enabled: enabled === true, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }).select('enabled,updated_at').single();
      if (result.error) throw result.error;
      return result.data;
    },
    createAutomaticBackupNow: async function () {
      var session = await attachmentSession();
      var response = await window.__nativeFetch(url + '/functions/v1/automatic-backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + session.access_token, 'apikey': key },
        body: JSON.stringify({ action: 'manual' })
      });
      var data = await response.json().catch(function () { return {}; });
      if (!response.ok || !data.ok) throw new Error(data.error || '生成云端快照失败');
      return data;
    },
    listAutomaticBackups: async function () {
      await attachmentSession();
      var result = await client.from('automatic_backups').select('id,created_at,workspace_bytes,subscription_count,article_count,attachment_count').order('created_at', { ascending: false }).limit(30);
      if (result.error) throw result.error;
      return result.data || [];
    },
    getAutomaticBackup: async function (id) {
      await attachmentSession();
      var result = await client.from('automatic_backups').select('id,created_at,payload').eq('id', id).maybeSingle();
      if (result.error) throw result.error;
      return result.data;
    },
    exportJournal: async function () {
      await attachmentSession();
      var results = await Promise.all([
        readAllOwnRows('journal_subscriptions'),
        readAllOwnRows('journal_articles', '*', 'discovered_at'),
        readAllOwnRows('journal_tracker_refresh_logs', 'id,user_id,subscription_id,checked_at,source,ok,article_count,error', 'checked_at')
      ]);
      function withoutUserId(rows) { return rows.map(function (row) { var safe = Object.assign({}, row); delete safe.user_id; return safe; }); }
      return { subscriptions: withoutUserId(results[0]), articles: withoutUserId(results[1]), refreshLogs: withoutUserId(results[2]) };
    },
    restoreJournal: async function (snapshot) {
      var session = await attachmentSession(), userId = session.user.id;
      var subscriptions = Array.isArray(snapshot && snapshot.subscriptions) ? snapshot.subscriptions : [];
      var articles = Array.isArray(snapshot && snapshot.articles) ? snapshot.articles : [];
      var idByIssn = {};
      for (var offset = 0; offset < subscriptions.length; offset += 100) {
        var batch = subscriptions.slice(offset, offset + 100).map(function (row) {
          var safe = Object.assign({}, row, { user_id: userId });
          delete safe.id;
          return safe;
        });
        var saved = await client.from('journal_subscriptions').upsert(batch, { onConflict: 'user_id,issn' }).select('id,issn');
        if (saved.error) throw saved.error;
        (saved.data || []).forEach(function (row) { idByIssn[row.issn] = row.id; });
      }
      // Resolve archived subscription IDs against the current account's rows too,
      // so restoring into another account maps articles to that account's IDs.
      var current = await readAllOwnRows('journal_subscriptions', 'id,issn', 'created_at');
      current.forEach(function (row) { idByIssn[row.issn] = row.id; });
      var archivedIssnById = {};
      subscriptions.forEach(function (row) { archivedIssnById[row.id] = row.issn; });
      for (var articleOffset = 0; articleOffset < articles.length; articleOffset += 100) {
        var articleBatch = articles.slice(articleOffset, articleOffset + 100).map(function (row) {
          var safe = Object.assign({}, row, { user_id: userId });
          var issn = archivedIssnById[row.subscription_id];
          if (issn && idByIssn[issn]) safe.subscription_id = idByIssn[issn];
          delete safe.id;
          return safe;
        }).filter(function (row) { return Boolean(row.subscription_id); });
        if (!articleBatch.length) continue;
        var savedArticles = await client.from('journal_articles').upsert(articleBatch, { onConflict: 'subscription_id,article_key' });
        if (savedArticles.error) throw savedArticles.error;
      }
      return { subscriptions: subscriptions.length, articles: articles.length };
    },
    exportAttachments: async function () {
      await attachmentSession();
      var records = await readAllOwnRows('research_attachments', '*', 'created_at');
      // ZIP creation is memory-based. Refuse before downloading multi-GB datasets.
      if (records.reduce(function (sum, item) { return sum + Number(item.file_size || 0); }, 0) > 500 * 1024 * 1024) throw new Error('附件总量超过500 MB，请使用工作台数据备份，并从各模块单独下载大文件');
      var result = [];
      for (var i = 0; i < records.length; i += 1) {
        var item = records[i];
        var downloaded = await window.__academicAttachments.download(item.id, { blob: true });
        result.push({ metadata: item, blob: downloaded.blob });
      }
      return result;
    },
    restoreAttachments: async function (items) {
      await attachmentSession();
      var restored = 0;
      for (var i = 0; i < (items || []).length; i += 1) {
        var item = items[i], metadata = item && item.metadata, blob = item && item.blob;
        if (!metadata || !blob || !metadata.file_name || !metadata.context_kind || !metadata.context_id) continue;
        var exists = await client.from('research_attachments').select('id')
          .eq('context_kind', metadata.context_kind).eq('context_id', metadata.context_id)
          .eq('file_name', metadata.file_name).eq('file_size', metadata.file_size).limit(1);
        if (exists.error) throw exists.error;
        if ((exists.data || []).length) continue;
        var file = new File([blob], metadata.file_name, { type: metadata.content_type || 'application/octet-stream' });
        await window.__academicAttachments.upload(metadata.context_kind, metadata.context_id, file);
        restored += 1;
      }
      return restored;
    }
  };
  async function loadWorkspace() {
    if (pendingWorkspaceConflict) { workspace = pendingWorkspaceConflict.localData; return workspace; }
    if (workspaceLoadPromise) return workspaceLoadPromise;
    workspaceLoadPromise = loadWorkspaceFromCloud();
    var activeLoad = workspaceLoadPromise;
    try { return await activeLoad; }
    finally { if (workspaceLoadPromise === activeLoad) workspaceLoadPromise = null; }
  }
  async function loadWorkspaceFromCloud() {
    var user = await getUser();
    if (!user) return null;
    var generation = workspaceSessionGeneration;
    var result = await client.from('user_workspaces').select('payload,updated_at').eq('user_id', user.id).maybeSingle();
    if (result.error) throw result.error;
    if (generation !== workspaceSessionGeneration) throw new Error('账号已切换，请重新加载');
    var establishBase = !workspaceRevisionKnown;
    if (establishBase) { workspaceRowExists = Boolean(result.data); workspaceRevision = result.data ? result.data.updated_at || null : null; workspaceRevisionKnown = true; }
    workspace = (result.data && result.data.payload) || { todos: [], journal: [], publications: [], browser: {}, researchHub: {} };
    workspace.todos = Array.isArray(workspace.todos) ? workspace.todos : [];
    workspace.journal = Array.isArray(workspace.journal) ? workspace.journal : [];
    workspace.publications = Array.isArray(workspace.publications) ? workspace.publications : [];
    workspace.academicRecords = workspace.academicRecords || { funding: [], awards: [], conferences: [] };
    workspace.academicRecordDrafts = workspace.academicRecordDrafts && typeof workspace.academicRecordDrafts === 'object' ? workspace.academicRecordDrafts : {};
    workspace.knowledgeBase = workspace.knowledgeBase || { folders: [], docs: [] };
    workspace.knowledgeBase.folders = Array.isArray(workspace.knowledgeBase.folders) ? workspace.knowledgeBase.folders : [];
    workspace.knowledgeBase.docs = Array.isArray(workspace.knowledgeBase.docs) ? workspace.knowledgeBase.docs : [];
    workspace.noteStudio = workspace.noteStudio || { notes: [], trash: [] };
    if (!Array.isArray(workspace.noteStudio.notes)) { workspace.noteStudio.notes = workspace.noteStudio.markdown ? [{ id: nowId(), title: '未命名笔记', markdown: workspace.noteStudio.markdown, style: workspace.noteStudio.style || 'paper', updated: nowText() }] : []; delete workspace.noteStudio.markdown; delete workspace.noteStudio.style; }
    workspace.noteStudio.trash = Array.isArray(workspace.noteStudio.trash) ? workspace.noteStudio.trash : [];
    workspace.promptLibrary = workspace.promptLibrary || { prompts: [], trash: [] };
    workspace.promptLibrary.prompts = Array.isArray(workspace.promptLibrary.prompts) ? workspace.promptLibrary.prompts : [];
    workspace.promptLibrary.trash = Array.isArray(workspace.promptLibrary.trash) ? workspace.promptLibrary.trash : [];
    workspace.researchProjects = workspace.researchProjects || { projects: [], trash: [] };
    workspace.researchProjects.projects = Array.isArray(workspace.researchProjects.projects) ? workspace.researchProjects.projects : [];
    workspace.researchProjects.trash = Array.isArray(workspace.researchProjects.trash) ? workspace.researchProjects.trash : [];
    workspace.variableLibrary = workspace.variableLibrary || { items: [], trash: [] };
    workspace.variableLibrary.items = Array.isArray(workspace.variableLibrary.items) ? workspace.variableLibrary.items : [];
    workspace.variableLibrary.trash = Array.isArray(workspace.variableLibrary.trash) ? workspace.variableLibrary.trash : [];
    workspace.dataCodeLibrary = workspace.dataCodeLibrary || { items: [], trash: [] };
    workspace.dataCodeLibrary.items = Array.isArray(workspace.dataCodeLibrary.items) ? workspace.dataCodeLibrary.items : [];
    workspace.dataCodeLibrary.trash = Array.isArray(workspace.dataCodeLibrary.trash) ? workspace.dataCodeLibrary.trash : [];
    workspace.studyProgress = workspace.studyProgress || {};
    workspace.graduationConfig = workspace.graduationConfig || {};
    ['funding', 'awards', 'conferences'].forEach(function (kind) { if (!Array.isArray(workspace.academicRecords[kind])) workspace.academicRecords[kind] = []; });
    workspace.browser = workspace.browser || {};
    workspace.researchHub = workspace.researchHub || {};
    if (establishBase) { workspaceBasePayload = copyPayload(workspace); applyBrowser(workspace); }
    return workspace;
  }
  function saveWorkspace(nextPayload, expectedRevision, forceConflictOverride, modifiedAt) {
    var payload = copyPayload(nextPayload || activeWritePayload || currentPayload());
    var basePayload = copyPayload(workspaceBasePayload || {});
    var baseRevision = arguments.length > 1 ? expectedRevision : activeWriteRevision;
    var localModifiedAt = Math.max(Number(modifiedAt) || Date.now(), payloadModifiedAt(payload));
    var generation = workspaceSessionGeneration;
    var userPromise = getUser();
    var edits = Object.assign({},changedPreferences);
    if (Object.keys(edits).length) payload.preferences = overlayPreferences(payload.preferences,edits);
    payload.browser = browserSnapshot();
    payload.researchHub = researchSnapshot();
    var force = forceConflictOverride === true;
    var queued = workspaceWriteChain.catch(function () {}).then(function () {
      return userPromise.then(function (user) {
        if (!user || generation !== workspaceSessionGeneration) throw new Error('账号已切换，请重新保存');
        if (pendingWorkspaceConflict && !force) {
          pendingWorkspaceConflict.localData = copyPayload(payload);
          throw conflictError(payload, pendingWorkspaceConflict.cloudUpdatedAt);
        }
        return commitWorkspace(user, generation, payload, basePayload, baseRevision, force, localModifiedAt, 0).then(function(){
          if (generation !== workspaceSessionGeneration) return;
          Object.keys(edits).forEach(function(name){
            if (changedPreferences[name] === edits[name]) delete changedPreferences[name];
          });
        });
      });
    });
    workspaceWriteChain = queued.then(function () {}, function () {});
    return queued;
  }
  function notifyCloudMerge() {
    window.__academicCloudRefreshRequired = true;
    window.dispatchEvent(new CustomEvent('academic-workspace-auto-merged'));
  }
  async function commitWorkspace(user, generation, payload, basePayload, baseRevision, forceConflictOverride, localModifiedAt, attempt) {
    if (generation !== workspaceSessionGeneration) return;
    if (forceConflictOverride) {
      var forcedAt = nextRevision(pendingWorkspaceConflict && pendingWorkspaceConflict.cloudUpdatedAt);
      var forced = await client.from('user_workspaces').upsert({ user_id: user.id, payload: payload, updated_at: forcedAt }, { onConflict: 'user_id' }).select('updated_at').single();
      if (forced.error) throw forced.error;
      if (generation !== workspaceSessionGeneration) return;
      workspaceRevision = forced.data.updated_at || forcedAt;
      workspaceRevisionKnown = true;
      workspaceRowExists = true;
      pendingWorkspaceConflict = null;
      workspace = payload;
      workspaceBasePayload = copyPayload(payload);
      return;
    }
    if (samePayload(payload, workspaceBasePayload) && baseRevision === workspaceRevision) return;
    var updatedAt = nextRevision(baseRevision);
    var row = { user_id: user.id, payload: payload, updated_at: updatedAt };
    var conditionalUpdate = client.from('user_workspaces').update({ payload: payload, updated_at: updatedAt }).eq('user_id', user.id);
    if (baseRevision) conditionalUpdate = conditionalUpdate.eq('updated_at', baseRevision);
    else conditionalUpdate = conditionalUpdate.is('updated_at', null);
    var result = workspaceRowExists
      ? await conditionalUpdate.select('updated_at').maybeSingle()
      : await client.from('user_workspaces').insert(row).select('updated_at').maybeSingle();
    if (result.error && result.error.code !== '23505') throw result.error;
    if (generation !== workspaceSessionGeneration) return;
    if (result.error || !result.data) {
      var latest = await client.from('user_workspaces').select('payload,updated_at').eq('user_id', user.id).maybeSingle();
      if (latest.error) throw latest.error;
      if (generation !== workspaceSessionGeneration) return;
      var latestPayload = latest.data && latest.data.payload || {};
      var latestRevision = latest.data && latest.data.updated_at || null;
      if (!latest.data) {
        workspaceRevision = null;
        workspaceRowExists = false;
        workspaceRevisionKnown = true;
      } else {
        workspaceRevision = latestRevision;
        workspaceRowExists = true;
        workspaceRevisionKnown = true;
      }
      var cloudModifiedAt = Math.max(Date.parse(latestRevision || '') || 0, payloadModifiedAt(latestPayload));
      var merged = mergeWorkspaceValue(basePayload, payload, latestPayload, localModifiedAt, cloudModifiedAt);
      if (!merged || typeof merged !== 'object' || Array.isArray(merged)) merged = copyPayload(latestPayload);
      pendingWorkspaceConflict = null;
      workspace = copyPayload(latestPayload);
      workspaceBasePayload = copyPayload(latestPayload);
      if (samePayload(merged, latestPayload)) {
        notifyCloudMerge();
        return;
      }
      if (attempt >= 4) throw conflictError(merged, latestRevision);
      await commitWorkspace(user, generation, merged, copyPayload(latestPayload), latestRevision, false, localModifiedAt, attempt + 1);
      if (generation !== workspaceSessionGeneration) return;
      notifyCloudMerge();
      return;
    }
    workspaceRevision = result.data.updated_at || updatedAt;
    workspaceRevisionKnown = true;
    workspaceRowExists = true;
    workspace = payload;
    workspaceBasePayload = copyPayload(payload);
  }
  function applyBrowser(payload) {
    var values = (payload && payload.browser) || {};
    var previousApplying = applyingBrowserSnapshot;
    applyingBrowserSnapshot = true;
    try {
      focusKeys.concat(researchHubKeys).forEach(function (k) {
        var next = Object.prototype.hasOwnProperty.call((payload && payload.researchHub) || {}, k) ? payload.researchHub[k] : values[k];
        if (next == null) localStorage.removeItem(k);
        else localStorage.setItem(k, next);
      });
    } finally { applyingBrowserSnapshot = previousApplying; }
  }
  var pendingMemorySave = 0;
  window.hasPendingPreferences = () => !!pendingMemorySave;
  function queueSave() {
    if (!cacheOwner || cacheOwner === 'guest') return;
    const revision = ++pendingMemorySave, generation = workspaceSessionGeneration;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      saveTimer = null;
      loadWorkspace().then(function (latestPayload) {
        if (!latestPayload || generation !== workspaceSessionGeneration) throw Error("请重新登录后保存");
        return saveWorkspace(copyPayload(latestPayload), workspaceRevision, false, Date.now());
      }).then(function () {
        if (generation !== workspaceSessionGeneration || revision !== pendingMemorySave) return;
        pendingMemorySave = 0;
        saveRetryAttempt = 0;
        window.dispatchEvent(new CustomEvent('academic-workspace-preference-save-success'));
      }).catch(function (error) {
        if (generation !== workspaceSessionGeneration || revision !== pendingMemorySave) return;
        if (error.workspaceConflict) {
          window.dispatchEvent(new CustomEvent('academic-workspace-conflict', { detail: error.workspaceConflict }));
          return;
        }
        window.dispatchEvent(new CustomEvent('academic-workspace-preference-save-error', { detail: { message: error.message || '云端同步失败' } }));
        saveRetryAttempt += 1;
        var delay = Math.min(300000, 5000 * Math.pow(2, Math.min(saveRetryAttempt - 1, 6)));
        saveTimer = setTimeout(function () { saveTimer = null; queueSave(); }, delay);
      });
    }, 750);
  }
  var originalRemove = Storage.prototype.removeItem;
  Storage.prototype.removeItem = function(name) {
    const present = this.getItem(name) !== null;
    originalRemove.call(this,name);
    if (present && !applyingBrowserSnapshot && focusKeys.includes(name)) queueSave();
  };
  var originalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (name, value) {
    var isLocal = this === localStorage;
    var oldValue = isLocal ? this.getItem(name) : null;
    var nextValue = String(value);
    originalSetItem.call(this, name, value);
    if (isLocal && !applyingBrowserSnapshot && oldValue !== nextValue && (focusKeys.indexOf(name) >= 0 || researchHubKeys.indexOf(name) >= 0)) queueSave();
  };

  window.fetch = async function (input, options) {
    var requestUrl = typeof input === 'string' ? input : input.url;
    if (requestUrl.indexOf('/api/') !== 0) return window.__nativeFetch(input, options);
    var method = (options && options.method) || 'GET';
    var path = requestUrl.split('?')[0];
    var body = options && options.body ? JSON.parse(options.body) : {};
    try {
      if (path === '/api/auth/me') { var me = await getUser(); return response({ user: me ? { id: me.id, email: me.email } : null }); }
      if (path === '/api/auth/login') { var login = await client.auth.signInWithPassword({ email: body.email, password: body.password }); if (login.error) return response({ error: login.error.message }, 401); activateAccountCache(login.data.user); resetWorkspaceSession(); return response({ ok: true, user: { id: login.data.user.id, email: login.data.user.email } }); }
      if (path === '/api/auth/register') { var signup = await client.auth.signUp({ email: body.email, password: body.password }); if (signup.error) return response({ error: signup.error.message }, 400); if (signup.data.session) { activateAccountCache(signup.data.user); resetWorkspaceSession(); } return response({ ok: true, requiresConfirmation: !signup.data.session, user: signup.data.session ? { id: signup.data.user.id, email: body.email } : null }); }
      if (path === '/api/auth/reset-password') { var reset = await client.auth.resetPasswordForEmail(String(body.email || '').trim(), { redirectTo: location.href.split('#')[0] }); if (reset.error) return response({ error: reset.error.message }, 400); return response({ ok: true }); }
      if (path === '/api/auth/change-password') { var passwordUser = await getUser(); if (!passwordUser) return response({ error: '请先登录' }, 401); if (!body.recovery) { var verified = await client.auth.signInWithPassword({ email: passwordUser.email, password: String(body.currentPassword || '') }); if (verified.error) return response({ error: '当前密码不正确' }, 400); } var changed = await client.auth.updateUser({ password: String(body.password || '') }); if (changed.error) return response({ error: changed.error.message }, 400); return response({ ok: true }); }
      if (path === '/api/auth/logout') { var logout = await client.auth.signOut(); if (logout.error) throw logout.error; activateAccountCache(null); resetWorkspaceSession(); return response({ ok: true }); }
      if (path === '/api/sync') {
        if (method === 'GET') { var existing = await loadWorkspace(); if (!existing) return response({ error: '请先登录' }, 401); if (!pendingMemorySave && !window.pipelinePending) applyBrowser(existing); return response({ data: existing, owner: cacheOwner }); }
        var user = await getUser(); if (!user) return response({ error: '请先登录' }, 401);
        var syncData = await loadWorkspace();
        if (!syncData) return response({ error: '请先登录' }, 401);
        var syncRevision = workspaceRevision;
        var incoming = body.data || {};
        ['todos', 'journal', 'researchHub'].forEach(function (key) {
          if (Object.prototype.hasOwnProperty.call(incoming, key) && JSON.stringify(incoming[key]) !== JSON.stringify(workspaceBasePayload && workspaceBasePayload[key])) syncData[key] = incoming[key];
        });
        workspace = syncData;
        activeWritePayload = workspace;
        activeWriteRevision = syncRevision;
        await saveWorkspace(workspace, syncRevision);
        return response({ ok: true });
      }
      if ((path === '/api/references/folders' || path === '/api/peer-reviews' || path === '/api/replications') && !await getUser()) return response({ error: '请先登录后使用此功能' }, 401);
      var data = await loadWorkspace();
      if (!data && method === 'GET') data = currentPayload();
      if (!data) return response({ error: '请先登录后使用浏览器版工作台' }, 401);
      var dataRevision = workspaceRevision;
      activeWritePayload = data;
      activeWriteRevision = dataRevision;
      if (path === '/api/replications') {
        var replicationData = copyPayload(data);
        var replications = replicationData.replications || { items: [], trash: [] };
        replications.items = Array.isArray(replications.items) ? replications.items : [];
        replications.trash = Array.isArray(replications.trash) ? replications.trash : [];
        replications.folders = Array.isArray(replications.folders) ? replications.folders : [];
        replicationData.replications = replications;
        if (method === 'GET') return response({ ok: true, replications: replications });
        if (method !== 'POST') return response({ error: '不支持此请求方法' }, 405);
        if (['create', 'save', 'trash', 'restore', 'create-folder', 'rename-folder', 'delete-folder'].indexOf(body.action) < 0) return response({ error: '未知复现操作' }, 400);
        var replicationFolder = replications.folders.find(function (folder) { return folder.id === body.folderId; });
        var createdReplicationFolderId;
        if (['rename-folder', 'delete-folder'].indexOf(body.action) >= 0 && !replicationFolder) return response({ error: '文件夹已不存在，请重新载入' }, 404);
        if (body.action === 'create-folder' || body.action === 'rename-folder') {
          var replicationFolderName = typeof body.name === 'string' ? body.name.trim() : '';
          if (!replicationFolderName || replicationFolderName.length > 80 || replicationFolderName === '未分类') return response({ error: '文件夹名称须为1至80字，且不能使用保留名称' }, 422);
          if (replications.folders.some(function (folder) { return (body.action !== 'rename-folder' || folder !== replicationFolder) && folder.name.toLowerCase() === replicationFolderName.toLowerCase(); })) return response({ error: '文件夹名称已存在' }, 409);
          if (body.action === 'create-folder') {
            createdReplicationFolderId = 'rf-' + nowId() + '-' + Math.random().toString(36).slice(2, 10);
            replications.folders.push({ id: createdReplicationFolderId, name: replicationFolderName });
          } else replicationFolder.name = replicationFolderName;
        } else if (body.action === 'delete-folder') {
          replications.items.concat(replications.trash.map(function (entry) { return entry.item; })).forEach(function (item) {
            if (item && item.folderId === replicationFolder.id) item.folderId = '';
          });
          replications.folders = replications.folders.filter(function (folder) { return folder !== replicationFolder; });
        }
        if ((body.action === 'create' || body.action === 'save') && body.folderId !== undefined && (typeof body.folderId !== 'string' || body.folderId !== '' && !replicationFolder)) return response({ error: '请选择已有文件夹' }, 422);
        var replicationId = String(body.id || '');
        var replicationItem = replications.items.find(function (item) { return String(item.id) === replicationId; });
        if (body.action.indexOf('-folder') >= 0) {
          await saveWorkspace(replicationData, dataRevision);
          return response({ ok: true, replications: replications, createdFolderId: createdReplicationFolderId });
        }
        if (body.action === 'create') {
          replicationId = 'rp-' + nowId() + '-' + Math.random().toString(36).slice(2, 10);
          replications.items.push({ id: replicationId, folderId: body.folderId || '', title: '未命名复现论文', authors: '', doi: '', citation: '', checks: [], status: '未开始', environment: '', runOrder: '', results: '', notes: '', created: nowText(), updated: nowText() });
        } else if (body.action === 'restore') {
          var replicationTrash = replications.trash.find(function (entry) { return String(entry.id) === replicationId; });
          if (!replicationTrash || !replicationTrash.item) return response({ error: '回收站记录已不存在' }, 404);
          if (replications.items.some(function (item) { return String(item.id) === String(replicationTrash.item.id); })) return response({ error: '该复现任务已恢复，请刷新查看' }, 409);
          replications.items.push(replicationTrash.item);
          replications.trash = replications.trash.filter(function (entry) { return entry !== replicationTrash; });
        } else {
          if (!replicationItem) return response({ error: '复现任务已不存在，请重新载入' }, 404);
          if (body.action === 'save') {
            if (body.githubFiles !== undefined) {
              try { replicationItem.githubFiles = window.__academicGitHubReleases.validateFiles(body.githubFiles); }
              catch (error) { return response({ error: error.message || 'GitHub 附件格式无效' }, 422); }
            }
            if (body.authorList !== undefined) {
              try { replicationItem.authorList = window.__academicResearchTools.validateReplicationAuthors(body.authorList); }
              catch (error) { return response({ error: error.message || '作者格式无效' }, 422); }
            } else if (body.authors !== undefined) delete replicationItem.authorList;
            if (body.localFiles !== undefined) {
              try { replicationItem.localFiles = window.__academicResearchTools.validateLocalFiles(body.localFiles); }
              catch (error) { return response({ error: error.message || '本地文件路径格式无效' }, 422); }
            }
            if (body.checks !== undefined) {
              try { replicationItem.checks = window.__academicResearchTools.validateChecks(body.checks); }
              catch (error) { return response({ error: error.message || '核对表格式无效' }, 422); }
            }
            var replicationFields = ['title', 'authors', 'doi', 'citation', 'status', 'environment', 'runOrder', 'results', 'notes', 'folderId'];
            for (var ri = 0; ri < replicationFields.length; ri++) {
              var replicationField = replicationFields[ri];
              if (body[replicationField] === undefined) continue;
              if (typeof body[replicationField] !== 'string' || body[replicationField].length > (['citation', 'runOrder', 'results', 'notes'].indexOf(replicationField) >= 0 ? 100000 : 1000)) return response({ error: '复现字段格式或长度无效' }, 422);
              replicationItem[replicationField] = body[replicationField];
            }
            if (['未开始', '复现中', '已完成', '暂时搁置'].indexOf(replicationItem.status) < 0) return response({ error: '复现状态无效' }, 422);
            if (body.authorList !== undefined) replicationItem.authors = replicationItem.authorList.filter(function (name) { return name.trim(); }).join('；');
            replicationItem.title = replicationItem.title.trim() || '未命名复现论文';
            replicationItem.updated = nowText();
          } else {
            replications.trash.unshift({ id: 'trash-' + replicationId, item: replicationItem, deletedAt: nowText() });
            replications.items = replications.items.filter(function (item) { return item !== replicationItem; });
          }
        }
        await saveWorkspace(replicationData, dataRevision);
        return response({ ok: true, replications: replications, createdId: body.action === 'create' ? replicationId : undefined, createdFolderId: createdReplicationFolderId });
      }
      if (path === '/api/peer-reviews') {
        var reviewData = copyPayload(data);
        var reviews = reviewData.peerReviews || { items: [], trash: [] };
        reviews.items = Array.isArray(reviews.items) ? reviews.items : [];
        reviews.trash = Array.isArray(reviews.trash) ? reviews.trash : [];
        reviews.folders = Array.isArray(reviews.folders) ? reviews.folders : [];
        reviewData.peerReviews = reviews;
        if (method === 'GET') return response({ ok: true, peerReviews: reviews });
        if (method !== 'POST') return response({ error: '不支持此请求方法' }, 405);
        if (['create', 'save', 'next-round', 'trash', 'restore', 'purge', 'create-folder', 'rename-folder', 'delete-folder'].indexOf(body.action) < 0) return response({ error: '未知审稿操作' }, 400);
        var reviewFolder = reviews.folders.find(function (folder) { return folder.id === body.folderId; });
        if ((body.action === 'rename-folder' || body.action === 'delete-folder') && !reviewFolder) return response({ error: '文件夹已不存在，请重新载入' }, 404);
        if (body.action === 'create-folder' || body.action === 'rename-folder') {
          var reviewFolderName = typeof body.name === 'string' ? body.name.trim() : '';
          if (!reviewFolderName || reviewFolderName.length > 80) return response({ error: '文件夹名称须为 1 至 80 个字符' }, 422);
          if (reviewFolderName === '未分类' || reviewFolderName === '全部审稿' || reviews.folders.some(function (folder) { return (body.action !== 'rename-folder' || folder.id !== (reviewFolder || {}).id) && folder.name.toLowerCase() === reviewFolderName.toLowerCase(); })) return response({ error: '文件夹名称已存在或为保留名称' }, 409);
          if (body.action === 'create-folder') {
            var createdReviewFolderId = 'review-folder-' + nowId() + '-' + Math.random().toString(36).slice(2, 10);
            reviews.folders.push({ id: createdReviewFolderId, name: reviewFolderName });
          } else reviewFolder.name = reviewFolderName;
        }
        if (body.action === 'delete-folder') {
          reviews.folders = reviews.folders.filter(function (folder) { return folder.id !== body.folderId; });
          reviews.items.forEach(function (item) { if (item.folderId === body.folderId) item.folderId = ''; });
          reviews.trash.forEach(function (entry) { if (entry.item && entry.item.folderId === body.folderId) entry.item.folderId = ''; });
        }
        if (['create', 'save'].indexOf(body.action) >= 0 && body.folderId !== undefined && (typeof body.folderId !== 'string' || body.folderId && !reviewFolder)) return response({ error: '请选择现有文件夹或未分类' }, 422);
        var reviewItem = reviews.items.find(function (item) { return String(item.id) === String(body.id); });
        var reviewTrash = reviews.trash.find(function (entry) { return String(entry.id) === String(body.id); });
        if (['save', 'next-round', 'trash'].indexOf(body.action) >= 0 && !reviewItem) return response({ error: '审稿任务已删除或不存在，请重新载入' }, 404);
        if ((body.action === 'restore' || body.action === 'purge') && !reviewTrash) return response({ error: '回收站任务已不存在' }, 404);
        if (body.action === 'create') {
          var reviewId = 'review-' + nowId() + '-' + Math.random().toString(36).slice(2, 10);
          reviews.items.push({ id: reviewId, title: '未命名审稿任务', journal: '', manuscriptCode: '', folderId: body.folderId || '', round: 1,
            status: '待决定', invitedAt: '', dueAt: '', submittedAt: '', recommendation: '尚未决定', manuscriptUrl: '',
            summary: '', majorComments: '', minorComments: '', editorComments: '', notes: '', checklist: [], history: [], created: nowText(), updated: nowText() });
        }
        if (body.action === 'save') {
          var reviewStatuses = ['待决定', '审稿中', '已提交', '已拒绝'];
          var reviewRecommendations = ['尚未决定', '接收', '小修', '大修', '拒稿'];
          if (body.status !== undefined && reviewStatuses.indexOf(body.status) < 0) return response({ error: '请选择有效的审稿状态' }, 422);
          if (body.recommendation !== undefined && reviewRecommendations.indexOf(body.recommendation) < 0) return response({ error: '请选择有效的审稿建议' }, 422);
          if (body.round !== undefined && (!Number.isSafeInteger(Number(body.round)) || Number(body.round) < 1)) return response({ error: '审稿轮次须为正整数' }, 422);
          if (body.round !== undefined && Number(body.round) !== Number(reviewItem.round || 1)) return response({ error: '审稿轮次已变化，请重新载入；增加轮次请使用“新建轮次”' }, 409);
          if (body.round === undefined && Array.isArray(reviewItem.history) && reviewItem.history.length) return response({ error: '请重新载入并确认当前审稿轮次后保存' }, 409);
          var invalidReviewDate = ['invitedAt', 'dueAt', 'submittedAt'].find(function (field) {
            if (body[field] === undefined || body[field] === '') return false;
            var value = String(body[field]);
            var parsed = new Date(value + 'T00:00:00Z');
            return !/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value;
          });
          if (invalidReviewDate) return response({ error: '请填写有效的日期' }, 422);
          if (body.manuscriptUrl && !/^https?:\/\//i.test(String(body.manuscriptUrl).trim())) return response({ error: '稿件链接须以 http:// 或 https:// 开头' }, 422);
          var reviewLimits = { title: 1000, journal: 300, manuscriptCode: 200, manuscriptUrl: 2000, summary: 100000, majorComments: 100000, minorComments: 100000, editorComments: 100000, notes: 100000 };
          var oversizedReviewField = Object.keys(reviewLimits).find(function (field) { return body[field] !== undefined && String(body[field]).length > reviewLimits[field]; });
          if (oversizedReviewField) return response({ error: '输入内容过长，请缩短后重试' }, 422);
          if (body.checklist !== undefined) {
            if (!Array.isArray(body.checklist) || body.checklist.length > 100) return response({ error: '核对清单须为列表，最多支持 100 条' }, 422);
            var reviewCheckIds = new Set(), checkedReviewRows = [], reviewCheckError = '';
            body.checklist.forEach(function (row) {
              if (!row || typeof row !== 'object' || Array.isArray(row) || typeof row.id !== 'string' || !row.id || row.id.length > 100 || reviewCheckIds.has(row.id)) { reviewCheckError = '核对条目标识无效或重复'; return; }
              reviewCheckIds.add(row.id);
              if (['主要意见', '次要意见', '补充问题'].indexOf(row.kind) < 0 || ['待核对', '已解决', '部分解决', '未解决'].indexOf(row.status) < 0) { reviewCheckError = '请选择有效的问题类型和核对状态'; return; }
              if (['issue', 'response', 'assessment'].some(function (field) { return typeof row[field] !== 'string' || row[field].length > 10000; })) { reviewCheckError = '每条问题、回应和判断须为文本，且不超过 10000 字符'; return; }
              var sourceSnapshot = row.sourceHistoryId ? (Array.isArray(reviewItem.history) ? reviewItem.history : []).find(function (snapshot) { return snapshot.id === row.sourceHistoryId; }) : null;
              if (row.sourceHistoryId && !sourceSnapshot) { reviewCheckError = '引用的历史轮次不存在，请重新载入'; return; }
              if (row.sourceKey != null && (typeof row.sourceKey !== 'string' || row.sourceKey.length > 100)) { reviewCheckError = '核对条目的来源标识无效'; return; }
              checkedReviewRows.push({ id: row.id, kind: row.kind, status: row.status, issue: row.issue, response: row.response, assessment: row.assessment,
                sourceHistoryId: sourceSnapshot ? sourceSnapshot.id : '', sourceRound: sourceSnapshot ? sourceSnapshot.round : '', sourceKey: sourceSnapshot ? row.sourceKey || '' : '' });
            });
            if (reviewCheckError) return response({ error: reviewCheckError }, 422);
            reviewItem.checklist = checkedReviewRows;
          }
          Object.keys(reviewLimits).forEach(function (field) { if (body[field] !== undefined) reviewItem[field] = String(body[field] || ''); });
          reviewItem.title = String(reviewItem.title || '').trim() || '未命名审稿任务';
          reviewItem.manuscriptUrl = String(reviewItem.manuscriptUrl || '').trim();
          ['status', 'recommendation', 'invitedAt', 'dueAt', 'submittedAt'].forEach(function (field) { if (body[field] !== undefined) reviewItem[field] = String(body[field]); });
          if (body.round !== undefined) reviewItem.round = Number(body.round);
          if (body.folderId !== undefined) reviewItem.folderId = body.folderId;
          reviewItem.updated = nowText();
        }
        if (body.action === 'next-round') {
          var currentReviewRound = Number(reviewItem.round || 1);
          if (!Number.isInteger(Number(body.expectedRound)) || Number(body.expectedRound) !== currentReviewRound) return response({ error: '审稿轮次已变化，请重新载入后再操作' }, 409);
          var nextReviewRound = body.targetRound === undefined ? currentReviewRound + 1 : Number(body.targetRound);
          if (!Number.isSafeInteger(currentReviewRound) || currentReviewRound < 1 || !Number.isSafeInteger(nextReviewRound) || nextReviewRound <= currentReviewRound) return response({ error: '新建轮次须为大于当前轮次的正整数' }, 422);
          var reviewSnapshot = { id: 'review-round-' + nowId() + '-' + Math.random().toString(36).slice(2, 10), archivedAt: nowText() };
          // Immutable snapshots contain only review fields, never nested history or unrelated workspace data.
          ['title', 'journal', 'manuscriptCode', 'round', 'status', 'invitedAt', 'dueAt', 'submittedAt', 'recommendation', 'manuscriptUrl', 'summary', 'majorComments', 'minorComments', 'editorComments', 'notes'].forEach(function (field) { reviewSnapshot[field] = reviewItem[field] === undefined ? '' : reviewItem[field]; });
          reviewSnapshot.round = currentReviewRound;
          reviewSnapshot.checklist = copyPayload(Array.isArray(reviewItem.checklist) ? reviewItem.checklist : []);
          reviewItem.history = Array.isArray(reviewItem.history) ? reviewItem.history : [];
          reviewItem.history.push(reviewSnapshot);
          reviewItem.round = nextReviewRound;
          reviewItem.status = '审稿中'; reviewItem.recommendation = '尚未决定';
          reviewItem.checklist = [];
          ['invitedAt', 'dueAt', 'submittedAt', 'summary', 'majorComments', 'minorComments', 'editorComments', 'notes'].forEach(function (field) { reviewItem[field] = ''; });
          reviewItem.updated = nowText();
        }
        if (body.action === 'trash') {
          reviews.trash.unshift({ id: 'review-trash-' + nowId() + '-' + Math.random().toString(36).slice(2, 10), item: reviewItem, deletedAt: nowText() });
          reviews.items = reviews.items.filter(function (item) { return String(item.id) !== String(body.id); });
        }
        if (body.action === 'restore') {
          if (!reviewTrash.item || reviews.items.some(function (item) { return String(item.id) === String(reviewTrash.item.id); })) return response({ error: '无法恢复此任务，请重新载入' }, 409);
          reviews.items.push(reviewTrash.item);
        }
        if (body.action === 'restore' || body.action === 'purge') reviews.trash = reviews.trash.filter(function (entry) { return String(entry.id) !== String(body.id); });
        await saveWorkspace(reviewData, dataRevision);
        return response({ ok: true, peerReviews: reviews, createdId: body.action === 'create' ? reviewId : undefined, createdFolderId: createdReviewFolderId });
      }
      if (path === '/api/prompt-library' && body.action === 'reorder') {
        var orderedLibrary = data.promptLibrary || (data.promptLibrary = { prompts: [], trash: [], categories: ['通用'] });
        orderedLibrary.prompts = Array.isArray(orderedLibrary.prompts) ? orderedLibrary.prompts : [];
        orderedLibrary.trash = Array.isArray(orderedLibrary.trash) ? orderedLibrary.trash : [];
        orderedLibrary.categories = Array.isArray(orderedLibrary.categories) ? orderedLibrary.categories : [];
        var editedPrompt = body.currentPrompt;
        if (editedPrompt && editedPrompt.id != null) orderedLibrary.prompts.forEach(function (prompt) { if (String(prompt.id) === String(editedPrompt.id)) { prompt.title = String(editedPrompt.title || '未命名提示词').trim(); prompt.category = String(editedPrompt.category || '通用').trim() || '通用'; prompt.tags = String(editedPrompt.tags || '').trim(); prompt.body = String(editedPrompt.body || ''); prompt.updated = nowText(); } });
        if (body.movePromptId != null && String(body.movePromptCategory || '').trim()) orderedLibrary.prompts.forEach(function (prompt) { if (String(prompt.id) === String(body.movePromptId)) prompt.category = String(body.movePromptCategory).trim().slice(0, 40); });
        var requestedCategories = Array.isArray(body.categories) ? body.categories.map(function (item) { return String(item || '').trim().slice(0, 40); }).filter(Boolean) : [];
        var allPromptCategories = orderedLibrary.prompts.map(function (prompt) { return String(prompt.category || '通用').trim() || '通用'; });
        orderedLibrary.categories = Array.from(new Set(requestedCategories.concat(orderedLibrary.categories, allPromptCategories)));
        var promptById = new Map(orderedLibrary.prompts.map(function (prompt) { return [String(prompt.id), prompt]; }));
        var nextPromptOrder = [];
        (Array.isArray(body.promptIds) ? body.promptIds : []).forEach(function (id) { var prompt = promptById.get(String(id)); if (prompt && nextPromptOrder.indexOf(prompt) < 0) nextPromptOrder.push(prompt); });
        orderedLibrary.prompts.forEach(function (prompt) { if (nextPromptOrder.indexOf(prompt) < 0) nextPromptOrder.push(prompt); });
        orderedLibrary.prompts = nextPromptOrder;
        await saveWorkspace(data, dataRevision);
        return response({ ok: true, promptLibrary: orderedLibrary });
      }
      if (path === '/api/prompt-library' && (body.action === 'rename-category' || body.action === 'delete-category')) {
        var promptLibrary = data.promptLibrary || (data.promptLibrary = { prompts: [], trash: [], categories: ['通用'] });
        promptLibrary.prompts = Array.isArray(promptLibrary.prompts) ? promptLibrary.prompts : [];
        promptLibrary.trash = Array.isArray(promptLibrary.trash) ? promptLibrary.trash : [];
        promptLibrary.categories = Array.isArray(promptLibrary.categories) ? promptLibrary.categories : [];
        var oldCategory = String(body.category || '').trim();
        var managedCategory = oldCategory === '通用' ? '通用' : oldCategory;
        var categoryExists = managedCategory && (managedCategory === '通用' || promptLibrary.categories.indexOf(managedCategory) >= 0 || promptLibrary.prompts.some(function (prompt) { return String(prompt.category || '通用').trim() === managedCategory; }));
        if (!managedCategory || (managedCategory === '通用' && body.action === 'rename-category')) return response({ ok: false, error: '“通用”默认文件夹不能重命名' }, 400);
        if (!categoryExists) return response({ ok: false, error: '找不到该文件夹，可能已被移除' }, 404);
        var nextCategory = String(body.newCategory || '').trim().slice(0, 40);
        if (body.action === 'rename-category') {
          if (!nextCategory) return response({ ok: false, error: '文件夹名称不能为空' }, 400);
          if (promptLibrary.categories.some(function (item) { return String(item).toLocaleLowerCase() === nextCategory.toLocaleLowerCase() && String(item) !== managedCategory; }) || promptLibrary.prompts.some(function (prompt) { return String(prompt.category || '通用').toLocaleLowerCase() === nextCategory.toLocaleLowerCase() && String(prompt.category || '通用') !== managedCategory; })) return response({ ok: false, error: '已存在同名文件夹' }, 409);
        }
        var currentPrompt = body.currentPrompt;
        if (currentPrompt && currentPrompt.id != null) promptLibrary.prompts.forEach(function (prompt) { if (String(prompt.id) === String(currentPrompt.id)) { prompt.title = String(currentPrompt.title || '未命名提示词').trim(); prompt.category = String(currentPrompt.category || '通用').trim() || '通用'; prompt.tags = String(currentPrompt.tags || '').trim(); prompt.body = String(currentPrompt.body || ''); prompt.updated = nowText(); } });
        var destinationCategory = body.action === 'delete-category' ? String(body.destinationCategory || '').trim().slice(0, 40) : nextCategory;
        if (body.action === 'delete-category') {
          if (!destinationCategory || destinationCategory === managedCategory) destinationCategory = promptLibrary.categories.concat(promptLibrary.prompts.map(function (prompt) { return String(prompt.category || '通用').trim(); })).filter(function (item) { return item && item !== managedCategory; }).sort()[0] || '未分类';
          if (destinationCategory === managedCategory) destinationCategory = '未分类';
          if (promptLibrary.categories.indexOf(destinationCategory) < 0) promptLibrary.categories.push(destinationCategory);
        }
        promptLibrary.prompts.forEach(function (prompt) { if (String(prompt.category || '通用').trim() === managedCategory) prompt.category = destinationCategory; });
        promptLibrary.trash.forEach(function (entry) { if (entry.item && String(entry.item.category || '通用').trim() === managedCategory) entry.item.category = destinationCategory; });
        promptLibrary.categories = promptLibrary.categories.map(function (item) { return String(item) === managedCategory ? destinationCategory : String(item); }).filter(function (item, index, all) { return item && all.indexOf(item) === index; });
        if (managedCategory !== '通用' && promptLibrary.categories.indexOf('通用') < 0) promptLibrary.categories.unshift('通用');
        await saveWorkspace(data, dataRevision);
        return response({ ok: true, promptLibrary: promptLibrary });
      }
      if (path === '/api/backup') { if (!await getUser()) return response({ error: '请先登录后使用数据备份' }, 401); if (method === 'GET') return response({ ok: true, data: data }); var backup = body.backup; if (!backup || backup.format !== 'academic-research-hub-backup' || backup.version !== 1 || !backup.data || typeof backup.data !== 'object' || Array.isArray(backup.data)) return response({ ok: false, error: '备份文件格式无效或版本不受支持' }, 400); if (JSON.stringify(backup.data).length > 20000000) return response({ ok: false, error: '备份文件超过 20 MB' }, 413); workspace = JSON.parse(JSON.stringify(backup.data)); activeWritePayload = workspace; applyBrowser(workspace); await saveWorkspace(workspace, dataRevision, body.overrideConflict === true); return response({ ok: true, restoredAt: nowText() }); }
      if (path === '/api/note-studio' && body.action === 'save') { var historyNotes = data.noteStudio && data.noteStudio.notes || []; var historyNote = historyNotes.filter(function (item) { return String(item.id) === String(body.id); })[0]; if (historyNote) archiveVersion(historyNote, ['title', 'markdown', 'style'], { title: String(body.title || '未命名笔记').trim(), markdown: String(body.markdown || ''), style: ['paper', 'ink', 'mint'].indexOf(body.style) >= 0 ? body.style : 'paper' }, body.restoreVersion); }
      if (path === '/api/prompt-library' && body.action === 'save') { var historyPrompts = data.promptLibrary && data.promptLibrary.prompts || []; var historyPrompt = historyPrompts.filter(function (item) { return String(item.id) === String(body.id); })[0]; if (historyPrompt) archiveVersion(historyPrompt, ['title', 'category', 'tags', 'body'], { title: String(body.title || '未命名提示词').trim(), category: String(body.category || '通用').trim(), tags: String(body.tags || '').trim(), body: String(body.body || '') }, body.restoreVersion); }
      if (path === '/api/knowledge-base' && body.action === 'save-doc') { var historyDocs = data.knowledgeBase && data.knowledgeBase.docs || []; var historyDoc = historyDocs.filter(function (item) { return String(item.id) === String(body.id); })[0]; if (historyDoc) archiveVersion(historyDoc, ['title', 'content', 'folderId'], { title: String(body.title || '未命名文档').trim(), content: String(body.content || ''), folderId: body.folderId || '' }, body.restoreVersion); }
      if (path === '/api/note-studio') { var notes = data.noteStudio || (data.noteStudio = { notes: [], trash: [] }); notes.notes = Array.isArray(notes.notes) ? notes.notes : []; notes.trash = Array.isArray(notes.trash) ? notes.trash : []; if (method === 'GET') return response({ ok: true, noteStudio: notes }); if (body.action === 'create') notes.notes.unshift({ id: nowId(), title: '未命名笔记', markdown: '', style: 'paper', feishuUrl: '', feishuDocId: '', feishuExportedAt: '', updated: nowText() }); if (body.action === 'save') notes.notes.forEach(function (note) { if (String(note.id) === String(body.id)) { note.title = String(body.title || '未命名笔记').trim(); note.markdown = String(body.markdown || ''); note.style = ['paper', 'ink', 'mint'].indexOf(body.style) >= 0 ? body.style : 'paper'; if (typeof body.feishuUrl === 'string') note.feishuUrl = body.feishuUrl.trim().slice(0, 2048); if (typeof body.feishuDocId === 'string') note.feishuDocId = body.feishuDocId.trim().slice(0, 256); if (typeof body.feishuExportedAt === 'string') note.feishuExportedAt = body.feishuExportedAt.trim().slice(0, 64); note.updated = nowText(); } }); if (body.action === 'trash') { var removedNote = notes.notes.filter(function (note) { return String(note.id) === String(body.id); })[0]; if (removedNote) { notes.trash.unshift({ id: nowId(), item: removedNote, deletedAt: nowText() }); notes.notes = notes.notes.filter(function (note) { return String(note.id) !== String(body.id); }); } } if (body.action === 'restore') { var restoredNote = notes.trash.filter(function (entry) { return String(entry.id) === String(body.id); })[0]; if (restoredNote && restoredNote.item) { notes.notes.unshift(restoredNote.item); notes.trash = notes.trash.filter(function (entry) { return String(entry.id) !== String(body.id); }); } } if (body.action === 'purge') notes.trash = notes.trash.filter(function (entry) { return String(entry.id) !== String(body.id); }); if (body.action === 'purge-all') notes.trash = []; await saveWorkspace(data, dataRevision); return response({ ok: true, noteStudio: notes }); }
      if (path === '/api/prompt-library') { var library = data.promptLibrary || (data.promptLibrary = { prompts: [], trash: [], categories: ['通用'] }); library.prompts = Array.isArray(library.prompts) ? library.prompts : []; library.trash = Array.isArray(library.trash) ? library.trash : []; library.categories = Array.isArray(library.categories) ? library.categories : []; if (method === 'GET') return response({ ok: true, promptLibrary: library }); if (body.action === 'add-category') { var categoryName = String(body.category || '').trim().slice(0, 40); if (!categoryName) return response({ ok: false, error: '请输入分类名称' }, 400); if (!library.categories.some(function (item) { return String(item).toLocaleLowerCase() === categoryName.toLocaleLowerCase(); })) library.categories.push(categoryName); } if (body.action === 'create') { var promptCategory = String(body.category || '通用').trim() || '通用'; if (!library.categories.some(function (item) { return String(item) === promptCategory; })) library.categories.push(promptCategory); library.prompts.unshift({ id: nowId(), title: '未命名提示词', category: promptCategory, tags: '', body: '', updated: nowText() }); } if (body.action === 'save') library.prompts.forEach(function (prompt) { if (String(prompt.id) === String(body.id)) { prompt.title = String(body.title || '未命名提示词').trim(); prompt.category = String(body.category || '通用').trim(); if (!library.categories.some(function (item) { return String(item) === prompt.category; })) library.categories.push(prompt.category); prompt.tags = String(body.tags || '').trim(); prompt.body = String(body.body || ''); prompt.updated = nowText(); } }); if (body.action === 'trash') { var removedPrompt = library.prompts.filter(function (prompt) { return String(prompt.id) === String(body.id); })[0]; if (removedPrompt) { library.trash.unshift({ id: nowId(), item: removedPrompt, deletedAt: nowText() }); library.prompts = library.prompts.filter(function (prompt) { return String(prompt.id) !== String(body.id); }); } } if (body.action === 'restore') { var restoredPrompt = library.trash.filter(function (entry) { return String(entry.id) === String(body.id); })[0]; if (restoredPrompt && restoredPrompt.item) { library.prompts.unshift(restoredPrompt.item); library.trash = library.trash.filter(function (entry) { return String(entry.id) !== String(body.id); }); } } if (body.action === 'purge') library.trash = library.trash.filter(function (entry) { return String(entry.id) !== String(body.id); }); if (body.action === 'purge-all') library.trash = []; await saveWorkspace(data, dataRevision); return response({ ok: true, promptLibrary: library }); }
      if (path === '/api/variable-library') {
        var variableLibrary = data.variableLibrary || (data.variableLibrary = { items: [], trash: [] });
        variableLibrary.items = Array.isArray(variableLibrary.items) ? variableLibrary.items : [];
        variableLibrary.trash = Array.isArray(variableLibrary.trash) ? variableLibrary.trash : [];
        if (method === 'GET') return response({ ok: true, variableLibrary: variableLibrary });
        var previousVariableReferences = new Map(['save', 'duplicate', 'import'].indexOf(body.action) >= 0 ? variableLibrary.items.map(function (item) { return [String(item.id), new Set(variableReferenceValues(item))]; }) : []);
        var variableRoles = ['被解释变量', '核心解释变量', '控制变量', '机制变量', '调节变量', '经济后果变量', '异质性分析变量', '其他'];
        var duplicateId = null;
        var importedIds = [];
        if (body.action === 'import' && Array.isArray(body.items)) {
          var requestedUpdateIds = body.updateExisting && Array.isArray(body.updateIds) ? Array.from(new Set(body.updateIds.slice(0, 500).map(String))) : [];
          var missingUpdateIds = requestedUpdateIds.filter(function (id) { return !variableLibrary.items.some(function (item) { return String(item.id) === id; }); });
          if (missingUpdateIds.length) return response({ ok: false, error: '部分待更新变量已在预览后发生变化，请重新导入并检查预览' }, 409);
          var undoCreated = [], undoUpdated = [];
          var importedVariables = body.items.slice(0, 500).map(function (source) {
            source = source || {};
            var role = variableRoles.indexOf(source.role) >= 0 ? source.role : '其他';
            var entries = (Array.isArray(source.measureReferences) ? source.measureReferences : []).slice(0, 100).map(function (entry) { entry = entry || {}; var measures = Array.isArray(entry.measures) ? entry.measures.slice(0, 30).map(function (value) { return String(value || '').slice(0, 20000); }) : [String(entry.measure || '').slice(0, 20000)]; if (!measures.length) measures = ['']; var instruments = variableInstrumentValues(entry); var papers = Array.isArray(entry.papers) ? entry.papers.slice(0, 30).map(function (value) { return String(value || '').trim().slice(0, 500); }) : [String(entry.paper || '').trim().slice(0, 500)]; if (!papers.length) papers = ['']; return { role: [role], source: String(entry.source || '').slice(0, 20000), measure: measures[0], measures: measures, instrumentVariable: instruments[0], instrumentVariables: instruments, paper: papers[0], papers: papers, paperReferenceIds: papers.map(function () { return ''; }) }; });
            if (!entries.length) entries.push({ role: [role], source: '', measure: '', paper: '' });
            var first = entries[0];
            var existingVariable = source.id != null && requestedUpdateIds.indexOf(String(source.id)) >= 0 ? variableLibrary.items.filter(function (item) { return String(item.id) === String(source.id); })[0] : null;
            if (existingVariable) {
              var beforeFields = variableImportFields(existingVariable);
              existingVariable.name = String(source.name || existingVariable.name || '未命名变量').trim().slice(0, 200);
              existingVariable.role = [role];
              existingVariable.paper = first.paper;
              existingVariable.definition = String(source.definition || '').slice(0, 20000);
              existingVariable.measure = first.measure;
              existingVariable.measureReferences = entries;
              existingVariable.source = first.source;
              existingVariable.updated = nowText();
              undoUpdated.push({ id: String(existingVariable.id), name: existingVariable.name, before: beforeFields, afterFingerprint: variableImportFingerprint(variableImportFields(existingVariable)) });
              importedIds.push(existingVariable.id);
              return null;
            }
            var id = nowId();
            while (variableLibrary.items.some(function (item) { return String(item.id) === String(id); }) || variableLibrary.trash.some(function (entry) { return String(entry.item && entry.item.id) === String(id); }) || importedIds.some(function (existingId) { return String(existingId) === String(id); })) id += 1;
            importedIds.push(id);
            var createdVariable = { id: id, name: String(source.name || '未命名变量').trim().slice(0, 200), role: [role], symbol: '', unit: '', paper: first.paper, definition: String(source.definition || '').slice(0, 20000), measure: first.measure, measureReferences: entries, source: first.source, notes: '', updated: nowText() };
            undoCreated.push({ id: String(id), name: createdVariable.name, fingerprint: variableImportFingerprint(createdVariable) });
            return createdVariable;
          }).filter(Boolean);
          variableLibrary.items = importedVariables.concat(variableLibrary.items);
          var importHistory = Array.isArray(variableLibrary.importHistory) ? variableLibrary.importHistory.slice() : [];
          if (variableLibrary.importUndo && !importHistory.some(function (entry) { return entry && entry.id && entry.id === variableLibrary.importUndo.id; })) {
            var legacyImport = Object.assign({}, variableLibrary.importUndo);
            legacyImport.id = legacyImport.id || 'legacy-' + String(legacyImport.createdAt || nowId());
            importHistory.unshift(legacyImport);
          }
          var importRecord = { id: String(nowId()) + '-' + Math.random().toString(36).slice(2, 8), createdAt: nowText(), created: undoCreated, updated: undoUpdated };
          importHistory.unshift(importRecord);
          variableLibrary.importHistory = importHistory.slice(0, 10);
          variableLibrary.importUndo = importRecord;
        }
        if (body.action === 'undo-import') {
          var availableImportHistory = Array.isArray(variableLibrary.importHistory) ? variableLibrary.importHistory.slice() : [];
          if (!availableImportHistory.length && variableLibrary.importUndo) {
            var legacyUndo = Object.assign({}, variableLibrary.importUndo);
            legacyUndo.id = legacyUndo.id || 'legacy-' + String(legacyUndo.createdAt || nowId());
            availableImportHistory.push(legacyUndo);
          }
          var requestedImportId = body.importId == null ? '' : String(body.importId);
          var importUndo = requestedImportId ? availableImportHistory.filter(function (entry) { return String(entry.id) === requestedImportId; })[0] : availableImportHistory[0];
          if (!importUndo || (!Array.isArray(importUndo.created) && !Array.isArray(importUndo.updated))) return response({ ok: false, error: '没有可撤销的 CSV 导入记录' }, 404);
          var createdUndo = Array.isArray(importUndo.created) ? importUndo.created : [];
          var updatedUndo = Array.isArray(importUndo.updated) ? importUndo.updated : [];
          var importConflicts = [];
          createdUndo.forEach(function (entry) {
            var item = variableLibrary.items.filter(function (candidate) { return String(candidate.id) === String(entry.id); })[0];
            if (item && variableImportFingerprint(item) !== entry.fingerprint) importConflicts.push({ id: String(item.id), name: String(item.name || entry.name || '未命名变量'), reason: '新增后内容已修改' });
          });
          updatedUndo.forEach(function (entry) {
            var item = variableLibrary.items.filter(function (candidate) { return String(candidate.id) === String(entry.id); })[0];
            if (!item) {
              var trashed = variableLibrary.trash.filter(function (candidate) { return String(candidate.item && candidate.item.id) === String(entry.id); })[0];
              importConflicts.push({ id: String(entry.id), name: String(trashed && trashed.item && trashed.item.name || entry.name || '变量已不存在'), reason: trashed ? '变量已在回收站' : '变量已被删除' });
            } else if (variableImportFingerprint(variableImportFields(item)) !== entry.afterFingerprint) {
              importConflicts.push({ id: String(item.id), name: String(item.name || entry.name || '未命名变量'), reason: '导入后字段已修改' });
            }
          });
          if (importConflicts.length) return response({ ok: false, error: '以下变量在导入后已变化，为避免覆盖新内容，本批次撤销已停止；未更改任何数据', conflicts: importConflicts }, 409);
          var movedToTrash = 0;
          createdUndo.forEach(function (entry) {
            var item = variableLibrary.items.filter(function (candidate) { return String(candidate.id) === String(entry.id); })[0];
            if (!item) return;
            var trashId = nowId();
            while (variableLibrary.trash.some(function (candidate) { return String(candidate.id) === String(trashId); })) trashId += 1;
            variableLibrary.trash.unshift({ id: trashId, item: item, deletedAt: nowText() });
            variableLibrary.items = variableLibrary.items.filter(function (candidate) { return String(candidate.id) !== String(entry.id); });
            movedToTrash += 1;
          });
          updatedUndo.forEach(function (entry) {
            var item = variableLibrary.items.filter(function (candidate) { return String(candidate.id) === String(entry.id); })[0];
            Object.keys(entry.before || {}).forEach(function (key) {
              var value = entry.before[key];
              if (value && value.__variableImportMissing === true) delete item[key];
              else item[key] = cloneValue(value);
            });
            item.updated = nowText();
          });
          availableImportHistory = availableImportHistory.filter(function (entry) { return String(entry.id) !== String(importUndo.id); });
          variableLibrary.importHistory = availableImportHistory;
          variableLibrary.importUndo = availableImportHistory[0] || null;
          var undoneCounts = { createdMovedToTrash: movedToTrash, updatedRestored: updatedUndo.length };
        }
        if (body.action === 'reorder' && Array.isArray(body.ids)) {
          var variableOrderIds = body.ids.slice(0, 5000).map(String);
          var variableOrderSeen = Object.create(null);
          var reorderedVariables = [];
          variableOrderIds.forEach(function (id) {
            if (variableOrderSeen[id]) return;
            var orderedVariable = variableLibrary.items.filter(function (item) { return String(item.id) === id; })[0];
            if (orderedVariable) { reorderedVariables.push(orderedVariable); variableOrderSeen[id] = true; }
          });
          variableLibrary.items.forEach(function (item) { if (!variableOrderSeen[String(item.id)]) reorderedVariables.push(item); });
          variableLibrary.items = reorderedVariables;
        }
        if (body.action === 'create') { var createRoles = (Array.isArray(body.role) ? body.role : [body.role]).filter(function (role, index, all) { return variableRoles.indexOf(role) >= 0 && all.indexOf(role) === index; }); variableLibrary.items.push({ id: nowId(), name: '新变量', role: createRoles.length ? createRoles : ['被解释变量'], symbol: '', unit: '', paper: '', definition: '', measure: '', measureReferences: [], source: '', notes: '', updated: nowText() }); }
        if (body.action === 'duplicate') {
          var sourceVariable = variableLibrary.items.filter(function (item) { return String(item.id) === String(body.id); })[0];
          if (!sourceVariable) return response({ ok: false, error: '找不到要复制的变量' }, 404);
          var currentVariable = body.currentVariable || {};
          if (String(currentVariable.id) === String(sourceVariable.id)) {
            sourceVariable.name = String(currentVariable.name || sourceVariable.name || '未命名变量').trim().slice(0, 200);
            var duplicateRoles = (Array.isArray(currentVariable.role) ? currentVariable.role : [currentVariable.role]).filter(function (role, index, all) { return variableRoles.indexOf(role) >= 0 && all.indexOf(role) === index; });
            if (duplicateRoles.length) sourceVariable.role = duplicateRoles;
            sourceVariable.paper = String(currentVariable.paper || '').trim().slice(0, 500);
            sourceVariable.definition = String(currentVariable.definition || '').slice(0, 20000);
            sourceVariable.measure = String(currentVariable.measure || '').slice(0, 20000);
            if (Array.isArray(currentVariable.measureReferences)) sourceVariable.measureReferences = currentVariable.measureReferences.slice(0, 100).map(function (entry) { entry = entry || {}; var entryRoles = (Array.isArray(entry.role) ? entry.role : [entry.role]).filter(function (role, index, all) { return variableRoles.indexOf(role) >= 0 && all.indexOf(role) === index; }); var measures = Array.isArray(entry.measures) ? entry.measures.slice(0, 30).map(function (value) { return String(value || '').slice(0, 20000); }) : [String(entry.measure || '').slice(0, 20000)]; if (!measures.length) measures = ['']; var instruments = variableInstrumentValues(entry); var papers = Array.isArray(entry.papers) ? entry.papers.slice(0, 30).map(function (value) { return String(value || '').trim().slice(0, 500); }) : [String(entry.paper || '').trim().slice(0, 500)]; if (!papers.length) papers = ['']; var paperReferenceIds = Array.isArray(entry.paperReferenceIds) ? entry.paperReferenceIds.slice(0, papers.length).map(function (id) { return String(id || '').slice(0, 100); }) : []; while (paperReferenceIds.length < papers.length) paperReferenceIds.push(''); return { role: entryRoles.length ? entryRoles : ['其他'], source: String(entry.source || '').slice(0, 20000), measure: measures[0], measures: measures, instrumentVariable: instruments[0], instrumentVariables: instruments, paper: papers[0], papers: papers, paperReferenceIds: paperReferenceIds }; });
            if (sourceVariable.measureReferences.length) { sourceVariable.role = sourceVariable.measureReferences[0].role; sourceVariable.source = sourceVariable.measureReferences[0].source; sourceVariable.measure = sourceVariable.measureReferences[0].measure; sourceVariable.paper = sourceVariable.measureReferences[0].paper; }
            sourceVariable.source = String(currentVariable.source || '').slice(0, 20000);
            sourceVariable.notes = String(currentVariable.notes || '').slice(0, 20000);
            sourceVariable.updated = nowText();
          }
          var clonedVariable = JSON.parse(JSON.stringify(sourceVariable));
          delete clonedVariable.versions;
          clonedVariable.id = nowId();
          clonedVariable.name = String(sourceVariable.name || '未命名变量') + '（副本）';
          clonedVariable.updated = nowText();
          variableLibrary.items.unshift(clonedVariable);
          duplicateId = clonedVariable.id;
        }
        if (body.action === 'save') variableLibrary.items.forEach(function (item) {
          if (String(item.id) !== String(body.id)) return;
          var priorVariable = Object.assign({}, item);
          item.name = String(body.name || '未命名变量').trim().slice(0, 200);
          var saveRoles = (Array.isArray(body.role) ? body.role : [body.role]).filter(function (role, index, all) { return variableRoles.indexOf(role) >= 0 && all.indexOf(role) === index; });
          item.role = saveRoles.length ? saveRoles : ['其他'];
          if (Object.prototype.hasOwnProperty.call(body, 'symbol')) item.symbol = String(body.symbol || '').trim().slice(0, 80);
          if (Object.prototype.hasOwnProperty.call(body, 'unit')) item.unit = String(body.unit || '').trim().slice(0, 200);
          item.paper = String(body.paper || '').trim().slice(0, 500);
          item.definition = String(body.definition || '').slice(0, 20000);
          item.measure = String(body.measure || '').slice(0, 20000);
          if (Array.isArray(body.measureReferences)) item.measureReferences = body.measureReferences.slice(0, 100).map(function (entry) { entry = entry || {}; var entryRoles = (Array.isArray(entry.role) ? entry.role : [entry.role]).filter(function (role, index, all) { return variableRoles.indexOf(role) >= 0 && all.indexOf(role) === index; }); var measures = Array.isArray(entry.measures) ? entry.measures.slice(0, 30).map(function (value) { return String(value || '').slice(0, 20000); }) : [String(entry.measure || '').slice(0, 20000)]; if (!measures.length) measures = ['']; var instruments = variableInstrumentValues(entry); var papers = Array.isArray(entry.papers) ? entry.papers.slice(0, 30).map(function (value) { return String(value || '').trim().slice(0, 500); }) : [String(entry.paper || '').trim().slice(0, 500)]; if (!papers.length) papers = ['']; var paperReferenceIds = Array.isArray(entry.paperReferenceIds) ? entry.paperReferenceIds.slice(0, papers.length).map(function (id) { return String(id || '').slice(0, 100); }) : []; while (paperReferenceIds.length < papers.length) paperReferenceIds.push(''); return { role: entryRoles.length ? entryRoles : ['其他'], source: String(entry.source || '').slice(0, 20000), measure: measures[0], measures: measures, instrumentVariable: instruments[0], instrumentVariables: instruments, paper: papers[0], papers: papers, paperReferenceIds: paperReferenceIds }; });
          if (item.measureReferences.length) { item.role = item.measureReferences[0].role; item.source = item.measureReferences[0].source; item.measure = item.measureReferences[0].measure; item.paper = item.measureReferences[0].paper; }
          item.source = String(body.source || '').slice(0, 20000);
          item.notes = String(body.notes || '').slice(0, 20000);
          archiveVersion(priorVariable, ['name','role','definition','measure','source','paper','measureReferences','notes'], item, true);
          if (priorVariable.versions) item.versions = priorVariable.versions;
          item.updated = nowText();
        });
        if (body.action === 'trash') {
          var removedVariable = variableLibrary.items.filter(function (item) { return String(item.id) === String(body.id); })[0];
          if (removedVariable) { variableLibrary.trash.unshift({ id: nowId(), item: removedVariable, deletedAt: nowText() }); variableLibrary.items = variableLibrary.items.filter(function (item) { return String(item.id) !== String(body.id); }); }
        }
        if (body.action === 'restore') {
          var restoredVariable = variableLibrary.trash.filter(function (entry) { return String(entry.id) === String(body.id); })[0];
          if (restoredVariable && restoredVariable.item) { variableLibrary.items.unshift(restoredVariable.item); variableLibrary.trash = variableLibrary.trash.filter(function (entry) { return String(entry.id) !== String(body.id); }); }
        }
        if (body.action === 'purge') variableLibrary.trash = variableLibrary.trash.filter(function (entry) { return String(entry.id) !== String(body.id); });
        if (body.action === 'purge-all') variableLibrary.trash = [];
        if (['save', 'duplicate', 'import'].indexOf(body.action) >= 0) rememberVariableReferences(variableLibrary, previousVariableReferences, body.action === 'duplicate' ? duplicateId : null);
        await saveWorkspace(data, dataRevision);
        return response({ ok: true, variableLibrary: variableLibrary, duplicateId: duplicateId, importedIds: importedIds, undone: undoneCounts || null });
      }
      if (path === '/api/references/folders' && method === 'GET') return response({ ok: true, folders: data.referenceLibrary && Array.isArray(data.referenceLibrary.folders) ? data.referenceLibrary.folders : [] });
      if (path === '/api/references') {
        var initializedReferenceLibrary = data.referenceLibrary || (data.referenceLibrary = { items: [], trash: [], folders: [] });
        initializedReferenceLibrary.items = Array.isArray(initializedReferenceLibrary.items) ? initializedReferenceLibrary.items : [];
        initializedReferenceLibrary.trash = Array.isArray(initializedReferenceLibrary.trash) ? initializedReferenceLibrary.trash : [];
        initializedReferenceLibrary.folders = Array.isArray(initializedReferenceLibrary.folders) ? initializedReferenceLibrary.folders : [];
      }
      if (path === '/api/references' && method === 'POST' && body.action === 'import-tracked') {
        if (!Array.isArray(body.items) || !body.items.length || body.items.length > 200) return response({ ok: false, error: '请选择 1 至 200 篇文章后再加入文献库' }, 400);
        var trackedLibrary = data.referenceLibrary;
        var trackedFolderId = String(body.folderId || '');
        var trackedFolder = trackedLibrary.folders.find(function (folder) { return String(folder.id) === trackedFolderId; });
        if (trackedFolderId && !trackedFolder) return response({ ok: false, error: '目标文件夹已删除或不存在，请刷新文件夹后重新选择' }, 409);
        var trackedResults = [], trackedAdditions = [];
        function trackedDoi(value) { return String(value || '').trim().replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '').replace(/[\s?#].*$/, '').toLowerCase(); }
        function trackedText(value) { return String(value || '').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, ''); }
        body.items.forEach(function (source, index) {
          source = source && typeof source === 'object' ? source : {};
          var articleId = String(source.trackerArticleId || '').trim().slice(0, 128);
          var title = String(source.title || '').trim().slice(0, 2000);
          if (!articleId || !title) { trackedResults.push({ articleId: articleId, title: title, status: 'failed', error: '文章标识或标题缺失' }); return; }
          var doi = trackedDoi(source.doi).slice(0, 512);
          var authors = String(source.authors || '').trim().slice(0, 5000);
          var titleKey = trackedText(title), authorKey = trackedText(authors);
          var duplicate = trackedLibrary.items.concat(trackedAdditions).find(function (item) {
            var existingDoi = trackedDoi(item.doi);
            if (doi && existingDoi) return doi === existingDoi;
            if (String(item.trackerArticleId || '') === articleId) return true;
            return titleKey.length >= 16 && authorKey && trackedText(item.title) === titleKey && trackedText(item.authors) === authorKey;
          });
          if (duplicate) { trackedResults.push({ articleId: articleId, title: title, status: 'duplicate', referenceId: duplicate.id }); return; }
          var id = 'ref-' + nowId().toString(36) + '-' + Math.random().toString(36).slice(2, 10) + '-' + index;
          var reference = { id: id, title: title, authors: authors, year: String(source.year || '').replace(/[^0-9]/g, '').slice(0, 4),
            type: '期刊论文', source: String(source.source || '').trim().slice(0, 1000), locator: '', doi: doi, url: String(source.url || '').trim().slice(0, 2048),
            abstract: String(source.abstract || '').slice(0, 20000), abstractSource: String(source.abstractSource || '').slice(0, 120),
            keywords: String(source.keywords || '').slice(0, 5000), keywordsSource: String(source.keywordsSource || '').slice(0, 120),
            tags: '', folderId: trackedFolderId, projectId: '', knowledgeDocId: '', notes: '', trackerArticleId: articleId, updated: nowText() };
          trackedAdditions.push(reference);
          trackedResults.push({ articleId: articleId, title: title, status: 'added', referenceId: id });
        });
        if (trackedAdditions.length) {
          trackedLibrary.items = trackedAdditions.concat(trackedLibrary.items);
          // One write: never create placeholder records or claim success before cloud persistence.
          await saveWorkspace(data, dataRevision);
        }
        return response({ ok: true, importVersion: 2, importFolderId: trackedFolderId, importFolderName: trackedFolder ? trackedFolder.name || '未命名文件夹' : '未分类', referenceLibrary: trackedLibrary, importResults: trackedResults });
      }
      if (path === '/api/references' && method === 'POST' && body.action === 'bulk-move') {
        var bulkReferenceLibrary = data.referenceLibrary || (data.referenceLibrary = { items: [], trash: [], folders: [] });
        bulkReferenceLibrary.items = Array.isArray(bulkReferenceLibrary.items) ? bulkReferenceLibrary.items : [];
        bulkReferenceLibrary.folders = Array.isArray(bulkReferenceLibrary.folders) ? bulkReferenceLibrary.folders : [];
        var bulkIds = Array.isArray(body.ids) ? Array.from(new Set(body.ids.map(function (id) { return String(id || '').trim(); }).filter(Boolean))) : [];
        if (!bulkIds.length || bulkIds.length > 2000) return response({ ok: false, error: '请选择 1 至 2000 篇文献后再批量移动' }, 400);
        var bulkFolderId = String(body.folderId || '');
        if (bulkFolderId && !bulkReferenceLibrary.folders.some(function (folder) { return String(folder.id) === bulkFolderId; })) return response({ ok: false, error: '目标文件夹不存在，请刷新后重试' }, 404);
        var bulkReferences = bulkReferenceLibrary.items.filter(function (item) { return bulkIds.indexOf(String(item.id)) >= 0; });
        if (bulkReferences.length !== bulkIds.length) return response({ ok: false, error: '部分文献已发生变化，请刷新后重新选择' }, 409);
        var bulkMovedCount = 0;
        bulkReferences.forEach(function (item) {
          if (String(item.folderId || '') === bulkFolderId) return;
          item.folderId = bulkFolderId;
          item.updated = nowText();
          bulkMovedCount += 1;
        });
        await saveWorkspace(data, dataRevision);
        return response({ ok: true, referenceLibrary: bulkReferenceLibrary, selectedCount: bulkReferences.length, movedCount: bulkMovedCount });
      }
      if (path === '/api/references' && method === 'POST' && body.action === 'folder-reorder') {
        var reorderLibrary = data.referenceLibrary || (data.referenceLibrary = { items: [], trash: [], folders: [] });
        reorderLibrary.folders = Array.isArray(reorderLibrary.folders) ? reorderLibrary.folders : [];
        var requestedFolderIds = Array.isArray(body.ids) ? body.ids.map(function (id) { return String(id || '').trim(); }) : [];
        var currentFolderIds = reorderLibrary.folders.map(function (folder) { return String(folder.id); });
        if (requestedFolderIds.length !== currentFolderIds.length || new Set(requestedFolderIds).size !== requestedFolderIds.length || requestedFolderIds.some(function (id) { return currentFolderIds.indexOf(id) < 0; })) return response({ ok: false, error: '文件夹列表已发生变化，请刷新后重试' }, 409);
        var folderById = Object.create(null);
        reorderLibrary.folders.forEach(function (folder) { folderById[String(folder.id)] = folder; });
        reorderLibrary.folders = requestedFolderIds.map(function (id) { return folderById[id]; });
        await saveWorkspace(data, dataRevision);
        return response({ ok: true, referenceLibrary: reorderLibrary });
      }
      if (path === '/api/references' && method === 'POST' && ['folder-create', 'folder-rename', 'folder-delete'].indexOf(body.action) >= 0) {
        var folderLibrary = data.referenceLibrary || (data.referenceLibrary = { items: [], trash: [], folders: [] });
        folderLibrary.items = Array.isArray(folderLibrary.items) ? folderLibrary.items : [];
        folderLibrary.trash = Array.isArray(folderLibrary.trash) ? folderLibrary.trash : [];
        folderLibrary.folders = Array.isArray(folderLibrary.folders) ? folderLibrary.folders : [];
        var folderName = String(body.name || '').trim().slice(0, 60);
        if (body.action === 'folder-create') {
          if (!folderName) return response({ ok: false, error: '文件夹名称不能为空' }, 400);
          if (folderLibrary.folders.some(function (folder) { return String(folder.name || '').toLowerCase() === folderName.toLowerCase(); })) return response({ ok: false, error: '同名文件夹已存在' }, 409);
          var createdReferenceFolder = { id: nowId(), name: folderName, created: nowText(), updated: nowText() };
          folderLibrary.folders.push(createdReferenceFolder);
          await saveWorkspace(data, dataRevision);
          return response({ ok: true, referenceLibrary: folderLibrary, folderId: createdReferenceFolder.id });
        }
        var targetReferenceFolder = folderLibrary.folders.find(function (folder) { return String(folder.id) === String(body.id); });
        if (!targetReferenceFolder) return response({ ok: false, error: '找不到该文件夹' }, 404);
        if (body.action === 'folder-rename') {
          if (!folderName) return response({ ok: false, error: '文件夹名称不能为空' }, 400);
          if (folderLibrary.folders.some(function (folder) { return String(folder.id) !== String(body.id) && String(folder.name || '').toLowerCase() === folderName.toLowerCase(); })) return response({ ok: false, error: '同名文件夹已存在' }, 409);
          targetReferenceFolder.name = folderName; targetReferenceFolder.updated = nowText();
        } else {
          folderLibrary.folders = folderLibrary.folders.filter(function (folder) { return String(folder.id) !== String(body.id); });
          folderLibrary.items.forEach(function (reference) { if (String(reference.folderId || '') === String(body.id)) { reference.folderId = ''; reference.updated = nowText(); } });
          folderLibrary.trash.forEach(function (entry) { if (entry.item && String(entry.item.folderId || '') === String(body.id)) entry.item.folderId = ''; });
        }
        await saveWorkspace(data, dataRevision);
        return response({ ok: true, referenceLibrary: folderLibrary });
      }
      if (path === '/api/references' && method === 'POST' && body.action === 'create') {
        var createReferenceLibrary = data.referenceLibrary || (data.referenceLibrary = { items: [], trash: [], folders: [] });
        createReferenceLibrary.items = Array.isArray(createReferenceLibrary.items) ? createReferenceLibrary.items : [];
        createReferenceLibrary.trash = Array.isArray(createReferenceLibrary.trash) ? createReferenceLibrary.trash : [];
        createReferenceLibrary.folders = Array.isArray(createReferenceLibrary.folders) ? createReferenceLibrary.folders : [];
        var createFolderId = createReferenceLibrary.folders.some(function (folder) { return String(folder.id) === String(body.folderId || ''); }) ? String(body.folderId) : '';
        var createdReference = { id: nowId(), title: '未命名文献', authors: '', year: '', type: '期刊论文', source: '', locator: '', doi: '', url: '', abstract: '', abstractSource: '', keywords: '', keywordsSource: '', tags: '', folderId: createFolderId, projectId: '', knowledgeDocId: '', notes: '', updated: nowText() };
        createReferenceLibrary.items.unshift(createdReference);
        await saveWorkspace(data, dataRevision);
        return response({ ok: true, referenceLibrary: createReferenceLibrary });
      }
      if (path === '/api/references' && method === 'POST' && body.action === 'save') {
        var folderSaveLibrary = data.referenceLibrary || (data.referenceLibrary = { items: [], trash: [], folders: [] });
        folderSaveLibrary.folders = Array.isArray(folderSaveLibrary.folders) ? folderSaveLibrary.folders : [];
        var folderSaveReference = (folderSaveLibrary.items || []).find(function (reference) { return String(reference.id) === String(body.id); });
        if (folderSaveReference) folderSaveReference.folderId = folderSaveLibrary.folders.some(function (folder) { return String(folder.id) === String(body.folderId || ''); }) ? String(body.folderId) : '';
      }
      if (path === '/api/references' && method === 'POST' && (body.action === 'merge-duplicates' || body.action === 'unmerge' || body.action === 'batch-enrich')) {
        var mergeLibrary = data.referenceLibrary || (data.referenceLibrary = { items: [], trash: [] });
        mergeLibrary.items = Array.isArray(mergeLibrary.items) ? mergeLibrary.items : [];
        mergeLibrary.trash = Array.isArray(mergeLibrary.trash) ? mergeLibrary.trash : [];
        mergeLibrary.folders = Array.isArray(mergeLibrary.folders) ? mergeLibrary.folders : [];
        if (body.action === 'unmerge') {
          var unmergeItem = mergeLibrary.items.find(function (item) { return String(item.id) === String(body.id); });
          if (!unmergeItem || !unmergeItem.mergedInto) return response({ ok: false, error: '找不到已合并的文献' }, 404);
          delete unmergeItem.mergedInto; delete unmergeItem.mergedAt; unmergeItem.updated = nowText();
          await saveWorkspace(data, dataRevision);
          return response({ ok: true, referenceLibrary: mergeLibrary });
        }
        if (body.action === 'batch-enrich') {
          var enrichmentEntries = Array.isArray(body.entries) ? body.entries.slice(0, 20) : [];
          var enrichmentFields = ['title', 'authors', 'year', 'source', 'locator', 'url', 'abstract', 'keywords', 'abstractSource', 'keywordsSource'];
          var enrichmentUpdated = 0, enrichmentFilled = 0;
          enrichmentEntries.forEach(function (entry) {
            if (!entry || entry.id == null || !entry.fields || typeof entry.fields !== 'object' || Array.isArray(entry.fields)) return;
            var reference = mergeLibrary.items.find(function (item) { return String(item.id) === String(entry.id); });
            if (!reference || reference.mergedInto) return;
            var itemUpdated = false;
            enrichmentFields.forEach(function (field) {
              if (!Object.prototype.hasOwnProperty.call(entry.fields, field)) return;
              var currentValue = String(reference[field] || '').trim();
              if (currentValue && !(field === 'title' && currentValue === '未命名文献')) return;
              var suggestedValue = String(entry.fields[field] || '').trim();
              if (!suggestedValue) return;
              if (field === 'year') suggestedValue = suggestedValue.replace(/[^0-9]/g, '').slice(0, 4);
              else suggestedValue = suggestedValue.slice(0, field === 'abstract' ? 20000 : field === 'keywords' ? 5000 : field === 'title' || field === 'authors' ? 2000 : field === 'url' ? 2048 : field.indexOf('Source') >= 0 ? 120 : 1000);
              if (!suggestedValue) return;
              reference[field] = suggestedValue; itemUpdated = true; enrichmentFilled += 1;
            });
            if (itemUpdated) { reference.updated = nowText(); enrichmentUpdated += 1; }
          });
          if (!enrichmentUpdated) return response({ ok: false, error: '没有可安全补全的空白字段；已有信息未被覆盖' }, 409);
          await saveWorkspace(data, dataRevision);
          return response({ ok: true, referenceLibrary: mergeLibrary, updatedCount: enrichmentUpdated, filledFieldCount: enrichmentFilled });
        }
        var primaryRef = mergeLibrary.items.find(function (item) { return String(item.id) === String(body.primaryId); });
        var mergeIds = Array.isArray(body.duplicateIds) ? Array.from(new Set(body.duplicateIds.map(String))).filter(function (id) { return id && id !== String(body.primaryId); }).slice(0, 50) : [];
        var duplicateRefs = mergeLibrary.items.filter(function (item) { return mergeIds.indexOf(String(item.id)) >= 0; });
        if (!primaryRef || primaryRef.mergedInto) return response({ ok: false, error: '主条目不存在或已是合并别名' }, 409);
        if (!mergeIds.length || duplicateRefs.length !== mergeIds.length || duplicateRefs.some(function (item) { return item.mergedInto; })) return response({ ok: false, error: '重复项已变化，请重新检查后再合并' }, 409);
        var mergeFields = ['title', 'authors', 'year', 'type', 'source', 'locator', 'doi', 'url', 'projectId', 'knowledgeDocId'];
        function meaningfulReferenceValue(key, value) { var text = String(value || '').trim(); return !!text && !(key === 'title' && text === '未命名文献'); }
        function mergeReferenceTags(values) {
          var result = [], seen = Object.create(null);
          values.join('；').split(/[；;,，]+/).forEach(function (tag) { var clean = tag.trim(); var key = clean.toLocaleLowerCase(); if (clean && !seen[key]) { seen[key] = true; result.push(clean); } });
          return result.join('；');
        }
        duplicateRefs.forEach(function (duplicate) {
          mergeFields.forEach(function (key) { if (!meaningfulReferenceValue(key, primaryRef[key]) && meaningfulReferenceValue(key, duplicate[key])) primaryRef[key] = duplicate[key]; });
          primaryRef.tags = mergeReferenceTags([primaryRef.tags || '', duplicate.tags || '']);
          var primaryNotes = String(primaryRef.notes || '').trim(), duplicateNotes = String(duplicate.notes || '').trim();
          if (duplicateNotes && duplicateNotes !== primaryNotes && primaryNotes.indexOf(duplicateNotes) < 0) primaryRef.notes = (primaryNotes ? primaryNotes + '\n\n' : '') + '—— 合并自：' + String(duplicate.title || '未命名文献') + ' ——\n' + duplicateNotes;
          duplicate.mergedInto = String(primaryRef.id); duplicate.mergedAt = nowText(); duplicate.updated = nowText();
        });
        primaryRef.updated = nowText();
        await saveWorkspace(data, dataRevision);
        return response({ ok: true, referenceLibrary: mergeLibrary, mergedCount: duplicateRefs.length });
      }
      if (path === '/api/research-projects' && method === 'POST' && body.action === 'save' && Array.isArray(body.links)) {
        var linkTypes = ['paper', 'reference', 'variable', 'knowledge', 'note'];
        var validLinks = body.links.slice(0, 100).filter(function (link) {
          return link && linkTypes.indexOf(link.type) >= 0 && typeof link.id === 'string' && link.id.length > 0 && link.id.length <= 128;
        }).map(function (link) { return { type: link.type, id: link.id }; });
        var linkedProject = ((data.researchProjects || {}).projects || []).find(function (project) { return String(project.id) === String(body.id); });
        if (linkedProject) linkedProject.links = validLinks.filter(function (link, index) {
          return validLinks.findIndex(function (other) { return other.type === link.type && other.id === link.id; }) === index;
        });
      }
      if (path === '/api/research-projects') { var projects = data.researchProjects || (data.researchProjects = { projects: [], trash: [] }); projects.projects = Array.isArray(projects.projects) ? projects.projects : []; projects.trash = Array.isArray(projects.trash) ? projects.trash : []; if (method === 'GET') return response({ ok: true, researchProjects: projects }); if (body.action === 'create') projects.projects.unshift({ id: nowId(), title: '未命名项目', category: '通用', status: '规划中', goal: '', start: '', end: '', progress: 0, members: '', milestones: '', resources: '', links: [], updated: nowText() }); if (body.action === 'save') projects.projects.forEach(function (project) { if (String(project.id) === String(body.id)) { project.title = String(body.title || '未命名项目').trim(); project.category = String(body.category || '通用').trim() || '通用'; project.status = ['规划中', '进行中', '已完成', '暂停'].indexOf(body.status) >= 0 ? body.status : '规划中'; project.goal = String(body.goal || ''); project.start = String(body.start || ''); project.end = String(body.end || ''); project.progress = Math.max(0, Math.min(100, Number(body.progress) || 0)); project.members = String(body.members || ''); project.milestones = String(body.milestones || ''); project.resources = String(body.resources || ''); project.updated = nowText(); } }); if (body.action === 'trash') { var removedProject = projects.projects.filter(function (project) { return String(project.id) === String(body.id); })[0]; if (removedProject) { projects.trash.unshift({ id: nowId(), item: removedProject, deletedAt: nowText() }); projects.projects = projects.projects.filter(function (project) { return String(project.id) !== String(body.id); }); } } if (body.action === 'restore') { var restoredProject = projects.trash.filter(function (entry) { return String(entry.id) === String(body.id); })[0]; if (restoredProject && restoredProject.item) { projects.projects.unshift(restoredProject.item); projects.trash = projects.trash.filter(function (entry) { return String(entry.id) !== String(body.id); }); } } if (body.action === 'purge') projects.trash = projects.trash.filter(function (entry) { return String(entry.id) !== String(body.id); }); if (body.action === 'purge-all') projects.trash = []; await saveWorkspace(data, dataRevision); return response({ ok: true, researchProjects: projects }); }
      if (path === '/api/data-code-library') { var dataCode = data.dataCodeLibrary || (data.dataCodeLibrary = { items: [], trash: [] }); dataCode.items = Array.isArray(dataCode.items) ? dataCode.items : []; dataCode.trash = Array.isArray(dataCode.trash) ? dataCode.trash : []; if (method === 'GET') return response({ ok: true, dataCodeLibrary: dataCode }); if (body.action === 'create') dataCode.items.unshift({ id: nowId(), title: '未命名数据资源', category: '通用', kind: '数据集', projectId: '', paperTitle: '', source: '', coverage: '', version: 'v1.0', environment: '', location: '', description: '', variables: '', runOrder: '', checks: {}, updated: nowText() }); if (body.action === 'save') dataCode.items.forEach(function (item) { if (String(item.id) === String(body.id)) { item.title = String(body.title || '未命名数据资源').trim(); item.category = String(body.category || '通用').trim() || '通用'; item.kind = ['数据集', '分析代码', '复现包'].indexOf(body.kind) >= 0 ? body.kind : '数据集'; item.projectId = String(body.projectId || ''); item.paperTitle = String(body.paperTitle || ''); item.source = String(body.source || ''); item.coverage = String(body.coverage || ''); item.version = String(body.version || ''); item.environment = String(body.environment || ''); item.location = String(body.location || ''); item.description = String(body.description || ''); item.variables = String(body.variables || ''); item.runOrder = String(body.runOrder || ''); item.checks = body.checks && typeof body.checks === 'object' ? body.checks : {}; item.updated = nowText(); } }); if (body.action === 'trash') { var removedDataCode = dataCode.items.filter(function (item) { return String(item.id) === String(body.id); })[0]; if (removedDataCode) { dataCode.trash.unshift({ id: nowId(), item: removedDataCode, deletedAt: nowText() }); dataCode.items = dataCode.items.filter(function (item) { return String(item.id) !== String(body.id); }); } } if (body.action === 'restore') { var restoredDataCode = dataCode.trash.filter(function (entry) { return String(entry.id) === String(body.id); })[0]; if (restoredDataCode && restoredDataCode.item) { dataCode.items.unshift(restoredDataCode.item); dataCode.trash = dataCode.trash.filter(function (entry) { return String(entry.id) !== String(body.id); }); } } if (body.action === 'purge') dataCode.trash = dataCode.trash.filter(function (entry) { return String(entry.id) !== String(body.id); }); if (body.action === 'purge-all') dataCode.trash = []; await saveWorkspace(data, dataRevision); return response({ ok: true, dataCodeLibrary: dataCode }); }
      if (path === '/api/references') { var references = data.referenceLibrary || (data.referenceLibrary = { items: [], trash: [] }); references.items = Array.isArray(references.items) ? references.items : []; references.trash = Array.isArray(references.trash) ? references.trash : []; if (method === 'GET') return response({ ok: true, referenceLibrary: references }); if (body.action === 'create') references.items.unshift({ id: nowId(), title: '未命名文献', authors: '', year: '', type: '期刊论文', source: '', locator: '', doi: '', url: '', abstract: '', abstractSource: '', keywords: '', keywordsSource: '', tags: '', projectId: '', knowledgeDocId: '', notes: '', updated: nowText() }); if (body.action === 'save') references.items.forEach(function (item) { if (String(item.id) === String(body.id)) { item.title = String(body.title || '未命名文献').trim(); item.authors = String(body.authors || '').trim(); item.year = String(body.year || '').replace(/[^0-9]/g, '').slice(0, 4); item.type = ['期刊论文', '书籍', '会议论文', '报告', '网页'].indexOf(body.type) >= 0 ? body.type : '期刊论文'; item.source = String(body.source || '').trim(); item.locator = String(body.locator || '').trim(); item.doi = String(body.doi || '').trim().replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, ''); item.url = String(body.url || '').trim(); item.abstract = String(body.abstract || '').slice(0, 20000); item.abstractSource = String(body.abstractSource || '').slice(0, 120); item.keywords = String(body.keywords || '').slice(0, 5000); item.keywordsSource = String(body.keywordsSource || '').slice(0, 120); item.tags = String(body.tags || '').trim(); item.projectId = String(body.projectId || ''); item.knowledgeDocId = String(body.knowledgeDocId || ''); item.notes = String(body.notes || ''); item.updated = nowText(); } }); if (body.action === 'trash') { var removedReference = references.items.filter(function (item) { return String(item.id) === String(body.id); })[0]; if (removedReference) { references.trash.unshift({ id: nowId(), item: removedReference, deletedAt: nowText() }); references.items = references.items.filter(function (item) { return String(item.id) !== String(body.id); }); } } if (body.action === 'restore') { var restoredReference = references.trash.filter(function (entry) { return String(entry.id) === String(body.id); })[0]; if (restoredReference && restoredReference.item) { references.items.unshift(restoredReference.item); references.trash = references.trash.filter(function (entry) { return String(entry.id) !== String(body.id); }); } } if (body.action === 'purge') references.trash = references.trash.filter(function (entry) { return String(entry.id) !== String(body.id); }); if (body.action === 'purge-all') references.trash = []; await saveWorkspace(data, dataRevision); return response({ ok: true, referenceLibrary: references }); }
      if (path === '/api/overview') return response(overview());
      if (path === '/api/study-progress' && method === 'POST') {
        var studySettings = { label: String(body.label || '学业进度').trim() || '学业进度', stage: String(body.stage || '').trim(), start: String(body.start || '').trim(), end: String(body.end || '').trim() };
        if (!calculateStudyProgress(studySettings).configured) return response({ ok: false, error: '请填写有效日期，且预计毕业日期必须晚于入学日期' }, 422);
        data.studyProgress = studySettings;
        await saveWorkspace(data, dataRevision); return response({ ok: true, phd: overview().phd });
      }
      if (path === '/api/graduation-settings' && method === 'POST') {
        var required = Math.max(0, Math.floor(Number(body.required) || 0));
        var achieved = Math.max(0, Math.floor(Number(body.achieved) || 0));
        data.graduationConfig = { label: 'C刊/SCI论文', achieved: achieved, required: required };
        await saveWorkspace(data, dataRevision); return response({ ok: true, graduation: graduation(data.publications, data.graduationConfig) });
      }
      if (path === '/api/news') return response({ ok: true, data: { news: {}, weather: null } });
      if (path === '/api/todos') {
        if (method === 'GET') return response(data.todos);
        if (body.action === 'add-revision') {
          var revisionUser = await getUser();
          if (!revisionUser || String(revisionUser.email || '').trim().toLowerCase() !== String(body.accountEmail || '').trim().toLowerCase()) return response({ ok: false, error: '账号已切换，请重新操作' }, 409);
          var revisionPaperKey = String(body.paperKey || ''), revisionRoundId = String(body.roundId || ''), revisionItemId = String(body.itemId || '');
          if (!/^[A-Za-z0-9_-]{1,120}$/.test(revisionPaperKey) || !/^r[A-Za-z0-9_-]{8,64}$/.test(revisionRoundId) || !/^r[A-Za-z0-9_-]{8,64}$/.test(revisionItemId)) return response({ ok: false, error: '返修意见标识无效' }, 422);
          var revisionCards, revisionFields;
          try {
            revisionCards = JSON.parse((data.researchHub || {})['research-hub-cards-v1'] || '{}');
            revisionFields = JSON.parse((data.researchHub || {})['research-hub-fields-v1'] || '{}');
          } catch (_) { return response({ ok: false, error: '论文数据尚未同步，请保存后重试' }, 409); }
          var revisionBasePaper;
          ['submitted', 'published'].some(function (kind) { revisionBasePaper = (((revisionCards[kind] || {}).added) || {})[revisionPaperKey]; return !!revisionBasePaper; });
          if (!revisionBasePaper) return response({ ok: false, error: '原论文已删除或尚未同步' }, 404);
          var revisionPaper = Object.assign({}, revisionBasePaper, revisionFields[revisionPaperKey] || {});
          var revisionRound = (Array.isArray(revisionPaper.submissionRevisionRounds) ? revisionPaper.submissionRevisionRounds : []).find(function (round) { return round.id === revisionRoundId; });
          var revisionItems = revisionRound && Array.isArray(revisionRound.items) ? revisionRound.items : [];
          var revisionIndex = revisionItems.findIndex(function (item) { return item.id === revisionItemId; });
          var revisionItem = revisionItems[revisionIndex];
          if (!revisionItem) return response({ ok: false, error: '原返修意见已删除或尚未同步' }, 404);
          data.todos = Array.isArray(data.todos) ? data.todos : [];
          var existingRevisionTodo = data.todos.find(function (todo) { var source = todo.source || {}; return source.type === 'submission-revision' && source.paperKey === revisionPaperKey && source.roundId === revisionRoundId && source.itemId === revisionItemId; });
          if (existingRevisionTodo) return response({ ok: true, status: 'duplicate', todoId: existingRevisionTodo.id, todos: data.todos });
          if (['pending', 'working'].indexOf(revisionItem.status) < 0) return response({ ok: false, error: '仅未完成意见可加入待办' }, 422);
          var revisionComment = String(revisionItem.comment || '').trim();
          if (!revisionComment) return response({ ok: false, error: '请先填写审稿意见' }, 422);
          var revisionHistory = (Array.isArray(revisionPaper.history) ? revisionPaper.history : []).find(function (entry) { return entry.revisionRoundId === revisionRoundId; });
          var revisionDeadline = String(revisionHistory ? revisionHistory.revisionDueAt || '' : revisionRound.dueAt || '');
          if (!/^\d{4}-\d{2}-\d{2}$/.test(revisionDeadline) || !Number.isFinite(Date.parse(revisionDeadline + 'T00:00:00Z')) || new Date(revisionDeadline + 'T00:00:00Z').toISOString().slice(0, 10) !== revisionDeadline) revisionDeadline = '';
          var revisionTodoId = nowId();
          while (data.todos.some(function (todo) { return todo.id === revisionTodoId; })) revisionTodoId++;
          data.todos.push({ id: revisionTodoId, text: '返修 · ' + String(revisionPaper.title || '未命名论文').slice(0, 160) + ' · 第 ' + (Number(revisionRound.number) || 1) + ' 次投稿意见 ' + (revisionIndex + 1) + '：' + revisionComment.slice(0, 500), done: false, created: nowText(), deadline: revisionDeadline, priority: '普通', source: { type: 'submission-revision', paperKey: revisionPaperKey, roundId: revisionRoundId, itemId: revisionItemId } });
          await saveWorkspace(data, dataRevision);
          return response({ ok: true, status: 'added', todoId: revisionTodoId, todos: data.todos });
        }
        if (body.action === 'add' && String(body.text || '').trim()) data.todos.push({ id: nowId(), text: String(body.text).trim(), done: false, created: nowText(), deadline: body.deadline || '', priority: body.priority || '普通' });
        if (body.action === 'toggle') data.todos.forEach(function (item) { if (item.id === body.id) item.done = !item.done; });
        if (body.action === 'delete') data.todos = data.todos.filter(function (item) { return item.id !== body.id; });
        await saveWorkspace(data, dataRevision); return response({ ok: true, todos: data.todos });
      }
      if (path === '/api/journal') {
        if (method === 'GET') return response(data.journal);
        if (body.action === 'delete') data.journal = data.journal.filter(function (item) { return item.id !== body.id; });
        else if (String(body.content || '').trim()) data.journal.unshift({ id: nowId(), date: body.date || dateText(), type: body.type || '日常', content: String(body.content).trim(), created: nowText() });
        await saveWorkspace(data, dataRevision); return response({ ok: true, journal: data.journal });
      }
      if (path === '/api/publications') {
        if (method === 'GET') return response({ publications: data.publications, graduation: graduation(data.publications, data.graduationConfig) });
        if (body.action === 'add' && String(body.title || '').trim()) data.publications.push({ id: nowId(), title: String(body.title).trim(), type: body.type || 'c_journal', journal: String(body.journal || '').trim(), date: String(body.date || '').trim(), note: String(body.note || '').trim(), created: nowText() });
        if (body.action === 'delete') data.publications = data.publications.filter(function (item) { return item.id !== body.id; });
        await saveWorkspace(data, dataRevision); return response({ ok: true, publications: data.publications, graduation: graduation(data.publications, data.graduationConfig) });
      }
      if (path === '/api/academic-records') {
        var records = data.academicRecords || (data.academicRecords = { funding: [], awards: [], conferences: [] });
        var recordDrafts = data.academicRecordDrafts || (data.academicRecordDrafts = {});
        if (body.action === 'save-draft' && ['funding', 'awards', 'conferences'].indexOf(body.kind) >= 0) recordDrafts[body.kind] = body.draft && typeof body.draft === 'object' ? body.draft : {};
        if (body.action === 'clear-draft' && ['funding', 'awards', 'conferences'].indexOf(body.kind) >= 0) delete recordDrafts[body.kind];
        if (body.action === 'add' && ['funding', 'awards', 'conferences'].indexOf(body.kind) >= 0 && String(body.title || '').trim()) { records[body.kind].unshift({ id: nowId(), title: String(body.title).trim(), meta: String(body.meta || '').trim(), details: body.details && typeof body.details === 'object' ? body.details : {}, date: dateText() }); delete recordDrafts[body.kind]; }
        if (body.action === 'delete') ['funding', 'awards', 'conferences'].forEach(function (kind) { records[kind] = records[kind].filter(function (item) { return item.id !== body.id; }); });
        await saveWorkspace(data, dataRevision); return response({ ok: true, records: records, drafts: recordDrafts });
      }
      if (path === '/api/knowledge-base') {
        var kb = data.knowledgeBase || (data.knowledgeBase = { folders: [], docs: [] });
        kb.folders = Array.isArray(kb.folders) ? kb.folders : [];
        kb.docs = Array.isArray(kb.docs) ? kb.docs : [];
        kb.trash = Array.isArray(kb.trash) ? kb.trash : [];
        if (method === 'GET') return response({ ok: true, knowledgeBase: kb });
        if (body.action === 'import-docs') {
          if (!await getUser()) return response({ error: '请先登录后导入文档' }, 401);
          if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(body.batchId || '') || !Array.isArray(body.documents) || !body.documents.length || body.documents.length > 200) return response({ error: '导入批次无效，每批最多200篇文档' }, 422);
          if (body.folderId && !kb.folders.some(function (folder) { return String(folder.id) === String(body.folderId); })) return response({ error: '目标文件夹已不存在，请重新选择' }, 422);
          var importBytes = 0;
          for (var importDoc of body.documents) {
            if (!importDoc || typeof importDoc.title !== 'string' || !importDoc.title.trim() || importDoc.title.length > 300 || typeof importDoc.content !== 'string' || importDoc.content.length > 2000000) return response({ error: 'Markdown 文档标题或内容格式无效，单篇最多200万字符' }, 422);
            importBytes += importDoc.content.length;
          }
          if (importBytes > 10000000) return response({ error: '单批文档内容不能超过1000万字符，请分批导入' }, 413);
          var importBase = parseInt(body.batchId.replace(/-/g, '').slice(0, 11), 16) * 256 + 1;
          var importedIds = [];
          var plannedDocuments = [];
          var usedTitles = new Set(kb.docs.filter(function (doc) { return String(doc.folderId || '') === String(body.folderId || ''); }).map(function (doc) { return String(doc.title || '').toLocaleLowerCase(); }));
          for (var importIndex = 0; importIndex < body.documents.length; importIndex++) {
            var sourceDoc = body.documents[importIndex], docId = importBase + importIndex;
            var existingDoc = kb.docs.find(function (doc) { return doc.id === docId; });
            if (existingDoc) {
              if (existingDoc.importBatchId !== body.batchId || existingDoc.importIndex !== importIndex || existingDoc.content !== sourceDoc.content) return response({ error: '导入编号已被使用，请重新选择文件' }, 409);
              importedIds.push(docId); continue;
            }
            if (kb.trash.some(function (entry) { return entry.type === 'doc' && entry.item && entry.item.id === docId; })) return response({ error: '该批文档已在回收站，请先恢复或重新选择文件' }, 409);
            var importTitle = sourceDoc.title.trim(), suffix = 2, uniqueTitle = importTitle;
            while (usedTitles.has(uniqueTitle.toLocaleLowerCase())) uniqueTitle = importTitle + ' (' + suffix++ + ')';
            usedTitles.add(uniqueTitle.toLocaleLowerCase());
            plannedDocuments.push({ id: docId, title: uniqueTitle, content: sourceDoc.content, format: 'markdown', folderId: body.folderId || '', importBatchId: body.batchId, importIndex: importIndex, updated: nowText() });
            importedIds.push(docId);
          }
          kb.docs = kb.docs.concat(plannedDocuments);
          await saveWorkspace(data, dataRevision);
          return response({ ok: true, knowledgeBase: kb, importedIds: importedIds });
        }
        if (body.action === 'create-folder' && String(body.title || '').trim()) kb.folders.push({ id: nowId(), title: String(body.title).trim() });
        if (body.action === 'create-doc') kb.docs.unshift({ id: nowId(), title: String(body.title || '未命名文档').trim(), content: String(body.content || '').trim(), format: 'markdown', folderId: body.folderId || '', feishuUrl: '', feishuDocId: '', feishuExportedAt: '', updated: nowText() });
        if (body.action === 'save-doc') kb.docs.forEach(function (doc) { if (doc.id === body.id) { doc.title = String(body.title || '未命名文档').trim(); doc.content = String(body.content || ''); doc.format = 'markdown'; doc.folderId = body.folderId || ''; if (typeof body.feishuUrl === 'string') doc.feishuUrl = body.feishuUrl.trim().slice(0, 2048); if (typeof body.feishuDocId === 'string') doc.feishuDocId = body.feishuDocId.trim().slice(0, 256); if (typeof body.feishuExportedAt === 'string') doc.feishuExportedAt = body.feishuExportedAt.trim().slice(0, 64); doc.updated = nowText(); } });
        if (body.action === 'trash-doc') { var removedDoc = kb.docs.filter(function (doc) { return String(doc.id) === String(body.id); })[0]; if (removedDoc) { kb.trash.unshift({ id: nowId(), type: 'doc', item: removedDoc, deletedAt: nowText() }); kb.docs = kb.docs.filter(function (doc) { return String(doc.id) !== String(body.id); }); } }
        if (body.action === 'trash-folder') { var removedFolder = kb.folders.filter(function (folder) { return String(folder.id) === String(body.id); })[0]; if (removedFolder) { var documentIds = kb.docs.filter(function (doc) { return String(doc.folderId) === String(body.id); }).map(function (doc) { return doc.id; }); kb.trash.unshift({ id: nowId(), type: 'folder', item: removedFolder, documentIds: documentIds, deletedAt: nowText() }); kb.folders = kb.folders.filter(function (folder) { return String(folder.id) !== String(body.id); }); kb.docs.forEach(function (doc) { if (String(doc.folderId) === String(body.id)) doc.folderId = ''; }); } }
        if (body.action === 'restore-trash') { var restored = kb.trash.filter(function (entry) { return String(entry.id) === String(body.id); })[0]; if (restored && restored.item) { if (restored.type === 'doc' && !kb.docs.some(function (doc) { return String(doc.id) === String(restored.item.id); })) kb.docs.unshift(restored.item); if (restored.type === 'folder' && !kb.folders.some(function (folder) { return String(folder.id) === String(restored.item.id); })) { kb.folders.push(restored.item); kb.docs.forEach(function (doc) { if ((restored.documentIds || []).some(function (docId) { return String(docId) === String(doc.id); }) && !doc.folderId) doc.folderId = restored.item.id; }); } kb.trash = kb.trash.filter(function (entry) { return String(entry.id) !== String(body.id); }); } }
        if (body.action === 'purge-trash') kb.trash = kb.trash.filter(function (entry) { return String(entry.id) !== String(body.id); });
        if (body.action === 'purge-all-trash') kb.trash = [];
        if (body.action === 'reorder-docs' && Array.isArray(body.ids)) { var rank = {}; body.ids.forEach(function (id, index) { rank[String(id)] = index; }); kb.docs.sort(function (a, b) { return (rank[String(a.id)] == null ? 999999 : rank[String(a.id)]) - (rank[String(b.id)] == null ? 999999 : rank[String(b.id)]); }); }
        await saveWorkspace(data, dataRevision); return response({ ok: true, knowledgeBase: kb });
      }
      return response({ ok: false, error: '此功能需要本地 Python 服务' }, 501);
    } catch (error) {
      if (error.workspaceConflict) return response({ ok: false, workspaceConflict: error.workspaceConflict, error: error.message }, 409);
      return response({ ok: false, error: error.message || '云端同步失败', errorCode: error.code || '', errorStatus: error.status || 0 }, 500);
    }
  };
  client.auth.onAuthStateChange(function (_event, session) {
    activateAccountCache(session && session.user);
  });
})(window.__nativeFetch = window.fetch.bind(window));
