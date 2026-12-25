/* ============================================================
   学术工作台 · 前端逻辑
   双主题（亮色实验室笔记本 / 暗色深墨绿）
   侧边栏导航 · 文献工具 · 前沿日报 · 动画交互
   ============================================================ */

(function () {
  'use strict';
  const localStorage = window.workbenchMemory;

  // ===== 状态 =====
  const state = {
    panel: 'dashboard',
    overview: null,
    news: null,
    todos: [],
    todoDoneCollapsed: true,
    journal: [],
    journalTypeFilter: '全部',
    activeNewsTab: 'all',
    relevanceOnly: false,   // 只看与研究领域相关的资讯
    theme: 'light',
    // 文献工具
    lit: { journals: null, glossary: null, queries: null, arxiv: null },
    activeLitTab: 'journals',
    journalFilter: 'all',
    glossaryQuery: '',
    // 前沿瞭望
    frontier: null,
    // 热点日报
    hotspots: null,
    // 科技爱好者周刊（独立轻接口）
    weekly: null,
    // PDF 转写
    pdf: {
      file: null,
      jobId: null,
      timer: null,
      creepTimer: null,
      running: false,
      health: null,
      markdown: '',
      view: 'preview',
      progress: 0,
    },
    noteStudio: { notes: [], trash: [] },
    noteId: null,
    noteTrashOpen: false,
    promptLibrary: { prompts: [], trash: [] },
    promptId: null,
    promptTrashOpen: false,
    promptCategoryFilter: 'all',
    promptQuery: '',
    promptCollapsedCategories: {},
    promptCategoryRenaming: null,
    promptDrag: null,
    promptSuppressClickUntil: 0,
    researchProjects: { projects: [], trash: [] },
    projectId: null,
    projectTrashOpen: false,
    projectCategoryFilter: 'all',
    peerReviews: { items: [], trash: [], folders: [] },
    replications: { items: [], trash: [], folders: [] },
    replicationFolderId: '',
    replicationFolderCollapsed: {},
    replicationId: null,
    replicationTrashOpen: false,
    replicationBusy: false,
    replicationQuery: '',
    peerReviewId: null,
    peerReviewTrashOpen: false,
    peerReviewFilter: 'all',
    peerReviewQuery: '',
    peerReviewFolderFilter: 'all',
    peerReviewFolderCollapsed: {},
    peerReviewBusy: false,
    peerReviewLoading: false,
    variableLibrary: { items: [], trash: [] },
    variableId: null,
    variableTrashOpen: false,
    variableCategoryFilter: 'all',
    variableQuery: '',
    variableSearchMode: 'all',
    variableSearchCollapsedRoles: {},
    variableSearchLocation: null,
    variableSearchOpenRequest: 0,
    dataCodeLibrary: { items: [], trash: [] },
    dataCodeId: null,
    dataCodeTrashOpen: false,
    dataCodeCategoryFilter: 'all',
    referenceLibrary: { items: [], trash: [], folders: [] },
    referenceId: null,
    referenceFolderId: 'all',
    referenceCollapsedFolders: { all: true, unfiled: true },
    referenceDraggingId: null,
    referenceDraggingFolderId: null,
    referenceSelectedIds: [],
    referenceBulkFolderId: '',
    referenceTrashOpen: false,
    referenceQuery: '',
    referenceTypeFilter: 'all',
    referenceCitationStyle: 'apa7',
    referenceAuditEnabled: false,
    referenceShowMerged: false,
    referenceAuditGroups: [],
    referenceDoiBatchEntries: [],
    referenceDoiBatchController: null,
    journalTracker: { subscriptions: [], articles: [], articleCount: 0, refreshLogs: [] },
    journalTrackerLoaded: false,
    journalTrackerLoading: false,
    journalTrackerRefreshingAll: false,
    journalTrackerRefreshingCategory: '',
    journalTrackerRetryingFailed: false,
    journalTrackerRefreshingId: '',
    journalTrackerQuery: '',
    journalTrackerFilter: 'all',
    trackerJournalCategoryFilter: 'all',
    trackerPublicationRange: 'all',
    trackerDiscoveryRange: 'all',
    trackerPublicationFrom: '',
    trackerPublicationTo: '',
    trackerAddCategory: '',
    journalTrackerReadFilter: 'all',
    trackerCollapsedGroups: { unread: false, read: false },
    trackerArticlePages: { unread: 1, read: 1 },
    trackerSelectedArticleIds: [],
    trackerReferenceImporting: false,
    trackerReferenceImportReport: null,
    trackerReferenceFolders: [],
    trackerReferenceFolderId: '',
    trackerReferenceFoldersLoading: false,
    trackerReferenceFoldersError: '',
    trackerArticleSorts: { unread: 'discovered-newest', read: 'discovered-newest' },
    trackerJournalCategoryCollapsed: {},
    trackerCustomCategories: [],
    trackerCategoryOrder: [],
    trackerCategoryColors: {},
    trackerIssuesOnly: false,
    trackerCategoryManageMode: false,
    trackerSelectedJournalIds: {},
  };
  try { state.referenceCitationStyle = localStorage.getItem('academic-workbench-reference-citation-style-v1') || 'apa7'; } catch (_) {}
  window.__academicAttachmentContext = function (kind) {
    if (kind === 'knowledge' && state.kbDocId && !state.kbTrashOpen) {
      return { id: String(state.kbDocId), title: ($('#kbDocTitle') || {}).value || '知识库文档' };
    }
    if (kind === 'project' && state.projectId && !state.projectTrashOpen) {
      return { id: String(state.projectId), title: ($('#projectTitle') || {}).value || '研究项目' };
    }
    if (kind === 'reference' && state.referenceId && !state.referenceTrashOpen) {
      return { id: String(state.referenceId), title: ($('#refTitle') || {}).value || '文献' };
    }
    return null;
  };
  try { state.trackerCollapsedGroups = Object.assign(state.trackerCollapsedGroups, JSON.parse(localStorage.getItem('academic-workbench-tracker-collapsed-v1') || '{}')); } catch (_) {}
  try { state.trackerJournalCategoryCollapsed = JSON.parse(localStorage.getItem('academic-workbench-journal-categories-collapsed-v1') || '{}'); } catch (_) {}
  var trackerDisplayPreferencesKey = 'academic-workbench-tracker-display-v1';
  var trackerCategoryCatalogKey = 'academic-workbench-journal-categories-v1';
  var trackerCategoryOrderKey = 'academic-workbench-journal-category-order-v1';
  var trackerCategoryColorsKey = 'academic-workbench-journal-category-colors-v1';
  var trackerAddCategoryPreferenceKey = 'academic-workbench-tracker-add-category-v1';
  function rememberTrackerAddCategory(category) {
    var name = cleanTrackerCategoryName(category);
    if (!name || name === '未分类' || name === '__default__' || name === '__new_category__') name = '';
    state.trackerAddCategory = name;
    if(account && window.academicPreferences)return;
    try {
      if (name) localStorage.setItem(trackerAddCategoryPreferenceKey, name);
      else localStorage.removeItem(trackerAddCategoryPreferenceKey);
    } catch (_) {}
  }
  try { state.trackerAddCategory = cleanTrackerCategoryName(localStorage.getItem(trackerAddCategoryPreferenceKey) || ''); } catch (_) {}
  function restoreTrackerCategoryColors() {
    try {
      var saved = JSON.parse(localStorage.getItem(trackerCategoryColorsKey) || '{}');
      var colors = {};
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) Object.keys(saved).forEach(function (category) {
        var name = cleanTrackerCategoryName(category);
        var color = String(saved[category] || '').trim();
        if (name && name !== '未分类' && /^#[0-9a-f]{6}$/i.test(color)) colors[name] = color.toLowerCase();
      });
      state.trackerCategoryColors = colors;
    } catch (_) { state.trackerCategoryColors = {}; }
  }
  function saveTrackerCategoryColors() {
    var colors = {};
    Object.keys(state.trackerCategoryColors || {}).forEach(function (category) {
      var name = cleanTrackerCategoryName(category);
      var color = String(state.trackerCategoryColors[category] || '').trim();
      if (name && name !== '未分类' && /^#[0-9a-f]{6}$/i.test(color)) colors[name] = color.toLowerCase();
    });
    state.trackerCategoryColors = colors;
    try { localStorage.setItem(trackerCategoryColorsKey, JSON.stringify(colors)); } catch (_) {}
  }
  function setTrackerCategoryColor(category, color) {
    var name = cleanTrackerCategoryName(category);
    if (!name || name === '未分类' || !/^#[0-9a-f]{6}$/i.test(String(color || ''))) return;
    state.trackerCategoryColors[name] = String(color).toLowerCase();
    saveTrackerCategoryColors();
  }
  restoreTrackerCategoryColors();
  function restoreTrackerCategoryCatalog() {
    try {
      var saved = JSON.parse(localStorage.getItem(trackerCategoryCatalogKey) || '[]');
      state.trackerCustomCategories = Array.isArray(saved) ? Array.from(new Set(saved.map(cleanTrackerCategoryName).filter(function (name) { return name && name !== '未分类' && name !== '__default__' && name !== '__new_category__'; }))) : [];
    } catch (_) { state.trackerCustomCategories = []; }
  }
  function saveTrackerCategoryCatalog() {
    state.trackerCustomCategories = Array.from(new Set((state.trackerCustomCategories || []).map(cleanTrackerCategoryName).filter(function (name) { return name && name !== '未分类' && name !== '__default__' && name !== '__new_category__'; })));
    try { localStorage.setItem(trackerCategoryCatalogKey, JSON.stringify(state.trackerCustomCategories)); } catch (_) {}
  }
  function rememberTrackerCategory(category) {
    var name = cleanTrackerCategoryName(category);
    if (!name || name === '未分类' || name === '__default__' || name === '__new_category__') return;
    if ((state.trackerCustomCategories || []).indexOf(name) < 0) {
      var currentOrder = orderedTrackerCategoryNames(trackerCategoryNames());
      state.trackerCustomCategories.push(name);
      state.trackerCategoryOrder = currentOrder.concat(name);
      saveTrackerCategoryCatalog();
      saveTrackerCategoryOrder();
    }
  }
  function trackerCategoryNames() {
    var subscriptions = state.journalTracker && Array.isArray(state.journalTracker.subscriptions) ? state.journalTracker.subscriptions : [];
    return Array.from(new Set(subscriptions.map(function (item) { return String(item.category || '').trim() || '未分类'; }).concat(state.trackerCustomCategories || [])));
  }
  function orderedTrackerCategoryNames(names) {
    var uniqueNames = Array.from(new Set(names || []));
    var saved = (state.trackerCategoryOrder || []).filter(function (name) { return uniqueNames.indexOf(name) >= 0; });
    var remaining = uniqueNames.filter(function (name) { return saved.indexOf(name) < 0; }).sort(function (left, right) {
      if (left === '未分类') return -1;
      if (right === '未分类') return 1;
      return left.localeCompare(right, 'zh-CN');
    });
    return saved.concat(remaining);
  }
  function restoreTrackerCategoryOrder() {
    try {
      var saved = JSON.parse(localStorage.getItem(trackerCategoryOrderKey) || '[]');
      state.trackerCategoryOrder = Array.isArray(saved) ? Array.from(new Set(saved.map(cleanTrackerCategoryName).filter(Boolean))) : [];
    } catch (_) { state.trackerCategoryOrder = []; }
  }
  function saveTrackerCategoryOrder() {
    state.trackerCategoryOrder = Array.from(new Set((state.trackerCategoryOrder || []).map(cleanTrackerCategoryName).filter(Boolean)));
    try { localStorage.setItem(trackerCategoryOrderKey, JSON.stringify(state.trackerCategoryOrder)); } catch (_) {}
  }
  function moveTrackerCategory(category, delta) {
    var order = orderedTrackerCategoryNames(trackerCategoryNames());
    var from = order.indexOf(category);
    var to = from + Number(delta || 0);
    if (from < 0 || to < 0 || to >= order.length || from === to) return;
    order.splice(from, 1);
    order.splice(to, 0, category);
    state.trackerCategoryOrder = order;
    saveTrackerCategoryOrder();
    renderJournalTracker();
  }
  function dropTrackerCategoryBefore(source, target, after) {
    var order = orderedTrackerCategoryNames(trackerCategoryNames());
    var from = order.indexOf(source);
    var targetIndex = order.indexOf(target);
    if (from < 0 || targetIndex < 0 || source === target) return;
    order.splice(from, 1);
    if (from < targetIndex) targetIndex -= 1;
    var insertionIndex = Math.max(0, Math.min(order.length, targetIndex + (after ? 1 : 0)));
    order.splice(insertionIndex, 0, source);
    state.trackerCategoryOrder = order;
    saveTrackerCategoryOrder();
    renderJournalTracker();
  }
  function updateTrackerCategoryCatalog(action) {
    if (!action) return;
    if (action.action === 'rename-category') {
      var previousOrder = orderedTrackerCategoryNames(trackerCategoryNames());
      state.trackerCustomCategories = (state.trackerCustomCategories || []).filter(function (name) { return name !== action.from; });
      if (action.to && action.to !== '未分类') state.trackerCustomCategories.push(action.to);
      saveTrackerCategoryCatalog();
      state.trackerCategoryOrder = Array.from(new Set(previousOrder.map(function (name) { return name === action.from ? action.to : name; })));
      saveTrackerCategoryOrder();
      if (state.trackerCategoryColors[action.from]) {
        if (!state.trackerCategoryColors[action.to]) state.trackerCategoryColors[action.to] = state.trackerCategoryColors[action.from];
        delete state.trackerCategoryColors[action.from];
        saveTrackerCategoryColors();
      }
      if (state.trackerAddCategory === action.from) rememberTrackerAddCategory(action.to);
      if (state.trackerJournalCategoryFilter === action.from) state.trackerJournalCategoryFilter = action.to;
      if (Object.prototype.hasOwnProperty.call(state.trackerJournalCategoryCollapsed, action.from)) {
        state.trackerJournalCategoryCollapsed[action.to] = state.trackerJournalCategoryCollapsed[action.from];
        delete state.trackerJournalCategoryCollapsed[action.from];
        try { localStorage.setItem('academic-workbench-journal-categories-collapsed-v1', JSON.stringify(state.trackerJournalCategoryCollapsed)); } catch (_) {}
      }
      saveTrackerDisplayPreferences();
    } else if (action.action === 'delete-category') {
      var previousOrder = orderedTrackerCategoryNames(trackerCategoryNames());
      state.trackerCustomCategories = (state.trackerCustomCategories || []).filter(function (name) { return name !== action.category; });
      saveTrackerCategoryCatalog();
      state.trackerCategoryOrder = previousOrder.filter(function (name) { return name !== action.category; });
      saveTrackerCategoryOrder();
      delete state.trackerCategoryColors[action.category];
      saveTrackerCategoryColors();
      if (state.trackerAddCategory === action.category) rememberTrackerAddCategory('');
      if (state.trackerJournalCategoryFilter === action.category) state.trackerJournalCategoryFilter = 'all';
      delete state.trackerJournalCategoryCollapsed[action.category];
      try { localStorage.setItem('academic-workbench-journal-categories-collapsed-v1', JSON.stringify(state.trackerJournalCategoryCollapsed)); } catch (_) {}
      saveTrackerDisplayPreferences();
    } else if ((action.action === 'set-category' || action.action === 'set-categories') && action.category) {
      rememberTrackerCategory(action.category);
    }
  }
  restoreTrackerCategoryCatalog();
  restoreTrackerCategoryOrder();
  function restoreTrackerDisplayPreferences() {
    try {
      var saved = JSON.parse(localStorage.getItem(trackerDisplayPreferencesKey) || '{}');
      if (!saved || typeof saved !== 'object') return;
      var migrateAllStatusExpansion = Number(saved.version || 0) < 2 && (!saved.readFilter || saved.readFilter === 'all');
      if (['all', '7days', '30days', 'custom'].indexOf(saved.publicationRange) >= 0) state.trackerPublicationRange = saved.publicationRange;
      if (['all', 'today', '7days'].indexOf(saved.discoveryRange) >= 0) state.trackerDiscoveryRange = saved.discoveryRange;
      if (typeof saved.publicationFrom === 'string') state.trackerPublicationFrom = saved.publicationFrom;
      if (typeof saved.publicationTo === 'string') state.trackerPublicationTo = saved.publicationTo;
      if (typeof saved.journalFilter === 'string') state.journalTrackerFilter = saved.journalFilter;
      if (typeof saved.categoryFilter === 'string') state.trackerJournalCategoryFilter = saved.categoryFilter;
      if (['all', 'read', 'unread'].indexOf(saved.readFilter) >= 0) state.journalTrackerReadFilter = saved.readFilter;
      // 页码只用于本次浏览，不恢复旧版保存的末页或云端页码。
      if (saved.sorts && typeof saved.sorts === 'object') {
        state.trackerArticleSorts.unread = normalizeTrackerArticleSort(saved.sorts.unread);
        state.trackerArticleSorts.read = normalizeTrackerArticleSort(saved.sorts.read);
      }
      if (saved.collapsed && typeof saved.collapsed === 'object') {
        state.trackerCollapsedGroups.unread = Boolean(saved.collapsed.unread);
        state.trackerCollapsedGroups.read = Boolean(saved.collapsed.read);
      }
      if (migrateAllStatusExpansion) { state.trackerCollapsedGroups.unread = false; state.trackerCollapsedGroups.read = false; }
    } catch (_) {}
  }
  function saveTrackerDisplayPreferences() {
    try {
      localStorage.setItem(trackerDisplayPreferencesKey, JSON.stringify({
        version: 3,
        publicationRange: state.trackerPublicationRange,
        discoveryRange: state.trackerDiscoveryRange,
        publicationFrom: state.trackerPublicationFrom,
        publicationTo: state.trackerPublicationTo,
        journalFilter: state.journalTrackerFilter,
        categoryFilter: state.trackerJournalCategoryFilter,
        readFilter: state.journalTrackerReadFilter,
        sorts: state.trackerArticleSorts,
        collapsed: state.trackerCollapsedGroups,
      }));
    } catch (_) {}
  }
  restoreTrackerDisplayPreferences();
  const PANEL_TITLES = {
    'research-hub': '论文管线',
    'academic-records': '学术履历',
    'knowledge-base': '知识库',
    'note-studio': '公众号笔记',
    'prompt-library': '提示词库',
    'research-projects': '研究项目',
    'peer-reviews': '审稿',
    'lecture': '论文讲解',
    'replications': '论文复现',
    'variable-library': '变量库',
    references: '文献与引用',
    'journal-tracker': '文献追踪',
    dashboard: '概览',
    todos: '待办事项',
    focus: '专注',
    news: '资讯动态',
    literature: '文献工具',
    pdf: 'PDF转写',
    translations: '译文库',
    readings: '原文精读',
    frontier: '前沿瞭望',
    hotspots: '热点日报',
    weekly: '科技周报',
    sections: '文件夹',
    journal: '研究日志',
    summaries: '摘要卡片',
  };

  // 浏览器版仅保留研究管理核心功能；已下线的页面即使通过旧书签访问也返回概览。
  const RETIRED_PANELS = ['literature', 'pdf', 'translations', 'readings', 'frontier', 'hotspots', 'weekly', 'summaries', 'sections', 'news', 'data-code', 'entertainment'];

  // 板块图标（线性 SVG）
  const SECTION_ICONS = {
    '01_文献库': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    '02_研究笔记': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
    '03_论文写作': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
    '04_数据分析': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    '05_学业事务': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    '06_项目归档': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>',
    '07_个人管理': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    '08_临时中转': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>',
  };

  // 空态图标（内联线性 SVG；界面禁 emoji）
  const HS_ICONS = {
    frontier: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5" opacity="0.55"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/></svg>',
    hotspot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v3H4z"/><path d="M4 9h10v11H4z"/><path d="M16 9h4v11h-4z"/><line x1="7" y1="12.5" x2="11" y2="12.5"/><line x1="7" y1="16" x2="11" y2="16"/></svg>',
    weekly: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 7l-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
    signal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49M7.76 16.25a6 6 0 0 1 0-8.49M19.07 4.93a10 10 0 0 1 0 14.14M4.93 19.07a10 10 0 0 1 0-14.14"/></svg>',
    journal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
  };

  // ===== 工具函数 =====
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  var apiWriteChain = Promise.resolve();
  var activeWorkspaceConflict = null;
  var cloudRefreshScheduled = false;
  var pendingExitFlush = false;
  var exitFlushStarted = false;

  function scheduleCloudWorkspaceRefresh() {
    if (cloudRefreshScheduled) return;
    cloudRefreshScheduled = true;
    function refreshWhenSaved() {
      flushAllAutoSaves();
      Promise.all([apiWriteChain.catch(function () {}), autoSaveChain.catch(function () {})]).then(function () {
        if (hasPendingAutoSave()) { setTimeout(refreshWhenSaved, 80); return; }
        api('/api/sync').then(function (sync) {
          if (sync && sync.data) applySyncData(sync.data, sync.owner);
          if (state.panel === 'dashboard') return loadAll();
        }).catch(function () {}).then(function () { cloudRefreshScheduled = false; });
      });
    }
    setTimeout(refreshWhenSaved, 120);
  }

  window.addEventListener('academic-workspace-auto-merged', scheduleCloudWorkspaceRefresh);

  function api(url, options) {
    var requestAccount = account && (account.id || account.email);
    function request() {
      if (url.indexOf('/api/auth/') !== 0 && requestAccount !== (account && (account.id || account.email))) return Promise.reject(new Error('账号已切换，请重新操作'));
      var requestOptions = Object.assign({ headers: { 'Content-Type': 'application/json' } }, options);
      if (pendingExitFlush && typeof requestOptions.body === 'string' && new Blob([requestOptions.body]).size <= 24000) requestOptions.keepalive = true;
      return fetch(url, requestOptions)
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data && data.ok === false && !data.workspaceConflict && window.__academicSyncErrorMessage) data.error = window.__academicSyncErrorMessage({ message: data.error, errorCode: data.errorCode, errorStatus: data.errorStatus }, navigator.onLine === false);
          if (window.__academicCloudRefreshRequired) {
            window.__academicCloudRefreshRequired = false;
            scheduleCloudWorkspaceRefresh();
            return data;
          }
          if (data && data.workspaceConflict) showWorkspaceConflict(data.workspaceConflict);
          if (data && data.ok !== false && account && options && options.method === 'POST' && url.indexOf('/api/sync') !== 0 && url.indexOf('/api/backup') !== 0 && url.indexOf('/api/auth/') !== 0) setTimeout(syncData, 0);
          return data;
        });
    }
    if (!options || options.method !== 'POST') return request();
    var queued = apiWriteChain.catch(function () {}).then(request);
    apiWriteChain = queued.then(function () {}, function () {});
    return queued;
  }

  var account = null;
  window.addEventListener('academic-account-changed', function () {
    // Recreate module editors and iframes so old in-memory drafts cannot be
    // autosaved under a newly signed-in account. Token refreshes do not emit this.
    location.reload();
  });
  var registering = false;
  var syncTimer = null;
  var academicEditorKind = '';
  var researchHubKeys = ['research-hub-crossref-email', 'research-hub-crossref-citations-v1', 'research-hub-stages-v1', 'research-hub-fields-v1', 'research-hub-cards-v1', 'research-hub-theme', 'research-hub-unassigned-data-code-v1', 'academic-workbench-tracker-display-v1', 'academic-workbench-journal-categories-v1', 'academic-workbench-journal-category-order-v1', 'academic-workbench-journal-category-colors-v1'];
  var autoSaveSlots = {};
  var autoSaveChain = Promise.resolve();
  var autoSaveDraftDbPromise = null;
  var autoSaveDraftWriteChain = Promise.resolve();
  var autoSaveDraftRestoreAccount = '';
  var autoSaveDraftRestoring = false;
  var autoSaveRunning = 0;
  var AUTO_SAVE_INTERVAL = 180000;
  var AUTO_SAVE_RETRY_BASE = 5000;
  var AUTO_SAVE_RETRY_MAX = 300000;
  var activeVersionHistory = null;
  var manualSaveStatusTimers = Object.create(null);

  function autoSaveDraftAccountKey() {
    return account && account.email ? String(account.email).trim().toLowerCase() : 'local';
  }

  function openAutoSaveDraftDb() {
    if (autoSaveDraftDbPromise) return autoSaveDraftDbPromise;
    autoSaveDraftDbPromise = new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error('当前浏览器不支持本机草稿存储')); return; }
      var request;
      try { request = window.indexedDB.open('academic-research-hub-autosaves', 1); }
      catch (error) { reject(error); return; }
      request.onupgradeneeded = function () {
        request.transaction?.abort();
      };
      request.onsuccess = function () {
        var db = request.result;
        db.onversionchange = function () { db.close(); autoSaveDraftDbPromise = null; };
        resolve(db);
      };
      request.onerror = function () { reject(request.error || new Error('无法打开本机草稿存储')); };
      request.onblocked = function () { reject(new Error('本机草稿存储正在升级，请关闭其他工作台标签页后重试')); };
    }).catch(function (error) {
      autoSaveDraftDbPromise = null;
      throw error;
    });
    return autoSaveDraftDbPromise;
  }

  function queueAutoSaveDraftDbOperation(operation) {
    var next = autoSaveDraftWriteChain.catch(function () {}).then(function () {
      return openAutoSaveDraftDb().then(operation);
    });
    autoSaveDraftWriteChain = next.then(function () {}, function () {});
    return next;
  }

  function enqueueCloudDraft(slot, owner, operation) {
    slot.cloudQueue = (slot.cloudQueue || Promise.resolve()).then(async function () {
      if (account?.id === owner) await operation();
    }).catch(function () {
      if (account?.id === owner) setGlobalSaveState(slot.dirty ? '云端草稿暂存失败，请保持页面打开并立即保存' : '正文已保存，云端草稿清理失败', 'error');
    });
  }

  function persistAutoSaveDraft(key, slot) {
    var draftAccount = autoSaveDraftAccountKey();
    slot.draftUpdatedAt = Math.max(Date.now(), (slot.draftUpdatedAt || 0) + 1);
    slot.draftAccount = draftAccount;
    slot.draftRevisionTimes = slot.draftRevisionTimes || Object.create(null);
    slot.draftRevisionTimes[slot.revision] = slot.draftUpdatedAt;
    var record = {
      id: draftAccount + '|' + key,
      account: draftAccount,
      key: key,
      payload: JSON.parse(JSON.stringify(slot.payload)),
      updatedAt: slot.draftUpdatedAt,
      owner: account?.id
    };
    clearTimeout(slot.cloudTimer);
    if (record.owner && window.cloudDrafts && persistForAutoSaveKey(key)) {
      slot.cloudTimer = setTimeout(function () {
        enqueueCloudDraft(slot, record.owner, async function () {
          if (!slot.dirty || slot.draftUpdatedAt !== record.updatedAt) return;
          var path = await window.cloudDrafts.put(record.owner, record);
          var previous = slot.cloudPath;
          slot.cloudPath = path;
          slot.cloudTime = record.updatedAt;

          if (previous) await window.cloudDrafts.remove(record.owner, previous);
        });
      }, 1600);
    }
    return Promise.resolve();
  }

  function scheduleAutoSaveDraft(key, slot) {
    if (slot.draftTimer) clearTimeout(slot.draftTimer);
    slot.draftTimer = setTimeout(function () {
      slot.draftTimer = null;
      if (slot.dirty) persistAutoSaveDraft(key, slot);
    }, 350);
  }

  var legacyDraftsPresent = false;
  function removeSyncedAutoSaveDraft(draftAccount, key, syncedAt) {
    if (!legacyDraftsPresent) return Promise.resolve();
    return queueAutoSaveDraftDbOperation(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction('pending', 'readwrite');
        var store = tx.objectStore('pending');
        var request = store.get(draftAccount + '|' + key);
        request.onsuccess = function () {
          var record = request.result;
          if (record && record.account === draftAccount && Number(record.updatedAt) <= Number(syncedAt)) store.delete(record.id);
        };
        tx.oncomplete = resolve;
        tx.onerror = function () { reject(tx.error || new Error('已同步草稿清理失败')); };
        tx.onabort = function () { reject(tx.error || new Error('已同步草稿清理已取消')); };
      });
    }).catch(function () {});
  }

  async function listAutoSaveDrafts(draftAccount) {
    if (!window.indexedDB?.databases || !(await window.indexedDB.databases()).some(db => db.name === 'academic-workbench-autosaves')) return [];
    legacyDraftsPresent = true;
    return openAutoSaveDraftDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction('pending', 'readonly');
        var request = tx.objectStore('pending').getAll();
        request.onsuccess = function () {
          resolve((request.result || []).filter(function (record) { return record && record.account === draftAccount && record.key; }));
        };
        request.onerror = function () { reject(request.error || new Error('无法读取本机草稿')); };
      });
    });
  }

  function persistForAutoSaveKey(key) {
    if (key.indexOf('tracker-feed:') === 0) return persistTrackerFeed;
    if (key === 'study-progress') return persistStudyProgress;
    if (key.indexOf('academic-record-draft:') === 0) return persistAcademicRecord;
    if (key.indexOf('data-code:') === 0) return persistDataCodeItem;
    if (key.indexOf('reference:') === 0) return persistReference;
    if (key.indexOf('project:') === 0) return persistResearchProject;
    if (key.indexOf('peer-review:') === 0) return persistPeerReview;
    if (key.indexOf('replication:') === 0) return persistReplication;
    if (key.indexOf('variable:') === 0) return persistVariable;
    if (key.indexOf('prompt:') === 0) return persistPrompt;
    if (key.indexOf('note:') === 0) return persistNoteStudio;
    if (key.indexOf('knowledge:') === 0) return persistKnowledgeDoc;
    return null;
  }

  function restoreAutoSaveDrafts() {
    var draftAccount = autoSaveDraftAccountKey();
    if (!account) return Promise.resolve();
    if (autoSaveDraftRestoring === draftAccount || autoSaveDraftRestoreAccount === draftAccount) return Promise.resolve();
    autoSaveDraftRestoring = draftAccount;
    var owner = account?.id;
    var cloud = owner && window.cloudDrafts ? window.cloudDrafts.list(owner).catch(function () { return {records:[], partial:true}; }) : {records:[]};
    return Promise.all([listAutoSaveDrafts(draftAccount).catch(function () { return null; }), cloud]).then(function (results) {
      if (account?.id !== owner) return;
      if (!results[0] || results[1].partial) setGlobalSaveState('部分草稿读取失败，请联网后刷新重试', 'error');
      var records = results[1].records.concat((results[0] || []).filter(function (r) { return !r.owner || r.owner === owner; }));
      if (autoSaveDraftAccountKey() !== draftAccount) return;
      records.sort(function (a, b) { return Number(b.updatedAt) - Number(a.updatedAt); });
      var reviewed = new Set();
      var restored = 0;
      var restoredKeys = [];
      records.forEach(function (record) {
        var persist = persistForAutoSaveKey(String(record.key));
        var existing = autoSaveSlots[record.key];
        if (!persist || !record.payload || (existing && (existing.dirty || existing.draftUpdatedAt >= record.updatedAt))) {
          return;
        }
        if (reviewed.has(record.key)) return;
        reviewed.add(record.key);
        if (owner) {
          var preview = Object.values(record.payload).filter(function (x) { return typeof x === 'string' && x; }).join(' · ').slice(0,180);
          if (!window.confirm('发现' + (record.path ? '云端' : '本机') + '草稿 · ' + new Date(record.updatedAt).toLocaleString() + '\n' + preview + '\n是否恢复并覆盖对应正文？取消将保留草稿。')) return;
        }
        if (account?.id !== owner) {
          return;
        }
        var slot = existing || { revision: 0, timer: null, inFlight: 0, dirty: false, retryAttempt: 0 };
        slot.revision += 1;
        slot.legacyTime = record.path ? 0 : record.updatedAt;
        slot.cloudPath = record.path;
        slot.cloudTime = record.updatedAt;
        slot.payload = record.payload;
        slot.persist = persist;
        slot.dirty = true;
        slot.draftUpdatedAt = Number(record.updatedAt) || Date.now();
        slot.retryAttempt = 0;
        slot.draftAccount = draftAccount;
        slot.draftRevisionTimes = slot.draftRevisionTimes || Object.create(null);
        slot.draftRevisionTimes[slot.revision] = slot.draftUpdatedAt;
        autoSaveSlots[record.key] = slot;
        restored += 1;
        restoredKeys.push(record.key);
      });
      autoSaveDraftRestoreAccount = draftAccount;
      if (restored) {
        setGlobalSaveState('发现 ' + restored + ' 条未同步草稿 · 正在恢复到云端…', 'saving');
        restoredKeys.forEach(function (key) {
          var slot = autoSaveSlots[key];
          if (slot && slot.dirty && slot.persist && !slot.inFlight) runAutoSave(key, slot.revision, slot.payload, slot.persist, true);
        });
      }
    }).catch(function () {
      setGlobalSaveState('无法读取本机待同步草稿 · 云端数据仍可正常使用', 'error');
    }).then(function () { if (autoSaveDraftRestoring === draftAccount) autoSaveDraftRestoring = false; });
  }

  function setGlobalSaveState(text, status) {
    var target = $('#globalSaveState');
    if (!target) return;
    var owner = account && account.id || '';
    if (setGlobalSaveState.owner !== owner) { setGlobalSaveState.owner = owner; setGlobalSaveState.lastSuccessAt = 0; }
    if (status === 'saved' && account) setGlobalSaveState.lastSuccessAt = Date.now();
    var pending = Object.keys(autoSaveSlots).filter(function (key) { return autoSaveSlots[key].dirty; }).length;
    var details = [];
    if (setGlobalSaveState.lastSuccessAt) details.push('最近同步 ' + new Date(setGlobalSaveState.lastSuccessAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }));
    if (pending) details.push('待保存 ' + pending + ' 项');
    target.dataset.state = status || 'idle';
    target.title = [text].concat(details).join(' · ');
    target.setAttribute('aria-label', target.title);
    var label = $('span', target);
    if (label) label.textContent = text;
    var detail = $('#syncSaveDetails');
    if (detail) detail.textContent = details.join(' · ');
    var retry = $('#syncRetry');
    if (retry) retry.hidden = !account || ['error', 'offline', 'pending'].indexOf(status) < 0;
  }

  function showSyncFailure(error) {
    var message = window.__academicSyncErrorMessage ? window.__academicSyncErrorMessage(error, navigator.onLine === false) : error && error.message || '云端同步失败';
    setGlobalSaveState(message, navigator.onLine === false ? 'offline' : 'error');
  }

  function retryCloudSync() {
    var button = $('#syncRetry');
    if (!account || button.disabled) return Promise.resolve();
    if (activeWorkspaceConflict) { setGlobalSaveState('请先处理同步冲突', 'error'); return Promise.resolve(); }
    var owner = account.id;
    button.disabled = true;
    setGlobalSaveState('正在重试同步…', 'saving');
    return flushAllAutoSaves().then(function () {
      if (!account || account.id !== owner || hasUnsavedChanges()) return;
      return syncAndPullCloudData();
    }).catch(showSyncFailure).finally(function () { button.disabled = false; });
  }

  function saveStateAfterSuccess() {
    var time = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    setGlobalSaveState((account ? '已同步到云端 ' : '未登录，仅在本页保留 ') + time, 'saved');
  }

  window.addEventListener('academic-workspace-preference-save-error', function (event) {
    if (!account || activeWorkspaceConflict || hasPendingAutoSave()) return;
    var message = event.detail && event.detail.message;
    showSyncFailure(new Error(message || '偏好同步失败'));
  });
  window.addEventListener('academic-workspace-preference-save-success', function () {
    if (account && !activeWorkspaceConflict && !hasPendingAutoSave() && !hasUnsavedChanges()) saveStateAfterSuccess();
  });

  function retryAutoSave(key, slot, revision) {
    if (!slot || !slot.dirty || slot.revision !== revision || slot.timer || activeWorkspaceConflict) return;
    slot.retryAttempt = (slot.retryAttempt || 0) + 1;
    var delay = Math.min(AUTO_SAVE_RETRY_MAX, AUTO_SAVE_RETRY_BASE * Math.pow(2, Math.min(slot.retryAttempt - 1, 6)));
    slot.retryScheduled = true;
    slot.timer = setTimeout(function () {
      slot.timer = null;
      slot.retryScheduled = false;
      if (!slot.dirty || activeWorkspaceConflict) return;
      if (navigator.onLine === false) {
        setGlobalSaveState('离线 · 修改仅在当前页面，联网保存前请勿关闭或刷新', 'offline');
        retryAutoSave(key, slot, slot.revision);
        return;
      }
      runAutoSave(key, slot.revision, slot.payload, slot.persist, true);
    }, delay);
  }

  function hasPendingAutoSave() {
    return autoSaveRunning > 0 || Object.keys(autoSaveSlots).some(function (key) { return Boolean(autoSaveSlots[key].timer); });
  }

  function hasUnsavedChanges() {
    return (typeof knowledgeImages !== 'undefined' && knowledgeImages && knowledgeImages.hasPending()) || Object.keys(autoSaveSlots).some(function (key) { return Boolean(autoSaveSlots[key].dirty); });
  }

  function runAutoSave(key, revision, payload, persist, automatic) {
    var saveAccount = account && account.id;
    autoSaveRunning += 1;
    var activeSlot = autoSaveSlots[key];
    if (activeSlot && activeSlot.revision === revision && !(activeSlot.draftRevisionTimes && activeSlot.draftRevisionTimes[revision])) {
      if (activeSlot.draftTimer) { clearTimeout(activeSlot.draftTimer); activeSlot.draftTimer = null; }
      persistAutoSaveDraft(key, activeSlot);
    }
    var draftAccount = activeSlot && activeSlot.draftAccount || autoSaveDraftAccountKey();
    var syncedDraftAt = activeSlot && activeSlot.draftRevisionTimes && activeSlot.draftRevisionTimes[revision] || 0;
    if (activeSlot) activeSlot.inFlight = (activeSlot.inFlight || 0) + 1;
    setGlobalSaveState('保存中…', 'saving');
    autoSaveChain = autoSaveChain.catch(function () {}).then(function () {
      if ((account && account.id) !== saveAccount) throw Error('账号已切换');
      return persist(payload, automatic);
    }).then(function () {
      autoSaveRunning = Math.max(0, autoSaveRunning - 1);
      if ((account && account.id) !== saveAccount) { if (activeSlot) activeSlot.inFlight = Math.max(0, activeSlot.inFlight - 1); return; }
      var slot = autoSaveSlots[key];
      if (slot) {
        slot.inFlight = Math.max(0, (slot.inFlight || 0) - 1);
        if (slot.revision === revision) { slot.dirty = false; slot.retryAttempt = 0; }
      }
      if (saveAccount && activeSlot && syncedDraftAt && window.cloudDrafts) {
        enqueueCloudDraft(activeSlot, saveAccount, async function () {
          if (activeSlot.cloudPath && activeSlot.cloudTime <= syncedDraftAt) {
            await window.cloudDrafts.remove(saveAccount, activeSlot.cloudPath);
            activeSlot.cloudPath = null;
          }
        });
      }
      if (syncedDraftAt && activeSlot.legacyTime) {
        removeSyncedAutoSaveDraft(draftAccount, key, activeSlot.legacyTime);
        activeSlot.legacyTime = 0;
      }
      if (slot && slot.revision === revision && !hasPendingAutoSave() && !hasUnsavedChanges()) {
        saveStateAfterSuccess();
      }
    }, function (error) {
      autoSaveRunning = Math.max(0, autoSaveRunning - 1);
      if ((account && account.id) !== saveAccount) { if (activeSlot) activeSlot.inFlight = Math.max(0, activeSlot.inFlight - 1); return; }
      var slot = autoSaveSlots[key];
      if (slot) slot.inFlight = Math.max(0, (slot.inFlight || 0) - 1);
      showSyncFailure(error);
      retryAutoSave(key, slot, revision);
    });
    return autoSaveChain;
  }

  function queueAutoSave(key, payload, persist) {
    var slot = autoSaveSlots[key] || { revision: 0, timer: null, inFlight: 0, dirty: false, retryAttempt: 0 };
    if (slot.retryScheduled && slot.timer) { clearTimeout(slot.timer); slot.timer = null; slot.retryScheduled = false; slot.retryAttempt = 0; }
    slot.revision += 1;
    slot.payload = payload;
    slot.persist = persist;
    slot.dirty = true;
    if (!slot.timer) slot.timer = setTimeout(function () {
      slot.timer = null;
      slot.retryScheduled = false;
      runAutoSave(key, slot.revision, slot.payload, slot.persist, true);
    }, AUTO_SAVE_INTERVAL);
    autoSaveSlots[key] = slot;
    scheduleAutoSaveDraft(key, slot);
    setGlobalSaveState(navigator.onLine === false ? '离线 · 修改仅在当前页面，联网保存前请勿关闭或刷新' : '有更改待保存', navigator.onLine === false ? 'offline' : 'pending');
  }

  function flushAllAutoSaves(forceInFlight) {
    if (typeof knowledgeImages !== 'undefined' && knowledgeImages && knowledgeImages.hasPending()) return knowledgeImages.wait().then(function () { return flushAllAutoSaves(forceInFlight); }).catch(function (error) { setGlobalSaveState(error.message, 'error'); return false; });
    var started = false;
    Object.keys(autoSaveSlots).forEach(function (key) {
      var slot = autoSaveSlots[key];
      if (!slot.dirty || !slot.persist || (slot.inFlight && !forceInFlight)) return;
      if (slot.timer) { clearTimeout(slot.timer); slot.timer = null; slot.retryScheduled = false; }
      runAutoSave(key, slot.revision, slot.payload, slot.persist, true);
      started = true;
    });
    return started || autoSaveRunning ? autoSaveChain : Promise.resolve();
  }

  function flushAutoSaveKey(key) {
    if (String(key).indexOf('knowledge:') === 0 && typeof knowledgeImages !== 'undefined' && knowledgeImages && knowledgeImages.hasPending()) return knowledgeImages.wait().then(function () { return flushAutoSaveKey(key); });
    var slot = autoSaveSlots[key];
    if (!slot || !slot.dirty) return autoSaveChain.then(function () { return true; });
    var requestedRevision = slot.revision;
    if (slot.timer) { clearTimeout(slot.timer); slot.timer = null; slot.retryScheduled = false; }
    var pending = slot.inFlight ? autoSaveChain : runAutoSave(key, slot.revision, slot.payload, slot.persist, true);
    return pending.then(function () {
      if (!slot.dirty) return true;
      if (slot.revision !== requestedRevision && !slot.inFlight) return flushAutoSaveKey(key);
      if (slot.inFlight) return flushAutoSaveKey(key);
      throw new Error('当前内容暂未同步成功');
    });
  }

  function editorAutoSaveKey(panel) {
    if (panel === 'knowledge-base' && state.kbDocId && !state.kbTrashOpen) return 'knowledge:' + state.kbDocId;
    if (panel === 'note-studio' && state.noteId && !state.noteTrashOpen) return 'note:' + state.noteId;
    if (panel === 'prompt-library' && state.promptId && !state.promptTrashOpen) return 'prompt:' + state.promptId;
    if (panel === 'research-projects' && state.projectId && !state.projectTrashOpen) return 'project:' + state.projectId;
    if (panel === 'peer-reviews' && state.peerReviewId && !state.peerReviewTrashOpen) return 'peer-review:' + state.peerReviewId;
    if (panel === 'replications' && state.replicationId && !state.replicationTrashOpen) return 'replication:' + state.replicationId;
    if (panel === 'variable-library' && state.variableId && !state.variableTrashOpen) return 'variable:' + state.variableId;
    if (panel === 'references' && state.referenceId && !state.referenceTrashOpen) return 'reference:' + state.referenceId;
    if (panel === 'data-code' && state.dataCodeId && !state.dataCodeTrashOpen) return 'data-code:' + state.dataCodeId;
    return '';
  }

  function afterCurrentEditorSaved(panel, callback) {
    var key = editorAutoSaveKey(panel);
    return (key ? flushAutoSaveKey(key) : Promise.resolve(true)).then(callback).catch(function (error) {
      toast((error && error.message) || '当前内容尚未保存，请检查网络后重试');
    });
  }

  function saveImmediately(key, payload, persist) {
    var slot = autoSaveSlots[key] || { revision: 0, timer: null, inFlight: 0, dirty: false, retryAttempt: 0 };
    slot.revision += 1;
    if (slot.timer) clearTimeout(slot.timer);
    slot.timer = null;
    slot.retryScheduled = false;
    slot.retryAttempt = 0;
    slot.payload = payload;
    slot.persist = persist;
    slot.dirty = true;
    autoSaveSlots[key] = slot;
    if (slot.draftTimer) { clearTimeout(slot.draftTimer); slot.draftTimer = null; }
    persistAutoSaveDraft(key, slot);
    return runAutoSave(key, slot.revision, payload, persist, false);
  }

  function handleBeforeUnload(event) {
    rememberScroll();
    if (!window.hasPendingPreferences?.() && !window.pipelinePending && !hasUnsavedChanges() && !(typeof titleSync!=='undefined' && titleSync?.dirty())) return;
    pendingExitFlush = true;
    exitFlushStarted = true;
    flushAutoSaveDrafts();
    flushAllAutoSaves(true);
    event.preventDefault();
    event.returnValue = '尚有修改未保存，是否保存后离开？';
    setTimeout(function () {
      if (!document.hidden) { pendingExitFlush = false; exitFlushStarted = false; }
    }, 0);
    return '';
  }

  function flushAutoSavesOnPageHide() {
    if (exitFlushStarted || !hasUnsavedChanges()) return;
    pendingExitFlush = true;
    flushAutoSaveDrafts();
    flushAllAutoSaves(true);
  }

  function flushAutoSaveDrafts() {
    Object.keys(autoSaveSlots).forEach(function (key) {
      var slot = autoSaveSlots[key];
      if (!slot || !slot.dirty) return;
      if (slot.draftTimer) { clearTimeout(slot.draftTimer); slot.draftTimer = null; }
      persistAutoSaveDraft(key, slot);
    });
  }

  function setManualSaveStatus(button, status) {
    if (!button) return;
    var timerKey = button.id || 'manual-save';
    clearTimeout(manualSaveStatusTimers[timerKey]);
    button.classList.remove('is-saving', 'is-saved', 'is-save-error');
    if (status === 'saving') {
      button.disabled = true;
      button.textContent = '正在保存';
      button.classList.add('is-saving');
      return;
    }
    button.disabled = false;
    button.textContent = status === 'saved' ? '已保存' : '保存失败';
    button.classList.add(status === 'saved' ? 'is-saved' : 'is-save-error');
    manualSaveStatusTimers[timerKey] = setTimeout(function () {
      if (!button.isConnected) return;
      button.textContent = '立即保存';
      button.classList.remove('is-saved', 'is-save-error');
    }, status === 'saved' ? 1500 : 2500);
  }

  function recycleBinToolbar(kind, label, count) {
    return '<div class="recycle-bin-toolbar"><span><b>' + escapeHtml(label) + '回收站</b><small>' + count + ' 项</small></span><button type="button" data-empty-trash="' + kind + '"' + (count ? '' : ' disabled') + '>清空回收站</button></div>';
  }

  function emptyRecycleBin(kind) {
    var bins = {
      knowledge: { endpoint: '/api/knowledge-base', action: 'purge-all-trash', state: 'knowledgeBase', response: 'knowledgeBase', render: renderKnowledgeBase, label: '知识库' },
      note: { endpoint: '/api/note-studio', action: 'purge-all', state: 'noteStudio', response: 'noteStudio', render: renderNoteStudio, label: '笔记' },
      prompt: { endpoint: '/api/prompt-library', action: 'purge-all', state: 'promptLibrary', response: 'promptLibrary', render: renderPromptLibrary, label: '提示词' },
      project: { endpoint: '/api/research-projects', action: 'purge-all', state: 'researchProjects', response: 'researchProjects', render: renderResearchProjects, label: '研究项目' },
    };
    var bin = bins[kind];
    if (!bin) return;
    var items = (state[bin.state] || {}).trash || [];
    if (!items.length) return;
    if (!confirm('确定永久删除回收站中的 ' + items.length + ' 项' + (bin.label ? '「' + bin.label + '」' : '') + '吗？此操作无法恢复。')) return;
    var button = $('[data-empty-trash="' + kind + '"]');
    if (button) { button.disabled = true; button.textContent = '正在清空…'; }
    api(bin.endpoint, { method: 'POST', body: JSON.stringify({ action: bin.action }) }).then(function (res) {
      if (!res.ok) throw new Error(res.error || '清空失败');
      state[bin.state] = res[bin.response];
      bin.render();
      toast(bin.label + '回收站已清空');
    }).catch(function (error) {
      toast((error && error.message) || '清空失败，请检查网络');
      if (button && button.isConnected) { button.disabled = false; button.textContent = '清空回收站'; }
    });
  }

  function researchHubSnapshot() {
    var values = {};
    researchHubKeys.forEach(function (key) { values[key] = localStorage.getItem(key); });
    return values;
  }

  var researchHubSnapshotApplied = false;
  function applyResearchHubSnapshot(values) {
    var changed = false;
    var trackerPreferencesChanged = false;
    var trackerCategoriesChanged = false;
    var trackerCategoryOrderChanged = false;
    var trackerCategoryColorsChanged = false;
    researchHubKeys.forEach(function (key) {
      var current = localStorage.getItem(key);
      var next = (values || {})[key];
      if (next === null || next === undefined) {
        if (current !== null) { localStorage.removeItem(key); changed = true; }
      } else if (current !== String(next)) {
        localStorage.setItem(key, next);
        changed = true;
      }
      if (key === trackerDisplayPreferencesKey && next != null) trackerPreferencesChanged = true;
      if (key === trackerCategoryCatalogKey && next != null) trackerCategoriesChanged = true;
      if (key === trackerCategoryOrderKey && next != null) trackerCategoryOrderChanged = true;
      if (key === trackerCategoryColorsKey && next != null) trackerCategoryColorsChanged = true;
    });
    if (trackerPreferencesChanged) {
      restoreTrackerDisplayPreferences();
      if (state.journalTrackerLoaded) renderJournalTracker();
    }
    if (trackerCategoriesChanged) {
      restoreTrackerCategoryCatalog();
      if (state.journalTrackerLoaded) renderJournalTracker();
    }
    if (trackerCategoryOrderChanged) {
      restoreTrackerCategoryOrder();
      if (state.journalTrackerLoaded) renderJournalTracker();
    }
    if (trackerCategoryColorsChanged) {
      restoreTrackerCategoryColors();
      if (state.journalTrackerLoaded) renderJournalTracker();
    }
    var frame = $('.research-hub-frame');
    if ((changed || !researchHubSnapshotApplied) && frame) frame.src = frame.src;
    researchHubSnapshotApplied = true;
    if (changed && state.panel === 'dashboard') renderTodayBoard();
  }

  var syncDataInFlight = false;
  function syncData() {
    if (!account || document.hidden || syncDataInFlight) return Promise.resolve();
    var owner = account.id;
    var pipelineStamp = window.pipelinePending;
    syncDataInFlight = true;
    return api('/api/sync', { method: 'POST', body: JSON.stringify({ data: {
      todos: state.todos, journal: state.journal,
      researchHub: researchHubSnapshot()
    } }) }).then(function (result) {
      if (!account || account.id !== owner) return;
      if (!result || result.ok === false) throw new Error((result && result.error) || '云端同步失败');
      if (pipelineStamp && pipelineStamp === window.pipelinePending) window.pipelinePending = false;
      if (!window.pipelinePending && !window.hasPendingPreferences?.() && !hasPendingAutoSave() && !hasUnsavedChanges() && !activeWorkspaceConflict) {
        var time = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
        setGlobalSaveState('云端同步正常 ' + time, 'saved');
      }
    }).catch(function (error) {
      if (account && account.id === owner && !activeWorkspaceConflict && !hasPendingAutoSave()) showSyncFailure(error);
    }).then(function () { syncDataInFlight = false; });
  }

  function pullCloudData() {
    if (window.hasPendingPreferences?.() || window.pipelinePending || !account || document.hidden || syncDataInFlight || hasPendingAutoSave() || hasUnsavedChanges()) return Promise.resolve();
    return Promise.all([apiWriteChain.catch(function () {}), autoSaveChain.catch(function () {})]).then(function () {
      if (!account || document.hidden || hasPendingAutoSave() || hasUnsavedChanges()) return;
      var writesAtReadStart = apiWriteChain;
      return api('/api/sync').then(function (sync) {
        if (!sync || !sync.data || !account || document.hidden || writesAtReadStart !== apiWriteChain || hasPendingAutoSave() || hasUnsavedChanges()) return;
        applySyncData(sync.data, sync.owner);
      });
    }).catch(function () {});
  }

  function syncAndPullCloudData() {
    return syncData().then(pullCloudData);
  }

  // Only the same-origin embedded pipeline can use this save entry point.
  window.__academicSavePipeline = function (sourceWindow) {
    var frame = $('.research-hub-frame');
    if (!frame || frame.contentWindow !== sourceWindow) return Promise.reject(new Error('保存来源无效'));
    var owner = autoSaveDraftAccountKey();
    if (!account) return Promise.resolve({ scope: 'local' });
    if (activeWorkspaceConflict) return Promise.reject(new Error('请先处理工作台同步冲突'));
    if (navigator.onLine === false) return Promise.reject(new Error('当前离线，尚未同步云端，请联网后重试'));
    // Only researchHub is supplied: unfinished edits in other modules are not
    // overwritten. api() serializes this with other writes and handles conflicts.
    return api('/api/sync', { method: 'POST', body: JSON.stringify({ data: { researchHub: researchHubSnapshot() } }) }).then(function (result) {
      if (!account || autoSaveDraftAccountKey() !== owner) throw new Error('账号已切换，请重新保存');
      if (!result || result.ok !== true) throw new Error(result && result.error || '云端保存失败');
      setGlobalSaveState('论文管线已同步云端', 'saved');
      if (state.panel === 'dashboard') renderTodayBoard();
      return { scope: 'cloud' };
    });
  };

  function applySyncData(data, owner) {
    if (owner && owner !== account?.id) return;
    if (!data) return;
    if (data.studyProgress && state.overview) {
      var studyProgress = window.__academicCalculateStudyProgress(data.studyProgress);
      if (JSON.stringify(studyProgress) !== JSON.stringify(state.overview.phd)) {
        state.overview.phd = studyProgress;
        renderStudyProgress(false);
      }
    }
    if (Array.isArray(data.todos) && JSON.stringify(data.todos) !== JSON.stringify(state.todos)) { state.todos = data.todos; renderTodos(); renderDashboardTodos(); updateTodoBadge(); }
    if (Array.isArray(data.journal) && JSON.stringify(data.journal) !== JSON.stringify(state.journal)) { state.journal = data.journal; renderJournal(); renderDashboardJournal(); }
    applyResearchHubSnapshot(data.researchHub);
    const settings = window.academicPreferences?.read(owner,data.preferences);
    if (!settings) return;
    encryptedScholar = settings.scholarEnvelope || null;
    if (owner && focusRestore.cloudOwner !== owner) {
      focusRestore.cloudOwner = owner;
      try {
        pomoCounts = JSON.parse(localStorage.getItem('wb_pomo_counts') || '{}') || {};
        variableCollapsedRoles = JSON.parse(localStorage.getItem(variableCollapsedStorageKey) || '{}') || {};
        trackerEasyScholarRanks = JSON.parse(localStorage.getItem(trackerEasyScholarRanksKey) || '{}') || {};
      } catch (_) {}
      const preset = Number(localStorage.getItem(FOCUS_PRESET_KEY));
      if (Number.isInteger(preset) && preset>=FOCUS_MIN_MINUTES && preset<=FOCUS_MAX_MINUTES) {
        focusPreset = preset;
        focusState.totalSec = preset*60;
        focusState.leftMs = preset*60000;
      }
      focusRestore();
      focusRenderAll();
    }
    window.aiSettings?.restoreCloud(owner,settings.ai);
    const cloudPalette=settings.palette || (data.browser?.['academic-workbench-theme']==='dark'?'midnight':'paper');
    if (['paper','midnight','ocean','forest','violet','rose','amber','slate'].includes(cloudPalette)
        && state.palette !== cloudPalette && !/[?&]theme=(light|dark)/.test(location.search)) {
      state.palette=cloudPalette;
      state.theme=state.palette==='midnight'?'dark':'light';
      applyTheme();
    }
    if (typeof settings.journalCategory==='string' && state.trackerAddCategory!==settings.journalCategory) {
      state.trackerAddCategory=cleanTrackerCategoryName(settings.journalCategory);
      if(state.journalTrackerLoaded)renderJournalTracker();
    }
  }

  var resetLecture;
  function setAccount(user) {
    var previousDraftAccount = autoSaveDraftAccountKey();
    var previousReviewAccount = account && account.id;
    account = user || null;
    window.memberAdmin?.account(account?.id || null);
    if (previousReviewAccount !== (account && account.id)) {
      Object.values(autoSaveSlots).forEach(function (slot) {
        clearTimeout(slot.timer); clearTimeout(slot.draftTimer); clearTimeout(slot.cloudTimer);
      });
      autoSaveSlots = {};
      if (activeVersionHistory) closeVersionHistory();
      window.academicStoragePanel?.reset();
      window.pipelinePending = false;
      encryptedScholar = null;
      trackerEasyScholarRanks = Object.create(null);
      focusRestore.cloudOwner = null;
      closeTrackerEasyScholarSettings();
      resetTranslationQueue();
      resetTitleSync(account?.id);
      state.trackerIssuesOnly = false;
      state.journalTrackerRetryingFailed = false;
      $('#navTrackerFailure').hidden = true;
      if (account) pollTrackerHealth();
      if (resetLecture) resetLecture();
      if(window.aiSettings) window.aiSettings.account(account?.id);
      if(window.academicPreferences){
        state.trackerAddCategory='';
        state.theme='light';
        state.palette='paper';
        applyTheme();
      }
      if (knowledgeImages) knowledgeImages.reset();
      state.variableSearchLocation = null; state.variableSearchOpenRequest++;
      $('#variableSearchLocationBar').hidden = true;
      academicCvItems = []; academicCvOwner = ''; $('#academicCvPanel').hidden = true;
      knowledgeImportJob = null; state.kbImportFolderId = null; $('#kbRetryImport').hidden = true; $('#kbTransferStatus').textContent = '';
      replicationLoadRequest++;
      state.replications = { items: [], trash: [], folders: [] }; state.replicationId = null;
      state.replicationFolderId = ''; state.replicationFolderCollapsed = {}; replicationFolderEditingId = '';
      $('#replicationFolderForm').hidden = true; $('#replicationFolderName').value = '';
      state.replicationBusy = false; state.replicationLoading = false; state.replicationTrashOpen = false; state.replicationQuery = '';
      if (state.panel === 'replications') { renderReplications(); if (account) loadReplications(); }
      peerReviewLoadRequest++; peerReviewReminderRequest++;
      state.peerReviews = { items: [], trash: [], folders: [] }; state.peerReviewId = null;
      state.peerReviewTrashOpen = false; state.peerReviewFilter = 'all'; state.peerReviewQuery = '';
      state.peerReviewLoading = false; state.peerReviewFolderFilter = 'all'; state.peerReviewFolderCollapsed = {}; peerReviewReminderStatus = account ? 'idle' : 'signed-out';
      peerReviewFolderEditingId = ''; $('#peerReviewFolderForm').hidden = true; $('#peerReviewFolderName').value = '';
      if (state.panel === 'peer-reviews') { renderPeerReviews(); if (account) loadPeerReviews(); }
    }
    renderTodayBoard();
    if (account && state.panel === 'dashboard' && peerReviewReminderStatus !== 'ready') loadPeerReviewReminders();
    if (previousDraftAccount !== autoSaveDraftAccountKey()) autoSaveDraftRestoreAccount = '';
    var button = $('#accountButton');
    if (button) button.textContent = account ? account.email : '登录同步';
    if (account) setGlobalSaveState(navigator.onLine === false ? '离线 · 修改仅在当前页面，联网保存前请勿关闭或刷新' : '正在检查云端同步…', navigator.onLine === false ? 'offline' : 'saving');
    else setGlobalSaveState(hasUnsavedChanges() ? '未登录 · 刷新将丢失更改' : '未登录 · 请先登录以保存内容', hasUnsavedChanges() ? 'pending' : 'idle');
    var menuEmail = $('#accountMenuEmail');
    if (menuEmail) menuEmail.textContent = account ? account.email : '';
    if (!account && $('#accountMenu')) $('#accountMenu').hidden = true;
    if (syncTimer) clearInterval(syncTimer);
    syncTimer = account ? setInterval(syncAndPullCloudData, 60000) : null;
  }

  function checkAccount() {
    return api('/api/auth/me').then(function (result) {
      if (!result || !Object.prototype.hasOwnProperty.call(result, 'user')) throw new Error('无法检查登录状态');
      setAccount(result.user);
      if (!account) return restoreAutoSaveDrafts();
      return api('/api/sync').then(function (sync) {
        if (!sync || !sync.data) throw new Error((sync && sync.error) || '无法读取云端工作区');
        applySyncData(sync.data, sync.owner);
        return syncData().then(restoreAutoSaveDrafts);
      }).catch(function (error) {
        showSyncFailure(error);
      });
    }).catch(function (error) {
      if (account) showSyncFailure(error);
      else { setAccount(null); restoreAutoSaveDrafts(); }
    });
  }

  function openAuth() { $('#authModal').hidden = false; $('#authForgot').hidden = registering; $('#authEmail').focus(); }
  function closeAuth() { $('#authModal').hidden = true; $('#authError').hidden = true; }
  var approvedEmail = '';
  function registrationStep(approved) {
    var password = $('#authPassword');
    password.disabled = registering && !approved;
    password.closest('label').hidden = password.disabled;
    password.value = '';
    password.autocomplete = registering ? 'new-password' : 'current-password';
    $('#authTitle').textContent = registering ? (approved ? '设置账号密码' : '申请注册') : '登录并同步';
    $('#authHint').textContent = registering ? (approved ? '邮箱已获批准，请设置至少 10 位的密码。' : '首次提交邮箱申请。管理员同意后，返回这里用相同邮箱继续注册。') : '登录后可在不同设备查看你的工作台数据。';
    $('#authSubmit').textContent = registering ? (approved ? '创建账号' : '提交申请 / 查询进度') : '登录';
    $('#authSwitch').textContent = registering ? '已有账号？登录' : '没有账号？申请注册';
    $('#authForgot').hidden = registering;
    $('#authError').hidden = true;
    $('#authError').style.color = '';
  }
  function toggleAuthMode() {
    registering = !registering;
    approvedEmail = '';
    registrationStep(false);
  }

  function requestPasswordReset() {
    var email = $('#authEmail').value.trim();
    var error = $('#authError'); error.hidden = true;
    if (!email) { error.textContent = '请先填写注册邮箱。'; error.hidden = false; $('#authEmail').focus(); return; }
    api('/api/auth/reset-password', { method: 'POST', body: JSON.stringify({ email: email }) }).then(function (result) {
      if (!result.ok) throw new Error(result.error || '发送失败');
      error.textContent = '重置链接已发送，请前往邮箱完成操作。'; error.style.color = 'var(--accent)'; error.hidden = false;
    }).catch(function (err) { error.style.color = ''; error.textContent = err.message || '发送失败'; error.hidden = false; });
  }

  function openAccountMenu() { var menu = $('#accountMenu'); if (menu) menu.hidden = !menu.hidden; }
  function closeAccountMenu() { var menu = $('#accountMenu'); if (menu) menu.hidden = true; }
  function openPasswordModal() { var recovery = Boolean(window.__academicPasswordRecovery); closeAccountMenu(); $('#passwordModal').hidden = false; $('#currentPasswordRow').hidden = recovery; $('#currentPassword').required = !recovery; $('#passwordModal h2').textContent = recovery ? '邮箱验证成功，请设置新密码' : '修改密码'; $('#newPassword').focus(); }
  function closePasswordModal() { $('#passwordModal').hidden = true; $('#passwordError').hidden = true; $('#passwordForm').reset(); }
  function submitPasswordChange(event) {
    event.preventDefault();
    var error = $('#passwordError'); error.hidden = true;
    var password = $('#newPassword').value;
    var recovery = Boolean(window.__academicPasswordRecovery);
    if (password !== $('#confirmPassword').value) { error.textContent = '两次输入的密码不一致。'; error.hidden = false; return; }
    api('/api/auth/change-password', { method: 'POST', body: JSON.stringify({ password: password, currentPassword: $('#currentPassword').value, recovery: recovery }) }).then(function (result) {
      if (!result.ok) throw new Error(result.error || '修改失败');
      window.__academicPasswordRecovery = false; closePasswordModal(); toast('密码已修改');
    }).catch(function (err) { error.textContent = err.message || '修改失败'; error.hidden = false; });
  }

  function logoutAccount() { closeAccountMenu(); api('/api/auth/logout', { method: 'POST' }).then(function () { setAccount(null); toast('已退出登录'); }); }

  var pendingBackupRestore = null;
  function openBackupModal() {
    if (!account) { toast('请先登录后备份账号数据'); openAuth(); return; }
    $('#backupModal').hidden = false;
    refreshAutomaticBackupPanel();
  }

  function refreshAutomaticBackupPanel() {
    var status = $('#autoBackupStatus'), list = $('#autoBackupList'), toggle = $('#autoBackupEnabled'), run = $('#autoBackupRun');
    status.textContent = '正在读取设置…'; list.textContent = '正在读取快照…'; toggle.disabled = true;
    Promise.all([window.__academicBackup.getAutomaticBackupPreferences(), window.__academicBackup.listAutomaticBackups()]).then(function (results) {
      var preference = results[0], rows = results[1];
      toggle.checked = preference.enabled === true; toggle.disabled = false;
      run.disabled = !preference.enabled;
      status.textContent = preference.enabled ? '已开启 · 每天 08:00（北京时间）' : '未开启';
      if (!rows.length) { list.innerHTML = '<span>还没有云端快照；开启后可立即生成，也会在每天 08:00 自动生成。</span>'; return; }
      list.innerHTML = rows.map(function (row) {
        var when = row.created_at ? new Date(row.created_at).toLocaleString('zh-CN') : '未知时间';
        var summary = when + ' · ' + Number(row.subscription_count || 0) + ' 本期刊 · ' + Number(row.article_count || 0) + ' 篇文章 · ' + Number(row.attachment_count || 0) + ' 个附件（仅清单）';
        return '<div class="auto-backup-row"><span>' + escapeHtml(summary) + '</span><button type="button" data-auto-backup-download="' + escapeHtml(row.id) + '">下载</button><button type="button" data-auto-backup-restore="' + escapeHtml(row.id) + '">恢复</button></div>';
      }).join('');
    }).catch(function (error) {
      toggle.disabled = true; run.disabled = true; status.textContent = '自动备份配置尚未部署';
      list.textContent = error.message || '无法读取云端快照';
    });
  }

  function toggleAutomaticBackup() {
    var toggle = $('#autoBackupEnabled'), desired = toggle.checked;
    toggle.disabled = true;
    window.__academicBackup.setAutomaticBackupEnabled(desired).then(function (preference) {
      toast(preference.enabled ? '已开启每日云端快照' : '已关闭每日云端快照');
      refreshAutomaticBackupPanel();
    }).catch(function (error) {
      toggle.checked = !desired; toggle.disabled = false;
      toast(error.message || '保存自动备份设置失败');
    });
  }

  function createAutomaticBackupNow() {
    var button = $('#autoBackupRun');
    button.disabled = true; button.textContent = '正在保存并生成…';
    flushAllAutoSaves();
    Promise.all([autoSaveChain.catch(function () {}), apiWriteChain.catch(function () {})]).then(function () { return window.__academicBackup.createAutomaticBackupNow(); }).then(function (result) {
      toast('快照已生成：期刊 ' + Number(result.subscriptions || 0) + ' 本、文章 ' + Number(result.articles || 0) + ' 篇');
      button.textContent = '立即生成快照'; refreshAutomaticBackupPanel();
    }).catch(function (error) {
      toast(error.message || '生成云端快照失败');
      button.textContent = '立即生成快照'; refreshAutomaticBackupPanel();
    });
  }

  function downloadAutomaticBackup(id) {
    window.__academicBackup.getAutomaticBackup(id).then(function (row) {
      if (!row || !row.payload) throw new Error('找不到该云端快照');
      var blob = new Blob([JSON.stringify(row.payload, null, 2)], { type: 'application/json;charset=utf-8' });
      downloadBlob(blob, backupFileName('automatic-snapshot'));
    }).catch(function (error) { toast(error.message || '下载云端快照失败'); });
  }

  function previewAutomaticBackup(id) {
    window.__academicBackup.getAutomaticBackup(id).then(function (row) {
      if (!row || !row.payload) throw new Error('找不到该云端快照');
      pendingBackupRestore = { kind: 'automatic', manifest: row.payload };
      renderBackupPreview(row.payload, { name: '云端自动快照', size: new Blob([JSON.stringify(row.payload)]).size });
    }).catch(function (error) { toast(error.message || '读取云端快照失败'); });
  }

  function closeBackupModal() {
    window.academicStoragePanel?.reset();
    $('#backupModal').hidden = true;
    $('#backupFileInput').value = '';
    pendingBackupRestore = null;
    $('#backupPreview').hidden = true;
    $('#backupDefaultWarning').hidden = false;
    $('#backupRestoreConfirm').disabled = false;
    $('#backupRestoreConfirm').textContent = '确认覆盖并恢复';
  }

  function showWorkspaceConflict(conflict) {
    if (!conflict || !conflict.localData) return;
    activeWorkspaceConflict = conflict;
    $('#syncConflictError').hidden = true;
    $('#syncConflictModal').hidden = false;
    $('#syncConflictReload').disabled = false;
    $('#syncConflictKeepLocal').disabled = false;
    setGlobalSaveState('等待处理同步冲突', 'error');
    flushAllAutoSaves();
  }

  function useCloudWorkspace() {
    if (!confirm('载入云端版本会放弃此设备尚未同步的修改。确定继续吗？')) return;
    $('#syncConflictKeepLocal').disabled = true;
    $('#syncConflictReload').disabled = true;
    Promise.all([apiWriteChain.catch(function () {}), autoSaveChain.catch(function () {})]).then(function () {
      activeWorkspaceConflict = null;
      window.location.reload();
    });
  }

  function keepLocalWorkspace() {
    if (!activeWorkspaceConflict || !activeWorkspaceConflict.localData) return;
    if (!confirm('将用此设备的版本覆盖云端版本。覆盖前会先下载一份冲突副本，确定继续吗？')) return;
    $('#syncConflictKeepLocal').disabled = true;
    $('#syncConflictReload').disabled = true;
    Promise.all([apiWriteChain.catch(function () {}), autoSaveChain.catch(function () {})]).then(function () {
      if (!activeWorkspaceConflict || !activeWorkspaceConflict.localData) throw new Error('冲突数据已失效，请重新载入云端版本。');
      var localData = JSON.parse(JSON.stringify(activeWorkspaceConflict.localData));
      downloadBackup(localData, 'sync-conflict');
      return api('/api/backup', { method: 'POST', body: JSON.stringify({ backup: { format: 'academic-research-hub-backup', version: 1, data: localData }, overrideConflict: true }) });
    })
      .then(function (result) {
        if (!result || !result.ok) {
          $('#syncConflictError').textContent = (result && result.error) || '保留本机版本失败，请重试。';
          $('#syncConflictError').hidden = false;
          $('#syncConflictKeepLocal').disabled = false;
          $('#syncConflictReload').disabled = false;
          return;
        }
        activeWorkspaceConflict = null;
        $('#syncConflictModal').hidden = true;
        toast('已保留本机版本，正在同步并重新载入');
        setTimeout(function () { window.location.reload(); }, 700);
      })
      .catch(function (error) {
        $('#syncConflictError').textContent = error.message || '同步失败，请检查网络后重试。';
        $('#syncConflictError').hidden = false;
        $('#syncConflictKeepLocal').disabled = false;
        $('#syncConflictReload').disabled = false;
      });
  }

  function backupFileName(suffix) {
    var date = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    return 'academic-research-hub-' + (suffix || 'backup') + '-' + date + '.json';
  }

  var backupZipPromise = null;
  function loadBackupZip() {
    if (window.JSZip) return Promise.resolve(window.JSZip);
    if (!backupZipPromise) backupZipPromise = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
      script.onload = function () { window.JSZip ? resolve(window.JSZip) : reject(new Error('备份组件未能加载')); };
      script.onerror = function () { reject(new Error('完整备份组件加载失败，请检查网络后重试')); };
      document.head.appendChild(script);
    }).catch(function (error) { backupZipPromise = null; throw error; });
    return backupZipPromise;
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a'); link.href = url; link.download = filename; document.body.appendChild(link); link.click(); link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function downloadBackup(data, suffix) {
    var backup = { format: 'academic-research-hub-backup', version: 1, exportedAt: new Date().toISOString(), data: data };
    var blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' });
    downloadBlob(blob, backupFileName(suffix));
  }

  async function createCompleteBackup(data, suffix) {
    var Zip = await loadBackupZip();
    if (!window.__academicBackup) throw new Error('云端备份接口尚未就绪，请刷新页面后重试');
    var external = await Promise.all([window.__academicBackup.exportJournal(), window.__academicBackup.exportAttachments()]);
    var journal = external[0], attachmentItems = external[1], zip = new Zip();
    var manifest = {
      format: 'academic-research-hub-complete-backup', version: 1, exportedAt: new Date().toISOString(),
      workspace: { format: 'academic-research-hub-backup', version: 1, exportedAt: new Date().toISOString(), data: data },
      journal: journal, attachments: []
    };
    attachmentItems.forEach(function (item, index) {
      var metadata = Object.assign({}, item.metadata);
      delete metadata.user_id; delete metadata.object_path;
      var archivePath = 'attachments/' + String(index).padStart(6, '0') + '.bin';
      zip.file(archivePath, item.blob, { binary: true });
      manifest.attachments.push({ metadata: metadata, archivePath: archivePath });
    });
    zip.file('manifest.json', JSON.stringify(manifest, null, 2));
    var blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
    var date = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    downloadBlob(blob, 'academic-research-hub-' + (suffix || 'complete-backup') + '-' + date + '.zip');
    return { subscriptions: journal.subscriptions.length, articles: journal.articles.length, attachments: attachmentItems.length, size: blob.size };
  }

  function exportWorkspaceBackup() {
    if (!account) { toast('请先登录后备份账号数据'); return; }
    flushAllAutoSaves();
    return autoSaveChain.then(function () { return api('/api/backup'); }).then(function (result) {
      if (!result.ok || !result.data) throw new Error(result.error || '无法读取账号数据');
      toast('正在打包工作台、文献追踪和附件…');
      return createCompleteBackup(result.data, 'complete-backup');
    }).then(function (counts) {
      toast('完整备份已导出：期刊 ' + counts.subscriptions + ' 本、文章 ' + counts.articles + ' 篇、附件 ' + counts.attachments + ' 个');
    }).catch(function (error) { toast(error.message || '导出失败，请检查网络'); });
  }

  function countBackupItems(value, keys) {
    if (!value || typeof value !== 'object') return 0;
    return keys.reduce(function (total, key) { return total + (Array.isArray(value[key]) ? value[key].length : 0); }, 0);
  }

  function researchHubBackupPaperCount(snapshot) {
    var cards = {};
    try { cards = JSON.parse(snapshot && snapshot['research-hub-cards-v1'] || '{}') || {}; } catch (_) { return null; }
    return ['research', 'submitted', 'published'].reduce(function (total, key) {
      var added = cards[key] && cards[key].added;
      return total + (added && typeof added === 'object' ? Object.keys(added).length : 0);
    }, 0);
  }

  function renderBackupPreview(backup, file) {
    var complete = backup && backup.format === 'academic-research-hub-complete-backup';
    var automatic = backup && backup.format === 'academic-research-hub-auto-backup';
    var workspaceBackup = complete || automatic ? backup.workspace : backup;
    var data = workspaceBackup && workspaceBackup.data || {}, lines = [], knownKeys = [];
    function addLine(label, keys, value, count) {
      if (!keys.some(function (key) { return Object.prototype.hasOwnProperty.call(data, key); })) return;
      keys.forEach(function (key) { if (knownKeys.indexOf(key) < 0) knownKeys.push(key); });
      var size = value == null ? 0 : new Blob([JSON.stringify(value)]).size;
      var amount = count == null ? (size ? '含设置/数据' : '空') : count + ' 条记录';
      if (size) amount += ' · ' + (size < 1024 ? size + ' B' : (size / 1024).toFixed(1) + ' KB');
      lines.push('<li><b>' + escapeHtml(label) + '</b><span>' + escapeHtml(amount) + '</span></li>');
    }
    addLine('待办事项', ['todos'], data.todos, Array.isArray(data.todos) ? data.todos.length : 0);
    addLine('工作日志', ['journal'], data.journal, Array.isArray(data.journal) ? data.journal.length : 0);
    var paperCount = researchHubBackupPaperCount(data.researchHub);
    addLine('论文管线', ['researchHub'], data.researchHub, paperCount);
    addLine('学术履历（基金/获奖/会议）', ['academicRecords', 'academicRecordDrafts'], { records: data.academicRecords, drafts: data.academicRecordDrafts }, countBackupItems(data.academicRecords, ['funding', 'awards', 'conferences']));
    addLine('知识库', ['knowledgeBase'], data.knowledgeBase, countBackupItems(data.knowledgeBase, ['docs', 'folders', 'trash']));
    addLine('公众号笔记', ['noteStudio'], data.noteStudio, countBackupItems(data.noteStudio, ['notes', 'trash']));
    addLine('提示词库', ['promptLibrary'], data.promptLibrary, countBackupItems(data.promptLibrary, ['prompts', 'trash']));
    addLine('研究项目', ['researchProjects'], data.researchProjects, countBackupItems(data.researchProjects, ['projects', 'trash']));
    addLine('审稿任务', ['peerReviews'], data.peerReviews, countBackupItems(data.peerReviews, ['items', 'trash']));
    addLine('论文复现', ['replications'], data.replications, countBackupItems(data.replications, ['items', 'trash', 'folders']));
    addLine('变量库', ['variableLibrary'], data.variableLibrary, countBackupItems(data.variableLibrary, ['items', 'trash']));
    addLine('数据与代码', ['dataCodeLibrary'], data.dataCodeLibrary, countBackupItems(data.dataCodeLibrary, ['items', 'trash']));
    addLine('文献与引用', ['referenceLibrary'], data.referenceLibrary, countBackupItems(data.referenceLibrary, ['items', 'trash']));
    addLine('学业进度与其他设置', ['studyProgress', 'graduationConfig', 'browser'], { studyProgress: data.studyProgress, graduationConfig: data.graduationConfig, browser: data.browser }, null);
    if (complete) {
      var journal = backup.journal || {}, attachmentRows = Array.isArray(backup.attachments) ? backup.attachments : [];
      lines.push('<li><b>文献追踪</b><span>' + escapeHtml((journal.subscriptions || []).length + ' 本期刊 · ' + (journal.articles || []).length + ' 篇文章 · ' + (journal.refreshLogs || []).length + ' 条更新记录') + '</span></li>');
      var attachmentBytes = attachmentRows.reduce(function (total, item) { return total + (Number(item.metadata && item.metadata.file_size) || 0); }, 0);
      lines.push('<li><b>云端附件</b><span>' + escapeHtml(attachmentRows.length + ' 个文件 · ' + (attachmentBytes / 1024 / 1024).toFixed(1) + ' MB') + '</span></li>');
    }
    if (automatic) {
      var autoJournal = backup.journal || {}, autoAttachments = Array.isArray(backup.attachments) ? backup.attachments : [];
      lines.push('<li><b>文献追踪</b><span>' + escapeHtml((autoJournal.subscriptions || []).length + ' 本期刊 · ' + (autoJournal.articles || []).length + ' 篇文章') + '</span></li>');
      lines.push('<li><b>附件</b><span>' + escapeHtml(autoAttachments.length + ' 个文件仅保留清单，文件本体不在快照中') + '</span></li>');
    }
    var unknownKeys = Object.keys(data).filter(function (key) { return knownKeys.indexOf(key) < 0; });
    if (unknownKeys.length) addLine('其他数据：' + unknownKeys.join('、'), unknownKeys, unknownKeys.reduce(function (other, key) { other[key] = data[key]; return other; }, {}), null);
    $('#backupPreviewMeta').textContent = (file ? file.name + ' · ' + (file.size / 1024).toFixed(1) + ' KB' : '备份文件') + (backup.exportedAt ? ' · 导出于 ' + new Date(backup.exportedAt).toLocaleString('zh-CN') : ' · 未记录导出时间');
    $('#backupPreviewList').innerHTML = lines.length ? lines.join('') : '<li><b>未识别到工作台模块</b><span>请确认备份来源</span></li>';
    $('#backupPreviewWarning').textContent = complete
      ? '恢复会覆盖工作台数据，并合并文献追踪期刊、文章与云端附件；不会删除账号中现有的附件或追踪文章。更新日志随 ZIP 归档但不回灌；同分类下同名同大小附件会跳过。恢复前会自动下载当前完整备份。'
      : automatic
        ? '这是云端自动快照：会恢复工作台并合并文献追踪数据；附件仅保存清单，不包含文件本体，也不会删除当前附件。恢复前会自动下载当前完整备份。'
        : '这是旧版 JSON 备份，只包含工作台数据；文献追踪和云端附件不在其中。恢复前会自动下载当前完整备份。';
    $('#backupPreview').hidden = false;
    $('#backupDefaultWarning').hidden = true;
  }

  function cancelBackupRestorePreview() {
    pendingBackupRestore = null;
    $('#backupPreview').hidden = true;
    $('#backupDefaultWarning').hidden = false;
  }

  function importWorkspaceBackup(event) {
    var file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;
    pendingBackupRestore = null;
    $('#backupPreview').hidden = true;
    $('#backupDefaultWarning').hidden = false;
    if (file.size > 500 * 1024 * 1024) { toast('备份文件不能超过 500 MB'); return; }
    var isZip = /\.zip$/i.test(file.name) || file.type === 'application/zip';
    var parsed = isZip
      ? loadBackupZip().then(function (Zip) { return Zip.loadAsync(file); }).then(function (zip) {
          var manifestFile = zip.file('manifest.json');
          if (!manifestFile) throw new Error('压缩包中缺少备份清单');
          return manifestFile.async('string').then(function (text) { return { zip: zip, manifest: JSON.parse(text) }; });
        })
      : file.text().then(function (text) { return { manifest: JSON.parse(text) }; });
    parsed.then(function (loaded) {
      var backup = loaded.manifest;
      if (backup && backup.format === 'academic-research-hub-complete-backup' && backup.version === 1) {
        if (!backup.workspace || backup.workspace.format !== 'academic-research-hub-backup' || !backup.workspace.data || typeof backup.workspace.data !== 'object' || Array.isArray(backup.workspace.data)) throw new Error('完整备份中的工作台数据无效');
        if (!backup.journal || !Array.isArray(backup.journal.subscriptions) || !Array.isArray(backup.journal.articles) || !Array.isArray(backup.attachments)) throw new Error('完整备份中的文献追踪或附件清单无效');
        var declaredAttachmentBytes = backup.attachments.reduce(function (total, item) {
          var size = Number(item && item.metadata && item.metadata.file_size);
          if (!Number.isFinite(size) || size < 0 || size > 500 * 1024 * 1024) throw new Error('备份附件大小超出允许范围');
          return total + size;
        }, 0);
        if (declaredAttachmentBytes > 500 * 1024 * 1024) throw new Error('备份内附件总量超过 500 MB');
        var attachmentPromises = backup.attachments.map(function (item) {
          if (!item || !item.archivePath || !/^attachments\/[0-9]{6}\.bin$/.test(item.archivePath)) throw new Error('附件路径无效');
          var entry = loaded.zip.file(item.archivePath);
          if (!entry) throw new Error('备份中缺少附件文件：' + item.archivePath);
          return entry.async('blob').then(function (blob) {
            if (blob.size !== Number(item.metadata.file_size)) throw new Error('附件大小与备份清单不一致：' + item.metadata.file_name);
            return { metadata: item.metadata, blob: blob };
          });
        });
        return Promise.all(attachmentPromises).then(function (attachments) {
          pendingBackupRestore = { kind: 'complete', manifest: backup, attachments: attachments };
          renderBackupPreview(backup, file);
        });
      }
      if (backup && backup.format === 'academic-research-hub-backup' && backup.version === 1 && backup.data && typeof backup.data === 'object' && !Array.isArray(backup.data)) {
        pendingBackupRestore = { kind: 'legacy', manifest: backup };
        renderBackupPreview(backup, file);
        return;
      }
      if (backup && backup.format === 'academic-research-hub-auto-backup' && backup.version === 1 && backup.workspace && backup.workspace.data && typeof backup.workspace.data === 'object' && !Array.isArray(backup.workspace.data) && backup.journal && Array.isArray(backup.journal.subscriptions) && Array.isArray(backup.journal.articles) && Array.isArray(backup.attachments)) {
        pendingBackupRestore = { kind: 'automatic', manifest: backup };
        renderBackupPreview(backup, file);
        return;
      }
      throw new Error('备份文件格式无效或版本不受支持');
    }).catch(function (error) { toast(error.message || (isZip ? '无法读取完整备份 ZIP' : '无法读取 JSON 备份')); });
  }

  function restorePendingWorkspaceBackup() {
    if (!pendingBackupRestore || !account) return;
    var button = $('#backupRestoreConfirm'), restore = pendingBackupRestore;
    button.disabled = true;
    button.textContent = '正在创建恢复点…';
    flushAllAutoSaves();
    Promise.all([apiWriteChain.catch(function () {}), autoSaveChain.catch(function () {})]).then(function () { return api('/api/backup'); }).then(function (current) {
        if (!current.ok || !current.data) throw new Error(current.error || '无法创建恢复前备份');
        button.textContent = '正在下载恢复点…';
        return createCompleteBackup(current.data, 'before-restore');
      }).then(function () {
        button.textContent = '正在恢复…';
        if (restore.kind === 'legacy') return api('/api/backup', { method: 'POST', body: JSON.stringify({ backup: restore.manifest }) });
        if (restore.kind === 'automatic') return window.__academicBackup.restoreJournal(restore.manifest.journal)
          .then(function () { return api('/api/backup', { method: 'POST', body: JSON.stringify({ backup: restore.manifest.workspace }) }); });
        return window.__academicBackup.restoreJournal(restore.manifest.journal)
          .then(function () { return window.__academicBackup.restoreAttachments(restore.attachments); })
          .then(function () { return api('/api/backup', { method: 'POST', body: JSON.stringify({ backup: restore.manifest.workspace }) }); });
      }).then(function (result) {
        if (!result.ok) throw new Error(result.error || '恢复失败');
        closeBackupModal(); toast('备份已恢复，正在重新载入工作台');
        setTimeout(function () { window.location.reload(); }, 700);
      }).catch(function (error) { toast(error.message || '恢复失败，请检查网络'); button.disabled = false; button.textContent = '确认覆盖并恢复'; });
  }

  function submitAuth(event) {
    event.preventDefault();
    var error = $('#authError'); error.hidden = true;
    var email = $('#authEmail').value.trim().toLowerCase();
    error.style.color = '';
    if (registering && (!approvedEmail || approvedEmail !== email)) {
      $('#authSubmit').disabled = true;
      return Promise.resolve().then(function () { return window.memberAdmin.apply(email); }).then(function (approved) {
        if (!registering || $('#authEmail').value.trim().toLowerCase() !== email) return;
        if (approved) { approvedEmail = email; registrationStep(true); $('#authPassword').focus(); return; }
        error.textContent = '申请已提交，请联系管理员确认。批准后用相同邮箱再次查询。已有账号请直接登录。';
        error.style.color = 'var(--accent)'; error.hidden = false;
      }).catch(function () { error.textContent = '申请失败，请检查邮箱或稍后重试。'; error.hidden = false; })
        .finally(function () { $('#authSubmit').disabled = false; });
    }
    api(registering ? '/api/auth/register' : '/api/auth/login', { method: 'POST', body: JSON.stringify({ email: $('#authEmail').value, password: $('#authPassword').value }) })
      .then(function (result) {
        if (!result.ok) throw new Error(result.error || '登录失败');
        if (result.requiresConfirmation) { if (registering) toggleAuthMode(); error.style.color = 'var(--accent)'; error.textContent = '注册成功，请前往邮箱完成验证后再登录。'; error.hidden = false; return; }
        if (window.__academicStaticAccountIsolation) { location.reload(); return; }
        setAccount(result.user); closeAuth();
        return api('/api/sync').then(function (sync) {
          if (sync.data && Object.keys(sync.data).length) {
            applySyncData(sync.data, sync.owner);
            var time = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
            setGlobalSaveState('云端同步正常 ' + time, 'saved');
            return restoreAutoSaveDrafts();
          }
          return syncData().then(restoreAutoSaveDrafts);
        });
      }).catch(function (err) { error.textContent = err.message || '登录失败'; error.hidden = false; });
  }

  function escapeHtml(str) {
    var div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
  }

  function escapeAttribute(str) {
    return escapeHtml(str).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // 轻量 Markdown 渲染器（零依赖，支持日报常用语法）
  function renderMarkdown(md) {
    if (!md) return '';
    var lines = md.split('\n');
    var html = [];
    var inCodeBlock = false;
    var inList = false;
    var listType = '';
    var inQuote = false;

    function closeList() {
      if (inList) {
        html.push('</' + listType + '>');
        inList = false;
        listType = '';
      }
    }
    function closeQuote() {
      if (inQuote) {
        html.push('</blockquote>');
        inQuote = false;
      }
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var trimmed = line.trim();

      // 代码块
      if (trimmed.startsWith('```')) {
        closeList(); closeQuote();
        if (inCodeBlock) {
          html.push('</code></pre>');
          inCodeBlock = false;
        } else {
          html.push('<pre><code>');
          inCodeBlock = true;
        }
        continue;
      }
      if (inCodeBlock) {
        html.push(escapeHtml(line));
        continue;
      }

      // 空行
      if (trimmed === '') {
        closeList(); closeQuote();
        continue;
      }

      // 水平线
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
        closeList(); closeQuote();
        html.push('<hr>');
        continue;
      }

      // 标题
      var headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
      if (headingMatch) {
        closeList(); closeQuote();
        var level = headingMatch[1].length;
        html.push('<h' + level + '>' + renderInline(headingMatch[2]) + '</h' + level + '>');
        continue;
      }

      // 引用
      if (trimmed.startsWith('>')) {
        closeList();
        if (!inQuote) {
          html.push('<blockquote>');
          inQuote = true;
        }
        html.push('<p>' + renderInline(trimmed.replace(/^>\s?/, '')) + '</p>');
        continue;
      } else {
        closeQuote();
      }

      // 无序列表
      if (/^[-*+]\s+/.test(trimmed)) {
        if (!inList || listType !== 'ul') {
          closeList();
          html.push('<ul>');
          inList = true;
          listType = 'ul';
        }
        html.push('<li>' + renderInline(trimmed.replace(/^[-*+]\s+/, '')) + '</li>');
        continue;
      }

      // 有序列表
      if (/^\d+\.\s+/.test(trimmed)) {
        if (!inList || listType !== 'ol') {
          closeList();
          html.push('<ol>');
          inList = true;
          listType = 'ol';
        }
        html.push('<li>' + renderInline(trimmed.replace(/^\d+\.\s+/, '')) + '</li>');
        continue;
      }

      // 普通段落
      closeList();
      html.push('<p>' + renderInline(trimmed) + '</p>');
    }

    closeList(); closeQuote();
    if (inCodeBlock) html.push('</code></pre>');
    return html.join('\n');
  }

  // 行内 Markdown：加粗、斜体、行内代码、链接、HTML上标下标
  function renderInline(text) {
    // 先保护 <sup>/<sub> 等安全行内 HTML 标签（escapeHtml 会转义 <>）
    var protectedTags = [];
    var protoText = text.replace(/<(sup|sub|b|i|em|strong|br\s*\/?)>([\s\S]*?)<\/\1>/gi, function (m, tag, inner) {
      var idx = protectedTags.length;
      protectedTags.push('<' + tag + '>' + inner + '</' + tag + '>');
      return '\x00TAG' + idx + '\x00';
    });
    // 自闭合标签 <br/>
    protoText = protoText.replace(/<br\s*\/?>/gi, function (m) {
      var idx = protectedTags.length;
      protectedTags.push('<br>');
      return '\x00TAG' + idx + '\x00';
    });

    var escaped = escapeHtml(protoText);
    // 行内代码
    escaped = escaped.replace(/`([^`]+)`/g, '<code>$1</code>');
    // 加粗
    escaped = escaped.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    // 斜体（不与加粗冲突）
    escaped = escaped.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
    // 图片 ![alt](url)（必须在普通链接规则之前）
    escaped = escaped.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" loading="lazy">');
    // 链接 [text](url)
    escaped = escaped.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

    // 还原被保护的 HTML 标签
    for (var i = 0; i < protectedTags.length; i++) {
      escaped = escaped.replace('\x00TAG' + i + '\x00', protectedTags[i]);
    }
    return escaped;
  }

  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._timer);
    el._timer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  // 数字滚动动画
  function countUp(el, target, duration) {
    if (!el) return;
    duration = duration || 1200;
    var start = performance.now();
    var isFloat = String(target).indexOf('.') > -1;
    function step() {
      var elapsed = performance.now() - start;
      var progress = Math.min(elapsed / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      var val = target * eased;
      el.textContent = isFloat ? val.toFixed(1) : Math.round(val);
      if (progress < 1) setTimeout(step, 16);
    }
    step();
  }

  function formatDate(d) {
    var days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + days[d.getDay()];
  }

  // ===== 主题切换 =====
  function initTheme() {
    // ?theme=dark|light 可临时覆盖（方便对比 / 截图 / 分享）
    var q = (location.search.match(/[?&]theme=(light|dark)/) || [])[1];
    var saved = q || localStorage.getItem('academic-workbench-theme');
    state.theme = saved || 'light';
    state.palette = localStorage.getItem('academic-workbench-palette') || (state.theme === 'dark' ? 'midnight' : 'paper');
    if (state.palette === 'midnight') state.theme = 'dark';
    applyTheme();
  }

  function applyTheme() {
    if (state.theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    document.documentElement.setAttribute('data-palette', state.palette || 'paper');
    var select = $('#themeSelect');
    if (select) select.value = state.palette || 'paper';
    $$('[data-theme-palette]').forEach(function (button) {
      button.classList.toggle('is-active', button.dataset.themePalette === (state.palette || 'paper'));
    });
  }

  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    state.palette = state.theme === 'dark' ? 'midnight' : 'paper';
    localStorage.setItem('academic-workbench-theme', state.theme);
    if (!window.academicPreferences?.set(account?.id,'palette',state.palette)) localStorage.setItem('academic-workbench-palette', state.palette);

    // 从按钮位置扩开的圆形揭示（不支持 View Transition 时直接切）
    var root = document.documentElement;
    var btn = $('#themeToggle');
    if (btn) {
      var r = btn.getBoundingClientRect();
      root.style.setProperty('--reveal-x', Math.round(r.left + r.width / 2) + 'px');
      root.style.setProperty('--reveal-y', Math.round(r.top + r.height / 2) + 'px');
    }
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce && typeof document.startViewTransition === 'function') {
      try {
        root.classList.add('theme-switching');
        var t = document.startViewTransition(applyTheme);
        var done = function () { root.classList.remove('theme-switching'); };
        if (t && t.finished && t.finished.finally) { t.finished.finally(done); }
        else { setTimeout(done, 700); }
        return;
      } catch (err) {
        root.classList.remove('theme-switching');
      }
    }
    applyTheme();
  }

  function selectThemePalette(palette) {
    var palettes = ['paper', 'midnight', 'ocean', 'forest', 'violet', 'rose', 'amber', 'slate'];
    if (palettes.indexOf(palette) === -1) return;
    state.palette = palette;
    state.theme = palette === 'midnight' ? 'dark' : 'light';
    localStorage.setItem('academic-workbench-theme', state.theme);
    if (!window.academicPreferences?.set(account?.id,'palette',palette)) localStorage.setItem('academic-workbench-palette', palette);
    applyTheme();
  }

  // ===== 导航切换 =====
  function switchPanel(panel) {
    if (RETIRED_PANELS.indexOf(panel) >= 0) panel = 'dashboard';
    if (state.panel === panel || !hasUnsavedChanges()) return showPanel(panel);
    var requestedPanel = panel;
    return flushAllAutoSaves(true).then(function () {
      if (hasUnsavedChanges()) {
        toast('当前模块仍有内容未同步，已保留编辑状态；请检查网络后再切换。');
        return false;
      }
      return showPanel(requestedPanel);
    });
  }

  function showPanel(panel) {
    if (RETIRED_PANELS.indexOf(panel) >= 0) panel = 'dashboard';
    var prev = state.panel;
    if (prev === 'journal-tracker' && panel !== prev && trackerArticleDetailId) closeTrackerArticleDetail();
    if (prev === 'journal-tracker' && panel !== prev) { stopTrackerListPolling(); hideTrackerJournalSearchResults(true); }
    if (prev && prev !== panel) scrollMemory[prev] = window.scrollY || 0;
    state.panel = panel;
    $$('.nav-item').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.panel === panel);
    });
    $$('.panel').forEach(function (p) {
      p.classList.toggle('active', p.id === 'panel-' + panel);
    });
    $('#panelTitle').textContent = PANEL_TITLES[panel] || '';
    staggerCards(panel);
    // 面板切换时懒加载数据
    if (panel === 'dashboard' && prev !== panel) { refreshStudyProgressForToday(); renderTodayBoard(); loadPeerReviewReminders(); }
    if (panel === 'literature') loadLiteratureAll();
    if (panel === 'frontier') loadFrontier();
    if (panel === 'hotspots') loadHotspots();
    if (panel === 'weekly') loadWeekly();
    if (panel === 'pdf') checkPdfHealth();
    if (panel === 'translations') loadTranslations();
    if (panel === 'readings') loadReadings();
    if (panel === 'knowledge-base') loadKnowledgeBase();
    if (panel === 'note-studio') loadNoteStudio();
    if (panel === 'prompt-library') loadPromptLibrary();
    if (panel === 'research-projects') loadResearchProjects();
    if (panel === 'peer-reviews') loadPeerReviews();
    if (panel === 'replications') loadReplications();
    if (panel === 'variable-library') loadVariableLibrary();
    if (panel === 'references') loadReferenceLibrary();
    if (panel === 'journal-tracker') {
      if (prev !== panel) resetTrackerPagination();
      loadTrackerReferenceFolders(); loadJournalTracker(false); startTrackerListPolling();
    }
    if (panel === 'focus') focusRenderAll();   // 专注面板：进度/统计/记录实时刷新
    refreshUnreadBadges();   // 进入即视为已读，红点立刻消
    positionNavInk(true);
    syncHash(panel);
    restoreScroll(panel);
  }

  function staggerCards(panel) {
    var container = $('#panel-' + panel);
    if (!container) return;
    var cards = container.querySelectorAll('.card, .section-card, .news-item, .todo-card, .timeline-item, .journal-card, .glossary-item, .query-item, .arxiv-item, .hs-item, .sum-card');
    cards.forEach(function (card, i) {
      card.style.animationDelay = (Math.min(i, 11) * 0.045) + 's';
    });
  }

  // ===== 数据加载 =====
  /* 品牌副标题：显示研究领域名（来自 data/settings.json 的 field_name）*/
  function applyFieldName(name) {
    if (!name) return;
    var sub = $('#brandSub');
    if (sub) sub.textContent = name;
    document.title = '学术工作台 · ' + name;
  }

  function loadOverview() {
    return api('/api/overview').then(function (data) {
      state.overview = data;
      renderOverview();
      renderSections();
      renderTodayBoard(); renderWeekReview();
      applyFieldName(data.field_name);
    });
  }

  function loadNews() {
    return api('/api/news').then(function (data) {
      state.news = data;
      renderNews();
      renderWeather();
      if (state.overview) {
        var newsCount = 0;
        if (data && data.data && data.data.news) {
          Object.values(data.data.news).forEach(function (src) {
            newsCount += (src.items || []).length;
          });
        }
        var el = $('#statNews');
        if (el) countUp(el, newsCount, 1000);
      }
    });
  }

  function loadTodos() {
    return api('/api/todos').then(function (data) {
      state.todos = data || [];
      renderTodos();
      renderDashboardTodos();
      updateTodoBadge();
      renderTodayBoard(); renderWeekReview();
    });
  }

  function loadJournal() {
    return api('/api/journal').then(function (data) {
      state.journal = data || [];
      renderJournal();
      renderDashboardJournal();
      // 周回顾里的「日志条数」读的是 state.journal —— 别处几个数据源都重算了，
      // 唯独这里漏掉，导致那一格永远是加载时的 0。
      renderWeekReview();
    });
  }

  function loadLiteratureAll() {
    var promises = [];
    if (!state.lit.journals) {
      promises.push(api('/api/literature/journals').then(function (d) { state.lit.journals = d; renderJournals(); renderJournalFilters(); }));
    }
    if (!state.lit.glossary) {
      promises.push(api('/api/literature/glossary').then(function (d) { state.lit.glossary = d; renderGlossary(); }));
    }
    if (!state.lit.queries) {
      promises.push(api('/api/literature/queries').then(function (d) { state.lit.queries = d; renderQueries(); }));
    }
    return Promise.all(promises);
  }

  function loadFrontier() {
    return api('/api/frontier').then(function (data) {
      state.frontier = data;
      renderFrontier();
      renderTodayBoard(); renderWeekReview();
    });
  }

  function loadAll() {
    return Promise.all([loadOverview(), loadNews(), loadTodos(), loadJournal(), loadPeerReviewReminders()]);
  }

  // ===== 渲染：概览 =====
  var studyProgressRenderedDay = '';
  function renderStudyProgress(animate) {
    if (!state.overview) return;
    var phd = window.__academicCalculateStudyProgress(state.overview.phd);
    state.overview.phd = phd;
    studyProgressRenderedDay = phd.today;
    /* 学业进度由入学和预计毕业日期计算。 */
    var phdLabel = phd.label || '学业进度';
    var cardLabel = $('#phdCardLabel');
    if (cardLabel) cardLabel.textContent = phd.stage ? (phdLabel + ' · ' + phd.stage) : phdLabel;
    var miniLabel = $('#phdMiniLabel');
    if (miniLabel) miniLabel.textContent = phdLabel;

    if (phd.configured) {
      if (animate) {
        countUp($('#phdPercent'), phd.percent, 1500);
        countUp($('#phdPercentMini'), phd.percent, 1500);
      } else {
        $('#phdPercent').textContent = phd.percent;
        $('#phdPercentMini').textContent = phd.percent;
      }
      $('#phdBarFill').style.width = phd.percent + '%';
      $('#phdBarMini').style.width = phd.percent + '%';
      $('#phdDays').innerHTML = '已读 <strong>' + phd.elapsed_days + '</strong> 天 · 剩余 <strong>' + phd.remain_days + '</strong> 天';
      $('#phdStartDate').textContent = phd.start;
      $('#phdEndDate').textContent = phd.end;
      var miniRange = $('#phdMiniRange');
      if (miniRange) miniRange.textContent = phd.start.slice(0, 7).replace('-', '.') + ' — ' + phd.end.slice(0, 7).replace('-', '.');
    } else {
      /* 未配置学制：明确说出来，不要拿别人的日期算出假进度 */
      $('#phdPercent').textContent = '—';
      $('#phdPercentMini').textContent = '—';
      $('#phdBarFill').style.width = '0%';
      $('#phdBarMini').style.width = '0%';
      $('#phdStartDate').textContent = '待设置';
      $('#phdEndDate').textContent = '待设置';
      $('#phdDays').textContent = '未设置入学与预计毕业日期';
      var miniRange2 = $('#phdMiniRange');
      if (miniRange2) miniRange2.textContent = '未设置学制';
    }
  }
  function refreshStudyProgressForToday() {
    if (!state.overview || document.hidden) return;
    var today = window.__academicCalculateStudyProgress(state.overview.phd).today;
    if (today !== studyProgressRenderedDay) renderStudyProgress(false);
  }
  function renderOverview() {
    renderStudyProgress(true);
    renderGraduation();
    renderAcademicRecords();

    var tree = state.overview.tree;
    var fileCount = 0, dirCount = 0;
    (function count(node) {
      if (node.type === 'file') fileCount++;
      else {
        dirCount++;
        (node.children || []).forEach(count);
      }
    })(tree);
    countUp($('#statFiles'), fileCount, 1000);
    countUp($('#statDirs'), dirCount, 1000);

    var newsCount = 0;
    if (state.news && state.news.data && state.news.data.news) {
      Object.values(state.news.data.news).forEach(function (src) {
        newsCount += (src.items || []).length;
      });
    }
    countUp($('#statNews'), newsCount, 1000);
  }

  function renderDashboardTodos() {
    var container = $('#dashboardTodos');
    var pending = state.todos.filter(function (t) { return !t.done; }).slice(0, 4);
    if (pending.length === 0) {
      container.innerHTML = '<div style="color:var(--text-muted);font-size:13px;padding:8px 0;">暂无待办，享受当下。</div>';
      return;
    }
    container.innerHTML = pending.map(function (t) {
      return '<div class="todo-mini-item' + (t.done ? ' done' : '') + '">' +
        '<div class="todo-mini-check"></div>' +
        '<span class="todo-mini-text">' + escapeHtml(t.text) + '</span></div>';
    }).join('');
  }

  function renderDashboardJournal() {
    var container = $('#dashboardJournal');
    var recent = state.journal.slice(0, 3);
    if (recent.length === 0) {
      container.innerHTML = '<div style="color:var(--text-muted);font-size:13px;padding:8px 0;">还没有研究日志，开始记录吧。</div>';
      return;
    }
    container.innerHTML = recent.map(function (j) {
      return '<div class="journal-mini-item">' +
        '<div class="journal-mini-date">' + escapeHtml(j.date || j.created || '') + '</div>' +
        '<div class="journal-mini-text">' + escapeHtml((j.content || '').slice(0, 80)) + ((j.content || '').length > 80 ? '…' : '') + '</div></div>';
    }).join('');
  }

  function updateTodoBadge() {
    var pending = state.todos.filter(function (t) { return !t.done; }).length;
    $('#navTodoBadge').textContent = pending;
    $('#navTodoBadge').style.display = pending > 0 ? '' : 'none';
  }

  // ===== 渲染：天气 =====
  var WEATHER_CODE_MAP = {
    0: '晴', 1: '晴间多云', 2: '多云', 3: '阴',
    45: '雾', 48: '雾凇',
    51: '小毛毛雨', 53: '毛毛雨', 55: '大毛毛雨',
    56: '冻毛毛雨', 57: '强冻毛毛雨',
    61: '小雨', 63: '中雨', 65: '大雨',
    66: '冻雨', 67: '强冻雨',
    71: '小雪', 73: '中雪', 75: '大雪', 77: '雪粒',
    80: '小阵雨', 81: '阵雨', 82: '大阵雨',
    85: '小阵雪', 86: '大阵雪',
    95: '雷暴', 96: '雷暴伴小冰雹', 99: '雷暴伴大冰雹'
  };

  function renderWeather() {
    var w = state.news && state.news.data ? state.news.data.weather : null;
    var el = $('#weatherText');
    if (!w) { el.textContent = '天气暂不可用'; return; }
    var cur = w.current || {};
    var temp = cur.temp;
    // 和风天气直接返回中文 text，优先使用；回退到代码映射
    var desc = cur.text || WEATHER_CODE_MAP[cur.code] || ('天气代码 ' + cur.code);
    // 今天的最高/最低气温
    var today = (w.daily && w.daily[0]) || {};
    var tmax = today.tmax;
    var tmin = today.tmin;
    var range = '';
    if (tmax !== undefined && tmin !== undefined) {
      range = ' · ' + Math.round(tmin) + '° / ' + Math.round(tmax) + '°';
    }
    // 体感温度（如果有）
    var feels = '';
    if (cur.feels_like !== undefined) {
      feels = ' · 体感' + Math.round(cur.feels_like) + '°';
    }
    // 风向风力（如果有）
    var wind = '';
    if (cur.wind_dir && cur.wind_scale !== undefined) {
      wind = ' · ' + cur.wind_dir + cur.wind_scale + '级';
    }
    el.textContent = (w && w.city ? w.city + ' ' : '') + (temp !== undefined ? Math.round(temp) + '°C · ' : '') + desc + range + feels + wind;
    // 渲染天气模态框数据（打开时直接显示）
    renderWeatherModal(w);
  }

  /* ===== 天气图标系统（V4）=====
     全部为线性 SVG，统一 24 网格 / 1.7 描边 / currentColor，
     因此能自动继承所在位置的字色，亮暗主题一致，不再出现 emoji 的五彩突兀感。 */
  var WX_PATH = {
    // —— 天气状况 ——
    sun:      '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.4v2.2M12 19.4v2.2M2.4 12h2.2M19.4 12h2.2M5.5 5.5l1.6 1.6M16.9 16.9l1.6 1.6M18.5 5.5l-1.6 1.6M7.1 16.9l-1.6 1.6"/>',
    partly:   '<circle cx="8.4" cy="8.2" r="3.1"/><path d="M8.4 2.7v1.5M2.9 8.2h1.5M4.4 4.2l1.1 1.1M12.4 4.2l-1.1 1.1"/><path d="M17.4 19.4H9.4a3.4 3.4 0 0 1-.3-6.8 4.6 4.6 0 0 1 8.5 1.3 2.8 2.8 0 0 1-.2 5.5z"/>',
    cloud:    '<path d="M17.6 18.6H7.6a3.9 3.9 0 0 1-.4-7.8 5.2 5.2 0 0 1 9.8 1.5 3.2 3.2 0 0 1 .6 6.3z"/>',
    rain:     '<path d="M17.4 15.2H7.8a3.7 3.7 0 0 1-.4-7.4 4.9 4.9 0 0 1 9.3 1.4 3 3 0 0 1 .7 6z"/><path d="M9.4 18l-1.2 2.8M13.4 18l-1.2 2.8M17.4 18l-1.2 2.8"/>',
    rainHeavy:'<path d="M17.4 14.6H7.8a3.7 3.7 0 0 1-.4-7.4 4.9 4.9 0 0 1 9.3 1.4 3 3 0 0 1 .7 6z"/><path d="M9 17.6l-1.8 4M13.2 17.6l-1.8 4M17.4 17.6l-1.8 4"/>',
    thunder:  '<path d="M17.4 14.4H7.8a3.7 3.7 0 0 1-.4-7.4 4.9 4.9 0 0 1 9.3 1.4 3 3 0 0 1 .7 6z"/><path d="M12.8 16.4l-2.4 4h2.9l-1.2 3.4"/>',
    snow:     '<path d="M17.4 14.6H7.8a3.7 3.7 0 0 1-.4-7.4 4.9 4.9 0 0 1 9.3 1.4 3 3 0 0 1 .7 6z"/><path d="M9.4 18v2.8M8.2 18.7l2.4 1.4M10.6 18.7l-2.4 1.4M15.6 18v2.8M14.4 18.7l2.4 1.4M16.8 18.7l-2.4 1.4"/>',
    fog:      '<path d="M4.6 9.4h11.2"/><path d="M7.8 12.8h12"/><path d="M3.8 16.2h11.6"/>',
    wind:     '<path d="M3 8h9a2.6 2.6 0 1 0-2.6-2.6"/><path d="M3 12.5h13.6a2.6 2.6 0 1 1-2.6 2.6"/><path d="M3 17h7.2a2.2 2.2 0 1 1-2.2 2.2"/>',
    // —— 详情字段 ——
    thermo:   '<path d="M13.8 13.6V5.4a1.8 1.8 0 0 0-3.6 0v8.2a3.8 3.8 0 1 0 3.6 0z"/><path d="M12 8.4v6.6"/>',
    humidity: '<path d="M12 3.4c3.4 3.7 5.6 6.3 5.6 9.1a5.6 5.6 0 0 1-11.2 0c0-2.8 2.2-5.4 5.6-9.1z"/>',
    gauge:    '<path d="M6.1 17.9A8.4 8.4 0 1 1 17.9 17.9"/><path d="M12 12.4l3.6-3"/><circle cx="12" cy="12.4" r="1.15" fill="currentColor" stroke="none"/>',
    eye:      '<path d="M2.6 12S6 6.2 12 6.2 21.4 12 21.4 12 18 17.8 12 17.8 2.6 12 2.6 12z"/><circle cx="12" cy="12" r="2.8"/>',
    uv:       '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.4v2.2M12 19.4v2.2M2.4 12h2.2M19.4 12h2.2M5.5 5.5l1.6 1.6M16.9 16.9l1.6 1.6M18.5 5.5l-1.6 1.6M7.1 16.9l-1.6 1.6"/>',
    sunrise:  '<path d="M3.4 18.6h17.2"/><path d="M7.8 14.6a4.2 4.2 0 0 1 8.4 0"/><path d="M12 3.6v2.6"/><path d="M6.2 6.6l1.5 1.5M17.8 6.6l-1.5 1.5"/>',
    // —— 生活指数 ——
    activity: '<path d="M3.4 12h3l2.2-5.2 3.2 10.4 2.4-5.2h4.4"/>',
    car:      '<path d="M4.4 15.2h15.2"/><path d="M6.4 15.2l1.4-4.2h8.4l1.4 4.2"/><circle cx="8" cy="17.4" r="1.4"/><circle cx="16" cy="17.4" r="1.4"/>',
    shirt:    '<path d="M9.4 4.4L5.6 6.8l1.6 3 1.2-.6v8.6h7.2V9.2l1.2.6 1.6-3-3.8-2.4"/><path d="M9.4 4.4a2.6 2.6 0 0 0 5.2 0"/>',
    pin:      '<path d="M12 20.6s5.8-5 5.8-9.2a5.8 5.8 0 1 0-11.6 0c0 4.2 5.8 9.2 5.8 9.2z"/><circle cx="12" cy="11.2" r="2.2"/>',
    pollen:   '<path d="M4.4 19.6C4.4 11.6 9.6 6.4 19.6 6.4c0 9.6-5.2 13.2-11.6 13.2z"/><path d="M8.2 15.8c1.6-3.4 3.8-5.6 7-7"/>',
    fish:     '<path d="M3.6 12c3-4.6 7-4.6 10.4-2.2l4 2.2-4 2.2C10.6 16.6 6.6 16.6 3.6 12z"/><circle cx="8.2" cy="11.2" r=".95" fill="currentColor" stroke="none"/>',
    hanger:   '<path d="M12 7.4a2.1 2.1 0 1 1 2.1-2.1"/><path d="M12 7.4L4.4 14.4h15.2z"/>',
    sparkle:  '<path d="M12 3.6l1.7 4.7 4.7 1.7-4.7 1.7L12 16.4l-1.7-4.7L5.6 10l4.7-1.7z"/><path d="M18.4 16l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z"/>',
    route:    '<circle cx="6.6" cy="6.6" r="2.4"/><circle cx="17.4" cy="17.4" r="2.4"/><path d="M6.6 9v5a3.6 3.6 0 0 0 3.6 3.6h5"/>',
    smile:    '<circle cx="12" cy="12" r="8.4"/><path d="M8.6 14.2a4.6 4.6 0 0 0 6.8 0"/><circle cx="9.2" cy="9.6" r=".95" fill="currentColor" stroke="none"/><circle cx="14.8" cy="9.6" r=".95" fill="currentColor" stroke="none"/>',
    dot:      '<circle cx="12" cy="12" r="6.6"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/>',
  };

  // 注意：多字关键词必须排在单字之前，否则「晴间多云」会被「晴」抢先匹配
  var WEATHER_ICON_MAP = {
    '晴间多云': 'partly', '多云': 'partly', '少云': 'partly', '晴': 'sun',
    '雷阵雨': 'thunder', '雷暴': 'thunder', '暴雨': 'rainHeavy',
    '大雨': 'rainHeavy', '中雨': 'rain', '小雨': 'rain', '阵雨': 'rain',
    '大雪': 'snow', '中雪': 'snow', '小雪': 'snow', '阵雪': 'snow', '雨夹雪': 'snow',
    '浮尘': 'wind', '扬沙': 'wind', '霾': 'fog', '雾': 'fog', '阴': 'cloud',
  };

  function wxSvg(key, cls) {
    var path = WX_PATH[key] || WX_PATH.thermo;
    return '<svg class="wx-ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true">' + path + '</svg>';
  }

  function getWeatherIcon(text) {
    if (!text) return wxSvg('thermo');
    for (var key in WEATHER_ICON_MAP) {
      if (text.indexOf(key) >= 0) return wxSvg(WEATHER_ICON_MAP[key]);
    }
    return wxSvg('thermo');
  }

  // 生活指数 → 图标（按名称关键词匹配）
  function indexIconKey(name) {
    var n = name || '';
    if (n.indexOf('运动') >= 0) return 'activity';
    if (n.indexOf('洗车') >= 0) return 'car';
    if (n.indexOf('穿衣') >= 0) return 'shirt';
    if (n.indexOf('紫外线') >= 0) return 'uv';
    if (n.indexOf('旅游') >= 0) return 'pin';
    if (n.indexOf('过敏') >= 0) return 'pollen';
    if (n.indexOf('感冒') >= 0) return 'thermo';
    if (n.indexOf('钓鱼') >= 0) return 'fish';
    if (n.indexOf('晾晒') >= 0) return 'hanger';
    if (n.indexOf('化妆') >= 0) return 'sparkle';
    if (n.indexOf('交通') >= 0) return 'route';
    if (n.indexOf('舒适') >= 0) return 'smile';
    if (n.indexOf('空气') >= 0 || n.indexOf('污染') >= 0 || n.indexOf('扩散') >= 0) return 'wind';
    return 'dot';
  }

  // 把页面里所有 [data-wx-ico] 占位符渲染成对应图标（单一数据源，避免 HTML/JS 各写一份）
  function paintWxIcons(root) {
    var list = (root || document).querySelectorAll('[data-wx-ico]');
    for (var i = 0; i < list.length; i++) {
      list[i].innerHTML = wxSvg(list[i].getAttribute('data-wx-ico'));
    }
  }

  // 空气质量颜色
  function getAqiColor(aqi) {
    if (aqi <= 50) return { bg: 'rgba(82,196,26,0.12)', text: '#52C41A' };
    if (aqi <= 100) return { bg: 'rgba(250,173,20,0.12)', text: '#D48806' };
    if (aqi <= 150) return { bg: 'rgba(250,140,22,0.12)', text: '#D46B08' };
    if (aqi <= 200) return { bg: 'rgba(234,102,104,0.12)', text: '#CF1322' };
    if (aqi <= 300) return { bg: 'rgba(114,46,209,0.12)', text: '#722ED1' };
    return { bg: 'rgba(122,59,27,0.12)', text: '#7A3B1B' };
  }

  // 预警级别颜色
  function getAlertColor(severity) {
    if (!severity) return '#999';
    var s = severity.toLowerCase();
    if (s.indexOf('红') >= 0 || s === 'severe' || s === 'extreme') return '#CF1322';
    if (s.indexOf('橙') >= 0 || s === 'moderate') return '#D46B08';
    if (s.indexOf('黄') >= 0 || s === 'minor') return '#D48806';
    if (s.indexOf('蓝') >= 0) return '#1677FF';
    return '#999';
  }

  // 天气模态框：打开/关闭
  function openWeatherModal() {
    var modal = $('#weatherModal');
    if (modal) modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
  function closeWeatherModal() {
    var modal = $('#weatherModal');
    if (modal) modal.classList.remove('active');
    document.body.style.overflow = '';
  }

  function renderWeatherModal(w) {
    if (!w || !w.current) return;
    var cur = w.current;
    var today = (w.daily && w.daily[0]) || {};

    // 模态框标题图标 + 当前天气大图标（SVG，需用 innerHTML）
    if ($('#wModalIcon')) $('#wModalIcon').innerHTML = getWeatherIcon(cur.text);
    if ($('#wModalNowIcon')) $('#wModalNowIcon').innerHTML = getWeatherIcon(cur.text);
    // 当前温度
    if ($('#wModalTemp')) $('#wModalTemp').textContent = cur.temp !== undefined ? Math.round(cur.temp) : '--';
    // 天气描述
    if ($('#wModalDesc')) $('#wModalDesc').textContent = cur.text || '--';
    // 体感
    if ($('#wModalFeels')) {
      var range = '';
      if (today.tmin !== undefined && today.tmax !== undefined) {
        range = Math.round(today.tmin) + '° / ' + Math.round(today.tmax) + '°';
      }
      $('#wModalFeels').textContent = '体感 ' + (cur.feels_like !== undefined ? Math.round(cur.feels_like) + '°' : '--') +
        (range ? ' · ' + range : '');
    }
    // 详细信息
    if ($('#wModalHumidity')) $('#wModalHumidity').textContent = cur.humidity !== undefined ? cur.humidity + '%' : '--';
    if ($('#wModalWind')) $('#wModalWind').textContent = (cur.wind_dir || '') + (cur.wind_scale !== undefined ? cur.wind_scale + '级' : '');
    if ($('#wModalPressure')) $('#wModalPressure').textContent = cur.pressure !== undefined ? Math.round(cur.pressure) + ' hPa' : '--';
    if ($('#wModalVisibility')) $('#wModalVisibility').textContent = cur.visibility !== undefined ? (cur.visibility >= 1000 ? (cur.visibility / 1000).toFixed(1) + ' km' : cur.visibility + ' m') : '--';
    if ($('#wModalUV')) $('#wModalUV').textContent = cur.uv_index !== undefined ? cur.uv_index : '--';
    if ($('#wModalSun')) $('#wModalSun').textContent = (today.sunrise || '--') + ' / ' + (today.sunset || '--');

    // 3天预报
    var forecastEl = $('#wModalForecast');
    if (forecastEl && w.daily) {
      var html = '';
      var todayStr = new Date().toISOString().slice(0, 10);
      w.daily.forEach(function (day, i) {
        var isToday = day.date === todayStr;
        var dateLabel = isToday ? '今天' : (i === 1 ? '明天' : (i === 2 ? '后天' : day.date.slice(5)));
        html += '<div class="weather-forecast-day">' +
          '<div class="weather-forecast-date' + (isToday ? ' today' : '') + '">' + dateLabel + '</div>' +
          '<div class="weather-forecast-icon">' + getWeatherIcon(day.text) + '</div>' +
          '<div class="weather-forecast-temp">' + Math.round(day.tmax) + '° <span class="low">/ ' + Math.round(day.tmin) + '°</span></div>' +
          '<div class="weather-forecast-desc">' + (day.text || '') + '</div>' +
          (day.precip_prob > 0 ? '<div class="weather-forecast-precip">' + wxSvg('humidity', 'wx-ico-xs') + '<span>' + Math.round(day.precip_prob * 100) + '%</span></div>' : '') +
          '</div>';
      });
      forecastEl.innerHTML = html;
    }

    // 空气质量
    var aqi = w.air_quality;
    if (aqi && aqi.aqi !== undefined) {
      var aqiBlock = $('#wModalAqiBlock');
      var colors = getAqiColor(aqi.aqi);
      // 环形表盘：AQI 0–300 映射为 0–100% 弧长（r=18 → 周长 113.1）
      if (aqiBlock) aqiBlock.style.setProperty('--aqi-color', colors.text);
      var aqiArc = $('#wModalAqiArc');
      if (aqiArc) {
        var circ = 2 * Math.PI * 18;
        var pct = Math.max(0.03, Math.min(1, aqi.aqi / 300));
        aqiArc.style.strokeDasharray = circ.toFixed(2);
        aqiArc.style.strokeDashoffset = (circ * (1 - pct)).toFixed(2);
      }
      if ($('#wModalAqiValue')) {
        $('#wModalAqiValue').textContent = aqi.aqi;
        $('#wModalAqiValue').style.color = colors.text;
      }
      if ($('#wModalAqiCategory')) {
        $('#wModalAqiCategory').textContent = aqi.category || '--';
        $('#wModalAqiCategory').style.color = colors.text;
      }
    }

    // 天气指数
    var indicesEl = $('#wModalIndices');
    if (indicesEl && w.indices) {
      var html2 = '';
      w.indices.forEach(function (idx) {
        html2 += '<div class="weather-index-tag" title="' + escapeHtml(idx.text || '') + '">' +
          '<span class="weather-index-ico">' + wxSvg(indexIconKey(idx.name)) + '</span>' +
          '<span class="weather-index-name">' + escapeHtml(idx.name || '') + '</span>' +
          '<span class="weather-index-category">' + escapeHtml(idx.category || '') + '</span>' +
          '</div>';
      });
      indicesEl.innerHTML = html2;
    }

    // 天气预警
    var alertsEl = $('#wModalAlerts');
    if (alertsEl && w.alerts && w.alerts.length > 0) {
      alertsEl.style.display = 'block';
      var html3 = '';
      w.alerts.forEach(function (a) {
        var color = getAlertColor(a.severity);
        html3 += '<div class="weather-alert-item">' +
          '<span class="weather-alert-badge" style="background:' + color + '">' + escapeHtml(a.severity || '预警') + '</span>' +
          '<span class="weather-alert-event">' + escapeHtml(a.event || '') + '</span>' +
          '<span class="weather-alert-sender">' + escapeHtml(a.sender || '') + '</span>' +
          '</div>';
      });
      alertsEl.innerHTML = html3;
    } else if (alertsEl) {
      alertsEl.style.display = 'none';
    }
  }

  // ===== 渲染：待办 =====
  function renderTodos() {
    var container = $('#todoBoard');
    if (state.todos.length === 0) {
      container.innerHTML = '<div class="todo-empty"><div class="todo-empty-icon">' + HS_ICONS.check + '</div><div class="todo-empty-text">还没有待办，加一条开始吧</div></div>';
      return;
    }
    var priorityMap = { '高': 'high', '普通': 'medium', '低': 'low' };
    var active = state.todos.filter(function (t) { return !t.done; });
    var done = state.todos.filter(function (t) { return t.done; });
    // 未完成按优先级排序：高>普通>低，同级按id倒序
    var priorityOrder = { '高': 0, '普通': 1, '低': 2 };
    active.sort(function (a, b) {
      var pa = priorityOrder[a.priority] !== undefined ? priorityOrder[a.priority] : 1;
      var pb = priorityOrder[b.priority] !== undefined ? priorityOrder[b.priority] : 1;
      if (pa !== pb) return pa - pb;
      return (b.id || 0) - (a.id || 0);
    });
    done.sort(function (a, b) { return (b.id || 0) - (a.id || 0); });

    function renderCard(t, i) {
      var p = priorityMap[t.priority] || 'medium';
      return '<div class="todo-card' + (t.done ? ' done' : '') + '" data-id="' + t.id + '" style="animation-delay:' + (i * 0.05) + 's">' +
        '<div class="todo-priority-bar ' + p + '"></div>' +
        '<div class="todo-card-body">' +
        '<button class="todo-card-check" data-action="toggle" data-id="' + t.id + '" aria-label="切换完成"></button>' +
        '<div class="todo-card-content">' +
        '<div class="todo-card-text">' + escapeHtml(t.text) + '</div>' +
        '<div class="todo-card-meta">' +
        '<span class="todo-priority-tag ' + p + '">' + escapeHtml(t.priority || '普通') + '</span>' +
        '<span>' + escapeHtml(t.created || '') + '</span>' +
        (t.source && t.source.type === 'submission-revision' ? '<span>返修意见' + (t.deadline ? ' · 截止 ' + escapeHtml(t.deadline) : '') + '</span>' : '') +
        '</div></div>' +
        '<div class="todo-card-actions">' +
        (t.source && t.source.type === 'submission-revision' ? '<button type="button" class="btn" data-action="open-revision" data-id="' + t.id + '">返回返修意见</button>' : '') +
        (!t.done ? '<button class="todo-card-pomo" data-action="pomo" data-id="' + t.id + '" title="开始 ' + focusPreset + ' 分钟专注"><svg class="ico-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="9" y1="2" x2="15" y2="2"/></svg>' + ((pomoCounts[t.id] || 0) > 0 ? ' ×' + pomoCounts[t.id] : '') + '</button>' : '') +
        '<button class="todo-card-delete" data-action="delete" data-id="' + t.id + '" aria-label="删除">×</button>' +
        '</div></div></div>';
    }

    var html = '';
    if (active.length > 0) {
      html += '<div class="todo-group" data-group="active">' +
        '<div class="todo-group-header" data-toggle="active">' +
        '<span class="todo-group-title">进行中</span>' +
        '<span class="todo-group-count">' + active.length + '</span>' +
        '<span class="todo-group-toggle">▼</span></div>' +
        '<div class="todo-group-body">' + active.map(renderCard).join('') + '</div></div>';
    }
    if (done.length > 0) {
      var collapsed = state.todoDoneCollapsed !== false; // 默认折叠
      html += '<div class="todo-group' + (collapsed ? ' collapsed' : '') + '" data-group="done">' +
        '<div class="todo-group-header" data-toggle="done">' +
        '<span class="todo-group-title">已完成</span>' +
        '<span class="todo-group-count">' + done.length + '</span>' +
        '<span class="todo-group-toggle">▼</span></div>' +
        '<div class="todo-group-body">' + done.map(renderCard).join('') + '</div></div>';
    }
    container.innerHTML = html;
  }

  // ===== 渲染：资讯 =====
  function renderNews() {
    var tabsContainer = $('#newsTabs');
    var listContainer = $('#newsList');
    var newsData = (state.news && state.news.data && state.news.data.news) || {};
    // 科技爱好者周刊有独立板块，不在资讯面板里重复出现
    var sources = Object.entries(newsData).filter(function (s) { return s[0] !== 'ruanyf_weekly'; });

    if (sources.length === 0) {
      listContainer.innerHTML = '<div style="color:var(--text-muted);text-align:center;padding:48px 0;">暂无资讯，点击右上角「更新资讯」拉取。</div>';
      tabsContainer.innerHTML = '';
      return;
    }

    var tabs = [{ key: 'all', name: '全部' }].concat(sources.map(function (s) { return { key: s[0], name: s[1].name }; }));
    tabsContainer.innerHTML = tabs.map(function (t) {
      return '<button class="news-tab' + (state.activeNewsTab === t.key ? ' active' : '') + '" data-tab="' + t.key + '">' + escapeHtml(t.name) + '</button>';
    }).join('');

    var items = [];
    if (state.activeNewsTab === 'all') {
      sources.forEach(function (s) {
        (s[1].items || []).forEach(function (item) {
          items.push(Object.assign({ _source: s[1].name }, item));
        });
      });
    } else {
      var src = newsData[state.activeNewsTab];
      if (src) {
        (src.items || []).forEach(function (item) {
          items.push(Object.assign({ _source: src.name }, item));
        });
      }
    }

    // 「只看相关」：按后端算好的领域相关度过滤（阈值 30）
    if (state.relevanceOnly) {
      items = items.filter(function (it) { return (it.relevance || 0) >= 30; });
    }

    // 源不可达提示：失败源不再静默消失
    var failed;
    if (state.activeNewsTab === 'all') {
      failed = sources.filter(function (s) { return s[1].ok === false; });
    } else {
      var cur = newsData[state.activeNewsTab];
      failed = (cur && cur.ok === false) ? [[state.activeNewsTab, cur]] : [];
    }

    if (items.length === 0) {
      if (failed.length) {
        var err = (failed[0][1].error || '').replace(/<[^>]+>/g, '');
        listContainer.innerHTML = '<div style="color:var(--text-muted);text-align:center;padding:32px 0;">' +
          '<div>「' + escapeHtml(failed[0][1].name) + '」暂时不可达，已自动重试未成功。</div>' +
          (err ? '<div style="font-size:11px;margin-top:8px;opacity:.7;">' + escapeHtml(err) + '</div>' : '') +
          '<div style="font-size:11px;margin-top:8px;opacity:.7;">点右上角「更新资讯」可再试。</div></div>';
      } else {
        listContainer.innerHTML = '<div style="color:var(--text-muted);text-align:center;padding:32px 0;">这个源今天没抓到东西，换个源看看</div>';
      }
      return;
    }

    var noticeHtml = '';
    if (failed.length && state.activeNewsTab === 'all') {
      noticeHtml = '<div style="color:var(--text-muted);font-size:11.5px;text-align:center;padding:10px 12px;margin-bottom:4px;">' +
        escapeHtml(failed.map(function (s) { return s[1].name; }).join('、')) +
        ' 暂时不可达（已自动重试），其余来源正常。</div>';
    }
    listContainer.innerHTML = noticeHtml + items.map(function (item, i) {
      var title = item.title || '无标题';
      var link = item.link || '#';
      var date = item.date || item.pubDate || item.updated || '';
      var summary = item.summary || item.description || item.content || '';
      if (summary.length > 200) summary = summary.slice(0, 200) + '…';
      return '<a class="news-item" href="' + escapeHtml(link) + '" target="_blank" rel="noopener" style="animation-delay:' + (i * 0.04) + 's">' +
        '<div class="news-title">' + escapeHtml(title) + '</div>' +
        (item.title_zh ? '<div class="news-title-zh">' + escapeHtml(item.title_zh) + '</div>' : '') +
        '<div class="news-meta"><span>' + escapeHtml(item._source || '') + '</span>' + (date ? '<span>' + escapeHtml(date) + '</span>' : '') +
          (item.pdf ? '<button class="news-transcribe-btn" data-pdf="' + escapeHtml(item.pdf) + '" data-title="' + escapeHtml(item.title_zh || title) + '" title="下载开放获取 PDF 并直接送转写">送转写</button>' : '') +
          '<button class="news-quick-add-btn" data-title="' + escapeHtml(item.title_zh || title) + '" data-title-en="' + escapeHtml(item.title_zh ? title : '') + '" data-url="' + escapeHtml(link) + '" data-summary="' + escapeHtml(summary) + '" data-source="' + escapeHtml(item._source || '') + '" title="只收录标题与摘要到卡片库，不转写全文">收录</button>' +
        '</div>' +
        '<div class="news-flags">' +
          (isAlreadyInLibrary(title) ? '<span class="news-owned">已入库</span>' : '') +
          (item.matched && item.matched.length ? '<span class="news-matched">相关：' + item.matched.map(function (m) { return escapeHtml(m); }).join(' · ') + '</span>' : '') +
        '</div>' +
        (summary ? '<div class="news-summary">' + escapeHtml(summary) + '</div>' : '') +
        '</a>';
    }).join('');
  }

  // ===== 已入库标记：资讯条目 ↔ 卡片库标题匹配 =====
  function titleWords(t) {
    return String(t || '').toLowerCase()
      .replace(/[^a-z0-9一-龥]+/g, ' ')
      .split(/\s+/)
      .filter(function (w) { return w.length > 3; });
  }

  function isAlreadyInLibrary(title) {
    var words = titleWords(title);
    if (!words.length) return false;
    for (var i = 0; i < (summaryAll || []).length; i++) {
      var lib = titleWords(summaryAll[i].title).concat(titleWords(summaryAll[i].title_en));
      var common = 0;
      for (var j = 0; j < words.length; j++) {
        if (lib.indexOf(words[j]) >= 0) common++;
      }
      if (common >= 3) return true;   // 3 个以上实词重合即视为同一篇
    }
    return false;
  }

  // ===== 今日工作台（概览顶部动线入口） =====
  function todayStr() {
    var d = new Date();
    return (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }

  function todayWeek() {
    return ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][new Date().getDay()];
  }

  function renderTodayBoard() {
    var board = $('#todayBoard');
    if (!board) return;

    var pending = (state.todos || []).filter(function (t) { return !t.done; });
    var reviewReminders = account ? peerReviewDeadlineReminders() : [];
    var revisionReminders = account ? submissionDeadlineReminders() : [];
    var todoHtml = '<div class="today-head"><div><div class="today-title">今日 · ' + todayStr() + ' ' + todayWeek() + '</div><div class="today-sub">待办 ' + pending.length + ' 项 · 审稿提醒 ' + reviewReminders.length + ' 项 · 返修提醒 ' + revisionReminders.length + ' 项</div></div><button class="btn-goto" data-goto="todos">查看全部待办</button></div>' +
      '<div class="today-grid today-grid-reminders"><div class="today-col"><div class="today-col-head">今日待办<span class="today-count">' + pending.length + '</span></div>';
    if (!pending.length) {
      todoHtml += '<div class="today-empty">没有未完成的待办</div>';
    } else {
      todoHtml += pending.slice(0, 4).map(function (t) {
        return '<div class="today-todo" data-goto="todos"><span class="today-todo-dot"></span><span class="today-todo-text">' + escapeHtml(t.text) + '</span></div>';
      }).join('');
      if (pending.length > 4) todoHtml += '<div class="today-more" data-goto="todos">还有 ' + (pending.length - 4) + ' 项…</div>';
    }
    board.innerHTML = todoHtml + '</div>' + peerReviewReminderHtml(reviewReminders) + submissionReminderHtml(revisionReminders) + '</div>';
    return;

    var fr = (state.frontier && state.frontier.items) || [];
    var hs = (state.hotspots && state.hotspots.items) || [];
    var wk = (state.weekly && state.weekly.items) || [];
    var papers = (summaryAll || []).slice(0, 3);
    var today = new Date().toISOString().slice(0, 10);

    var freshCount = 0;
    if (fr.length && fr[0].date === today) freshCount++;
    if (hs.length && hs[0].date === today) freshCount++;

    var html = '';
    html += '<div class="today-head">' +
      '<div class="today-title">今日 · ' + todayStr() + ' ' + todayWeek() + '</div>' +
      '<div class="today-sub">' +
      (pending.length ? '待办 ' + pending.length + ' 项' : '待办已清空') +
      ' · ' + (freshCount ? '今日新出 ' + freshCount + ' 份情报' : '情报今日暂无更新') +
      ' · 卡片库 ' + (summaryAll || []).length + ' 篇' +
      '</div>' +
      '</div>';

    html += '<div class="today-grid">';

    // 1. 今日待办
    html += '<div class="today-col">' +
      '<div class="today-col-head">今日待办<span class="today-count">' + pending.length + '</span></div>';
    if (!pending.length) {
      html += '<div class="today-empty">没有未完成的待办</div>';
    } else {
      html += pending.slice(0, 4).map(function (t, i) {
        return '<div class="today-todo" data-goto="todos">' +
          '<span class="today-todo-dot"></span>' +
          '<span class="today-todo-text">' + escapeHtml(t.text) + '</span>' +
          '</div>';
      }).join('');
      if (pending.length > 4) {
        html += '<div class="today-more" data-goto="todos">还有 ' + (pending.length - 4) + ' 项…</div>';
      }
    }
    html += '</div>';

    // 2. 今日情报
    html += '<div class="today-col">' +
      '<div class="today-col-head">今日情报</div>';
    var feeds = [];
    if (fr.length) feeds.push({ panel: 'frontier', name: '前沿瞭望', latest: fr[0].date, isNew: fr[0].date === today });
    if (hs.length) feeds.push({ panel: 'hotspots', name: '热点日报', latest: hs[0].date + ' ' + (hs[0].session || ''), isNew: hs[0].date === today });
    if (wk.length) feeds.push({ panel: 'weekly', name: '科技周报', latest: '第 ' + wk[0].issue + ' 期', isNew: false });
    if (!feeds.length) {
      html += '<div class="today-empty">最近还没有情报归档</div>';
    } else {
      html += feeds.map(function (f) {
        return '<div class="today-feed" data-goto="' + f.panel + '">' +
          (f.isNew ? '<span class="today-new">新</span>' : '') +
          '<span class="today-feed-name">' + escapeHtml(f.name) + '</span>' +
          '<span class="today-feed-latest">' + escapeHtml(f.latest) + '</span>' +
          '</div>';
      }).join('');
    }
    html += '</div>';

    // 3. 最近论文
    html += '<div class="today-col">' +
      '<div class="today-col-head">最近论文<span class="today-count">' + (summaryAll || []).length + '</span></div>';
    if (!papers.length) {
      html += '<div class="today-empty">卡片库还是空的</div>';
    } else {
      html += papers.map(function (s) {
        var t = s.title || s.title_en || '未命名论文';
        return '<div class="today-paper" data-goto="summaries">' +
          '<span class="today-paper-title">' + escapeHtml(t) + '</span>' +
          '<span class="today-paper-date">' + escapeHtml((s.created_at || '').slice(0, 10)) + '</span>' +
          '</div>';
      }).join('');
    }
    html += '</div>';

    html += '</div>';
    board.innerHTML = html;
  }

  // ===== 资讯：开放获取条目一键送转写（bioRxiv / medRxiv 等） =====
  function sendToTranscribe(url, title) {
    toast('正在下载 PDF 并入队转写…');
    api('/api/pdf/from-url', {
      method: 'POST',
      body: JSON.stringify({ url: url, title: title, source: '资讯' })
    }).then(function (d) {
      if (!d.ok) { toast('送转写失败：' + (d.error || '未知错误')); return; }
      toast('已入队，正在转写（' + (Math.round(d.size / 1048576 * 10) / 10) + ' MB）');
      state.pdf.title = title || '';
      state.pdf.jobId = d.jobId;
      switchPanel('pdf');
      if (typeof pollPdfStatus === 'function') pollPdfStatus();
    }).catch(function () {
      toast('送转写失败：请求异常');
    });
  }

  // ===== 资讯：一键轻收录（只存元数据入卡片库，不转写全文） =====
  function quickAddFromNews(ds) {
    api('/api/pdf/summary/quick-add', {
      method: 'POST',
      body: JSON.stringify({
        title: ds.title || '',
        title_en: ds.titleEn || '',
        url: ds.url || '',
        abstract: ds.summary || '',
        source: ds.source || '资讯'
      })
    }).then(function (d) {
      if (!d.ok) { toast('收录失败：' + (d.error || '未知错误')); return; }
      toast('已收进卡片库，只存了标题和摘要');
      if (typeof loadSummaryCards === 'function') loadSummaryCards();
    }).catch(function () { toast('收录失败：请求异常'); });
  }

  // ===== 渲染：科技爱好者周刊（hs-item 归档风格，与其余日报面板统一） =====
  function loadWeekly(force) {
    var container = $('#weeklyList');
    if (!container) return;
    return api('/api/weekly' + (force ? '?refresh=1' : '')).then(function (data) {
      state.weekly = data;
      renderWeekly();
      renderTodayBoard(); renderWeekReview();
    }).catch(function () {
      container.innerHTML =
        '<div class="hs-empty">' +
        '<div class="hs-empty-icon">' + HS_ICONS.weekly + '</div>' +
        '<div class="hs-empty-text">周刊加载失败</div>' +
        '<div class="hs-empty-hint">点上方「刷新」重试；数据来自 GitHub 开源仓库，需要网络可达</div>' +
        '</div>';
    });
  }

  // ===== 侧栏「未读」徽标：期刊类面板显示未读篇数（红），点开即已读 =====
  // 阅读记录只存「读到哪个最新标识」，不逐条记状态：够用且零维护
  function readMark(key) {
    try { return localStorage.getItem('wb_read_' + key) || ''; } catch (e) { return ''; }
  }

  function setReadMark(key, latest) {
    try { if (latest) localStorage.setItem('wb_read_' + key, latest); } catch (e) {}
  }

  // items 需按「新 → 旧」排列；keyOf 返回可字典序比较的标识（文件名 / 补零期号）
  function applyUnreadBadge(badge, storeKey, panelName, items, keyOf) {
    if (!badge) return;
    var list = items || [];
    if (!list.length) {
      badge.hidden = true;
      badge.style.display = 'none';
      badge.classList.remove('is-unread');
      return;
    }
    var latest = String(keyOf(list[0]) || '');
    var viewing = (state.panel === panelName);   // 正看着这个面板 → 视为已读
    if (viewing && latest) setReadMark(storeKey, latest);
    var mark = viewing ? latest : readMark(storeKey);
    var unread = 0;
    if (mark) {
      list.forEach(function (it) { if (String(keyOf(it) || '') > mark) unread++; });
    } else {
      unread = list.length;   // 从未打开过 → 全部算未读
    }
    badge.hidden = false;
    badge.style.display = '';
    if (unread > 0) {
      badge.textContent = unread > 99 ? '99+' : String(unread);
      badge.classList.add('is-unread');
      badge.title = unread + ' 篇未读，点开即标记已读';
    } else {
      badge.textContent = String(list.length);
      badge.classList.remove('is-unread');
      badge.title = '共 ' + list.length + ' 篇，已读完';
    }
  }

  // 用内存里已加载的数据重算三个期刊徽标（切面板时立即消红点）。
  // 只在对应数据已加载时更新——否则会把「还没加载」误当成「没有内容」而藏掉徽标。
  function refreshUnreadBadges() {
    if (state.frontier) {
      applyUnreadBadge($('#navFrontierBadge'), 'frontier', 'frontier',
        state.frontier.items || [], function (it) { return it.file || ''; });
    }
    if (state.hotspots) {
      applyUnreadBadge($('#navHotspotBadge'), 'hotspots', 'hotspots',
        state.hotspots.items || [], function (it) { return it.file || ''; });
    }
    if (state.weekly) {
      applyUnreadBadge($('#navWeeklyBadge'), 'weekly', 'weekly',
        state.weekly.items || [], function (it) { return String(it.issue || '').padStart(4, '0'); });
    }
  }

  // 周刊发布日期文案：源文件里没有日期，后端从该期文件的提交记录取。
  // 用户曾因看不到日期而误以为列表是「当期」，故明确标注发布日 + 相对时间。
  function weeklyDateLabel(dateStr) {
    var s = String(dateStr || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '每周五更新';
    var d = new Date(s + 'T00:00:00');
    if (isNaN(d.getTime())) return '每周五更新';
    var days = Math.floor((Date.now() - d.getTime()) / 86400000);
    var rel;
    if (days <= 0) rel = '今天';
    else if (days === 1) rel = '昨天';
    else if (days < 7) rel = days + ' 天前';
    else rel = Math.floor(days / 7) + ' 周前';
    return s + ' 发布 · ' + rel;
  }

  function renderWeekly() {
    var container = $('#weeklyList');
    if (!container) return;
    var d = state.weekly || {};
    var items = d.items || [];
    refreshUnreadBadges();   // 徽标归侧栏统一管：未读红点 / 已读总数
    if (!items.length) {
      container.innerHTML =
        '<div class="hs-empty">' +
        '<div class="hs-empty-icon">' + HS_ICONS.weekly + '</div>' +
        '<div class="hs-empty-text">还没抓到周刊</div>' +
        '<div class="hs-empty-hint">' + (d.ok === false ? '仓库暂时不可达，点上方「刷新」重试。' : '点上方「刷新」拉取最新一期。') + '</div>' +
        '</div>';
      return;
    }
    container.innerHTML = items.map(function (item, i) {
      var topic = item.topic || '';
      var title = topic || ('科技爱好者周刊 · 第 ' + (item.issue || '') + ' 期');
      return '<a class="hs-item" href="' + escapeHtml(item.link || '#') + '" target="_blank" rel="noopener" style="animation-delay:' + (i * 0.04) + 's">' +
        '<span class="hs-session hs-session-wk">第 ' + escapeHtml(String(item.issue || '?')) + ' 期</span>' +
        '<div class="hs-item-main">' +
          '<div class="hs-item-title">' + escapeHtml(title) + '</div>' +
          '<div class="hs-item-meta">阮一峰 · ' + escapeHtml(weeklyDateLabel(item.date)) + '</div>' +
        '</div>' +
        '<div class="hs-item-arrow">阅读原文 ↗</div>' +
        '</a>';
    }).join('');
  }

  // ===== 渲染：文件夹 =====
  function renderSections() {
    var container = $('#sectionsGrid');
    var sections = (state.overview && state.overview.sections) || [];
    container.innerHTML = sections.map(function (s, i) {
      var icon = SECTION_ICONS[s.folder] || SECTION_ICONS['08_临时中转'];
      return '<div class="section-card" data-path="' + escapeHtml(s.folder) + '" style="animation-delay:' + (i * 0.06) + 's">' +
        '<div class="section-icon">' + icon + '</div>' +
        '<div class="section-name">' + escapeHtml(s.label) + '</div>' +
        '<div class="section-path">' + escapeHtml(s.folder) + '/</div>' +
        '<div class="section-stats"><span>' + s.count + '</span> 个文件</div>' +
        '</div>';
    }).join('');
  }

  // ===== 渲染：研究日志（时间线） =====
  function renderJournalTypeFilters() {
    var container = $('#journalTypeFilters');
    var types = ['全部', '日常', '想法', '问题', '进展'];
    var counts = { '全部': state.journal.length };
    state.journal.forEach(function (j) {
      var t = j.type || '日常';
      counts[t] = (counts[t] || 0) + 1;
    });
    container.innerHTML = types.map(function (t) {
      return '<button class="journal-filter' + (state.journalTypeFilter === t ? ' active' : '') + '" data-type="' + t + '">' + t + (counts[t] ? ' (' + counts[t] + ')' : '') + '</button>';
    }).join('');
  }

  function renderJournal() {
    renderJournalTypeFilters();
    var container = $('#journalTimeline');
    if (state.journal.length === 0) {
      container.innerHTML = '<div class="todo-empty"><div class="todo-empty-icon">' + HS_ICONS.journal + '</div><div class="todo-empty-text">还没有日志记录，写下第一条吧</div></div>';
      return;
    }
    var items = state.journal;
    if (state.journalTypeFilter && state.journalTypeFilter !== '全部') {
      items = items.filter(function (j) { return (j.type || '日常') === state.journalTypeFilter; });
    }
    if (items.length === 0) {
      container.innerHTML = '<div class="todo-empty"><div class="todo-empty-text">该类型暂无日志</div></div>';
      return;
    }
    container.innerHTML = items.map(function (j, i) {
      var type = j.type || '日常';
      return '<div class="timeline-item" style="animation-delay:' + (i * 0.08) + 's">' +
        '<div class="timeline-dot"></div>' +
        '<div class="journal-card">' +
        '<div class="journal-card-head">' +
        '<span class="journal-card-date">' + escapeHtml(j.date || j.created || '') + '</span>' +
        '<span class="journal-type-tag ' + type + '">' + escapeHtml(type) + '</span>' +
        '<button class="journal-delete-btn" data-action="delete-journal" data-id="' + j.id + '" aria-label="删除日志">×</button>' +
        '</div>' +
        '<div class="journal-card-text">' + renderJournalText(j.content) + '</div>' +
        '</div></div>';
    }).join('');
  }

  // ============================================================
  // 文献工具：期刊地图
  // ============================================================
  function renderJournalFilters() {
    var container = $('#journalFilters');
    if (!state.lit.journals) return;
    var layers = [];
    var seen = {};
    state.lit.journals.items.forEach(function (j) {
      var label = j.layer_label || ('第' + j.layer + '层');
      if (!seen[label]) { seen[label] = true; layers.push({ key: j.layer, label: label }); }
    });
    var html = '<button class="journal-filter' + (state.journalFilter === 'all' ? ' active' : '') + '" data-filter="all">全部 (' + state.lit.journals.items.length + ')</button>';
    layers.forEach(function (l) {
      var count = state.lit.journals.items.filter(function (j) { return j.layer === l.key; }).length;
      html += '<button class="journal-filter' + (state.journalFilter === l.key ? ' active' : '') + '" data-filter="' + l.key + '">' + escapeHtml(l.label) + ' (' + count + ')</button>';
    });
    container.innerHTML = html;
  }

  function renderJournals() {
    var container = $('#journalGrid');
    if (!state.lit.journals) return;
    var items = state.lit.journals.items;
    if (state.journalFilter !== 'all') {
      items = items.filter(function (j) { return j.layer === state.journalFilter; });
    }
    if (items.length === 0) {
      container.innerHTML = '<div style="color:var(--text-muted);grid-column:1/-1;text-align:center;padding:32px;">这个分类下还没有期刊</div>';
      return;
    }
    container.innerHTML = items.map(function (j, i) {
      var metrics = j.metrics || {};
      var sjr = metrics.sjr ? metrics.sjr : '—';
      var h = metrics.h_index ? metrics.h_index : '—';
      return '<div class="journal-card" style="animation-delay:' + (i * 0.04) + 's">' +
        '<div class="journal-card-head">' +
        '<div class="journal-name">' + (j.url ? '<a href="' + escapeHtml(j.url) + '" target="_blank" rel="noopener">' + escapeHtml(j.name) + '</a>' : escapeHtml(j.name)) + '</div>' +
        '<span class="journal-layer-tag">' + escapeHtml(j.layer_label || '') + '</span>' +
        '</div>' +
        '<div class="journal-publisher">' + escapeHtml(j.publisher || '') + (j.oa_mode ? ' · ' + escapeHtml(j.oa_mode) : '') + '</div>' +
        '<div class="journal-metrics">' +
        (sjr !== '—' ? '<span>SJR <strong>' + escapeHtml(String(sjr)) + '</strong></span>' : '') +
        (h !== '—' ? '<span>h-index <strong>' + escapeHtml(String(h)) + '</strong></span>' : '') +
        (j.frequency ? '<span>' + escapeHtml(j.frequency) + '</span>' : '') +
        '</div>' +
        (j.scope ? '<div class="journal-scope">' + escapeHtml(j.scope) + '</div>' : '') +
        '</div>';
    }).join('');
  }

  // ============================================================
  // 文献工具：术语表
  // ============================================================
  function renderGlossary() {
    var container = $('#glossaryList');
    if (!state.lit.glossary) return;
    var items = state.lit.glossary.items;
    var q = state.glossaryQuery.trim().toLowerCase();
    if (q) {
      items = items.filter(function (g) {
        return (g.term || '').toLowerCase().indexOf(q) > -1 ||
          (g.full_name || '').toLowerCase().indexOf(q) > -1 ||
          (g.zh || '').toLowerCase().indexOf(q) > -1 ||
          (g.plain_explanation || '').toLowerCase().indexOf(q) > -1;
      });
    }
    if (items.length === 0) {
      container.innerHTML = '<div style="color:var(--text-muted);text-align:center;padding:32px;">没有匹配的术语，换个说法试试</div>';
      return;
    }
    container.innerHTML = items.map(function (g, i) {
      return '<div class="glossary-item" style="animation-delay:' + (i * 0.03) + 's">' +
        '<div class="glossary-term">' + escapeHtml(g.term || '') + '</div>' +
        (g.full_name && g.full_name !== '—' ? '<div class="glossary-full">' + escapeHtml(g.full_name) + '</div>' : '') +
        (g.zh && g.zh !== '—' ? '<div class="glossary-zh">' + escapeHtml(g.zh) + '</div>' : '') +
        (g.plain_explanation ? '<div class="glossary-explain">' + escapeHtml(g.plain_explanation) + '</div>' : '') +
        '</div>';
    }).join('');
  }

  // ============================================================
  // 文献工具：检索式库
  // ============================================================
  function renderQueries() {
    var container = $('#queryList');
    if (!state.lit.queries) return;
    container.innerHTML = state.lit.queries.items.map(function (q, i) {
      return '<div class="query-item" style="animation-delay:' + (i * 0.05) + 's">' +
        '<div class="query-label">' + escapeHtml(q.label || '') + '</div>' +
        '<div class="query-code">' + escapeHtml(q.query || '') + '</div>' +
        '<div class="query-meta">' +
        (q.returned_count ? '<span class="count">返回 ' + q.returned_count + ' 条</span>' : '') +
        (q.verified_on ? '<span>验证于 ' + escapeHtml(q.verified_on) + '</span>' : '') +
        '<button class="btn-copy" data-query="' + i + '">复制</button>' +
        '</div>' +
        (q.purpose ? '<div class="query-purpose">' + escapeHtml(q.purpose) + '</div>' : '') +
        (q.query_syntax_note ? '<div class="query-purpose" style="color:var(--text-muted);">语法：' + escapeHtml(q.query_syntax_note) + '</div>' : '') +
        '</div>';
    }).join('');
  }

  // ============================================================
  // 文献工具：arXiv 追踪（领域可在 server.py 里配，按需拉取）
  // ============================================================
  function loadArxiv(force) {
    return api('/api/lit/arxiv' + (force ? '?refresh=1' : '')).then(function (data) {
      state.lit.arxiv = data;
      renderArxiv();
    });
  }

  function renderArxiv() {
    var container = $('#arxivList');
    if (!container || !state.lit.arxiv) return;
    var d = state.lit.arxiv;
    if (!d.ok) {
      container.innerHTML =
        '<div class="hs-empty">' +
        '<div class="hs-empty-icon">' + HS_ICONS.signal + '</div>' +
        '<div class="hs-empty-text">arXiv 暂时连不上</div>' +
        '<div class="hs-empty-hint">' + escapeHtml(d.error || '网络层受阻') + '<br>arXiv 出口网络恢复后点「刷新」即可；不影响其他文献工具</div>' +
        '</div>';
      return;
    }
    if (!d.items.length) {
      container.innerHTML = '<div style="color:var(--text-muted);text-align:center;padding:32px;">暂无条目</div>';
      return;
    }
    container.innerHTML = d.items.map(function (p, i) {
      return '<div class="arxiv-item" style="animation-delay:' + (i * 0.04) + 's">' +
        '<div class="arxiv-main">' +
        '<a class="arxiv-title" href="' + escapeHtml(p.link) + '" target="_blank" rel="noopener">' + escapeHtml(p.title) + '</a>' +
        (p.summary ? '<div class="arxiv-abs">' + escapeHtml(p.summary) + '</div>' : '') +
        '<div class="arxiv-meta">' +
        '<span class="arxiv-id">' + escapeHtml((p.link || '').replace('http://arxiv.org/abs/', 'arXiv:').replace('https://arxiv.org/abs/', 'arXiv:')) + '</span>' +
        (p.authors ? '<span>' + escapeHtml(p.authors) + '</span>' : '') +
        '<span>' + escapeHtml(p.date || '') + '</span>' +
        '</div>' +
        '</div>' +
        '</div>';
    }).join('');
  }

  // ============================================================
  // 前沿瞭望（双通道学术雷达，报纸风归档，每期独立 HTML）
  // ============================================================
  // 归档报纸注入工具：每期 HTML 的 <style> 在 <head> 里，只注入 body 会丢样式；
  // 这里把 <style> 提取出来、将选择器限定在 frame 容器内再一并注入——
  // 面板内保持原版式、不污染工作台全局，且样式随 frame.innerHTML 清空而自动移除。
  function extractStyleCss(html) {
    var out = '', re = /<style[^>]*>([\s\S]*?)<\/style>/gi, m;
    while ((m = re.exec(html)) !== null) out += m[1] + '\n';
    return out;
  }
  function scopeCssText(css, scopeSel) {
    css = css.replace(/\/\*[\s\S]*?\*\//g, '');
    function scopeSelectors(sel) {
      var parts = sel.split(',').map(function (s) {
        s = s.trim();
        if (!s || /^@/.test(s)) return s;
        if (s === 'html' || s === 'body' || s === ':root' || s === 'html body') return scopeSel;
        if (s === '*') return scopeSel + ' *';
        if (s.indexOf(scopeSel) === 0) return s;
        return scopeSel + ' ' + s;
      }).filter(function (x) { return x; });
      return parts.join(', ');
    }
    function walk(text) {
      var out = '', i = 0, n = text.length;
      while (i < n) {
        var bracePos = text.indexOf('{', i);
        if (bracePos === -1) { out += text.slice(i); break; }
        var prelude = text.slice(i, bracePos).trim();
        if (/^@import/i.test(prelude)) {
          var semi = text.indexOf(';', i);
          if (semi === -1) { out += text.slice(i); break; }
          out += text.slice(i, semi + 1); i = semi + 1; continue;
        }
        var depth = 1, j = bracePos + 1;
        while (j < n && depth > 0) { if (text[j] === '{') depth++; else if (text[j] === '}') depth--; j++; }
        if (j > n) { out += text.slice(i); break; }
        var block = text.slice(bracePos + 1, j - 1);
        if (/^@(media|supports)/i.test(prelude)) {
          out += prelude + '{' + walk(block) + '}';
        } else if (/^@/i.test(prelude)) {
          out += text.slice(i, j); // @keyframes / @font-face 等不含页面选择器，原样保留
        } else {
          var scoped = scopeSelectors(prelude);
          out += (scoped || prelude) + '{' + block + '}';
        }
        i = j;
      }
      return out;
    }
    return walk(css);
  }
  // 归档刊物（前沿瞭望 / 热点日报）是自带样式的独立 HTML，颜色写死为亮色报纸配色，
  // 所以切暗色时外壳变了、文章里不变。这里做一份「暗色重映射」，与亮色版一起注入：
  // 暗色版整体挂在 [data-theme="dark"] 前缀下，切主题由浏览器自动切换，无需重刷。
  var PAPER_DARK_MAP = {
    '#fbfaf5': '#14171a', '#f5f3ee': '#181c1f', '#f0eee5': '#1d2225', '#efece3': '#212629',
    '#1b1e1d': '#e7e5e0', '#2b2f2d': '#c7ccc8', '#4b5350': '#a6aea9', '#8a938e': '#7f8884',
    '#d8d4c6': '#2c3236', '#0f766e': '#5eead4', '#b45309': '#f0b429', '#2563eb': '#6cb2ff',
    '#059669': '#34d399', '#dc2626': '#f87171'
  };

  function darkenPaperCss(css) {
    return css.replace(/#[0-9a-fA-F]{6}\b/g, function (c) {
      return darkenPaperHex(c);
    }).replace(/rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)/g,
      function (m, r, g, b, a) {
        // 亮色刊物里的浅阴影（中灰 + 低透明度）在暗底上等于看不见，改成暗阴影
        var lum = (Number(r) + Number(g) + Number(b)) / 3;
        if (lum > 30 && Number(a) < 0.6) return 'rgba(0, 0, 0, 0.5)';
        return m;
      });
  }

  // 已知的设计系统色优先用精选暗色值；未命中的（各期模板色值不完全一致，
  // 如热点日报用 #fbf6e7 / #141414）按亮度与色差自动推断，保证不漏。
  function _rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    var l = (mx + mn) / 2, h = 0, s = 0;
    if (mx !== mn) {
      var d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (mx === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }

  function _hslToHex(h, s, l) {
    function f(p, q, t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    }
    var r, g, b;
    if (s === 0) { r = g = b = l; }
    else {
      var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
      r = f(p, q, h + 1 / 3); g = f(p, q, h); b = f(p, q, h - 1 / 3);
    }
    function to(x) { var v = Math.round(x * 255); return (v < 16 ? '0' : '') + v.toString(16); }
    return '#' + to(r) + to(g) + to(b);
  }

  function darkenPaperHex(hex) {
    var key = hex.toLowerCase();
    if (PAPER_DARK_MAP[key]) return PAPER_DARK_MAP[key];
    var r = parseInt(key.slice(1, 3), 16), g = parseInt(key.slice(3, 5), 16), b = parseInt(key.slice(5, 7), 16);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return hex;
    var hsl = _rgbToHsl(r, g, b), h = hsl[0], s = hsl[1], l = hsl[2];
    var chroma = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;   // 相对色差，比 HSL 饱和度更靠谱
    if (chroma > 0.18) {
      // 有彩色（品牌 / 语义色）：保住色相，提亮到暗底上看得清的明度
      return _hslToHex(h, Math.max(s, 0.5), Math.min(0.8, Math.max(l, 0.68)));
    }
    // 无彩色：亮纸底压到暗面，墨色提成亮字，中间灰按亮度半反转
    var nl;
    if (l > 0.75) nl = 0.07 + (1 - l) * 0.25;
    else if (l > 0.25) nl = 0.5 + (0.5 - l) * 0.55;
    else nl = 0.88 - l * 0.45;
    return _hslToHex(h, Math.min(s, 0.18), nl);
  }

  function injectArchivedPaper(frame, html) {
    var bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    var content = bodyMatch ? bodyMatch[1] : html;
    var css = extractStyleCss(html);
    var styleHtml = '';
    if (css && frame.id) {
      var light = scopeCssText(css, '#' + frame.id);
      var dark = scopeCssText(darkenPaperCss(css), '[data-theme="dark"] #' + frame.id);
      styleHtml = '<style data-paper-scope="' + frame.id + '">' + light + '\n' + dark + '</style>';
    }
    frame.innerHTML = styleHtml + content;
  }

  function renderFrontier() {
    var container = $('#frontierList');
    if (!container) return;
    var items = (state.frontier && state.frontier.items) || [];
    refreshUnreadBadges();   // 徽标归侧栏统一管：未读红点 / 已读总数
    if (items.length === 0) {
      container.innerHTML =
        '<div class="hs-empty">' +
        '<div class="hs-empty-icon">' + HS_ICONS.frontier + '</div>' +
        '<div class="hs-empty-text">前沿瞭望还没出过一期</div>' +
        '<div class="hs-empty-hint">每天自动生成一期；也可将报纸风 HTML 放入 09_工作台程序/data/frontier/ 目录（命名 YYYY-MM-DD.html）</div>' +
        '</div>';
      return;
    }
    var lastDate = null;
    var html = [];
    items.forEach(function (d, i) {
      if (d.date !== lastDate) {
        if (lastDate !== null) html.push('</div>');
        html.push('<div class="hs-day-group"><div class="hs-day-label">' + escapeHtml(d.date) + '</div>');
        lastDate = d.date;
      }
      var sizeKb = (d.size / 1024).toFixed(1);
      html.push(
        '<div class="hs-item" data-file="' + escapeHtml(d.file) + '" style="animation-delay:' + (i * 0.04) + 's">' +
          '<span class="hs-session hs-session-fr">双通道</span>' +
          '<div class="hs-item-main">' +
            '<div class="hs-item-title">前沿瞭望 · ' + escapeHtml(d.date) + '</div>' +
            '<div class="hs-item-meta">' + sizeKb + ' KB · 归档于 ' + escapeHtml(d.modified || '') + '</div>' +
          '</div>' +
          '<div class="hs-item-arrow">展开 →</div>' +
        '</div>'
      );
    });
    html.push('</div>');
    container.innerHTML = html.join('');
  }

  function openFrontier(file) {
    var url = '/frontier/' + encodeURIComponent(file);
    $('#frontierOpenTab').href = url;
    $('#frontierDetailTitle').textContent = '前沿瞭望 · ' + file.replace(/\.html$/, '');
    $('#frontierListView').style.display = 'none';
    $('#frontierDetailView').style.display = 'block';
    pushReportHash('frontier', file);
    var frame = $('#frontierFrame');
    frame.innerHTML = '<div style="text-align:center;padding:60px 20px;color:var(--text-secondary);">加载中…</div>';
    // fetch HTML，提取 body 内容直接注入（自动继承工作台主题）
    fetch(url).then(function (resp) { return resp.text(); }).then(function (html) {
      injectArchivedPaper(frame, html);
    }).catch(function () {
      frame.innerHTML = '<div style="text-align:center;padding:60px 20px;color:var(--danger);">加载失败，请返回重试</div>';
    });
    var scrollBox = document.querySelector('.main-content') || document.querySelector('.main');
    if (scrollBox) scrollBox.scrollTop = 0;
  }

  function closeFrontier() {
    $('#frontierFrame').innerHTML = '';
    $('#frontierListView').style.display = 'block';
    $('#frontierDetailView').style.display = 'none';
  }

  // ============================================================
  // 热点日报（报纸风归档，每期独立 HTML，iframe 原版式渲染）
  // ============================================================
  function loadHotspots() {
    return api('/api/hotspots').then(function (data) {
      state.hotspots = data;
      renderHotspots();
      renderTodayBoard(); renderWeekReview();
    });
  }

  function renderHotspots() {
    var container = $('#hotspotList');
    if (!container) return;
    var items = (state.hotspots && state.hotspots.items) || [];
    refreshUnreadBadges();   // 徽标归侧栏统一管：未读红点 / 已读总数
    if (items.length === 0) {
      container.innerHTML =
        '<div class="hs-empty">' +
        '<div class="hs-empty-icon">' + HS_ICONS.hotspot + '</div>' +
        '<div class="hs-empty-text">热点日报还没出过一期</div>' +
        '<div class="hs-empty-hint">定时任务每天 10:00 / 16:00 自动生成；也可将报纸风 HTML 放入 09_工作台程序/data/hotspots/ 目录</div>' +
        '</div>';
      return;
    }
    var lastDate = null;
    var html = [];
    items.forEach(function (d, i) {
      if (d.date !== lastDate) {
        if (lastDate !== null) html.push('</div>');
        html.push('<div class="hs-day-group"><div class="hs-day-label">' + escapeHtml(d.date) + '</div>');
        lastDate = d.date;
      }
      var sizeKb = (d.size / 1024).toFixed(1);
      var isAm = d.session.indexOf('上午') !== -1;
      html.push(
        '<div class="hs-item" data-file="' + escapeHtml(d.file) + '" style="animation-delay:' + (i * 0.04) + 's">' +
          '<span class="hs-session ' + (isAm ? 'hs-session-am' : 'hs-session-pm') + '">' + escapeHtml(d.session || '日报') + '</span>' +
          '<div class="hs-item-main">' +
            '<div class="hs-item-title">热点日报 · ' + escapeHtml(d.date) + ' ' + escapeHtml(d.session || '') + '</div>' +
            '<div class="hs-item-meta">' + sizeKb + ' KB · 归档于 ' + escapeHtml(d.modified || '') + '</div>' +
          '</div>' +
          '<div class="hs-item-arrow">展开 →</div>' +
        '</div>'
      );
    });
    html.push('</div>');
    container.innerHTML = html.join('');
  }

  function openHotspot(file) {
    var url = '/hotspot/' + encodeURIComponent(file);
    $('#hotspotOpenTab').href = url;
    var stem = file.replace(/\.html$/, '');
    $('#hotspotDetailTitle').textContent = '热点日报 · ' + stem;
    $('#hotspotsListView').style.display = 'none';
    $('#hotspotsDetailView').style.display = 'block';
    pushReportHash('hotspots', file);
    var frame = $('#hotspotFrame');
    frame.innerHTML = '<div style="text-align:center;padding:60px 20px;color:var(--text-secondary);">加载中…</div>';
    // fetch HTML，提取 body 内容直接注入（不再用 iframe，自动继承工作台主题）
    fetch(url).then(function (resp) { return resp.text(); }).then(function (html) {
      injectArchivedPaper(frame, html);
    }).catch(function () {
      frame.innerHTML = '<div style="text-align:center;padding:60px 20px;color:var(--danger);">加载失败，请返回重试</div>';
    });
    var scrollBox = document.querySelector('.main-content') || document.querySelector('.main');
    if (scrollBox) scrollBox.scrollTop = 0;
  }

  function closeHotspot() {
    $('#hotspotFrame').innerHTML = '';
    $('#hotspotsListView').style.display = 'block';
    $('#hotspotsDetailView').style.display = 'none';
  }

  // ============================================================
  // PDF 转写（双引擎：本地 MinerU / 云端加速）
  // ============================================================
  // 文件上限（与引擎卡片标注一致；云端 Precision 官方限制 200MB/200页）
  var PDF_LIMITS = { cloud: { mb: 200 }, local: { mb: 500 } };

  function formatBytes(n) {
    if (n === null || n === undefined) return '';
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1024 / 1024).toFixed(2) + ' MB';
  }

  // 校验文件格式与大小，返回 {ok, msg}
  function validatePdfFile(file, engine) {
    var isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!isPdf) return { ok: false, msg: '仅支持 PDF 格式' };
    var limit = (PDF_LIMITS[engine] || PDF_LIMITS.local).mb;
    var sizeMb = file.size / 1024 / 1024;
    if (sizeMb > limit) {
      return { ok: false, msg: '文件 ' + sizeMb.toFixed(1) + 'MB，超出' + (engine === 'cloud' ? '云端' : '本地') + '上限 ' + limit + 'MB' };
    }
    return { ok: true, msg: '' };
  }

  function showPdfFileError(msg) {
    var el = $('#pdfFileError');
    if (!el) return;
    if (msg) { el.textContent = msg; el.hidden = false; }
    else { el.hidden = true; el.textContent = ''; }
  }

  function checkPdfHealth() {
    api('/api/pdf/health').then(function (d) {
      state.pdf.health = d;
      renderPdfHealth();
    }).catch(function () {
      state.pdf.health = { ok: false, local: false, cloud: false, down: true };
      renderPdfHealth();
    });
  }

  function renderPdfHealth() {
    var h = state.pdf.health;
    var statusEl = $('#pdfWorkerStatus');
    applyPdfModelLabels();
    if (!h || !statusEl) return;
    var cloudRadio = document.querySelector('input[name="pdfEngine"][value="cloud"]');
    if (h.down) {
      statusEl.textContent = '转写引擎未启动（worker 8766）';
      statusEl.className = 'pdf-worker-status bad';
    } else {
      statusEl.textContent = (h.local ? '本地就绪' : '本地未就绪') + ' · ' + (h.cloud ? '云端就绪' : '云端未配置');
      statusEl.className = 'pdf-worker-status ' + ((h.local || h.cloud) ? 'ok' : 'bad');
    }
    if (cloudRadio) {
      cloudRadio.disabled = !h.cloud;
      var cloudLabel = cloudRadio.closest('.pdf-engine-opt');
      if (cloudLabel) cloudLabel.classList.toggle('disabled', !h.cloud);
      if (!h.cloud && cloudRadio.checked) {
        var localRadio = document.querySelector('input[name="pdfEngine"][value="local"]');
        if (localRadio && h.local) localRadio.checked = true;
      }
    }
    checkPdfTokenReminder();
    updatePdfStartState();
  }

  // MinerU Token 90天到期提醒：最后10天在面板显示 banner，每天首次进入弹一次 toast
  function checkPdfTokenReminder() {
    var banner = $('#pdfTokenBanner');
    var textEl = $('#pdfTokenText');
    if (!banner || !textEl) return;
    var h = state.pdf.health;
    var token = h && h.token;
    if (!token || typeof token.daysLeft !== 'number' || token.daysLeft > 10) {
      banner.hidden = true;
      return;
    }
    var days = token.daysLeft;
    banner.className = 'pdf-token-banner' + (days <= 3 ? ' urgent' : '');
    textEl.textContent = 'MinerU 云端 Token 还有 ' + days + ' 天到期（' + token.expiresAt + '），请及时更新，否则云端加速将不可用。';
    banner.hidden = false;
    // 每天第一次进入 PDF 面板时弹一次 toast（不重复打扰）
    var today = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem('pdf_token_reminded_date') !== today) {
      localStorage.setItem('pdf_token_reminded_date', today);
      setTimeout(function () { toast('注意：MinerU Token 还有 ' + days + ' 天到期，请及时更新'); }, 800);
    }
  }

  function getPdfEngine() {
    var r = document.querySelector('input[name="pdfEngine"]:checked');
    return r ? r.value : 'local';
  }

  function updatePdfStartState() {
    var btn = $('#pdfStartBtn');
    if (!btn) return;
    var h = state.pdf.health;
    var engineOk = !!h && !h.down && (getPdfEngine() === 'local' ? !!h.local : !!h.cloud);
    var fileOk = !!state.pdf.file && (!state.pdf.file || validatePdfFile(state.pdf.file, getPdfEngine()).ok);
    btn.disabled = !fileOk || state.pdf.running || !engineOk;
    btn.textContent = state.pdf.running ? '转写中…' : '开始转写';
  }

  function handlePdfFile(file) {
    if (!file) return;
    var engine = getPdfEngine();
    var v = validatePdfFile(file, engine);
    if (!v.ok) {
      toast(v.msg);
      showPdfFileError(v.msg);
      return;
    }
    showPdfFileError('');
    state.pdf.file = file;
    state.pdf.title = '';
    $('#pdfFileName').textContent = file.name;
    $('#pdfFileMeta').textContent = formatBytes(file.size);
    $('#pdfFileInfo').hidden = false;
    $('#pdfDropzone').classList.add('has-file');
    updatePdfStartState();
  }

  function clearPdfFile() {
    if (state.pdf.running) return;
    state.pdf.file = null;
    state.pdf.title = '';
    $('#pdfFileInput').value = '';
    $('#pdfFileInfo').hidden = true;
    $('#pdfDropzone').classList.remove('has-file');
    showPdfFileError('');
    updatePdfStartState();
  }

  function setPdfProgress(pct) {
    pct = Math.max(0, Math.min(100, Number(pct) || 0));
    // 服务端按阶段给基准百分比；前端蠕动值不回退，避免看着焦虑
    if (pct < state.pdf.progress && pct < 99) pct = state.pdf.progress;
    state.pdf.progress = pct;
    var fill = $('#pdfProgressFill');
    fill.classList.remove('indeterminate', 'failed');
    fill.style.width = pct + '%';
    var pctEl = $('#pdfProgressPct');
    if (pctEl) pctEl.textContent = Math.round(pct) + '%';
  }

  function startPdfCreep() {
    stopPdfCreep();
    state.pdf.creepTimer = setInterval(function () {
      if (!state.pdf.running) { stopPdfCreep(); return; }
      if (state.pdf.progress < 92) setPdfProgress(state.pdf.progress + 0.6);
    }, 1000);
  }

  function stopPdfCreep() {
    if (state.pdf.creepTimer) {
      clearInterval(state.pdf.creepTimer);
      state.pdf.creepTimer = null;
    }
  }

  function showPdfProgress(stage, engine) {
    $('#pdfProgressCard').hidden = false;
    $('#pdfResultCard').hidden = true;
    $('#pdfProgressStage').textContent = stage;
    $('#pdfProgressEngine').textContent = engine ? ('引擎：' + (engine === 'cloud' ? '云端加速' : '本地解析')) : '';
    state.pdf.progress = 0;
    setPdfProgress(0);
    startPdfCreep();
  }

  // 轮询时只更新阶段文字和百分比，不重置进度
  function updatePdfStage(stage, pct) {
    if (stage) $('#pdfProgressStage').textContent = stage;
    if (typeof pct === 'number') setPdfProgress(pct);
  }

  function hidePdfError() {
    var box = $('#pdfErrorBox');
    box.hidden = true;
    box.textContent = '';
  }

  function showPdfError(msg) {
    var box = $('#pdfErrorBox');
    box.hidden = false;
    box.innerHTML = '<strong>转写失败：</strong>' + escapeHtml(msg) +
      '<div class="pdf-error-hint">请检查上方引擎状态；云端失败可切换本地解析重试，本地失败可查看 data/pdf_worker.log。</div>';
  }

  function failPdfJob(msg) {
    state.pdf.running = false;
    clearPdfTimer();
    stopPdfCreep();
    var fill = $('#pdfProgressFill');
    fill.classList.remove('indeterminate');
    fill.classList.add('failed');
    fill.style.width = '100%';
    var pctEl = $('#pdfProgressPct');
    if (pctEl) pctEl.textContent = '';
    $('#pdfProgressStage').textContent = '转写失败';
    showPdfError(msg);
    updatePdfStartState();
  }

  function clearPdfTimer() {
    if (state.pdf.timer) {
      clearInterval(state.pdf.timer);
      state.pdf.timer = null;
    }
  }

  function startPdfJob() {
    var file = state.pdf.file;
    if (!file || state.pdf.running) return;
    var engine = getPdfEngine();
    state.pdf.running = true;
    updatePdfStartState();
    hidePdfError();
    showPdfProgress('上传文件中…', engine);

    fetch('/api/pdf/upload?name=' + encodeURIComponent(file.name), {
      method: 'POST',
      headers: { 'Content-Type': 'application/pdf' },
      body: file,
    }).then(function (r) { return r.json(); }).then(function (up) {
      if (!up.ok) throw new Error(up.error || '上传失败');
      showPdfProgress('已上传，提交解析任务…', engine);
      return api('/api/pdf/submit', {
        method: 'POST',
        body: JSON.stringify({
          pdfPath: up.pdfPath,
          engine: engine,
          formula: $('#pdfOptFormula').checked,
          table: $('#pdfOptTable').checked,
        }),
      });
    }).then(function (sub) {
      if (!sub.ok) throw new Error(sub.error || '提交失败');
      state.pdf.jobId = sub.jobId;
      showPdfProgress('排队中…', engine);
      pollPdfStatus();
    }).catch(function (e) {
      failPdfJob((e && e.message) ? e.message : String(e));
    });
  }

  function pollPdfStatus() {
    clearPdfTimer();
    var miss = 0;
    state.pdf.timer = setInterval(function () {
      api('/api/pdf/status?jobId=' + encodeURIComponent(state.pdf.jobId)).then(function (st) {
        miss = 0;
        if (st.status === 'queued' || st.status === 'running') {
          updatePdfStage(st.progressText || '解析中…', st.progress);
        } else if (st.status === 'done') {
          clearPdfTimer();
          stopPdfCreep();
          setPdfProgress(100);
          updatePdfStage('正在加载结果…', 100);
          loadPdfResult();
        } else if (st.status === 'error') {
          clearPdfTimer();
          failPdfJob(st.error || '解析失败');
        }
      }).catch(function () {
        miss += 1;
        if (miss >= 8) failPdfJob('无法连接转写引擎（连续多次无响应）');
      });
    }, 1500);
  }

  function loadPdfResult() {
    api('/api/pdf/result?jobId=' + encodeURIComponent(state.pdf.jobId)).then(function (d) {
      if (!d.ok) throw new Error(d.error || '读取结果失败');
      state.pdf.running = false;
      state.pdf.markdown = d.markdown;
      updatePdfStartState();
      $('#pdfProgressCard').hidden = true;
      // 重置翻译状态（新PDF加载时清空上一篇的翻译状态）
      if (pdfTransState.watchdog) { clearInterval(pdfTransState.watchdog); }
      pdfTransState = { running: false, cancelled: false, chunks: [], results: [], nextAssign: 0, doneCount: 0, inFlight: 0, imgMapping: [], watchdog: null };
      $('#pdfTransTabBadge').hidden = true;
      $('#pdfTransProgress').hidden = true;
      $('#pdfTransResultWrap').hidden = true;
      $('#pdfTransContent').innerHTML = '';
      // 重置摘要面板
      pdfSumState = { running: false };
      $('#pdfSumTabBadge').hidden = true;
      $('#pdfSumProgress').hidden = true;
      $('#pdfSumResultWrap').hidden = true;
      $('#pdfSumContent').innerHTML = '';
      $('#pdfSumEmpty').hidden = false;
      $('#pdfSumNote').textContent = '';
      // 重置精读面板的显示（新 PDF 不该沿用上一篇的精读）。
      // 注意：正在跑的精读任务在服务端，切/换 PDF 都不该打断它 ——
      // 所以这里只清面板，不动 readTaskState（浮动进度条继续显示）。
      $('#pdfReadTabBadge').hidden = !readIsRunning(state.pdf.jobId);
      $('#pdfReadProgress').hidden = true;
      $('#pdfReadResultWrap').hidden = true;
      $('#pdfReadContent').innerHTML = '';
      $('#pdfReadEmpty').hidden = false;
      // 结果头部：以论文名为主标题（文件名美化 / 送转写来源标题），路径不再裸露——定位交给「打开文件夹」
      var t = state.pdf.title || (state.pdf.file && state.pdf.file.name ? String(state.pdf.file.name).replace(/\.pdf$/i, '') : '');
      if (!t) {
        var segs = String(d.savedPath || '').split('/');
        t = segs.length >= 2 ? segs[segs.length - 2] : '';
      }
      t = t.replace(/_\d{1,4}$/, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
      var titleEl = $('#pdfResultTitle');
      titleEl.textContent = t || '转写结果';
      titleEl.title = t || '';
      renderPdfPreview(d.markdown);
      renderPdfAssets(d.markdown, state.pdf.jobId);
      var imgs = d.images || [];
      var metaBits = [];
      if (d.chars) metaBits.push(Number(d.chars).toLocaleString('en-US') + ' 字');
      if (imgs.length) metaBits.push('图片 ' + imgs.length + ' 张');
      $('#pdfResultMeta').textContent = metaBits.join(' · ');
      switchPdfView(state.pdf.view || 'preview');
      $('#pdfResultCard').hidden = false;
      toast('转写完成');
    }).catch(function (e) {
      failPdfJob((e && e.message) ? e.message : String(e));
    });
  }

  function renderPdfPreview(md) {
    var html = renderMarkdown(md);
    var jid = state.pdf.jobId;
    html = rewritePdfImagePaths(html, jid);
    $('#pdfPreview').innerHTML = html;
    numberPdfFigures($('#pdfPreview'));
    bindPdfImageLightbox('#pdfPreview');
  }

  function switchPdfView(mode) {
    state.pdf.view = mode;
    $$('.pdf-tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.pdfview === mode);
    });
    $('#pdfPreview').hidden = (mode !== 'preview');
    $('#pdfAssets').hidden = (mode !== 'assets');
    $('#pdfTranslation').hidden = (mode !== 'translation');
    $('#pdfSummary').hidden = (mode !== 'summary');
    $('#pdfReading').hidden = (mode !== 'reading');
    if (mode === 'translation') checkPdfTranslationCache();
    if (mode === 'reading') checkPdfReadingCache();
  }

  // ===== 全文翻译（模型见 llm_config.json 的 models.translation，5路并行）=====
  var PDF_TRANS_CONCURRENCY = 5;
  var pdfTransState = { running: false, cancelled: false, chunks: [], results: [], nextAssign: 0, doneCount: 0, inFlight: 0, imgMapping: [], watchdog: null };

  function checkPdfTranslationCache() {
    if (!state.pdf.jobId) return;
    // 如果翻译正在进行中，不重置UI（进度条和已翻译内容保持显示）
    if (pdfTransState.running && !pdfTransState.cancelled) return;
    api('/api/pdf/translation?jobId=' + encodeURIComponent(state.pdf.jobId)).then(function (d) {
      if (d && d.exists && d.translated) {
        showPdfTranslationResult(d.translated);
      } else {
        // 显示开始翻译界面，估算段数和时间（5路并行，每段约3.5秒）
        var md = state.pdf.markdown || '';
        var chunks = chunkPdfMarkdown(md);
        var est = Math.ceil(chunks.length * 3.5 / PDF_TRANS_CONCURRENCY / 60);
        // 只更新「估算」这一段文本：模型名由 applyPdfModelLabels() 写进
        // #pdfTransModelName，早先这里用 textContent 整体覆盖说明文字，
        // 既抹掉了 span 结构、又把模型名写死成了已停用的 Qwen3.8-Max
        applyPdfModelLabels();
        var estEl = $('#pdfTransEst');
        if (estEl) {
          estEl.textContent = ' 全文约 ' + chunks.length + ' 段，' + PDF_TRANS_CONCURRENCY +
            ' 路并行，预计 ' + (est > 0 ? est + ' 分钟' : '不到 1 分钟') + '。';
        }
        $('#pdfTransEmpty').hidden = false;
        $('#pdfTransProgress').hidden = true;
        $('#pdfTransResultWrap').hidden = true;
      }
    }).catch(function () {
      $('#pdfTransEmpty').hidden = false;
    });
  }

  function chunkPdfMarkdown(md) {
    if (!md) return [];
    var paragraphs = md.split(/\n\n+/);
    var chunks = [];
    var current = '';
    var maxChars = 2500;
    for (var i = 0; i < paragraphs.length; i++) {
      var p = paragraphs[i];
      if (current.length + p.length + 2 > maxChars && current) {
        chunks.push(current.trim());
        current = p;
      } else {
        current = current ? current + '\n\n' + p : p;
      }
    }
    if (current.trim()) chunks.push(current.trim());
    return chunks;
  }

  // 保护图片标记：将 ![alt](url) 替换为 [[IMG:n]] 占位符，返回 {text, mapping}
  function protectPdfImages(md) {
    var mapping = [];
    var text = md.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, function (m, alt, url) {
      var idx = mapping.length;
      mapping.push({ alt: alt, url: url });
      return '[[IMG:' + idx + ']]';
    });
    return { text: text, mapping: mapping };
  }

  // 还原图片标记：将 [[IMG:n]] 替换回 ![alt](url)
  function restorePdfImages(text, mapping) {
    if (!mapping || !mapping.length) return text;
    return text.replace(/\[\[IMG:(\d+)\]\]/g, function (m, idx) {
      var i = parseInt(idx, 10);
      if (mapping[i]) {
        return '![' + mapping[i].alt + '](' + mapping[i].url + ')';
      }
      return m;
    });
  }

  // 将 HTML 中的 images/ 相对路径重写为 worker 资源接口
  function rewritePdfImagePaths(html, jobId) {
    return html.replace(/src="images\/([^"]+)"/g, function (m, name) {
      return 'src="/api/pdf/asset?jobId=' + encodeURIComponent(jobId) + '&file=images/' + encodeURIComponent(name) + '"';
    });
  }

  // 给容器内的图片按出现顺序编号（图 1、图 2…），并添加标注
  function numberPdfFigures(container) {
    if (!container) return;
    var imgs = container.querySelectorAll('img');
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i];
      // 跳过已经编号过的（父元素是 .pdf-figure）
      if (img.parentNode && img.parentNode.classList && img.parentNode.classList.contains('pdf-figure')) continue;
      var wrapper = document.createElement('span');
      wrapper.className = 'pdf-figure';
      img.parentNode.insertBefore(wrapper, img);
      wrapper.appendChild(img);
      var label = document.createElement('span');
      label.className = 'pdf-figure-num';
      label.textContent = '图 ' + (i + 1);
      wrapper.appendChild(label);
    }
  }

  function startPdfTranslation() {
    var md = state.pdf.markdown || '';
    if (!md) { toast('还没有可翻译的正文，先转写完'); return; }
    // 保护图片标记，避免 LLM 翻译时丢失
    var imgProtected = protectPdfImages(md);
    var chunks = chunkPdfMarkdown(imgProtected.text);
    if (!chunks.length) { toast('还没有可翻译的正文，先转写完'); return; }
    pdfTransState = {
      running: true, cancelled: false,
      chunks: chunks,
      results: new Array(chunks.length).fill(null),
      nextAssign: 0, doneCount: 0, inFlight: 0,
      imgMapping: imgProtected.mapping, watchdog: null
    };
    $('#pdfTransEmpty').hidden = true;
    $('#pdfTransProgress').hidden = false;
    $('#pdfTransResultWrap').hidden = true;
    $('#pdfTransTabBadge').hidden = false;
    updatePdfTransProgress();
    // 看门狗：每秒检查是否有 worker 掉线（切换标签页/网络抖动），自动补位
    pdfTransState.watchdog = setInterval(function () {
      if (pdfTransState.running && !pdfTransState.cancelled) pumpPdfTransWorkers();
    }, 1000);
    pumpPdfTransWorkers();
  }

  // 维持最多 PDF_TRANS_CONCURRENCY 个并行请求
  function pumpPdfTransWorkers() {
    if (pdfTransState.cancelled || !pdfTransState.running) return;
    while (pdfTransState.inFlight < PDF_TRANS_CONCURRENCY &&
           pdfTransState.nextAssign < pdfTransState.chunks.length) {
      translateOnePdfChunk(pdfTransState.nextAssign++);
    }
    if (pdfTransState.doneCount >= pdfTransState.chunks.length) {
      finishPdfTranslation();
    }
  }

  function translateOnePdfChunk(idx) {
    pdfTransState.inFlight++;
    var chunk = pdfTransState.chunks[idx];
    api('/api/pdf/llm/translate', {
      method: 'POST',
      body: JSON.stringify({ text: chunk })
    }).then(function (d) {
      pdfTransState.inFlight--;
      if (pdfTransState.cancelled) return;
      pdfTransState.results[idx] = d.ok ? d.translated : ('> [翻译失败，保留原文]\n\n' + chunk);
      pdfTransState.doneCount++;
      updatePdfTransProgress();
      renderPdfTransPartial();
      pumpPdfTransWorkers();
    }).catch(function () {
      pdfTransState.inFlight--;
      if (pdfTransState.cancelled) return;
      pdfTransState.results[idx] = '> [翻译出错，保留原文]\n\n' + chunk;
      pdfTransState.doneCount++;
      updatePdfTransProgress();
      renderPdfTransPartial();
      pumpPdfTransWorkers();
    });
  }

  // 按原始顺序拼接已完成的段落并渲染（未完成的段落跳过，完成后自动补上）
  function renderPdfTransPartial() {
    var parts = [];
    for (var i = 0; i < pdfTransState.results.length; i++) {
      if (pdfTransState.results[i] !== null) parts.push(pdfTransState.results[i]);
    }
    var partial = restorePdfImages(parts.join('\n\n'), pdfTransState.imgMapping);
    var html = rewritePdfImagePaths(renderMarkdown(partial), state.pdf.jobId);
    $('#pdfTransContent').innerHTML = html;
    numberPdfFigures($('#pdfTransContent'));
    $('#pdfTransResultWrap').hidden = false;
  }

  function finishPdfTranslation() {
    pdfTransState.running = false;
    if (pdfTransState.watchdog) { clearInterval(pdfTransState.watchdog); pdfTransState.watchdog = null; }
    $('#pdfTransTabBadge').hidden = true;
    var full = pdfTransState.results.join('\n\n');
    var translated = restorePdfImages(full.trim(), pdfTransState.imgMapping);
    $('#pdfTransProgress').hidden = true;
    showPdfTranslationResult(translated);
    // 保存到后端缓存
    api('/api/pdf/translation/save', {
      method: 'POST',
      body: JSON.stringify({ jobId: state.pdf.jobId, translated: translated })
    }).catch(function () {});
    toast('翻译完成');
  }

  function updatePdfTransProgress() {
    var total = pdfTransState.chunks.length;
    var done = pdfTransState.doneCount;
    var pct = total ? Math.round(done / total * 100) : 0;
    $('#pdfTransProgressText').textContent = '已完成 ' + done + ' / ' + total + ' 段（' + pct + '%），' + pdfTransState.inFlight + ' 段并行翻译中…';
    $('#pdfTransProgressFill').style.width = pct + '%';
  }

  function cancelPdfTranslation() {
    pdfTransState.cancelled = true;
    pdfTransState.running = false;
    if (pdfTransState.watchdog) { clearInterval(pdfTransState.watchdog); pdfTransState.watchdog = null; }
    $('#pdfTransTabBadge').hidden = true;
    $('#pdfTransProgress').hidden = true;
    // 拼接已完成的部分展示
    var parts = [];
    for (var i = 0; i < pdfTransState.results.length; i++) {
      if (pdfTransState.results[i] !== null) parts.push(pdfTransState.results[i]);
    }
    if (parts.length) {
      showPdfTranslationResult(restorePdfImages(parts.join('\n\n'), pdfTransState.imgMapping));
    } else {
      $('#pdfTransEmpty').hidden = false;
    }
    toast('已取消翻译');
  }

  function showPdfTranslationResult(translated) {
    $('#pdfTransEmpty').hidden = true;
    $('#pdfTransProgress').hidden = true;
    var html = rewritePdfImagePaths(renderMarkdown(translated), state.pdf.jobId);
    $('#pdfTransContent').innerHTML = html;
    numberPdfFigures($('#pdfTransContent'));
    $('#pdfTransResultWrap').hidden = false;
    bindPdfImageLightbox('#pdfTransContent');
  }

  // ===== 总结摘要（模型名从后端 llm_config 读取，支持三级深度）=====
  var pdfSumState = { running: false, lastResult: null };
  var SUM_DEPTH_LABELS = { quick: "快速速览", standard: "标准精读", deep: "深度学术评价" };
  var SUM_DEPTH_TIMES = { quick: "约5秒", standard: "约20-30秒", deep: "约1分钟" };

  // 模型 id → 展示名。改 llm_config.json 换模型后界面文案自动跟着变，不要再写死字符串。
  var MODEL_PRETTY = {
    "deepseek-v4-flash": "DeepSeek V4 Flash",
    "deepseek-v4-pro": "DeepSeek V4 Pro",
    "kimi-k3": "Kimi K3",
    "qwen3.8-max": "Qwen3.8 Max",
    "qwen3.8-flash": "Qwen3.8 Flash"
  };

  function prettyModelName(id) {
    if (!id) return '';
    if (MODEL_PRETTY[id]) return MODEL_PRETTY[id];
    return id.replace(/[-_]+/g, ' ').replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); });
  }

  // 取某个任务当前生效的模型（数据来自 /api/pdf/health 的 models 字段）
  function pdfModelName(task) {
    var models = (state.pdf.health && state.pdf.health.models) || {};
    var id = models[task || 'summarize'] || models.summarize || models.default || 'qwen3.8-flash';
    return prettyModelName(id);
  }

  // 把生效的模型名写进界面文案（点击前的说明 + 生成中的占位 + 标签页 tooltip）
  function applyPdfModelLabels() {
    var name = pdfModelName('summarize');
    var desc = $('#pdfSumModelName');
    if (desc) desc.textContent = name;
    var placeholder = $('#pdfSumProgressText');
    if (placeholder) placeholder.textContent = name + ' 正在阅读全文并生成摘要…';
    // 翻译说明里的模型名同样从配置取，避免写死后与 llm_config.json 不一致
    var tDesc = $('#pdfTransModelName');
    if (tDesc) tDesc.textContent = pdfModelName('translation');
    var rDesc = $('#pdfReadModelName');
    if (rDesc) rDesc.textContent = pdfModelName('annotate');
    // 标签页 tooltip 也别写死模型名（换模型后 tooltip 会跟着变）
    var sumTab = document.querySelector('.pdf-tab[data-pdfview="summary"]');
    if (sumTab) sumTab.title = name + ' 生成结构化文献摘要';
    var transTab = document.querySelector('.pdf-tab[data-pdfview="translation"]');
    if (transTab) transTab.title = pdfModelName('translation') + ' 整篇译成中文，分段并行，结果会缓存';
    var readTab = document.querySelector('.pdf-tab[data-pdfview="reading"]');
    if (readTab) readTab.title = pdfModelName('annotate') + ' 生成逐段对照的精读长文：原文一段、译文一段，重点处附解读';
  }

  function startPdfSummary(depth) {
    if (!state.pdf.jobId) { toast('先转写完，再做这一步'); return; }
    if (pdfSumState.running) return;
    depth = depth || 'standard';
    pdfSumState.running = true;
    $('#pdfSumEmpty').hidden = true;
    $('#pdfSumResultWrap').hidden = true;
    $('#pdfSumProgress').hidden = false;
    $('#pdfSumTabBadge').hidden = false;
    // 更新进度提示
    var progressText = $('#pdfSumProgress').querySelector('.pdf-translation-progress-text');
    if (progressText) {
      progressText.textContent = pdfModelName('summarize') + ' 正在生成【' + SUM_DEPTH_LABELS[depth] + '】，' + SUM_DEPTH_TIMES[depth] + '…';
    }
    // 禁用所有深度按钮
    $$('.sum-depth-btn').forEach(function (b) { b.disabled = true; });
    api('/api/pdf/llm/summarize', {
      method: 'POST',
      body: JSON.stringify({ jobId: state.pdf.jobId, depth: depth })
    }).then(function (d) {
      pdfSumState.running = false;
      $('#pdfSumTabBadge').hidden = true;
      $('#pdfSumProgress').hidden = true;
      $$('.sum-depth-btn').forEach(function (b) { b.disabled = false; });
      if (!d.ok) {
        $('#pdfSumEmpty').hidden = false;
        $('#pdfSumNote').textContent = '生成失败：' + (d.error || '未知错误');
        return;
      }
      pdfSumState.lastResult = d;
      renderPdfSummary(d);
    }).catch(function (e) {
      pdfSumState.running = false;
      $('#pdfSumTabBadge').hidden = true;
      $('#pdfSumProgress').hidden = true;
      $$('.sum-depth-btn').forEach(function (b) { b.disabled = false; });
      $('#pdfSumEmpty').hidden = false;
      $('#pdfSumNote').textContent = '请求失败：' + ((e && e.message) ? e.message : String(e));
    });
  }

  function renderPdfSummary(d) {
    var html = '';

    // 一句话概括（突出显示）
    if (d.one_liner) {
      html += '<div class="sum-oneliner">' + escapeHtml(d.one_liner) + '</div>';
    }

    // 创新点（quick 模式）
    if (d.innovation) {
      html += '<h3>创新点</h3><p>' + escapeHtml(d.innovation).replace(/\n/g, '<br>') + '</p>';
    }

    // 中文摘要
    var zh = d.abstract_zh || d.summary_zh;
    if (zh) {
      html += '<h3>中文摘要</h3><p>' + escapeHtml(zh).replace(/\n/g, '<br>') + '</p>';
    }

    // 英文摘要
    var en = d.abstract_en || d.abstract;
    if (en) {
      html += '<h3>Abstract</h3><p class="sum-abstract-en">' + escapeHtml(en).replace(/\n/g, '<br>') + '</p>';
    }

    // 关键词
    if (d.keywords) {
      var kws = d.keywords.split(/[,，]/).map(function (k) { return k.trim(); }).filter(Boolean);
      html += '<h3>关键词</h3><p>' + kws.map(function (k) {
        return '<span class="pdf-kw-tag">' + escapeHtml(k) + '</span>';
      }).join(' ') + '</p>';
    }

    // 研究问题与意义
    if (d.research_question) {
      html += '<h3>研究问题与意义</h3><p>' + escapeHtml(d.research_question).replace(/\n/g, '<br>') + '</p>';
    }

    // 方法论架构
    if (d.methodology) {
      html += '<h3>方法论架构</h3><p>' + escapeHtml(d.methodology).replace(/\n/g, '<br>') + '</p>';
    }

    // 关键发现
    if (d.key_findings && d.key_findings.length) {
      html += '<h3>关键发现</h3><ul class="sum-findings">';
      d.key_findings.forEach(function (f) {
        html += '<li>' + escapeHtml(f) + '</li>';
      });
      html += '</ul>';
    }

    // 理论贡献（deep 模式）
    if (d.theoretical_contribution) {
      html += '<h3>理论贡献</h3><p>' + escapeHtml(d.theoretical_contribution).replace(/\n/g, '<br>') + '</p>';
    }

    // 关键突破（deep 模式，带重要度星级）
    if (d.breakthroughs && d.breakthroughs.length) {
      html += '<h3>关键突破</h3><div class="sum-breakthroughs">';
      d.breakthroughs.forEach(function (b, i) {
        var title = b.title || ('突破' + (i + 1));
        var desc = b.description || b.desc || '';
        var imp = b.importance || b.importance_level || 3;
        var why = b.why || '';
        var stars = '';
        for (var s = 0; s < 5; s++) { stars += s < imp ? '★' : '☆'; }
        html += '<div class="sum-breakthrough-item">';
        html += '<div class="sum-breakthrough-title"><span class="sum-breakthrough-num">' + (i + 1) + '</span>' + escapeHtml(title) + '<span class="sum-breakthrough-stars">' + stars + '</span></div>';
        if (desc) html += '<div class="sum-breakthrough-desc">' + escapeHtml(desc) + '</div>';
        if (why) html += '<div class="sum-breakthrough-why">为什么重要：' + escapeHtml(why) + '</div>';
        html += '</div>';
      });
      html += '</div>';
    }

    // 优势与局限（双栏）
    if ((d.strengths && d.strengths.length) || (d.limitations && d.limitations.length)) {
      html += '<div class="sum-sl-grid">';
      if (d.strengths && d.strengths.length) {
        html += '<div class="sum-sl-card sum-strengths"><h4>主要优势</h4><ul>';
        d.strengths.forEach(function (s) { html += '<li>' + escapeHtml(s) + '</li>'; });
        html += '</ul></div>';
      }
      if (d.limitations && d.limitations.length) {
        html += '<div class="sum-sl-card sum-limitations"><h4>主要局限</h4><ul>';
        d.limitations.forEach(function (l) {
          var content = typeof l === 'object' ? (l.content || l.text || '') : l;
          var severity = typeof l === 'object' ? (l.severity || '') : '';
          html += '<li>' + escapeHtml(content) + (severity ? ' <span class="sum-severity sum-severity-' + severity + '">[' + severity + ']</span>' : '') + '</li>';
        });
        html += '</ul></div>';
      }
      html += '</div>';
    }

    // 待改进与疑惑清单（deep 模式）
    if (d.questions && d.questions.length) {
      html += '<h3>待改进与疑惑清单</h3><div class="sum-questions">';
      d.questions.forEach(function (q, i) {
        var question = q.question || q.text || q.content || ('问题' + (i + 1));
        var type = q.type || '';
        var impact = q.impact || '';
        var typeClass = type === '关键问题' ? 'critical' : (type === '方法问题' ? 'method' : 'understanding');
        html += '<div class="sum-question-item sum-question-' + typeClass + '">';
        if (type) html += '<span class="sum-question-type">' + escapeHtml(type) + '</span>';
        html += '<div class="sum-question-text">' + escapeHtml(question) + '</div>';
        if (impact) html += '<div class="sum-question-impact">影响：' + escapeHtml(impact) + '</div>';
        html += '</div>';
      });
      html += '</div>';
    }

    // 对研究的启示
    if (d.implications) {
      html += '<h3>对研究的启示</h3><p>' + escapeHtml(d.implications).replace(/\n/g, '<br>') + '</p>';
    }

    // 进一步研究方向（deep 模式）
    if (d.future_directions && d.future_directions.length) {
      html += '<h3>进一步研究方向</h3><ul class="sum-findings">';
      d.future_directions.forEach(function (f) {
        html += '<li>' + escapeHtml(f) + '</li>';
      });
      html += '</ul>';
    }

    $('#pdfSumContent').innerHTML = html;
    var meta = d.model ? ('模型：' + prettyModelName(d.model) + ' · ' + d.tokens + ' tokens') : '';
    if (d.depth) meta += ' · ' + SUM_DEPTH_LABELS[d.depth];
    $('#pdfSumMeta').textContent = meta;
    $('#pdfSumResultWrap').hidden = false;
  }

  // ===== 图片灯箱：点击放大查看 =====
  function bindPdfImageLightbox(containerSelector) {
    var container = document.querySelector(containerSelector);
    if (!container) return;
    var imgs = container.querySelectorAll('img');
    for (var i = 0; i < imgs.length; i++) {
      imgs[i].addEventListener('click', function (e) {
        e.preventDefault();
        openPdfImageLightbox(this.src, this.alt || '');
      });
    }
  }

  function openPdfImageLightbox(src, alt) {
    if (!src) return;
    $('#pdfImgLightboxImg').src = src;
    $('#pdfImgLightboxCaption').textContent = alt || '';
    $('#pdfImgLightboxCaption').hidden = !alt;
    $('#pdfImgLightbox').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closePdfImageLightbox() {
    $('#pdfImgLightbox').hidden = true;
    $('#pdfImgLightboxImg').src = '';
    document.body.style.overflow = '';
  }

  // ===== 保存摘要 =====
  function savePdfSummary() {
    if (!pdfSumState.lastResult) { toast('还没生成摘要，没东西可存'); return; }
    var btn = $('#pdfSumSaveBtn');
    var btnHtml = btn ? btn.innerHTML : '';   // 记住原图标+文字，恢复时 innerHTML 回写（textContent 会吃掉 SVG）
    if (btn) { btn.disabled = true; btn.textContent = '保存中…'; }
    api('/api/pdf/summary/save', {
      method: 'POST',
      body: JSON.stringify({ jobId: state.pdf.jobId, summary: pdfSumState.lastResult })
    }).then(function (d) {
      if (btn) { btn.disabled = false; btn.innerHTML = btnHtml; }
      if (d.ok) {
        toast('摘要已保存到卡片库');
        if (typeof loadSummaryCards === 'function') loadSummaryCards();
      } else {
        toast('保存失败：' + (d.error || '未知错误'));
      }
    }).catch(function (e) {
      if (btn) { btn.disabled = false; btn.innerHTML = btnHtml; }
      toast('保存请求失败');
    });
  }

  // ===== 摘要卡片库 =====
  var summaryFilter = 'all';
  var summaryQuery = '';
  var summaryTagActive = '';
  var summaryAll = [];
  var summaryCurrentId = '';

  function loadSummaryCards() {
    api('/api/pdf/summaries').then(function (d) {
      if (d.ok) {
        summaryAll = d.summaries || [];
        renderSummaryCards();
        renderTodayBoard(); renderWeekReview();
        var badge = $('#navSummaryBadge');
        if (badge) {
          if ((d.summaries || []).length > 0) {
            badge.style.display = '';
            badge.textContent = d.summaries.length;
          } else {
            badge.style.display = 'none';
          }
        }
      }
    }).catch(function () {});
  }

  function renderSummaryCards() {
    var list = $('#summaryCardList');
    var empty = $('#summaryEmpty');
    if (!list) return;

    var filtered = summaryAll;
    if (summaryFilter !== 'all') {
      filtered = filtered.filter(function (s) { return s.depth === summaryFilter; });
    }
    if (summaryQuery.trim()) {
      var q = summaryQuery.trim().toLowerCase();
      filtered = filtered.filter(function (s) {
        var hay = [s.title, s.title_en, s.keywords, s.one_liner, (s.tags || []).join(' ')].join(' ').toLowerCase();
        return hay.indexOf(q) >= 0;
      });
    }
    if (summaryTagActive) {
      filtered = filtered.filter(function (s) { return (s.tags || []).indexOf(summaryTagActive) >= 0; });
    }

    renderSummaryTagFilter();

    if (!filtered.length) {
      list.innerHTML = '';
      if (empty) {
        empty.hidden = false;
        var et = empty.querySelector('.sum-empty-title');
        var ed = empty.querySelector('.sum-empty-desc');
        var narrowing = summaryQuery.trim() || summaryTagActive || summaryFilter !== 'all';
        if (et) et.textContent = narrowing ? '没有匹配的卡片' : '还没有保存的摘要';
        if (ed) ed.textContent = narrowing ? '换个关键词，或清除上方的筛选条件' : '转写完一份 PDF，切到「摘要」标签生成，点「保存」就进卡片库了';
      }
      return;
    }
    if (empty) empty.hidden = true;

    list.classList.toggle('sum-select-on', sumSelectMode);
    var depthIcons = {
      quick: '<svg class="ico-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
      standard: '<svg class="ico-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
      deep: '<svg class="ico-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/></svg>'
    };
    var depthLabels = { quick: '快速', standard: '标准', deep: '深度' };
    var depthClass = { quick: 'sum-depth-quick', standard: 'sum-depth-standard', deep: 'sum-depth-deep' };

    var html = '';
    filtered.forEach(function (s) {
      var title = s.title || s.title_en || '未命名论文';
      var year = s.year ? ' · ' + s.year : '';
      var keywords = s.keywords ? s.keywords.split(/[,，]/).slice(0, 4).map(function (k) {
        return '<span class="sum-card-kw">' + escapeHtml(k.trim()) + '</span>';
      }).join('') : '';

      var selected = sumSelected.indexOf(s.id) >= 0;
      html += '<div class="sum-card' + (selected ? ' selected' : '') + '" data-id="' + escapeHtml(s.id) + '">';
      html += '<button class="sum-card-check" data-check="' + escapeHtml(s.id) + '" aria-label="勾选这篇论文"></button>';
      html += '<div class="sum-card-header">';
      html += '<span class="sum-card-depth ' + (depthClass[s.depth] || '') + '">' + (depthIcons[s.depth] || '') + (depthLabels[s.depth] || s.depth) + '</span>';
      html += '<span class="sum-card-date">' + escapeHtml(s.created_at || '') + '</span>';
      html += '</div>';
      html += '<div class="sum-card-title">' + escapeHtml(title) + '<span class="sum-card-year">' + escapeHtml(year) + '</span></div>';
      if (s.one_liner) {
        html += '<div class="sum-card-oneliner">' + escapeHtml(s.one_liner) + '</div>';
      }
      if (keywords) {
        html += '<div class="sum-card-keywords">' + keywords + '</div>';
      }
      if (s.tags && s.tags.length) {
        html += '<div class="sum-card-tags">' + s.tags.map(function (t) {
          return '<span class="sum-card-tag"># ' + escapeHtml(t) + '</span>';
        }).join('') + '</div>';
      }
      html += '</div>';
    });
    list.innerHTML = html;

    list.querySelectorAll('.sum-card').forEach(function (card) {
      card.addEventListener('click', function () {
        // 勾选模式下点卡片 = 切换选中；普通模式 = 打开详情
        if (sumSelectMode) { toggleSumSelect(this.dataset.id); return; }
        openSummaryDetail(this.dataset.id);
      });
    });
  }

  // ===== 勾选模式 + 浮动操作条 + BibTeX 导出 + 综述草稿 =====
  var sumSelectMode = false;
  var sumSelected = [];

  function toggleSumSelect(id) {
    var idx = sumSelected.indexOf(id);
    if (idx >= 0) sumSelected.splice(idx, 1); else sumSelected.push(id);
    renderSummaryCards();
    updateSumActionBar();
  }

  function setSumSelectMode(on) {
    sumSelectMode = !!on;
    if (!sumSelectMode) { sumSelected = []; }
    var btn = $('#summarySelectToggle');
    if (btn) btn.classList.toggle('active', sumSelectMode);
    renderSummaryCards();
    updateSumActionBar();
  }

  function updateSumActionBar() {
    var bar = $('#sumActionBar');
    if (!bar) return;
    var count = sumSelected.length;
    $('#sumActionCount').textContent = '已选 ' + count + ' 篇';
    $('#sumActionReview').textContent = count > 1 ? '生成综述草稿' : '生成综述草稿（需 ≥2 篇）';
    bar.hidden = !sumSelectMode;
  }

  function downloadTextFile(text, filename) {
    var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 200);
  }

  function exportBibtex() {
    var ids = sumSelectMode && sumSelected.length ? sumSelected.slice() : null;
    api('/api/pdf/summaries/bibtex', {
      method: 'POST',
      body: JSON.stringify(ids ? { ids: ids } : {})
    }).then(function (d) {
      if (!d.ok) { toast('导出失败：' + (d.error || '未知错误')); return; }
      downloadTextFile(d.bibtex, '学术工作台-文献库.bib');
      toast('已导出 ' + d.count + ' 条 BibTeX');
    }).catch(function () { toast('导出失败：请求异常'); });
  }

  var reviewMarkdown = '';
  var reviewSources = [];

  function openReviewModal() {
    if (sumSelected.length < 2) { toast('综述至少需要勾选 2 篇论文'); return; }
    $('#reviewTopicInput').value = '';
    $('#reviewModalStatus').hidden = true;
    $('#reviewModalBody').hidden = true;
    $('#reviewCopyBtn').hidden = true;
    $('#reviewDownloadBtn').hidden = true;
    $('#reviewRunBtn').disabled = false;
    $('#reviewModal').hidden = false;
    setTimeout(function () { $('#reviewTopicInput').focus(); }, 40);
  }

  function closeReviewModal() {
    $('#reviewModal').hidden = true;
  }

  function runReview() {
    var btn = $('#reviewRunBtn');
    var status = $('#reviewModalStatus');
    btn.disabled = true;
    status.hidden = false;
    status.textContent = '正在基于 ' + sumSelected.length + ' 篇论文生成综述草稿…（约需十几秒）';
    api('/api/pdf/review', {
      method: 'POST',
      body: JSON.stringify({ ids: sumSelected.slice(), topic: $('#reviewTopicInput').value.trim() })
    }).then(function (d) {
      btn.disabled = false;
      if (!d.ok) {
        status.textContent = '生成失败：' + (d.error || '未知错误');
        return;
      }
      reviewMarkdown = d.markdown || '';
      reviewSources = d.sources || [];
      status.hidden = true;
      var body = $('#reviewModalBody');
      body.hidden = false;
      body.innerHTML = renderMarkdown(reviewMarkdown);
      linkifyCitations(body, reviewSources);
      $('#reviewCopyBtn').hidden = false;
      $('#reviewDownloadBtn').hidden = false;
      toast('综述草稿已生成（' + d.count + ' 篇 · ' + (d.model || '') + '）');
    }).catch(function () {
      btn.disabled = false;
      status.textContent = '生成失败：请求异常';
    });
  }

  function renderSummaryTagFilter() {
    var box = $('#summaryTagFilter');
    if (!box) return;
    var counts = {};
    summaryAll.forEach(function (s) {
      (s.tags || []).forEach(function (t) { counts[t] = (counts[t] || 0) + 1; });
    });
    var keys = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
    if (!keys.length) { box.innerHTML = ''; box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = '<button class="sum-tag-btn' + (summaryTagActive ? '' : ' active') + '" data-tag="">全部</button>' +
      keys.map(function (t) {
        return '<button class="sum-tag-btn' + (summaryTagActive === t ? ' active' : '') + '" data-tag="' + escapeHtml(t) + '">' +
          escapeHtml(t) + '<span class="sum-tag-count">' + counts[t] + '</span></button>';
      }).join('');
  }

  function saveSummaryTags(tags) {
    if (!summaryCurrentId) return;
    api('/api/pdf/summary/tags', {
      method: 'POST',
      body: JSON.stringify({ id: summaryCurrentId, tags: tags })
    }).then(function (d) {
      if (!d.ok) { toast('标签保存失败：' + (d.error || '')); return; }
      // 同步本地全量数据，列表与筛选立即更新
      summaryAll = summaryAll.map(function (s) {
        return s.id === summaryCurrentId ? Object.assign({}, s, { tags: d.tags }) : s;
      });
      renderSummaryCards();
      renderSummaryTagChips(d.tags);
    }).catch(function () { toast('标签保存失败'); });
  }

  function renderSummaryTagChips(tags) {
    var box = $('#summaryTagChips');
    if (!box) return;
    tags = tags || [];
    if (!tags.length) {
      box.innerHTML = '<span class="sum-tag-empty">还没有标签</span>';
      return;
    }
    box.innerHTML = tags.map(function (t) {
      return '<span class="sum-tag-chip" data-tag="' + escapeHtml(t) + '">' + escapeHtml(t) +
        '<svg class="ico-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></span>';
    }).join('');
  }

  // ===== 标签自动建议：AI 读摘要 → 3-5 个候选 → 勾选采纳 =====
  // 按卡片独立存状态（tagSuggestCache[cardId]）：切换卡片时各自的建议/加载态
  // 互不干扰，本会话内来回切也保留；请求回包只刷新当前显示的那张卡。
  var tagSuggestCache = {};   // cardId -> { loading, tags:[], selected:[idx], error }

  function suggestSummaryTags() {
    var id = summaryCurrentId;
    if (!id) return;
    var prev = tagSuggestCache[id];
    if (prev && prev.loading) return;   // 该卡已在建议中，忽略重复点击
    tagSuggestCache[id] = { loading: true, tags: [], selected: [], error: '' };
    renderTagSuggestArea();
    api('/api/pdf/summary/suggest-tags', {
      method: 'POST',
      body: JSON.stringify({ id: id })
    }).then(function (d) {
      var ok = !!(d && d.ok && (d.tags || []).length);
      tagSuggestCache[id] = {
        loading: false,
        tags: ok ? d.tags : [],
        selected: [],
        error: ok ? '' : ((d && d.error) || '未取得建议，请重试')
      };
      renderTagSuggestArea();
    }).catch(function () {
      tagSuggestCache[id] = { loading: false, tags: [], selected: [], error: '请求异常，请重试' };
      renderTagSuggestArea();
    });
  }

  // 按「当前卡片」渲染建议区（切卡时由 openSummaryDetail 调用以恢复各自状态）
  function renderTagSuggestArea() {
    var btn = $('#summaryTagAiBtn');
    var box = $('#summaryTagSuggest');
    if (!btn || !box) return;
    var entry = tagSuggestCache[summaryCurrentId];
    if (!entry) {
      btn.disabled = false;
      btn.textContent = 'AI 建议';
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    if (entry.loading) {
      btn.disabled = true;
      btn.textContent = '分析中…';
      box.hidden = false;
      box.innerHTML = '<span class="sum-tag-suggest-hint">正在读摘要内容…</span>';
      return;
    }
    btn.disabled = false;
    btn.textContent = 'AI 建议';
    box.hidden = false;
    if (!entry.tags.length) {
      box.innerHTML = '<span class="sum-tag-suggest-hint">' + escapeHtml(entry.error || '未取得建议，请重试') + '</span>';
      return;
    }
    box.innerHTML = '<span class="sum-tag-suggest-label">AI 建议</span>' +
      entry.tags.map(function (t, i) {
        var on = entry.selected.indexOf(i) >= 0;
        return '<button class="sum-tag-suggest-chip' + (on ? ' selected' : '') + '" data-si="' + i + '">' + escapeHtml(t) + '</button>';
      }).join('') +
      '<button class="sum-tag-suggest-adopt" id="sumTagAdoptBtn">采纳选中</button>' +
      '<button class="sum-tag-suggest-close" id="sumTagSuggestClose" title="收起这条建议">×</button>';
  }

  function toggleSuggestChip(i) {
    var entry = tagSuggestCache[summaryCurrentId];
    if (!entry || !entry.tags[i]) return;
    var at = entry.selected.indexOf(i);
    if (at >= 0) entry.selected.splice(at, 1); else entry.selected.push(i);
    renderTagSuggestArea();
  }

  function adoptSuggestedTags() {
    var id = summaryCurrentId;
    var entry = tagSuggestCache[id];
    if (!entry) return;
    if (!entry.selected.length) { toast('先点选要采纳的标签'); return; }
    var picked = entry.selected.map(function (i) { return entry.tags[i]; }).filter(Boolean);
    var cur = summaryAll.filter(function (s) { return s.id === id; })[0];
    var tags = (cur && cur.tags) ? cur.tags.slice() : [];
    picked.forEach(function (t) { if (tags.indexOf(t) < 0) tags.push(t); });
    if (tags.length > 12) tags = tags.slice(0, 12);
    // 已采纳的从候选移除；剩余建议保留，可继续挑
    entry.tags = entry.tags.filter(function (t) { return picked.indexOf(t) < 0; });
    entry.selected = [];
    if (!entry.tags.length) delete tagSuggestCache[id];
    renderTagSuggestArea();
    saveSummaryTags(tags);
    toast('已采纳 ' + picked.length + ' 个标签');
  }

  function closeTagSuggest() {
    delete tagSuggestCache[summaryCurrentId];
    renderTagSuggestArea();
  }

  // ===== 综述引用 [n] → 可点击跳原文卡片 =====
  function linkifyCitations(container, sources) {
    if (!container || !(sources || []).length) return;
    var map = {};
    sources.forEach(function (s) { map[String(s.n)] = s; });
    var walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null);
    var targets = [];
    var node;
    while ((node = walker.nextNode())) {
      if (/\[\d+\]/.test(node.nodeValue)) targets.push(node);
    }
    targets.forEach(function (textNode) {
      var text = textNode.nodeValue;
      var frag = document.createDocumentFragment();
      var last = 0, m;
      var re = /\[(\d+)\]/g;
      while ((m = re.exec(text))) {
        if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        var src = map[m[1]];
        var a = document.createElement(src ? 'a' : 'span');
        a.className = src ? 'review-cite' : 'review-cite review-cite-missing';
        a.textContent = m[0];
        if (src) {
          a.dataset.cardId = src.id;
          a.title = '跳转到：' + (src.title || '');
        }
        frag.appendChild(a);
        last = m.index + m[0].length;
      }
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      if (textNode.parentNode) textNode.parentNode.replaceChild(frag, textNode);
    });
  }

  // ===== 译文库：列表 / 详情 / 检索 / 删除 =====
  var transQuery = '';
  var transCurrentId = '';
  var transLoaded = false;

  function loadTranslations(force) {
    if (transLoaded && !force) return Promise.resolve(state.translations || []);
    return api('/api/pdf/translations').then(function (d) {
      state.translations = (d && d.translations) || [];
      transLoaded = true;
      renderTranslations();
      return state.translations;
    }).catch(function () {
      state.translations = [];
      renderTranslations();
      return [];
    });
  }

  function renderTranslations() {
    var list = $('#transList');
    var empty = $('#transEmpty');
    if (!list) return;
    var items = state.translations || [];
    var badge = $('#navTransBadge');
    if (badge) {
      badge.textContent = items.length;
      // 该徽标在 HTML 上带 hidden 属性，必须清属性而不是只改 style
      badge.hidden = items.length === 0;
    }
    var q = transQuery.trim().toLowerCase();
    var filtered = q ? items.filter(function (t) {
      return [t.title, t.source, t.excerpt].join(' ').toLowerCase().indexOf(q) >= 0;
    }) : items;

    if (!filtered.length) {
      list.innerHTML = '';
      if (empty) {
        empty.hidden = false;
        var et = empty.querySelector('.sum-empty-title');
        var ed = empty.querySelector('.sum-empty-desc');
        if (et) et.textContent = q ? '没有匹配的译文' : '译文库还是空的';
        if (ed) ed.textContent = q
          ? '换个关键词试试，标题、来源和正文片段都能搜'
          : '在 PDF 转写的「译文」标签翻译完全文后，点「存入译文库」，译文就会归档到这里';
      }
      return;
    }
    if (empty) empty.hidden = true;
    list.innerHTML = filtered.map(function (t, i) {
      var k = Math.max(1, Math.round((t.chars || 0) / 1000));
      return '<div class="trans-item" data-id="' + escapeHtml(t.id) + '" style="animation-delay:' + (i * 0.04) + 's">' +
        '<div class="trans-item-main">' +
          '<div class="trans-item-title">' + escapeHtml(t.title || '未命名译文') + '</div>' +
          '<div class="trans-item-meta">' + escapeHtml(t.source || '') + ' · ' + k + 'k 字 · ' + escapeHtml(t.created_at || '') + '</div>' +
          (t.excerpt ? '<div class="trans-item-excerpt">' + escapeHtml(t.excerpt) + '</div>' : '') +
        '</div>' +
        '<div class="hs-item-arrow">打开 →</div>' +
        '</div>';
    }).join('');
    list.querySelectorAll('.trans-item').forEach(function (el) {
      el.addEventListener('click', function () { openTranslationDetail(this.dataset.id); });
    });
  }

  function openTranslationDetail(id) {
    api('/api/pdf/translation/get?id=' + encodeURIComponent(id)).then(function (d) {
      if (!d.ok) { toast('打开失败：' + (d.error || '未知错误')); return; }
      var r = d.record || {};
      transCurrentId = id;
      $('#transDetailTitle').textContent = r.title || '未命名译文';
      var k = Math.max(1, Math.round((r.chars || 0) / 1000));
      $('#transDetailMeta').innerHTML =
        '<span>' + escapeHtml(r.source || '') + '</span>' +
        '<span>' + k + 'k 字</span>' +
        '<span>' + escapeHtml(r.created_at || '') + '</span>';
      // 图片仍走资源接口：沿用原任务的 job_id，旧任务图片由跨 job 回退兜住
      var box = $('#transDetailContent');
      box.innerHTML = rewritePdfImagePaths(renderMarkdown(r.markdown || ''), r.job_id || '');
      // 先切换视图再补装饰（图注编号 / 点击放大）：装饰逻辑出错不该挡住阅读
      $('#translationsListView').style.display = 'none';
      $('#translationsDetailView').style.display = '';
      try {
        numberPdfFigures(box);
        bindPdfImageLightbox('#transDetailContent');   // 该函数收选择器字符串，不是元素
      } catch (e) {
        if (window.console) console.warn('译文图注/灯箱初始化失败（不影响阅读）', e);
      }
      var sb = document.querySelector('.main-content') || document.querySelector('.main');
      if (sb) sb.scrollTop = 0;
      var tjob = r.job_id || '';
      renderXrefBar('#transXref', tjob, 'translation');
      ensureXrefData(function () { renderXrefBar('#transXref', tjob, 'translation'); });
    }).catch(function () { toast('打开失败：请求异常'); });
  }

  function closeTranslationDetail() {
    transCurrentId = '';
    $('#translationsDetailView').style.display = 'none';
    $('#translationsListView').style.display = '';
  }

  function deleteTranslation() {
    if (!transCurrentId) return;
    if (!window.confirm('从译文库移除这篇译文？转写任务里的原文不受影响。')) return;
    api('/api/pdf/translation/delete', {
      method: 'POST',
      body: JSON.stringify({ id: transCurrentId })
    }).then(function (d) {
      if (!d.ok) { toast('移除失败：' + (d.error || '未知错误')); return; }
      toast('已从译文库移除');
      closeTranslationDetail();
      loadTranslations(true);
    }).catch(function () { toast('移除失败：请求异常'); });
  }

  function saveCurrentTranslation() {
    if (!state.pdf.jobId) { toast('先转写并翻译全文，再来保存'); return; }
    var btn = $('#pdfTransSaveBtn');
    if (btn) { btn.disabled = true; btn.textContent = '保存中…'; }
    api('/api/pdf/translation/archive', {
      method: 'POST',
      body: JSON.stringify({ jobId: state.pdf.jobId })
    }).then(function (d) {
      if (btn) { btn.disabled = false; btn.textContent = '存入译文库'; }
      if (!d.ok) { toast('保存失败：' + (d.error || '未知错误')); return; }
      toast(d.replaced
        ? '译文已更新（覆盖同一任务的上一版）'
        : '译文已存入译文库（' + Math.max(1, Math.round((d.chars || 0) / 1000)) + 'k 字）');
      loadTranslations(true);   // 徽标与列表立即跟上
    }).catch(function () {
      if (btn) { btn.disabled = false; btn.textContent = '存入译文库'; }
      toast('保存失败：请求异常');
    });
  }

  // ===== 原文精读：由服务端按 jobId 生成 =====
  // 早先这套是前端分块并发跑的，只有 PDF 转写面板（当前会话有 markdown）能用 ——
  // 于是在卡片/译文里看到「还没有精读」就是个死胡同，只能回去把整篇重跑一遍。
  // 现在生成挪到 worker：给个 jobId 就读该任务的 result.md 开跑，前端只管
  // 提交 + 轮询进度（分块口径也只有服务端那一份）。
  var readTaskState = { jobId: '', source: '', total: 0, done: 0, timer: null, cancelling: false, rateBase: null };

  function fmtReadEta(seconds) {
    var s = Number(seconds) || 0;
    if (s < 60) return '不到 1 分钟';
    return '约 ' + Math.round(s / 60) + ' 分钟';
  }

  // 剩余时间：以「首次观测到进度」为基线算单段耗时，再乘剩余段数。
  // 基线不能取任务开始时刻 —— 刷新页面接手一个跑了一半的任务时，
  // 用「已跑段数 / 刚经过的几秒」会把剩余时间算得离谱地短。
  function readEtaText() {
    var st = readTaskState;
    var remain = Math.max(0, (st.total || 0) - (st.done || 0));
    if (!st.total || !remain) return '';
    var per = 25;                      // 经验值：单段约 25 秒（实测 21 段 123 秒）
    var base = st.rateBase;
    if (base && st.done > base.done) {
      per = Math.max(4, (Date.now() - base.t) / 1000 / (st.done - base.done));
    }
    var left = remain * per;
    return left < 60 ? '预计还要不到 1 分钟' : '预计还要约 ' + Math.round(left / 60) + ' 分钟';
  }

  function readIsRunning(jobId) {
    return !!(readTaskState.timer && jobId && readTaskState.jobId === jobId);
  }

  // 浮动进度卡：跨面板可见，也是「生成中」的唯一真相
  function renderReadTaskBar() {
    var bar = $('#readTaskBar');
    if (!bar) return;
    if (!readTaskState.timer) {
      bar.hidden = true;
      bar.classList.remove('is-done');
      return;
    }
    bar.hidden = false;
    bar.classList.remove('is-done');
    var pct = readTaskState.total ? Math.round(readTaskState.done / readTaskState.total * 100) : 0;
    var title = $('#readTaskTitle');
    if (title) title.textContent = '原文精读生成中';
    var fill = $('#readTaskFill');
    if (fill) fill.style.width = pct + '%';
    var pctEl = $('#readTaskPct');
    if (pctEl) pctEl.textContent = pct + '%';
    var sub = $('#readTaskSub');
    if (sub) sub.textContent = readTaskState.done + ' / ' + readTaskState.total + ' 段';
    var eta = $('#readTaskEta');
    if (eta) eta.textContent = readEtaText();
    var btn = $('#readTaskCancel');
    if (btn) {
      // 轮询每 2.5 秒会重画一次，正在取消时别把「取消中…」冲掉
      btn.textContent = readTaskState.cancelling ? '取消中…' : '取消';
      btn.disabled = !!readTaskState.cancelling;
    }
  }

  function updatePdfReadProgress() {
    // 只有当下这个 PDF 任务就是正在跑的那个，才把进度写进面板里的进度区
    if (!readIsRunning(state.pdf.jobId)) return;
    var total = readTaskState.total, done = readTaskState.done;
    var pct = total ? Math.round(done / total * 100) : 0;
    var t = $('#pdfReadProgressText');
    if (t) t.textContent = '已完成 ' + done + ' / ' + total + ' 段（' + pct + '%），后台生成中…（可以切到别的面板，跑完会提示你）';
    var fill = $('#pdfReadProgressFill');
    if (fill) fill.style.width = pct + '%';
  }

  function beginReadTask(jobId, source, total) {
    readTaskState.jobId = jobId;
    readTaskState.source = source || 'pdf';
    readTaskState.total = total || 0;
    readTaskState.done = 0;
    readTaskState.cancelling = false;
    readTaskState.rateBase = null;
    if (readTaskState.timer) clearInterval(readTaskState.timer);
    if (readTaskState.source === 'pdf') {
      $('#pdfReadEmpty').hidden = true;
      $('#pdfReadProgress').hidden = false;
      $('#pdfReadResultWrap').hidden = true;
    }
    $('#pdfReadTabBadge').hidden = false;
    renderReadTaskBar();
    updatePdfReadProgress();
    readTaskState.timer = setInterval(pollReadTask, 2500);
    pollReadTask();
  }

  // finished=true 时不是无声消失，而是先变成「已完成」再收起 —— 生成是在后台跑的，
  // 进度卡直接不见了会让人不确定到底跑完没有。
  function endReadTask(finished) {
    var lastSub = readTaskState.done + ' / ' + readTaskState.total + ' 段';
    if (readTaskState.timer) { clearInterval(readTaskState.timer); readTaskState.timer = null; }
    readTaskState.jobId = '';
    readTaskState.done = 0;
    readTaskState.cancelling = false;
    readTaskState.rateBase = null;
    $('#pdfReadTabBadge').hidden = true;
    var bar = $('#readTaskBar');
    if (finished && bar) {
      bar.hidden = false;
      bar.classList.add('is-done');
      var t = $('#readTaskTitle'); if (t) t.textContent = '原文精读已生成';
      var f = $('#readTaskFill'); if (f) f.style.width = '100%';
      var p = $('#readTaskPct'); if (p) p.textContent = '100%';
      var s = $('#readTaskSub'); if (s) s.textContent = lastSub;
      var e = $('#readTaskEta'); if (e) e.textContent = '';
      setTimeout(function () {
        if (!readTaskState.timer) { bar.hidden = true; bar.classList.remove('is-done'); }
      }, 1900);
    } else {
      renderReadTaskBar();
    }
    refreshVisibleXref();   // 关联条上的「精读生成中…」要跟着复原
  }

  function pollReadTask() {
    var jobId = readTaskState.jobId;
    if (!jobId) return;
    api('/api/pdf/reading/status?jobId=' + encodeURIComponent(jobId)).then(function (d) {
      if (!readTaskState.jobId || readTaskState.jobId !== jobId) return;
      if (d && typeof d.done === 'number') {
        readTaskState.done = d.done;
        // 首次拿到非零进度时定为速率基线（刷新后接手一个跑了一半的任务也不会算错）
        if (!readTaskState.rateBase && d.done > 0) {
          readTaskState.rateBase = { t: Date.now(), done: d.done };
        }
      }
      if (d && d.total) readTaskState.total = d.total;
      renderReadTaskBar();
      updatePdfReadProgress();
      refreshVisibleXref();   // 关联条上的「精读生成中 3/19」跟着走
      var st = (d && d.status) || 'none';
      if (st === 'running') return;
      var src = readTaskState.source;
      var err = (d && d.error) || '';
      endReadTask(st === 'done');
      if (st === 'done') onReadTaskDone(jobId, src, (d && d.failed) || 0);
      else if (st === 'cancelled') onReadTaskCancelled(src);
      else if (st === 'error') onReadTaskFail(src, err);
      else onReadTaskFail(src, '任务状态丢了（服务可能重启过），请再点一次');
    }).catch(function () { /* 轮询抖一下不打断，下一轮继续 */ });
  }

  function onReadTaskDone(jobId, src, failed) {
    loadReadings(true).then(function () {
      var hit = findReadingByJob(jobId);
      var sizeTxt = hit ? Math.max(1, Math.round((hit.chars || 0) / 1000)) + 'k 字' : '';
      if (src === 'pdf' && state.pdf.jobId === jobId) {
        api('/api/pdf/reading?jobId=' + encodeURIComponent(jobId)).then(function (d) {
          if (d && d.exists) showPdfReadingResult(d.markdown);
          updateReadArchivedTip();
        });
      } else if (hit) {
        // 从卡片/译文那边点起来的：直接把生成好的精读打开给他
        switchPanel('readings');
        openReadingDetail(hit.id);
      }
      var msg = hit ? ('精读已生成并存进精读库（' + sizeTxt + '）') : '精读已生成';
      if (failed > 0) msg += '，其中 ' + failed + ' 段没成功（已保留原文，可重新生成）';
      toast(msg);
    });
  }

  function onReadTaskFail(src, msg) {
    toast('精读生成失败：' + (msg || '未知错误'));
    if (src === 'pdf' && state.pdf.jobId) {
      $('#pdfReadProgress').hidden = true;
      $('#pdfReadEmpty').hidden = false;
      $('#pdfReadNote').textContent = msg || '';
    }
  }

  function onReadTaskCancelled(src) {
    toast('已取消精读生成');
    if (src === 'pdf' && state.pdf.jobId) {
      $('#pdfReadProgress').hidden = true;
      $('#pdfReadResultWrap').hidden = true;
      $('#pdfReadEmpty').hidden = false;
      checkPdfReadingCache();
    }
  }

  function submitReadTask(jobId, source) {
    if (!jobId) { toast('这篇没有关联的转写任务'); return; }
    if (readIsRunning(jobId)) { toast('这篇正在生成中'); return; }
    if (readTaskState.timer) { toast('还有一个精读任务在跑，等它完成或先取消'); return; }
    api('/api/pdf/reading/generate', {
      method: 'POST',
      body: JSON.stringify({ jobId: jobId })
    }).then(function (d) {
      if (!d || !d.ok) { toast((d && d.error) || '无法开始生成'); return; }
      beginReadTask(jobId, source, d.total);
      if (d.started) toast('开始生成原文精读：共 ' + d.total + ' 段，可以切去干别的，跑完我会告诉你');
      else toast('这篇之前已经在生成，接着看进度');
    }).catch(function () { toast('提交失败：请求异常'); });
  }

  function cancelReadTask() {
    var jobId = readTaskState.jobId;
    if (!jobId) return;
    readTaskState.cancelling = true;
    renderReadTaskBar();
    api('/api/pdf/reading/cancel', { method: 'POST', body: JSON.stringify({ jobId: jobId }) })
      .then(function (d) {
        if (!d || !d.ok) {
          toast((d && d.error) || '取消失败');
          readTaskState.cancelling = false;
          renderReadTaskBar();
        }
        // 成功就不用自己收尾：下一轮轮询看到 cancelled 会收掉浮条
      })
      .catch(function () {
        toast('取消失败：请求异常');
        readTaskState.cancelling = false;
        renderReadTaskBar();
      });
  }

  // 「还没有精读」的一键入口：确认后直接就地生成（不必回 PDF 转写重跑）
  function generateReadingFor(jobId, title) {
    if (!jobId) { toast('这篇没有关联的转写任务'); return; }
    if (readIsRunning(jobId)) { toast('这篇正在生成中：' + readTaskState.done + ' / ' + readTaskState.total + ' 段'); return; }
    if (readTaskState.timer) { toast('还有一个精读任务在跑，等它完成或先取消'); return; }
    api('/api/pdf/reading/plan?jobId=' + encodeURIComponent(jobId)).then(function (p) {
      if (!p || !p.ok) { toast((p && p.error) || '无法生成：读不到这篇的转写结果'); return; }
      var label = title ? ('《' + String(title).slice(0, 32) + '》') : '这篇';
      var msg = '为' + label + '生成原文精读？\n\n' +
        '共 ' + p.total + ' 段，预计 ' + fmtReadEta(p.seconds) + '，' +
        '会调用 ' + p.total + ' 次模型。生成时可以切去干别的，跑完自动存进精读库。';
      if (!window.confirm(msg)) return;
      submitReadTask(jobId, 'xref');
    }).catch(function () { toast('读取预估失败：请求异常'); });
  }

  function showReadPlan(jobId) {
    api('/api/pdf/reading/plan?jobId=' + encodeURIComponent(jobId)).then(function (p) {
      $('#pdfReadEmpty').hidden = false;
      $('#pdfReadProgress').hidden = true;
      $('#pdfReadResultWrap').hidden = true;
      $('#pdfReadNote').textContent = (p && p.ok && p.total)
        ? '全文共 ' + p.total + ' 段，预计 ' + fmtReadEta(p.seconds) + '。生成时可以切去干别的，跑完自动存进精读库。'
        : ((p && p.error) || '还没有可精读的正文，先把 PDF 转写完');
    }).catch(function () {});
  }

  function checkPdfReadingCache() {
    var jobId = state.pdf.jobId;
    if (!jobId) return;
    if (readIsRunning(jobId)) {   // 本地已知在跑：回到进度态
      $('#pdfReadEmpty').hidden = true;
      $('#pdfReadProgress').hidden = false;
      $('#pdfReadResultWrap').hidden = true;
      updatePdfReadProgress();
      return;
    }
    api('/api/pdf/reading?jobId=' + encodeURIComponent(jobId)).then(function (d) {
      if (d && d.exists && d.markdown) { showPdfReadingResult(d.markdown); return; }
      // 没有现成的：先看服务端是不是还在跑（页面刷新过也能接上），否则报预估
      api('/api/pdf/reading/status?jobId=' + encodeURIComponent(jobId)).then(function (s) {
        if (s && s.status === 'running') {
          beginReadTask(jobId, 'pdf', s.total);
          readTaskState.done = s.done || 0;
          renderReadTaskBar();
          updatePdfReadProgress();
          return;
        }
        showReadPlan(jobId);
      }).catch(function () { showReadPlan(jobId); });
    }).catch(function () {});
  }

  function startPdfReading() {
    if (!state.pdf.jobId) { toast('先转写完，再做这一步'); return; }
    submitReadTask(state.pdf.jobId, 'pdf');
  }

  function cancelPdfReading() { cancelReadTask(); }

  // 精读正文里「原文 / 译文 / 解读」三种段落要分层，但 LLM 输出的是 Markdown
  // 的 **解读** 加粗，渲染后是 <p><strong>解读</strong> …</p>。这里在渲染结果上
  // 再加工一层：换成带 class 的段落，样式表就能给三级不同的视觉权重。
  function decorateReadingHtml(html) {
    return html
      .replace(/<p><strong>(原文|译文|解读)<\/strong>[:：]?\s*<\/p>/g, '')
      .replace(/<p><strong>解读<\/strong>[:：]?\s*/g, '<p class="rd-note">')
      .replace(/<p><strong>译文<\/strong>[:：]?\s*/g, '<p class="rd-zh">')
      .replace(/<p><strong>原文<\/strong>[:：]?\s*/g, '<p class="rd-src">');
  }

  function renderPdfReadingInto(markdown) {
    var html = decorateReadingHtml(rewritePdfImagePaths(renderMarkdown(markdown), state.pdf.jobId));
    var box = $('#pdfReadContent');
    box.innerHTML = html;
    numberPdfFigures(box);
  }

  function showPdfReadingResult(markdown) {
    if (!markdown || !markdown.trim()) { $('#pdfReadEmpty').hidden = false; return; }
    $('#pdfReadEmpty').hidden = true;
    $('#pdfReadProgress').hidden = true;
    renderPdfReadingInto(markdown);
    $('#pdfReadResultWrap').hidden = false;
    updateReadArchivedTip();
  }

  function updateReadArchivedTip() {
    var tip = $('#pdfReadArchivedTip');
    if (!tip) return;
    var hit = findReadingByJob(state.pdf.jobId);
    tip.hidden = !hit;
    tip.textContent = hit ? '已存入精读库' : '';
  }

  function copyCurrentReading() {
    var md = $('#pdfReadContent') ? $('#pdfReadContent').innerText : '';
    if (!md) { toast('还没有精读内容'); return; }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(md).then(function () { toast('已复制精读全文'); });
    }
  }

  // ===== 精读库：列表 / 详情 / 检索 / 删除 =====
  var readQuery = '';
  var readCurrentId = '';
  var readLoaded = false;

  function loadReadings(force) {
    if (readLoaded && !force) return Promise.resolve(state.readings || []);
    return api('/api/pdf/readings').then(function (d) {
      state.readings = (d && d.readings) || [];
      readLoaded = true;
      renderReadings();
      return state.readings;
    }).catch(function () {
      state.readings = [];
      readLoaded = true;
      renderReadings();
      return [];
    });
  }

  function renderReadings() {
    var list = $('#readList');
    var empty = $('#readEmpty');
    if (!list) return;
    var items = state.readings || [];
    var badge = $('#navReadingBadge');
    if (badge) {
      badge.textContent = items.length;
      badge.hidden = items.length === 0;
    }
    var q = readQuery.trim().toLowerCase();
    var filtered = q ? items.filter(function (t) {
      return [t.title, t.source, t.excerpt].join(' ').toLowerCase().indexOf(q) >= 0;
    }) : items;

    if (!filtered.length) {
      list.innerHTML = '';
      if (empty) {
        empty.hidden = false;
        var et = empty.querySelector('.sum-empty-title');
        var ed = empty.querySelector('.sum-empty-desc');
        if (et) et.textContent = q ? '没有匹配的精读' : '精读库还是空的';
        if (ed) ed.textContent = q
          ? '换个关键词试试，标题、来源和正文片段都能搜'
          : '在 PDF 转写的「精读」标签生成精读长文，生成完会自动归档到这里';
      }
      return;
    }
    if (empty) empty.hidden = true;
    list.innerHTML = filtered.map(function (t, i) {
      var k = Math.max(1, Math.round((t.chars || 0) / 1000));
      return '<div class="trans-item" data-id="' + escapeHtml(t.id) + '" style="animation-delay:' + (i * 0.04) + 's">' +
        '<div class="trans-item-main">' +
          '<div class="trans-item-title">' + escapeHtml(t.title || '未命名精读') + '</div>' +
          '<div class="trans-item-meta">' + escapeHtml(t.source || '') + ' · ' + k + 'k 字 · ' + escapeHtml(t.created_at || '') + '</div>' +
          (t.excerpt ? '<div class="trans-item-excerpt">' + escapeHtml(t.excerpt) + '</div>' : '') +
        '</div>' +
        '<div class="hs-item-arrow">打开 →</div>' +
        '</div>';
    }).join('');
    list.querySelectorAll('.trans-item').forEach(function (el) {
      el.addEventListener('click', function () { openReadingDetail(this.dataset.id); });
    });
  }

  function openReadingDetail(id) {
    api('/api/pdf/reading/get?id=' + encodeURIComponent(id)).then(function (d) {
      if (!d.ok) { toast('打开失败：' + (d.error || '未知错误')); return; }
      var r = d.record || {};
      readCurrentId = id;
      $('#readDetailTitle').textContent = r.title || '未命名精读';
      var k = Math.max(1, Math.round((r.chars || 0) / 1000));
      $('#readDetailMeta').innerHTML =
        '<span>' + escapeHtml(r.source || '') + '</span>' +
        '<span>' + k + 'k 字</span>' +
        '<span>' + escapeHtml(r.created_at || '') + '</span>';
      var box = $('#readDetailContent');
      box.innerHTML = decorateReadingHtml(rewritePdfImagePaths(renderMarkdown(r.markdown || ''), r.job_id || ''));
      $('#readingsListView').style.display = 'none';
      $('#readingsDetailView').style.display = '';
      try {
        numberPdfFigures(box);
        bindPdfImageLightbox('#readDetailContent');
      } catch (e) {
        if (window.console) console.warn('精读图注/灯箱初始化失败（不影响阅读）', e);
      }
      renderXrefBar('#readXref', r.job_id || '', 'reading');
      var sb = document.querySelector('.main-content') || document.querySelector('.main');
      if (sb) sb.scrollTop = 0;
    }).catch(function () { toast('打开失败：请求异常'); });
  }

  function closeReadingDetail() {
    readCurrentId = '';
    $('#readingsDetailView').style.display = 'none';
    $('#readingsListView').style.display = '';
  }

  function deleteReading() {
    if (!readCurrentId) return;
    if (!window.confirm('从精读库移除这篇精读？转写任务里的原文件不受影响。')) return;
    api('/api/pdf/reading/delete', {
      method: 'POST',
      body: JSON.stringify({ id: readCurrentId })
    }).then(function (d) {
      if (!d.ok) { toast('移除失败：' + (d.error || '未知错误')); return; }
      toast('已从精读库移除');
      closeReadingDetail();
      loadReadings(true);
    }).catch(function () { toast('移除失败：请求异常'); });
  }

  // ===== 四方互链：摘要卡片 ↔ 译文 ↔ 原文精读 ↔ 原文 PDF =====
  // 用 jobId 做钥匙：摘要卡的 jobId、译文的 job_id、精读的 job_id 指向同一次转写任务。
  function findSummaryByJob(jobId) {
    if (!jobId) return null;
    for (var i = 0; i < summaryAll.length; i++) {
      if (summaryAll[i].jobId === jobId) return summaryAll[i];
    }
    return null;
  }

  function findTranslationByJob(jobId) {
    if (!jobId) return null;
    var list = state.translations || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].job_id === jobId) return list[i];
    }
    return null;
  }

  function findReadingByJob(jobId) {
    if (!jobId) return null;
    var list = state.readings || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].job_id === jobId) return list[i];
    }
    return null;
  }

  // 关联条需要的三个列表：摘要卡已随卡片库加载，译文/精读按需补
  function ensureXrefData(cb) {
    var waits = [];
    if (!transLoaded) waits.push(loadTranslations());
    if (!readLoaded) waits.push(loadReadings());
    if (!waits.length) { cb(); return; }
    Promise.all(waits).then(function () { cb(); }, function () { cb(); });
  }

  function renderXrefBar(sel, jobId, current) {
    var el = $(sel);
    if (!el) return;
    el.dataset.jobId = jobId || '';
    var hasSummary = !!findSummaryByJob(jobId);
    var hasTrans = !!findTranslationByJob(jobId);
    var hasRead = !!findReadingByJob(jobId);
    var busyRead = readIsRunning(jobId);
    function btn(kind, label, on, hint, busy) {
      var cls = 'xref-btn' + (kind === current ? ' is-current'
        : (busy ? ' is-busy' : (on ? ' is-on' : ' is-off')));
      var title = kind === current ? '你已经在这里了'
        : (busy ? '正在生成，点一下看进度'
          : (on ? hint : hint + '（还没有，点一下可以直接生成）'));
      return '<button class="' + cls + '" data-xref="' + kind + '" title="' + escapeHtml(title) + '">' +
        escapeHtml(label) + '</button>';
    }
    // 「还没有」时按钮文案直接说「生成原文精读」——用户一眼就知道点它能补齐，
    // 不必再回 PDF 转写把整篇重跑一遍
    var readLabel = busyRead
      ? ('精读生成中 ' + readTaskState.done + '/' + readTaskState.total)
      : (hasRead ? '原文精读' : '生成原文精读');
    el.innerHTML = '<span class="xref-label">关联</span>' +
      btn('summary', '精读卡片', hasSummary, '跳到这篇的摘要卡片') +
      btn('translation', '译文', hasTrans, '跳到这篇的全文译文') +
      btn('reading', readLabel, hasRead, '跳到这篇的精读长文', busyRead) +
      '<button class="xref-btn xref-pdf" data-xref="pdf" title="在默认浏览器（Edge）里打开这篇的原文 PDF">原文 PDF ↗</button>';
  }

  // 精读任务进度一变，把当前显示着的关联条也刷一遍（按钮上的进度要动）
  function refreshVisibleXref() {
    [['#summaryXref', 'summary'], ['#transXref', 'translation'], ['#readXref', 'reading']].forEach(function (m) {
      var el = $(m[0]);
      if (el && el.dataset.jobId) renderXrefBar(m[0], el.dataset.jobId, m[1]);
    });
  }

  function bindXrefBar(sel) {
    var el = $(sel);
    if (!el) return;
    el.addEventListener('click', function (e) {
      var btn = e.target.closest('.xref-btn');
      if (!btn) return;
      onXrefClick(el.dataset.jobId || '', btn.dataset.xref);
    });
  }

  function onXrefClick(jobId, target) {
    if (target === 'pdf') { openOriginalPdf(jobId); return; }
    if (!jobId) {
      toast('这篇还没有转写任务（只有标题和摘要），先在 PDF 转写里转一次原文');
      return;
    }
    if (target === 'summary') {
      var s = findSummaryByJob(jobId);
      if (!s) { toast('这篇还没有摘要卡片：转写后在「摘要」标签生成，点「保存」即入卡片库'); return; }
      switchPanel('summaries');
      openSummaryDetail(s.id);
      return;
    }
    if (target === 'translation') {
      var t = findTranslationByJob(jobId);
      if (!t) { toast('这篇译文还没进译文库：转写后翻译全文，点「存入译文库」'); return; }
      switchPanel('translations');
      openTranslationDetail(t.id);
      return;
    }
    if (target === 'reading') {
      var r = findReadingByJob(jobId);
      if (r) {
        switchPanel('readings');
        openReadingDetail(r.id);
        return;
      }
      // 还没有 → 不让他回 PDF 转写重跑，就地生成（确认后开始）
      generateReadingFor(jobId, crossLinkTitle(jobId));
    }
  }

  function crossLinkTitle(jobId) {
    var hit = findSummaryByJob(jobId) || findTranslationByJob(jobId);
    return hit ? (hit.title || hit.title_en || '') : '';
  }

  function openOriginalPdf(jobId) {
    if (!jobId) { toast('这篇没有关联的转写任务，找不到原文 PDF'); return; }
    // 由 worker 以 application/pdf 回原件，浏览器（Edge）里直接内嵌打开
    window.open('/api/pdf/original?jobId=' + encodeURIComponent(jobId), '_blank');
  }

  function openSummaryDetail(id) {
    api('/api/pdf/summary?id=' + encodeURIComponent(id)).then(function (d) {
      if (!d.ok) { toast('加载失败：' + (d.error || '')); return; }
      var record = d.record || {};
      var summary = record.summary || {};

      var title = record.title || record.title_en || '未命名论文';
      $('#summaryDetailTitle').textContent = title + (record.year ? ' · ' + record.year : '');
      summaryCurrentId = id;
      renderSummaryTagChips(record.tags || []);
      // 恢复这张卡自己的建议状态（加载中 / 已出建议 / 无），互不串台
      renderTagSuggestArea();

      var container = $('#summaryDetailContent');
      if (container) {
        renderSummaryToElement(summary, container);
      }

      $('#summariesListView').style.display = 'none';
      $('#summariesDetailView').style.display = '';
      renderCardJournalMentions(record, container);
      // 关联条先按已有数据渲染一次，译文库/精读库列表到位后再刷一遍，
      // 免得列表还没加载时把「已有译文」误判成「还没有」
      var jid = record.jobId || '';
      renderXrefBar('#summaryXref', jid, 'summary');
      ensureXrefData(function () { renderXrefBar('#summaryXref', jid, 'summary'); });
    }).catch(function () { toast('加载失败'); });
  }

  // ===== 摘要 ↔ 日志互链：卡片详情显示「日志提及」；日志文本渲染 [[card:标题]] =====
  function renderCardJournalMentions(record, container) {
    if (!container) return;
    var old = container.querySelector('.sum-journal-mentions');
    if (old) old.remove();
    var title = record.title || record.title_en || '';
    if (!title) return;
    var tLower = title.toLowerCase();
    var hits = (state.journal || []).filter(function (j) {
      return (j.content || '').toLowerCase().indexOf(tLower) >= 0;
    });
    var box = document.createElement('div');
    box.className = 'sum-journal-mentions';
    if (hits.length) {
      box.innerHTML = '<div class="sum-mentions-head">日志提及（' + hits.length + '）</div>' +
        hits.slice(0, 3).map(function (j) {
          return '<div class="sum-mention-item"><span class="sum-mention-date">' + escapeHtml(j.date || j.created || '') + '</span>' +
            escapeHtml(String(j.content || '').slice(0, 80)) + '</div>';
        }).join('');
    } else {
      box.innerHTML = '<div class="sum-mentions-head">日志提及</div>' +
        '<div class="sum-mention-item sum-mention-empty">研究日志里还没写过这篇。去日志里用 [[card:' + escapeHtml(title) + ']] 引用它吧</div>';
    }
    container.appendChild(box);
  }

  function renderJournalText(text) {
    var esc = escapeHtml(String(text || ''));
    // [[card:标题]] → 卡片引用链接（点击跳转摘要卡片并打开详情）
    return esc.replace(/\[\[card:([^\]]+)\]\]/g, function (_, title) {
      return '<a class="journal-card-link" data-card-title="' + title + '" href="javascript:void(0)">' + title + '</a>';
    });
  }

  function jumpToCard(title) {
    var t = String(title || '').trim().toLowerCase();
    var hit = null;
    for (var i = 0; i < summaryAll.length; i++) {
      var s = summaryAll[i];
      var a = (s.title || '').toLowerCase();
      var b = (s.title_en || '').toLowerCase();
      if ((a && (a === t || a.indexOf(t) >= 0)) || (b && (b === t || b.indexOf(t) >= 0))) { hit = s; break; }
    }
    if (!hit) { toast('卡片库里没找到「' + title + '」'); return; }
    switchPanel('summaries');
    openSummaryDetail(hit.id);
  }

  // ===== 专注（番茄钟）=====
  // 计时用「结束时间戳」而不是「每秒减 1」：标签页切到后台时浏览器会把 setInterval
  // 降频甚至暂停，减 1 的算法会让计时越来越慢（用户会以为 25 分钟到了、其实还早）。
  // 进行中的一轮同时写进 localStorage，刷新/关标签都能接着跑（此前刷新即丢）。
  var FOCUS_PRESETS = [15, 25, 45, 60];
  var FOCUS_MIN_MINUTES = 1;
  var FOCUS_MAX_MINUTES = 180;
  var FOCUS_BREAK_SEC = 5 * 60;
  var FOCUS_LOG_KEY = 'wb_focus_log';
  var FOCUS_STATE_KEY = 'wb_focus_state';
  var FOCUS_PRESET_KEY = 'wb_focus_preset';
  var FOCUS_LOG_MAX = 200;
  var FOCUS_TICK_MS = 250;   // 刷新频率：只影响数字与环的顺滑度，不影响计时准确性

  var pomoCounts = {};
  try { pomoCounts = JSON.parse(localStorage.getItem('wb_pomo_counts') || '{}') || {}; } catch (e) { pomoCounts = {}; }

  var focusPreset = 25;
  var focusAudioContext = null;
  var focusNotificationRegistration = null;
  try {
    var savedPreset = parseInt(localStorage.getItem(FOCUS_PRESET_KEY) || '', 10);
    if (Number.isInteger(savedPreset) && savedPreset >= FOCUS_MIN_MINUTES && savedPreset <= FOCUS_MAX_MINUTES) focusPreset = savedPreset;
  } catch (e) {}

  var focusState = {
    mode: 'focus', totalSec: focusPreset * 60,
    endAt: 0, leftMs: focusPreset * 60000,
    paused: false, running: false, done: false,
    todoId: null, text: '', startedAt: 0, interval: null
  };

  function pomoDayKey(d) {
    var dt = d || new Date();
    return 'wb_pomo_minutes_' + dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2) + '-' + ('0' + dt.getDate()).slice(-2);
  }

  function pomoMinutesOn(d) {
    return Number(JSON.parse(localStorage.getItem('wb_minutes_by_day') || '{}')[pomoDayKey(d)]) || 0;
  }
  function addFocusMinutes(minutes) {
    var days = JSON.parse(localStorage.getItem('wb_minutes_by_day') || '{}');
    days[pomoDayKey()] = pomoMinutesOn() + minutes;
    localStorage.setItem('wb_minutes_by_day',JSON.stringify(days));
  }

  // ---------- 记录（单次明细，用于「近 7 天」与记录列表）----------
  function focusLogAll() {
    try {
      var v = JSON.parse(localStorage.getItem(FOCUS_LOG_KEY) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }

  function focusLogAdd(entry) {
    var list = focusLogAll();
    list.unshift(entry);
    if (list.length > FOCUS_LOG_MAX) list = list.slice(0, FOCUS_LOG_MAX);
    try { localStorage.setItem(FOCUS_LOG_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function focusIsSameDay(ts, d) {
    if (!ts) return false;
    var a = new Date(ts), b = d || new Date();
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  // ---------- 计时核心 ----------
  function focusRemainingMs() {
    if (!focusState.running) return Math.max(0, focusState.leftMs);
    return Math.max(0, focusState.endAt - Date.now());
  }

  function fmtClock(ms) {
    var s = Math.ceil(Math.max(0, ms) / 1000);
    var m = Math.floor(s / 60), r = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  }

  function focusIsActive() {
    return !!(focusState.running || focusState.paused);
  }

  function focusPersist() {
    try {
      localStorage.setItem(FOCUS_STATE_KEY, JSON.stringify({
        mode: focusState.mode, totalSec: focusState.totalSec,
        endAt: focusState.endAt, leftMs: focusState.leftMs,
        paused: focusState.paused, todoId: focusState.todoId,
        text: focusState.text, startedAt: focusState.startedAt
      }));
    } catch (e) {}
  }

  function focusUnpersist() {
    try { localStorage.removeItem(FOCUS_STATE_KEY); } catch (e) {}
  }

  function focusStartTicker() {
    if (focusState.interval) clearInterval(focusState.interval);
    focusState.interval = setInterval(focusTick, FOCUS_TICK_MS);
  }

  function focusStopTicker() {
    if (focusState.interval) { clearInterval(focusState.interval); focusState.interval = null; }
  }

  function focusTick() {
    if (!focusState.running) return;
    if (focusRemainingMs() <= 0) { focusComplete(false); return; }
    focusPaint();
    focusSyncBadge();
  }

  function focusUnlockAudio() {
    var AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    try {
      if (!focusAudioContext) focusAudioContext = new AudioCtor();
      if (focusAudioContext.state === 'suspended') focusAudioContext.resume().catch(function () {});
    } catch (e) {}
  }

  function focusRegisterNotificationWorker() {
    if (!focusNotificationRegistration && 'serviceWorker' in navigator) {
      focusNotificationRegistration = navigator.serviceWorker.register('./sw.js').catch(function () { return null; });
    }
    return focusNotificationRegistration;
  }

  function focusRequestNotificationPermission() {
    if (!('Notification' in window) || Notification.permission !== 'default') return;
    try { Promise.resolve(Notification.requestPermission()).catch(function () {}); } catch (e) {}
  }

  function focusPlayAlarm() {
    var ctx = focusAudioContext;
    if (!ctx) return;
    var play = function () {
      if (ctx.state !== 'running') return;
      var startAt = ctx.currentTime + 0.05;
      // 三组短和弦，约 5 秒后自动结束；用户无需额外安装音频文件。
      [0, 1.65, 3.3].forEach(function (offset) {
        [880, 1174, 880].forEach(function (frequency, index) {
          var begins = startAt + offset + index * 0.32;
          var oscillator = ctx.createOscillator();
          var gain = ctx.createGain();
          oscillator.type = 'sine';
          oscillator.frequency.setValueAtTime(frequency, begins);
          gain.gain.setValueAtTime(0.0001, begins);
          gain.gain.linearRampToValueAtTime(0.16, begins + 0.035);
          gain.gain.exponentialRampToValueAtTime(0.0001, begins + 0.32);
          oscillator.connect(gain);
          gain.connect(ctx.destination);
          oscillator.start(begins);
          oscillator.stop(begins + 0.34);
        });
      });
    };
    try {
      if (ctx.state === 'suspended') ctx.resume().then(play).catch(function () {});
      else play();
    } catch (e) {}
  }

  function focusNotifyCompletion(isBreak, minutes) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    var title = isBreak ? '休息时间结束' : '专注时间到了';
    var options = {
      body: isBreak ? '休息结束，可以开始下一轮专注。' : ('本轮 ' + minutes + ' 分钟专注已完成。'),
      icon: 'icon-192.png', tag: 'academic-focus-complete', renotify: true
    };
    var showFallback = function () {
      try { new Notification(title, options); } catch (e) {}
    };
    if ('serviceWorker' in navigator) {
      focusRegisterNotificationWorker();
      navigator.serviceWorker.ready.then(function (registration) {
        return registration.showNotification(title, options);
      }).catch(showFallback);
    } else showFallback();
  }

  function focusBegin(mode, todoId, text) {
    mode = mode || 'focus';
    focusUnlockAudio();
    focusRequestNotificationPermission();
    var totalSec = mode === 'break' ? FOCUS_BREAK_SEC : focusPreset * 60;
    focusStopTicker();
    focusState = {
      mode: mode, totalSec: totalSec,
      endAt: Date.now() + totalSec * 1000, leftMs: totalSec * 1000,
      paused: false, running: true, done: false,
      todoId: todoId || null, text: text || '',
      startedAt: Date.now(), interval: null
    };
    focusPersist();
    focusStartTicker();
    focusRenderAll();
    return totalSec;
  }

  function focusApplyPreset(minutes) {
    if (focusIsActive()) { toast('这一轮进行中，结束后再改时长'); return false; }
    minutes = Number(minutes);
    if (!Number.isInteger(minutes) || minutes < FOCUS_MIN_MINUTES || minutes > FOCUS_MAX_MINUTES) {
      toast('请输入 1–180 之间的整数分钟');
      return false;
    }
    focusPreset = minutes;
    try { localStorage.setItem(FOCUS_PRESET_KEY, String(focusPreset)); } catch (e) {}
    if (!focusState.done) { focusState.totalSec = focusPreset * 60; focusState.leftMs = focusPreset * 60000; }
    focusRenderAll();
    return true;
  }

  function focusApplyCustomTime() {
    var input = $('#focusCustomMinutes');
    if (!input) return;
    var minutes = Number(input.value);
    if (focusApplyPreset(minutes)) toast('本轮专注时长已设为 ' + focusPreset + ' 分钟');
    else input.focus();
  }

  function focusStart() {
    if (focusIsActive()) { toast('已经有一轮在进行了'); return; }
    var sel = $('#focusTaskSelect');
    var todoId = sel && sel.value ? parseInt(sel.value, 10) : null;
    var t = todoId ? todoById(todoId) : null;
    var kind = t ? '专注' : '自由专注';
    var sec = focusBegin('focus', todoId, t ? t.text : '');
    toast(kind + '开始，' + (sec / 60) + ' 分钟');
  }

  // 从待办卡上的「专注」按钮进来：带着那条待办开始
  function startPomo(id) {
    var t = todoById(id);
    if (!t) return;
    if (focusIsActive()) { toast('已经有一轮在跑了，先结束它'); return; }
    focusBegin('focus', id, t.text);
    var sel = $('#focusTaskSelect');
    if (sel) sel.value = String(id);
    toast('开始专注：' + (t.text.length > 16 ? t.text.slice(0, 16) + '…' : t.text));
  }

  function focusPause() {
    if (!focusState.running) return;
    focusState.leftMs = focusRemainingMs();
    focusState.paused = true;
    focusState.running = false;
    focusStopTicker();
    focusPersist();
    focusRenderAll();
  }

  function focusResume() {
    if (!focusState.paused) return;
    focusUnlockAudio();
    focusState.endAt = Date.now() + focusState.leftMs;
    focusState.paused = false;
    focusState.running = true;
    focusPersist();
    focusStartTicker();
    focusRenderAll();
  }

  // 放弃：把已经专注的那部分记进记录（诚实记录，但不算「完成」）
  function focusGiveUp() {
    if (!focusIsActive()) return;
    var st = focusState;
    var spentSec = Math.max(0, (st.totalSec * 1000 - focusRemainingMs()) / 1000);
    var minutes = Math.round(spentSec / 60);
    if (minutes >= 1) {
      if (st.mode === 'focus') {
        try { addFocusMinutes(minutes); } catch (e) {}
      }
      focusLogAdd({
        id: 'f' + Date.now(), mode: st.mode, start: st.startedAt, end: Date.now(),
        minutes: minutes, todoId: st.todoId, text: st.text, completed: false
      });
    }
    focusStopTicker();
    focusUnpersist();
    var wasMin = minutes;
    resetFocusState();
    focusRenderAll();
    renderWeekReview();
    toast(minutes >= 1 ? ('已放弃，' + wasMin + ' 分钟记入专注流水') : '已放弃本轮');
  }

  function resetFocusState() {
    focusState = {
      mode: 'focus', totalSec: focusPreset * 60,
      endAt: 0, leftMs: focusPreset * 60000,
      paused: false, running: false, done: false,
      todoId: null, text: '', startedAt: 0, interval: null
    };
  }

  // silent=true 用于「页面关着时已经跑完」的补记（不弹完成动画）
  function focusComplete(silent) {
    var st = focusState;
    var spentSec = st.running
      ? Math.max(0, (Date.now() - st.startedAt) / 1000)
      : Math.max(0, (st.totalSec * 1000 - st.leftMs) / 1000);
    var minutes = Math.max(1, Math.round(spentSec / 60));
    var isBreak = st.mode === 'break';

    focusLogAdd({
      id: 'f' + Date.now(), mode: st.mode, start: st.startedAt, end: Date.now(),
      minutes: minutes, todoId: st.todoId, text: st.text, completed: true
    });
    if (!isBreak) {
      try { addFocusMinutes(minutes); } catch (e) {}
      if (st.todoId) {
        pomoCounts[st.todoId] = (pomoCounts[st.todoId] || 0) + 1;
        try { localStorage.setItem('wb_pomo_counts', JSON.stringify(pomoCounts)); } catch (e) {}
      }
    }
    focusStopTicker();
    focusUnpersist();

    // 保留完成态，确保切回页面时仍能看到结果；补记历史完成时不播放动画和声音。
    focusState = {
      mode: st.mode, totalSec: st.totalSec,
      endAt: 0, leftMs: 0, paused: false, running: false, done: true,
      todoId: st.todoId, text: st.text, startedAt: st.startedAt,
      interval: null, lastMinutes: minutes
    };
    if (silent) focusLastDone = true;
    focusRenderAll();
    renderTodos();
    renderWeekReview();
    if (typeof renderTodayBoard === 'function') renderTodayBoard();
    focusNotifyCompletion(isBreak, minutes);
    if (!silent) focusPlayAlarm();
    toast(silent
      ? (isBreak ? '上一轮休息已结束' : ('上一轮专注已完成，共 ' + minutes + ' 分钟'))
      : (isBreak ? '休息结束，继续加油' : ('专注完成！今日累计 ' + pomoMinutesOn() + ' 分钟')));
  }

  // 启动时恢复未跑完/已跑完的一轮
  function focusRestore() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(FOCUS_STATE_KEY) || 'null'); } catch (e) {}
    if (!raw || !raw.totalSec) return;
    if (raw.paused) {
      focusState = {
        mode: raw.mode || 'focus', totalSec: raw.totalSec,
        endAt: 0, leftMs: raw.leftMs || 0, paused: true, running: false, done: false,
        todoId: raw.todoId || null, text: raw.text || '',
        startedAt: raw.startedAt || Date.now(), interval: null
      };
      focusRenderAll();
      toast('已恢复上一轮（暂停中）：还剩 ' + fmtClock(focusState.leftMs));
      return;
    }
    var left = (raw.endAt || 0) - Date.now();
    if (left > 0) {
      focusState = {
        mode: raw.mode || 'focus', totalSec: raw.totalSec,
        endAt: raw.endAt, leftMs: left, paused: false, running: true, done: false,
        todoId: raw.todoId || null, text: raw.text || '',
        startedAt: raw.startedAt || Date.now(), interval: null
      };
      focusStartTicker();
      focusRenderAll();
      toast('已恢复上一轮，还剩 ' + fmtClock(left));
    } else {
      // 页面没开着的时候已经跑完了：静默补记
      focusState = {
        mode: raw.mode || 'focus', totalSec: raw.totalSec,
        endAt: raw.endAt, leftMs: 0, paused: false, running: false, done: false,
        todoId: raw.todoId || null, text: raw.text || '',
        startedAt: raw.startedAt || Date.now(), interval: null
      };
      focusComplete(true);
    }
  }

  // ---------- 渲染 ----------
  function todoById(id) {
    for (var i = 0; i < state.todos.length; i++) { if (String(state.todos[i].id) === String(id)) return state.todos[i]; }
    return null;
  }

  // 轻量刷新：数字 / 环 / 浮条（每 250ms 一次，别在这里动 DOM 结构）
  function focusPaint() {
    var left = focusRemainingMs();
    var totalMs = Math.max(1, focusState.totalSec * 1000);
    var ratio = Math.min(1, Math.max(0, 1 - left / totalMs));   // 0 → 1 表示「已走过」
    var txt = fmtClock(left);

    var ft = $('#focusTime');
    if (ft) ft.textContent = txt;
    var ring = $('#focusRingProgress');
    if (ring) ring.style.strokeDashoffset = String(678.6 * (1 - ratio));

    // 侧栏徽标与浮条跟随
    var pc = $('#pomoClock');
    if (pc) pc.textContent = txt;
    var pf = $('#pomoRingFg');
    if (pf) pf.style.strokeDashoffset = String(125.66 * (1 - ratio));
    var badge = $('#navFocusBadge');
    if (badge && focusIsActive()) badge.textContent = txt;

    // 文档标题：切到别的标签也能看到剩余时间
    var base = document.title.replace(/^\d{2}:\d{2} · /, '');
    document.title = focusIsActive() ? (txt + ' · ' + base) : base;
  }

  function focusRenderStage() {
    var wrap = $('#focusRingWrap');
    if (!wrap) return;
    wrap.classList.toggle('is-running', !!focusState.running);
    wrap.classList.toggle('is-paused', !!focusState.paused);
    wrap.classList.toggle('is-break', focusState.mode === 'break');
    wrap.classList.toggle('is-done', !!focusState.done);

    var chip = $('#focusModeChip');
    if (chip) chip.textContent = focusState.mode === 'break' ? '休息' : (focusState.done ? '完成' : '专注');

    var label = $('#focusTaskLabel');
    if (label) {
      if (focusState.mode === 'break') {
        label.textContent = focusState.done ? '休息结束' : '离开屏幕，放松一下';
      } else {
        var t = focusState.text || (focusState.todoId ? '' : '自由专注');
        label.textContent = focusState.done
          ? ((focusState.lastMinutes || 0) + ' 分钟已记录')
          : (t || '自由专注');
      }
    }

    var ripples = $('#focusRipples');
    if (ripples) {
      if (focusState.done && !focusLastDone) {
        // 只在「刚变完成」时播放一次扩散波（重复渲染不该反复播）
        ripples.hidden = true;
        /* 强制重排，让动画从头播放 */
        void ripples.offsetWidth;
        ripples.hidden = false;
      } else if (!focusState.done) {
        ripples.hidden = true;
      }
    }
    focusLastDone = !!focusState.done;
    focusPaint();
  }

  function focusRenderControls() {
    var startBtn = $('#focusStartBtn');
    var pauseBtn = $('#focusPauseBtn');
    var giveUpBtn = $('#focusGiveUpBtn');
    var next = $('#focusNext');
    var setup = $('#focusSetupCard');
    if (!startBtn) return;

    var running = focusState.running, paused = focusState.paused, done = focusState.done;
    var active = running || paused;

    startBtn.hidden = active;
    startBtn.textContent = done
      ? (focusState.mode === 'break' ? '再来一轮' : '再专注一轮')
      : (focusState.mode === 'break' ? '开始休息' : '开始专注');

    pauseBtn.hidden = !active;
    if (active) pauseBtn.textContent = paused ? '继续' : '暂停';
    giveUpBtn.hidden = !active;

    // 进行中不让改设置（改了也不该影响这一轮）
    if (setup) {
      setup.style.opacity = active ? '.45' : '';
      setup.style.pointerEvents = active ? 'none' : '';
    }

    if (next) {
      if (done) {
        next.hidden = false;
        if (focusState.mode === 'break') {
          next.innerHTML = '<span class="focus-next-text">休息结束，要不要再来一轮？</span>' +
            '<button class="focus-next-btn" data-focus-next="again">开始专注</button>' +
            '<button class="focus-next-skip" data-focus-next="dismiss">先不用</button>';
        } else {
          next.innerHTML = '<span class="focus-next-text">完成一轮，休息一下再继续？</span>' +
            '<button class="focus-next-btn" data-focus-next="break">休息 5 分钟</button>' +
            '<button class="focus-next-skip" data-focus-next="dismiss">先不用</button>';
        }
      } else {
        next.hidden = true;
        next.innerHTML = '';
      }
    }
  }

  function focusRenderSetup() {
    var box = $('#focusPresets');
    if (box) {
      // 按钮里只放数字（四个一行排得下），单位在标签里说明
      var presets = FOCUS_PRESETS.slice();
      if (presets.indexOf(focusPreset) < 0) presets.push(focusPreset);
      box.innerHTML = presets.map(function (m) {
        return '<button class="focus-preset' + (m === focusPreset ? ' active' : '') + '" data-preset="' + m + '">' + m + '</button>';
      }).join('');
    }
    var customMinutes = $('#focusCustomMinutes');
    if (customMinutes) {
      customMinutes.value = String(focusPreset);
      customMinutes.disabled = focusIsActive();
    }
    var applyCustom = $('#focusApplyCustom');
    if (applyCustom) applyCustom.disabled = focusIsActive();
    var sel = $('#focusTaskSelect');
    if (sel) {
      var cur = sel.value;
      var opts = ['<option value="">自由专注（不关联任务）</option>'];
      state.todos.filter(function (t) { return !t.done; }).forEach(function (t) {
        opts.push('<option value="' + t.id + '">' + escapeHtml(t.text.slice(0, 30)) + '</option>');
      });
      sel.innerHTML = opts.join('');
      if (cur) sel.value = cur;
    }
    var hint = $('#focusSetupHint');
    if (hint) {
      var pending = state.todos.filter(function (t) { return !t.done; }).length;
      hint.textContent = pending
        ? ('可以选一条待办绑定这一轮，完成会在待办卡上记一次专注；不选就是自由专注。')
        : '还没有待办，这一轮会是自由专注。';
    }
  }

  function focusRenderToday() {
    var box = $('#focusToday');
    if (!box) return;
    var list = focusLogAll();
    var todayMin = pomoMinutesOn();
    var todayRounds = list.filter(function (e) {
      return e.mode === 'focus' && e.completed && focusIsSameDay(e.start);
    }).length;
    // 连续天数：从今天往前数，只要有专注记录就不算断
    var streak = 0;
    for (var i = 0; i < 400; i++) {
      var d = new Date(); d.setDate(d.getDate() - i);
      var has = pomoMinutesOn(d) > 0 || list.some(function (e) {
        return e.mode === 'focus' && focusIsSameDay(e.start, d);
      });
      if (has) streak++;
      else if (i > 0) break;   // 今天还没开始也不算断
      else if (i === 0) continue;
    }
    box.innerHTML =
      '<div class="focus-stat"><span class="focus-stat-num">' + todayMin + '<em>分</em></span><span class="focus-stat-label">今日专注</span></div>' +
      '<div class="focus-stat"><span class="focus-stat-num">' + todayRounds + '<em>轮</em></span><span class="focus-stat-label">今日完成</span></div>' +
      '<div class="focus-stat"><span class="focus-stat-num">' + streak + '<em>天</em></span><span class="focus-stat-label">连续专注</span></div>';
  }

  function focusRenderBars() {
    var box = $('#focusBars');
    if (!box) return;
    var days = [], max = 0;
    for (var i = 6; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      var min = pomoMinutesOn(d);
      if (min > max) max = min;
      days.push({ d: d, min: min, isToday: i === 0 });
    }
    var hint = $('#focusBarsHint');
    if (hint) hint.hidden = max > 0;
    var week = ['日', '一', '二', '三', '四', '五', '六'];
    box.innerHTML = days.map(function (x) {
      var h = max > 0 ? Math.round(x.min / max * 100) : 0;
      var cls = 'focus-bar' + (x.isToday ? ' is-today' : '') + (x.min ? '' : ' is-empty');
      return '<div class="' + cls + '">' +
        '<span class="focus-bar-val">' + (x.min || '') + '</span>' +
        '<div class="focus-bar-track"><div class="focus-bar-fill" style="--h:' + h + '%"></div></div>' +
        '<span class="focus-bar-label">' + (x.isToday ? '今天' : '周' + week[x.d.getDay()]) + '</span>' +
        '</div>';
    }).join('');
  }

  function focusRenderLog() {
    var box = $('#focusLog');
    if (!box) return;
    var list = focusLogAll().slice(0, 12);
    if (!list.length) {
      box.innerHTML = '<div class="focus-log-empty">还没有专注记录。开始第一轮吧。</div>';
      return;
    }
    box.innerHTML = list.map(function (e, i) {
      var t = new Date(e.start || Date.now());
      var hm = function (n) { return (n < 10 ? '0' : '') + n; };
      var when = (t.getMonth() + 1) + '月' + t.getDate() + '日 ' + hm(t.getHours()) + ':' + hm(t.getMinutes());
      var isBreak = e.mode === 'break';
      var cls = 'focus-log-item' + (isBreak ? ' is-break' : '') + (e.completed ? '' : ' is-giving-up');
      var title = isBreak ? '休息' : (e.text || '自由专注');
      var status = e.completed ? '' : ' · 中途放弃';
      return '<div class="' + cls + '" style="--i:' + i + '">' +
        '<span class="focus-log-dot"></span>' +
        '<div class="focus-log-main">' +
        '<div class="focus-log-title' + (e.text || isBreak ? '' : ' is-empty') + '">' + escapeHtml(title) + '</div>' +
        '<div class="focus-log-meta">' + when + status + '</div>' +
        '</div>' +
        '<span class="focus-log-min">' + (isBreak ? '休息 ' : '') + e.minutes + ' 分</span>' +
        '</div>';
    }).join('');
  }

  function focusSyncBadge() {
    var badge = $('#navFocusBadge');
    if (!badge) return;
    var active = focusIsActive();
    badge.hidden = !active;
    badge.classList.toggle('is-timing', active);
    badge.classList.toggle('is-paused', !!focusState.paused);
    badge.textContent = active ? fmtClock(focusRemainingMs()) : '';
  }

  function focusRenderFloating() {
    var bar = $('#pomoTimer');
    if (!bar) return;
    var active = focusIsActive();
    bar.hidden = !active;
    if (!active) return;
    var task = $('#pomoTask');
    if (task) {
      var name = focusState.mode === 'break' ? '休息' : (focusState.text || '自由专注');
      task.textContent = (focusState.paused ? '已暂停 · ' : '') + (name.length > 14 ? name.slice(0, 14) + '…' : name);
    }
    var pauseBtn = $('#pomoPauseBtn');
    if (pauseBtn) pauseBtn.textContent = focusState.paused ? '继续' : '暂停';
  }

  function focusRenderAll() {
    focusRenderStage();
    focusRenderControls();
    focusRenderSetup();
    focusRenderToday();
    focusRenderBars();
    focusRenderLog();
    focusSyncBadge();
    focusRenderFloating();
  }

  var focusLastDone = false;   // 用于「完成瞬间只播一次扩散波」

  function renderWeekReview() {
    var box = $('#weekReview');
    if (!box) return;
    var now = new Date();
    var day = now.getDay() || 7;
    var monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day + 1);
    function inWeek(dateStr) {
      var d = new Date(String(dateStr || '').replace(' ', 'T'));
      return !isNaN(d.getTime()) && d >= monday;
    }
    var todosNew = state.todos.filter(function (t) { return inWeek(t.created); }).length;
    var todosDone = state.todos.filter(function (t) { return t.done && inWeek(t.created); }).length;
    var journalN = state.journal.filter(function (j) { return inWeek(j.date || j.created); }).length;
    var cardsN = summaryAll.filter(function (s) { return inWeek(s.created_at); }).length;
    var pomoMin = 0;
    for (var i = 0; i < 7; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      if (d >= monday) pomoMin += pomoMinutesOn(d);
    }
    var fmt = function (d) { return (d.getMonth() + 1) + '月' + d.getDate() + '日'; };
    box.hidden = false;
    box.innerHTML =
      '<div class="week-review-head"><span class="week-review-title">本周回顾</span>' +
      '<span class="week-review-range">' + fmt(monday) + ' – ' + fmt(now) + '</span></div>' +
      '<div class="week-review-grid">' +
      '<div class="week-cell"><span class="week-num">' + cardsN + '</span><span class="week-label">新增卡片</span></div>' +
      '<div class="week-cell"><span class="week-num">' + todosDone + '<em>/' + todosNew + '</em></span><span class="week-label">完成/新增待办</span></div>' +
      '<div class="week-cell"><span class="week-num">' + journalN + '</span><span class="week-label">日志条数</span></div>' +
      '<div class="week-cell"><span class="week-num">' + pomoMin + '<em> 分钟</em></span><span class="week-label">专注时长</span></div>' +
      '</div>';
  }

  function renderSummaryToElement(d, el) {
    var html = '';
    if (d.one_liner) html += '<div class="sum-oneliner">' + escapeHtml(d.one_liner) + '</div>';
    if (d.innovation) html += '<h3>创新点</h3><p>' + escapeHtml(d.innovation).replace(/\n/g, '<br>') + '</p>';
    if (d.abstract_zh) html += '<h3>中文摘要</h3><p>' + escapeHtml(d.abstract_zh).replace(/\n/g, '<br>') + '</p>';
    if (d.abstract_en) html += '<h3>Abstract</h3><p class="sum-abstract-en">' + escapeHtml(d.abstract_en).replace(/\n/g, '<br>') + '</p>';
    if (d.keywords) {
      var kws = d.keywords.split(/[,，]/).map(function (k) { return k.trim(); }).filter(Boolean);
      html += '<h3>关键词</h3><p>' + kws.map(function (k) { return '<span class="pdf-kw-tag">' + escapeHtml(k) + '</span>'; }).join(' ') + '</p>';
    }
    if (d.research_question) html += '<h3>研究问题与意义</h3><p>' + escapeHtml(d.research_question).replace(/\n/g, '<br>') + '</p>';
    if (d.methodology) html += '<h3>方法论架构</h3><p>' + escapeHtml(d.methodology).replace(/\n/g, '<br>') + '</p>';
    if (d.key_findings && d.key_findings.length) {
      html += '<h3>关键发现</h3><ul class="sum-findings">';
      d.key_findings.forEach(function (f) { html += '<li>' + escapeHtml(f) + '</li>'; });
      html += '</ul>';
    }
    if (d.theoretical_contribution) html += '<h3>理论贡献</h3><p>' + escapeHtml(d.theoretical_contribution).replace(/\n/g, '<br>') + '</p>';
    if (d.breakthroughs && d.breakthroughs.length) {
      html += '<h3>关键突破</h3><div class="sum-breakthroughs">';
      d.breakthroughs.forEach(function (b, i) {
        var title = b.title || ('突破' + (i + 1));
        var desc = b.description || b.desc || '';
        var imp = b.importance || b.importance_level || 3;
        var why = b.why || '';
        var stars = '';
        for (var s = 0; s < 5; s++) { stars += s < imp ? '★' : '☆'; }
        html += '<div class="sum-breakthrough-item">';
        html += '<div class="sum-breakthrough-title"><span class="sum-breakthrough-num">' + (i + 1) + '</span>' + escapeHtml(title) + '<span class="sum-breakthrough-stars">' + stars + '</span></div>';
        if (desc) html += '<div class="sum-breakthrough-desc">' + escapeHtml(desc) + '</div>';
        if (why) html += '<div class="sum-breakthrough-why">为什么重要：' + escapeHtml(why) + '</div>';
        html += '</div>';
      });
      html += '</div>';
    }
    if ((d.strengths && d.strengths.length) || (d.limitations && d.limitations.length)) {
      html += '<div class="sum-sl-grid">';
      if (d.strengths && d.strengths.length) {
        html += '<div class="sum-sl-card sum-strengths"><h4>主要优势</h4><ul>';
        d.strengths.forEach(function (s) { html += '<li>' + escapeHtml(s) + '</li>'; });
        html += '</ul></div>';
      }
      if (d.limitations && d.limitations.length) {
        html += '<div class="sum-sl-card sum-limitations"><h4>主要局限</h4><ul>';
        d.limitations.forEach(function (l) {
          var content = typeof l === 'object' ? (l.content || l.text || '') : l;
          var severity = typeof l === 'object' ? (l.severity || '') : '';
          html += '<li>' + escapeHtml(content) + (severity ? ' <span class="sum-severity sum-severity-' + severity + '">[' + severity + ']</span>' : '') + '</li>';
        });
        html += '</ul></div>';
      }
      html += '</div>';
    }
    if (d.questions && d.questions.length) {
      html += '<h3>待改进与疑惑清单</h3><div class="sum-questions">';
      d.questions.forEach(function (q, i) {
        var question = q.question || q.text || q.content || ('问题' + (i + 1));
        var type = q.type || '';
        var impact = q.impact || '';
        var typeClass = type === '关键问题' ? 'critical' : (type === '方法问题' ? 'method' : 'understanding');
        html += '<div class="sum-question-item sum-question-' + typeClass + '">';
        if (type) html += '<span class="sum-question-type">' + escapeHtml(type) + '</span>';
        html += '<div class="sum-question-text">' + escapeHtml(question) + '</div>';
        if (impact) html += '<div class="sum-question-impact">影响：' + escapeHtml(impact) + '</div>';
        html += '</div>';
      });
      html += '</div>';
    }
    if (d.implications) html += '<h3>对研究的启示</h3><p>' + escapeHtml(d.implications).replace(/\n/g, '<br>') + '</p>';
    if (d.future_directions && d.future_directions.length) {
      html += '<h3>进一步研究方向</h3><ul class="sum-findings">';
      d.future_directions.forEach(function (f) { html += '<li>' + escapeHtml(f) + '</li>'; });
      html += '</ul>';
    }
    el.innerHTML = html;
  }

  function initPdfImageLightbox() {
    $('#pdfImgLightboxClose').addEventListener('click', closePdfImageLightbox);
    $('#pdfImgLightboxOverlay').addEventListener('click', closePdfImageLightbox);
    $('#pdfImgLightboxImg').addEventListener('click', closePdfImageLightbox);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('#pdfImgLightbox').hidden) {
        closePdfImageLightbox();
      }
    });
  }

  // ===== 从 Markdown 提取非文字元素（图片 / 公式 / 表格）=====
  function extractPdfAssets(md) {
    var assets = { images: [], formulas: [], tables: [] };
    if (!md) return assets;
    var lines = md.split('\n');
    var seenImg = {};
    var i = 0;
    while (i < lines.length) {
      var line = lines[i];
      var trimmed = line.trim();

      // 块级公式 $$...$$（单行或跨行）
      if (trimmed.startsWith('$$')) {
        var buf = [trimmed];
        var singleLine = trimmed.length > 4 && trimmed.endsWith('$$');
        if (!singleLine) {
          i++;
          while (i < lines.length && !lines[i].trim().endsWith('$$')) {
            buf.push(lines[i]);
            i++;
          }
          if (i < lines.length) buf.push(lines[i]);
        }
        assets.formulas.push(buf.join('\n'));
        i++;
        continue;
      }

      // 独立成行的公式 $...$
      if (/^\$[^$]+\$$/.test(trimmed) && trimmed.length > 2) {
        assets.formulas.push(trimmed);
        i++;
        continue;
      }

      // 表格：连续以 | 开头的行
      if (trimmed.startsWith('|')) {
        var tbuf = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          tbuf.push(lines[i]);
          i++;
        }
        if (tbuf.length >= 2) assets.tables.push(tbuf.join('\n'));
        continue;
      }

      // 图片（行内或独立行，按 src 去重）
      var imgRe = /!\[([^\]]*)\]\(([^)]+)\)/g;
      var m;
      while ((m = imgRe.exec(line)) !== null) {
        if (!seenImg[m[2]]) {
          seenImg[m[2]] = true;
          assets.images.push({ alt: m[1], src: m[2] });
        }
      }
      i++;
    }
    return assets;
  }

  // Markdown 表格 → HTML <table>
  function markdownTableToHtml(md) {
    var rows = md.split('\n').map(function (l) { return l.trim(); }).filter(function (l) { return l.indexOf('|') === 0; });
    if (rows.length < 2) return '';
    function splitRow(row) {
      return row.replace(/^\||\|$/g, '').split('|').map(function (c) { return c.trim(); });
    }
    var header = splitRow(rows[0]);
    var body = rows.slice(2).map(splitRow);
    var html = '<table><thead><tr>';
    header.forEach(function (h) { html += '<th>' + escapeHtml(h) + '</th>'; });
    html += '</tr></thead><tbody>';
    body.forEach(function (r) {
      html += '<tr>';
      r.forEach(function (c) { html += '<td>' + renderInline(c) + '</td>'; });
      html += '</tr>';
    });
    html += '</tbody></table>';
    return html;
  }

  // 渲染「图片公式」汇总视图
  function renderPdfAssets(md, jobId) {
    var container = $('#pdfAssets');
    if (!container) return;
    var assets = extractPdfAssets(md);
    var total = assets.images.length + assets.formulas.length + assets.tables.length;
    if (total === 0) {
      container.innerHTML = '<div class="pdf-assets-empty">未检测到图片、公式或表格（本文可能为纯文字文档）</div>';
      return;
    }
    var html = '';
    if (assets.images.length) {
      html += '<div class="pdf-assets-section"><div class="pdf-assets-title">图片（' + assets.images.length + '）</div><div class="pdf-assets-grid">';
      assets.images.forEach(function (img, idx) {
        var url = img.src.indexOf('images/') === 0
          ? '/api/pdf/asset?jobId=' + encodeURIComponent(jobId) + '&file=' + encodeURIComponent(img.src)
          : img.src;
        html += '<div class="pdf-assets-img"><img src="' + url + '" alt="' + escapeHtml(img.alt) + '" loading="lazy" title="' + escapeHtml(img.src) + '"><div class="pdf-assets-img-name">图 ' + (idx + 1) + '</div></div>';
      });
      html += '</div></div>';
    }
    if (assets.formulas.length) {
      html += '<div class="pdf-assets-section"><div class="pdf-assets-title">公式（' + assets.formulas.length + '）</div>';
      assets.formulas.forEach(function (f, idx) {
        html += '<div class="pdf-formula-box"><div class="pdf-formula-num">公式 ' + (idx + 1) + '</div><pre><code>' + escapeHtml(f) + '</code></pre></div>';
      });
      html += '</div>';
    }
    if (assets.tables.length) {
      html += '<div class="pdf-assets-section"><div class="pdf-assets-title">表格（' + assets.tables.length + '）</div>';
      assets.tables.forEach(function (t, idx) {
        html += '<div class="pdf-table-wrap"><div class="pdf-table-num">表格 ' + (idx + 1) + '</div>' + markdownTableToHtml(t) + '</div>';
      });
      html += '</div>';
    }
    container.innerHTML = html;
    bindPdfImageLightbox('#pdfAssets');
  }

  function copyPdfMarkdown() {
    var text = state.pdf.markdown || '';
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('已复制 Markdown 全文'); });
    } else {
      var ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      toast('已复制 Markdown 全文');
    }
  }

  function downloadPdfMarkdown() {
    var text = state.pdf.markdown || '';
    if (!text) return;
    var blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'result.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function retryPdfJob() {
    $('#pdfResultCard').hidden = true;
    if (state.pdf.file) startPdfJob();
    else { $('#pdfProgressCard').hidden = true; toast('再选一次 PDF'); }
  }

  function openPdfJobFolder() {
    if (!state.pdf.jobId) { toast('没有可打开的任务'); return; }
    fetch('/api/pdf/open-folder?jobId=' + encodeURIComponent(state.pdf.jobId))
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d.ok) toast('文件夹已打开');
        else toast('打开失败：' + (d.error || '未知错误'));
      })
      .catch(function () { toast('打开文件夹请求失败'); });
  }

  // ===== P0 一键入库 =====
  function setPdfIngestBusy(busy) {
    var btn = $('#pdfIngestConfirm');
    btn.disabled = busy;
    btn.textContent = busy ? '处理中…' : '确认入库';
  }
  function showPdfIngestError(msg) {
    var box = $('#pdfIngestError');
    box.textContent = msg || '';
    box.hidden = !msg;
  }
  function fillPdfThemeOptions(lib) {
    var dl = $('#piThemeList');
    dl.innerHTML = '';
    var seen = {};
    var cats = (lib && lib.categories) || {};
    Object.keys(cats).forEach(function (cat) {
      (cats[cat] || []).forEach(function (t) {
        if (!seen[t.theme]) {
          seen[t.theme] = 1;
          var o = document.createElement('option');
          o.value = t.theme;
          dl.appendChild(o);
        }
      });
    });
  }
  function openPdfIngest() {
    if (!state.pdf.jobId) { toast('先转写完，再做这一步'); return; }
    state.pdf.draft = null;
    $('#pdfIngestError').hidden = true;
    $('#pdfIngestDone').hidden = true;
    $('#pdfIngestFooter').hidden = false;
    $('#piTitle').value = '';
    $('#piAuthors').value = '';
    $('#piYear').value = '';
    $('#piJournal').value = '';
    $('#piDoi').value = '';
    $('#piAbstract').value = '';
    $('#piKeywords').value = '';
    $('#piSummaryZh').value = '';
    $('#piTheme').value = '';
    $('#piCategory').value = '精读';
    $('#piPriority').value = '参考';
    $('#piMakeNotes').checked = true;
    var hint = $('#pdfIngestHint');
    hint.hidden = false;
    hint.textContent = '正在提取元数据…';
    setPdfIngestBusy(true);
    $('#pdfIngestModal').hidden = false;
    Promise.all([
      api('/api/pdf/library'),
      api('/api/pdf/metadata', { method: 'POST', body: JSON.stringify({ jobId: state.pdf.jobId }) })
    ]).then(function (arr) {
      var lib = arr[0], draft = arr[1];
      fillPdfThemeOptions(lib);
      if (!draft.ok) throw new Error(draft.error || '元数据提取失败');
      state.pdf.draft = draft;
      var m = draft.meta || {};
      $('#piTitle').value = m.title || '';
      $('#piAuthors').value = draft.authorsText || (m.authors || []).join('、');
      $('#piYear').value = m.year || '';
      $('#piJournal').value = m.journal || '';
      $('#piDoi').value = m.doi || '';
      $('#piAbstract').value = m.abstract || '';
      $('#piKeywords').value = (m.keywords || []).join(', ');
      var hints = (draft.notes || []).join('；');
      hint.textContent = hints ? ('元数据为自动提取，请核对：' + hints) : '元数据为自动提取，请核对后入库';
    }).catch(function (e) {
      hint.textContent = '自动提取未成功，可手动填写：' + ((e && e.message) || e);
    }).then(function () { setPdfIngestBusy(false); });
  }
  function closePdfIngest() {
    $('#pdfIngestModal').hidden = true;
  }
  function runPdfAiSummarize() {
    var btn = $('#piAiBtn');
    var btnHtml = btn ? btn.innerHTML : '';   // 恢复时 innerHTML 回写，保住图标
    if (!state.pdf.jobId) { toast('先转写完，再做这一步'); return; }
    btn.disabled = true;
    btn.textContent = 'AI 分析中…（约15秒）';
    showPdfIngestError('');
    api('/api/pdf/llm/summarize', { method: 'POST', body: JSON.stringify({ jobId: state.pdf.jobId }) })
      .then(function (d) {
        if (!d.ok) throw new Error(d.error || 'AI 补全失败');
        if (d.abstract) $('#piAbstract').value = d.abstract;
        if (d.keywords) $('#piKeywords').value = d.keywords;
        if (d.summary_zh) $('#piSummaryZh').value = d.summary_zh;
        toast('AI 补全完成（' + (d.tokens || 0) + ' tokens，模型 ' + (d.model || '') + '）');
      })
      .catch(function (e) {
        showPdfIngestError('AI 补全失败：' + ((e && e.message) || String(e)) + '（不影响手动填写和入库）');
      })
      .then(function () {
        btn.disabled = false;
        btn.innerHTML = btnHtml;
      });
  }
  function confirmPdfIngest() {
    var title = $('#piTitle').value.trim();
    var theme = $('#piTheme').value.trim();
    if (!title) { showPdfIngestError('请填写标题'); return; }
    if (!theme) { showPdfIngestError('请填写或选择研究主题'); return; }
    showPdfIngestError('');
    var base = (state.pdf.draft && state.pdf.draft.meta) || {};
    var payload = {
      jobId: state.pdf.jobId,
      category: $('#piCategory').value,
      theme: theme,
      priority: $('#piPriority').value,
      makeNotes: $('#piMakeNotes').checked,
      meta: {
        title: title,
        authorsText: $('#piAuthors').value.trim(),
        year: $('#piYear').value.trim(),
        journal: $('#piJournal').value.trim(),
        doi: $('#piDoi').value.trim(),
        abstract: $('#piAbstract').value.trim(),
        keywords: $('#piKeywords').value.trim(),
        summaryZh: $('#piSummaryZh').value.trim(),
        pages: base.pages || 0,
        chars: base.chars || 0
      }
    };
    setPdfIngestBusy(true);
    api('/api/pdf/ingest', { method: 'POST', body: JSON.stringify(payload) }).then(function (d) {
      setPdfIngestBusy(false);
      if (!d.ok) throw new Error(d.error || '入库失败');
      $('#pdfIngestFooter').hidden = true;
      $('#pdfIngestDone').hidden = false;
      $('#piDonePaper').textContent = '文献目录：' + d.paperDir;
      $('#piDoneNote').textContent = d.notePath ? ('读书札记：' + d.notePath) : '（未生成札记）';
      toast('已存入文献库');
    }).catch(function (e) {
      setPdfIngestBusy(false);
      showPdfIngestError(((e && e.message) || String(e)));
    });
  }

  // ===== 选中文字→引用到札记 =====
  var pdfSelState = { text: '', visible: false };

  function initPdfSelectionToolbar() {
    var preview = $('#pdfPreview');
    if (!preview) return;

    // 监听预览区内的鼠标抬起（选中完成）
    preview.addEventListener('mouseup', function (e) {
      // 延迟一帧，确保 selection 已更新
      setTimeout(function () { handlePdfSelection(e); }, 10);
    });

    // 点击工具栏外部时隐藏
    document.addEventListener('mousedown', function (e) {
      var toolbar = $('#pdfSelToolbar');
      if (toolbar && !toolbar.hidden && !toolbar.contains(e.target)) {
        // 如果点击的是预览区且有选中，不隐藏（mouseup 会重新定位）
        if (!preview.contains(e.target)) {
          hidePdfSelToolbar();
        }
      }
    });

    // 滚动时隐藏工具栏（位置会失效）
    var scrollContainer = preview.closest('.panel') || window;
    scrollContainer.addEventListener('scroll', hidePdfSelToolbar, true);

    // 按钮点击
    $('#pdfSelQuoteBtn').addEventListener('click', function () {
      if (pdfSelState.text) {
        quotePdfSelectionToNote(pdfSelState.text);
      }
    });
  }

  function handlePdfSelection(e) {
    var sel = window.getSelection();
    var text = sel ? sel.toString().trim() : '';
    if (!text || text.length < 2) {
      hidePdfSelToolbar();
      return;
    }
    // 确认选中范围在预览区内
    var preview = $('#pdfPreview');
    if (sel.rangeCount > 0) {
      var range = sel.getRangeAt(0);
      if (!preview.contains(range.commonAncestorContainer)) {
        hidePdfSelToolbar();
        return;
      }
    }
    pdfSelState.text = text;
    showPdfSelToolbar(e.clientX, e.clientY, text.length);
  }

  function showPdfSelToolbar(x, y, charCount) {
    var toolbar = $('#pdfSelToolbar');
    if (!toolbar) return;
    toolbar.hidden = false;
    pdfSelState.visible = true;

    // 显示字数
    $('#pdfSelCount').textContent = charCount + ' 字';

    // 定位：在鼠标位置上方，超出视口则调整
    var tbW = toolbar.offsetWidth || 180;
    var tbH = toolbar.offsetHeight || 40;
    var left = x - tbW / 2;
    var top = y - tbH - 10;

    // 边界修正
    if (left < 8) left = 8;
    if (left + tbW > window.innerWidth - 8) left = window.innerWidth - tbW - 8;
    if (top < 8) top = y + 16; // 放不下就放下面

    toolbar.style.left = left + 'px';
    toolbar.style.top = top + 'px';
  }

  function hidePdfSelToolbar() {
    var toolbar = $('#pdfSelToolbar');
    if (toolbar) toolbar.hidden = true;
    pdfSelState.visible = false;
    pdfSelState.text = '';
  }

  function quotePdfSelectionToNote(text) {
    var btn = $('#pdfSelQuoteBtn');
    var jobId = state.pdf.jobId;
    if (!jobId) {
      toast('没找到这次的转写任务');
      return;
    }
    btn.disabled = true;
    btn.textContent = '追加中…';

    api('/api/pdf/note/quote', {
      method: 'POST',
      body: JSON.stringify({ jobId: jobId, text: text, section: '九' })
    }).then(function (d) {
      btn.disabled = false;
      btn.textContent = '引用到札记';
      if (d.ok) {
        toast('已追加到札记「可引用段落摘录」（' + d.chars + ' 字）');
        hidePdfSelToolbar();
        // 清除选中
        window.getSelection().removeAllRanges();
      } else {
        toast('失败：' + (d.error || '未知错误'));
      }
    }).catch(function (e) {
      btn.disabled = false;
      btn.textContent = '引用到札记';
      toast('请求失败：' + ((e && e.message) || String(e)));
    });
  }

  // ===== 文献追踪：期刊订阅、每日抓取结果与文献库互通 =====
  function journalTrackerRequest(payload) {
    if (typeof window.__academicJournalTracker !== 'function') return Promise.reject(new Error('文献追踪仅在已登录的浏览器云端版中可用'));
    const session=titleSync;
    return window.__academicJournalTracker(payload || { action: 'list' }).then(result=>{
      if(session!==titleSync)throw Error('账号已切换，请重新载入');
      return result;
    });
  }

  function setTrackerStatus(message, isError) {
    var element = $('#trackerStatus');
    if (!element) return;
    element.hidden = !message;
    element.textContent = message || '';
    element.classList.toggle('is-error', Boolean(isError));
  }

  function applyJournalTrackerData(result) {
    var articles = Array.isArray(result && result.articles) ? result.articles : [];
    state.journalTracker = {
      subscriptions: Array.isArray(result && result.subscriptions) ? result.subscriptions : [],
      articles: articles,
      articleCount: Number.isFinite(result && result.articleCount) ? Math.max(0, result.articleCount) : articles.length,
      refreshLogs: Array.isArray(result && result.refreshLogs) ? result.refreshLogs : [],
      keywordTrackingVersion: Number(result && result.keywordTrackingVersion) || 0,
    };
    state.journalTrackerLoaded = true;
    state.journalTrackerLoadedAt = Date.now();
    renderJournalTracker();
  }

  function loadJournalTracker(force) {
    if (state.journalTrackerLoading) return Promise.resolve();
    var cacheFresh = state.journalTrackerLoaded && Date.now() - (state.journalTrackerLoadedAt || 0) < 2 * 60 * 1000;
    if (state.journalTrackerLoaded && !force && cacheFresh) { renderJournalTracker(); return Promise.resolve(); }
    state.journalTrackerLoading = true;
    setTrackerStatus('正在载入期刊订阅与最新文章…', false);
    return journalTrackerRequest({ action: 'list' }).then(function (result) {
      applyJournalTrackerData(result);
      setTrackerStatus('', false);
    }).catch(function (error) {
      setTrackerStatus((error && error.message) || '文献追踪载入失败', true);
      renderJournalTracker();
    }).then(function () { state.journalTrackerLoading = false; });
  }

  var trackerListPollTimer = null;
  var trackerListPollInFlight = false;
  function startTrackerListPolling() {
    if (trackerListPollTimer) return;
    trackerListPollTimer = window.setInterval(function () {
      if (state.panel !== 'journal-tracker' || document.hidden || !account || !state.journalTrackerLoaded || state.journalTrackerLoading || trackerListPollInFlight || trackerRefreshIsBusy()) return;
      trackerListPollInFlight = true;
      journalTrackerRequest({ action: 'count' }).then(function (result) {
        if (state.panel !== 'journal-tracker' || !Number.isFinite(result && result.articleCount)) return;
        state.journalTracker.articleCount = Math.max(0, result.articleCount);
        $('#trackerArticleCount').textContent = state.journalTracker.articleCount;
      }).catch(function () {}).then(function () { trackerListPollInFlight = false; });
    }, 10 * 60 * 1000);
  }
  function stopTrackerListPolling() {
    if (trackerListPollTimer) window.clearInterval(trackerListPollTimer);
    trackerListPollTimer = null;
    trackerListPollInFlight = false;
  }

  function trackerNextDailyRun(now) {
    var current = now || Date.now();
    var beijingTime = new Date(current + 8 * 60 * 60 * 1000);
    beijingTime.setUTCHours(7, 30, 0, 0);
    if (beijingTime.getTime() <= current + 8 * 60 * 60 * 1000) beijingTime.setUTCDate(beijingTime.getUTCDate() + 1);
    return new Date(beijingTime.getTime() - 8 * 60 * 60 * 1000).toISOString();
  }

  function trackerBeijingDateLabel(value) {
    var date = new Date(value);
    if (isNaN(date.getTime())) return String(value || '');
    var beijingTime = new Date(date.getTime() + 8 * 60 * 60 * 1000);
    return beijingTime.getUTCFullYear() + '年' + (beijingTime.getUTCMonth() + 1) + '月' + beijingTime.getUTCDate() + '日 07:30';
  }

  function trackerDateLabel(value, withTime) {
    if (!value) return '尚未检查';
    var date = new Date(value);
    if (isNaN(date.getTime())) return String(value);
    var today = new Date();
    var sameDay = date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth() && date.getDate() === today.getDate();
    var day = sameDay ? '今天' : (date.getFullYear() === today.getFullYear() ? (date.getMonth() + 1) + '月' + date.getDate() + '日' : date.getFullYear() + '年' + (date.getMonth() + 1) + '月' + date.getDate() + '日');
    if (!withTime) return day;
    return day + ' ' + String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
  }

  function trackerSubscriptionMap() {
    var result = {};
    (state.journalTracker.subscriptions || []).forEach(function (item) { result[String(item.id)] = item; });
    return result;
  }

  function trackerIsKeyword(subscription) { return /^KEYWORD-[a-f0-9]{20}$/.test(String(subscription && subscription.issn || '')); }
  function trackerArticleJournal(article, subscription) {
    if (!trackerIsKeyword(subscription)) return subscription;
    var source = (article.metadata_sources || []).find(function (value) { return String(value).indexOf('来源期刊：') === 0; });
    return Object.assign({}, subscription, { journal_title: source ? String(source).slice(5) : '', publisher: '' });
  }

  function trackerRefreshIsBusy() {
    return Boolean(state.journalTrackerRefreshingAll || state.journalTrackerRefreshingCategory || state.journalTrackerRetryingFailed || state.journalTrackerRefreshingId);
  }

  function trackerSourceLabel(source) {
    return { rss: '官网 RSS', atom: '官网 Atom', rss_atom: '官网 RSS / Atom', crossref: 'Crossref', semantic_scholar: 'Semantic Scholar', keyword: '关键词检索' }[source] || '尚未记录';
  }

  function trackerCountSummary(details, legacyCount) {
    details = details || {};
    var counts = [details.added, details.enriched, details.duplicates];
    if (counts.every(function (value) { return Number.isInteger(value) && value >= 0; }) &&
      Number.isInteger(details.processed) && counts.reduce(function (sum, value) { return sum + value; }, 0) === details.processed) {
      return '新增 ' + counts[0] + ' 篇 · 信息补全 ' + counts[1] + ' 篇 · 重复拦截 ' + counts[2] + ' 篇' +
        (Number.isInteger(details.read_blocked) && details.read_blocked > 0 && details.read_blocked <= counts[2] ? '（其中已读 ' + details.read_blocked + ' 篇）' : '');
    }
    var processed = Number.isFinite(details.processed) ? details.processed : legacyCount;
    return Number.isFinite(processed) ? '处理 ' + Math.max(0, processed) + ' 篇（旧记录未拆分）' : '';
  }

  function trackerSyncState(item) {
    var details = item.last_sync_details || {};
    if (!details.status) {
      var log = (state.journalTracker.refreshLogs || []).find(function (entry) {
        return String(entry.subscription_id) === String(item.id) && entry.checked_at === item.last_checked_at && entry.details && entry.details.status;
      });
      if (log) details = log.details;
    }
    var legacyFallback = Boolean(item.last_error && item.last_success_at && Date.parse(item.last_success_at) === Date.parse(item.last_checked_at));
    var status = details.status || (item.last_error ? (legacyFallback ? 'fallback' : 'error') : item.last_success_at ? 'success' : 'pending');
    return {
      status: status,
      source: details.discovery_source,
      attemptedSource: details.attempted_source,
      message: details.error || details.warning || item.last_error || '',
      processed: Number.isFinite(details.processed) ? details.processed : null,
      countSummary: trackerCountSummary(details),
      duration: Number.isFinite(details.duration_ms) ? details.duration_ms : null,
      completedAt: details.completed_at || ''
    };
  }

  function trackerHealth(subscriptions, now) {
    // Shanghai 07:30 is 23:30 UTC the day before.
    var start = Date.parse(trackerNextDailyRun(now)) - 86400000;
    var summary = { total: 0, done: 0, failed: [], stale: [], issues: new Map(), start: start };
    subscriptions.forEach(function (item) {
      if (item.enabled === false) return;
      summary.total++;
      var success = Date.parse(item.last_success_at);
      var baseline = Number.isFinite(success) ? success : Date.parse(item.created_at);
      if (trackerSyncState(item).status === 'error') {
        summary.failed.push(item);
        summary.issues.set(item, 'failed');
      } else if (success >= start) {
        summary.done++;
      } else if (now - baseline > 86400000) {
        summary.stale.push(item);
        summary.issues.set(item, 'stale');
      }
    });
    return summary;
  }

  function showTrackerHealth(health) {
    var bar = $('#trackerDaily');
    bar.hidden = !health.total;
    var meter = $('#trackerDailyMeter');
    meter.max = health.total || 1;
    meter.value = health.done;
    $('#trackerDailyText').textContent = '本轮已更新 ' + health.done + ' / ' + health.total;
    bar.title = '按北京时间每天 07:30 起算，含启用的期刊和关键词。后备来源更新成功也计入进度。';
    $('#trackerDailyFailed').textContent = health.failed.length ? '失败 ' + health.failed.length : '';
    $('#trackerDailyStale').textContent = health.stale.length ? '超 24 小时未更新 ' + health.stale.length : '';
    var toggle = $('#trackerIssuesOnly');
    toggle.textContent = state.trackerIssuesOnly ? '返回全部订阅' : '仅查看异常期刊（' + health.issues.size + '）';
    toggle.setAttribute('aria-pressed', String(state.trackerIssuesOnly));
    toggle.disabled = !state.trackerIssuesOnly && (!health.issues.size || state.trackerCategoryManageMode);
    toggle.title = state.trackerCategoryManageMode ? '请先完成分类管理' : '只筛选左侧订阅，包含期刊与关键词';
    var retry = $('#trackerRetryAllFailed');
    retry.hidden = !health.failed.length && !state.journalTrackerRetryingFailed;
    retry.disabled = trackerRefreshIsBusy();
    retry.textContent = state.journalTrackerRetryingFailed ? '正在重试…' : '重试全部失败（' + health.failed.length + '）';
    showTrackerFailureBadge(health.failed.length);
  }

  function showTrackerFailureBadge(count) {
    var badge = $('#navTrackerFailure');
    if (!badge) return;
    badge.hidden = !count;
    badge.textContent = '!' + count;
    badge.title = count + ' 条订阅更新失败';
    badge.setAttribute('aria-label', badge.title);
  }

  async function pollTrackerHealth() {
    if (!account || !account.id || !window.__academicTrackerHealth || document.hidden || trackerRefreshIsBusy() || state.journalTrackerLoading) return;
    var owner = account.id, snapshot = state.journalTracker;
    if (state.trackerHealthPolling === owner) return;
    state.trackerHealthPolling = owner;
    try {
      var rows = await window.__academicTrackerHealth(owner);
      if (!account || owner !== account.id || snapshot !== state.journalTracker || trackerRefreshIsBusy() || state.journalTrackerLoading) return;
      showTrackerFailureBadge(trackerHealth(rows, Date.now()).failed.length);
      if (state.panel !== 'journal-tracker' || !state.journalTrackerLoaded || state.trackerCategoryManageMode) return;
      var sidebar = $('#trackerSubscriptions');
      if (sidebar.contains(document.activeElement) || sidebar.querySelector('details[open]') ||
          Array.from(sidebar.querySelectorAll('input[type=url]')).some(function (el) { return el.value !== el.defaultValue; })) return;
      var updates = new Map(rows.map(function (row) { return [row.id, row]; }));
      var changed = false;
      snapshot.subscriptions.forEach(function (item) {
        var row = updates.get(item.id);
        if (!row || Date.parse(row.last_checked_at) < Date.parse(item.last_checked_at)) return;
        if (item.last_checked_at !== row.last_checked_at || item.last_success_at !== row.last_success_at || item.last_error !== row.last_error || item.enabled !== row.enabled) {
          Object.assign(item, row);
          changed = true;
        }
      });
      var health = trackerHealth(snapshot.subscriptions, Date.now());
      if (changed || state.trackerHealthKey !== trackerHealthKey(health)) renderTrackerView(true);
    } catch (_) { /* Retain the last known status during a network interruption. */ }
    finally { if (state.trackerHealthPolling === owner) state.trackerHealthPolling = null; }
  }

  function trackerHealthKey(health) {
    return [health.start, health.done, health.failed.length, health.stale.length].join('/');
  }

  function trackerSyncAdvice(message) {
    if (/429|限流|rate.?limit/i.test(message)) return '来源暂时限流，请稍后重试。';
    if (/403|forbidden/i.test(message)) return '来源拒绝访问，请检查公开订阅地址或稍后重试。';
    if (/404|not found/i.test(message)) return '来源地址不存在，请检查 RSS / Atom 地址。';
    if (/timeout|timed out|超时|fetch|network|连接/i.test(message)) return '来源连接失败或超时，请稍后重试。';
    if (/解析|根节点|XML|跳转|RSS.*地址/i.test(message)) return '请检查该地址是否为公开的 RSS / Atom 订阅源。';
    return '可查看具体原因后重试，必要时更新官网订阅地址。';
  }

  function renderTrackerSyncDetails(item, busy) {
    var sync = trackerSyncState(item);
    var checking = String(state.journalTrackerRefreshingId) === String(item.id);
    var labels = { success: '更新成功', fallback: '后备更新成功', error: '更新失败', pending: '等待首次检查' };
    var source = sync.source ? trackerSourceLabel(sync.source) : '尚未记录';
    var attempted = sync.status === 'error' && sync.attemptedSource ? '<small>尝试来源：' + trackerSourceLabel(sync.attemptedSource) + '</small>' : '';
    var counts = sync.status !== 'error' && sync.countSummary ? '<small class="tracker-sync-counts">' + escapeHtml(sync.countSummary) + (sync.duration !== null ? ' · 耗时 ' + Math.max(1, Math.round(sync.duration / 1000)) + ' 秒' : '') + '</small>' : '';
    var message = sync.message ? '<details class="tracker-sync-reason"><summary>' + (sync.status === 'fallback' ? '查看后备更新原因' : '查看失败原因') + '</summary><p>' + escapeHtml(sync.message) + '</p><p>' + escapeHtml(trackerSyncAdvice(sync.message)) + '</p></details>' : '';
    return '<div class="tracker-sync-info"><span class="tracker-sync-badge is-' + sync.status + '" role="status">' + (checking ? '正在检查…' : labels[sync.status] || labels.pending) + '</span>' +
      '<small>更新来源：' + source + '</small>' + attempted +
      '<small>最近检查：' + escapeHtml(trackerDateLabel(item.last_checked_at, true)) + '</small>' +
      '<small>最近成功：' + escapeHtml(item.last_success_at ? trackerDateLabel(item.last_success_at, true) : '尚无成功记录') + '</small>' + counts + message +
      '<button type="button" class="tracker-sync-retry" data-tracker-refresh-one="' + escapeHtml(item.id) + '"' + (busy || item.enabled === false ? ' disabled' : '') + '>' + (checking ? '正在检查…' : sync.status === 'error' || sync.status === 'fallback' ? '立即重试' : '重新检查') + '</button></div>';
  }

  var trackerEasyScholarSettingsKey = 'academic-workbench-easyscholar-settings-v1';
  var trackerEasyScholarRanksKey = 'academic-workbench-easyscholar-ranks-v1';
  var trackerEasyScholarRanks = Object.create(null);
  var trackerEasyScholarPending = Object.create(null);
  var trackerEasyScholarAutoAttempted = Object.create(null);
  var trackerEasyScholarErrors = Object.create(null);
  try { trackerEasyScholarRanks = JSON.parse(localStorage.getItem(trackerEasyScholarRanksKey) || '{}') || Object.create(null); } catch (_) {}
  function trackerEasyScholarSettings() {
    try { return JSON.parse(localStorage.getItem(trackerEasyScholarSettingsKey) || '{}') || {}; } catch (_) { return {}; }
  }
  function trackerEasyScholarCacheKey(subscription) { return String(subscription.issn || subscription.id || '').replace(/[^\w-]/g, '').toUpperCase(); }
  function trackerEasyScholarRank(subscription) { return trackerEasyScholarRanks[trackerEasyScholarCacheKey(subscription)] || null; }
  function trackerEasyScholarLabels(rank) {
    var labels = [['sci', 'SCI/JCR'], ['ssci', 'SSCI'], ['sciUp', '中科院升级版'], ['sciBase', '中科院基础版'], ['sciUpSmall', '中科院小类'], ['sciUpTop', '中科院Top'], ['jci', 'JCI'], ['sciif', '影响因子'], ['jcr', 'JCR分区']];
    return labels.filter(function (entry) { return rank && rank[entry[0]] !== undefined && rank[entry[0]] !== null && String(rank[entry[0]]).trim(); })
      .map(function (entry) { return { label: entry[1], value: String(rank[entry[0]]).slice(0, 80) }; });
  }
  function trackerEasyScholarRankMarkup(subscription) {
    if (trackerIsKeyword(subscription)) return '';
    if (!subscription || !subscription.id) return '';
    var saved = trackerEasyScholarRank(subscription);
    var labels = saved ? trackerEasyScholarLabels(saved.rank) : [];
    var tags = labels.slice(0, 3).map(function (item) { return '<span class="tracker-rank-chip">' + escapeHtml(item.label + ' ' + item.value) + '</span>'; }).join('');
    var detail = saved && saved.updatedAt ? '<small title="EasyScholar · ' + escapeHtml(saved.updatedAt) + '">分区数据 · ' + escapeHtml(trackerDateLabel(saved.updatedAt, false)) + '</small>' : '';
    var settings = trackerEasyScholarSettings();
    var emptyLabel = saved ? 'EasyScholar 暂无分区数据' : (trackerEasyScholarPending[String(subscription.id)] ? '正在获取分区…' : (trackerEasyScholarErrors[String(subscription.id)] ? '自动获取失败，可重试' : (settings.secretKey ? '分区数据尚未返回' : '配置 EasyScholar 后自动显示分区')));
    return '<div class="tracker-rank-row tracker-rank-under-title" aria-label="期刊分区">' + (tags || '<span class="tracker-rank-empty">' + emptyLabel + '</span>') + '<button type="button" class="tracker-rank-query" data-tracker-journal-rank="' + escapeHtml(subscription.id) + '">' + (saved ? '刷新分区' : '查询分区') + '</button></div>' + detail;
  }
  var encryptedScholar = null;
  function openTrackerEasyScholarSettings() {
    $('#trackerEasyScholarKey').value = '';
    $('#scholarPass').value = '';
    $('#scholarHint').textContent = encryptedScholar ? '已有云端密钥，只填口令可解锁。输入新密钥会替换原密钥。' : '请填写密钥并设置独立口令。刷新后需要重新解锁，忘记口令可重新填写密钥。';
    $('#trackerEasyScholarOverlay').hidden = false;
    $(encryptedScholar ? '#scholarPass' : '#trackerEasyScholarKey').focus();
  }
  function closeTrackerEasyScholarSettings() {
    $('#trackerEasyScholarKey').value = $('#scholarPass').value = '';
    $('#trackerEasyScholarOverlay').hidden = true;
  }
  async function saveTrackerEasyScholarSettings(event) {
    event.preventDefault();
    const owner = account?.id, pass = $('#scholarPass').value;
    let secretKey = $('#trackerEasyScholarKey').value.trim();
    if (!owner) return toast('请先登录');
    if (!secretKey && !encryptedScholar) return toast('请填写 EasyScholar 密钥');
    if (secretKey && encryptedScholar && !confirm('替换原有的 EasyScholar 云端密钥？')) return;
    const submit = event.target.querySelector('[type=submit]');
    submit.disabled = true;
    try {
      const result = await window.scholarEnvelope(owner,pass,secretKey,encryptedScholar);
      if (owner !== account?.id || $('#trackerEasyScholarOverlay').hidden) return;
      if (secretKey) {
        if (!window.academicPreferences.set(owner,'scholarEnvelope',result)) throw Error();
        encryptedScholar = result;
        setGlobalSaveState('正在同步加密密钥…','saving');
      } else secretKey = result;
      localStorage.setItem(trackerEasyScholarSettingsKey,JSON.stringify({secretKey}));
    } catch (_) { toast('无法保存或解锁，请检查口令和登录状态'); return; }
    finally { submit.disabled = false; }
    closeTrackerEasyScholarSettings();
    trackerEasyScholarAutoAttempted = Object.create(null);
    trackerEasyScholarErrors = Object.create(null);
    renderJournalTracker();
    toast('EasyScholar 已在本页启用，正在获取期刊分区');
  }
  function queryTrackerJournalRank(id, button, options) {
    options = options || {};
    var subscription = (state.journalTracker.subscriptions || []).filter(function (item) { return String(item.id) === String(id); })[0];
    if (!subscription) return;
    var pendingKey = String(id);
    if (trackerEasyScholarPending[pendingKey]) return;
    var secretKey = trackerEasyScholarSettings().secretKey;
    if (!secretKey) { openTrackerEasyScholarSettings(); return; }
    trackerEasyScholarPending[pendingKey] = true;
    var originalText = button ? button.textContent : '';
    if (button) { button.disabled = true; button.textContent = '查询中…'; }
    journalTrackerRequest({ action: 'easyScholar-rank', secretKey: secretKey, publicationName: subscription.journal_title || subscription.issn })
      .then(function (result) {
        if (!result || !result.rank || !Object.keys(result.rank).length) {
          if (!result || result.easyScholarVersion !== 1) throw new Error('当前 Supabase journal-tracker 可能尚未部署 EasyScholar 分区接口');
          throw new Error('EasyScholar 已连接，但该期刊没有可显示的分区字段；请核对期刊名称或 EasyScholar 权限/额度');
        }
        trackerEasyScholarRanks[trackerEasyScholarCacheKey(subscription)] = { rank: result.rank, updatedAt: new Date().toISOString(), source: 'EasyScholar' };
        delete trackerEasyScholarErrors[pendingKey];
        try { localStorage.setItem(trackerEasyScholarRanksKey, JSON.stringify(trackerEasyScholarRanks)); } catch (_) {}
        renderJournalTracker();
        if (!options.quiet) toast('已获取 ' + (subscription.journal_title || subscription.issn) + ' 的期刊分区');
      }).catch(function (error) {
        delete trackerEasyScholarPending[pendingKey];
        if (button) { button.disabled = false; button.textContent = originalText || '查询分区'; }
        var message = (error && error.message) || 'EasyScholar 查询失败';
        if (/EasyScholar.*(404|未部署|not found)|函数.*(未更新|未部署)/i.test(message)) message += '；请重新部署 Supabase 的 journal-tracker 函数（需包含 EasyScholar-rank 支持）。';
        trackerEasyScholarErrors[pendingKey] = message;
        if (!options.quiet) toast(message);
        else renderJournalTracker();
      }).then(function () { delete trackerEasyScholarPending[pendingKey]; });
  }

  function autoQueryTrackerJournalRanks(subscriptions) {
    if (!trackerEasyScholarSettings().secretKey) return;
    (subscriptions || []).forEach(function (subscription) {
      if (trackerIsKeyword(subscription)) return;
      var id = String(subscription.id);
      if (!id || trackerEasyScholarRank(subscription) || trackerEasyScholarAutoAttempted[id]) return;
      trackerEasyScholarAutoAttempted[id] = true;
      queryTrackerJournalRank(id, null, { quiet: true });
    });
  }

  var trackerArticleDetailId = '';
  var trackerTitleTranslationStorageKey = 'academic-workbench-tracker-title-translations-v1';
  var trackerTitleTranslations = Object.create(null);
  var trackerTitleTranslationQueue = [];
  var trackerTitleTranslationQueued = Object.create(null);
  var trackerTitleTranslationFailedAt = Object.create(null);

  var trackerTitleTranslationRunning = false;
  var titleSync=null;
  function resetTitleSync(owner){

    if(titleSync){
      titleSync.close();
      state.journalTracker={subscriptions:[],articles:[],articleCount:0,refreshLogs:[]};
      state.journalTrackerLoaded=false;
      $('#trackerArticles').replaceChildren();
    }
    trackerTitleTranslations=Object.create(null);
    titleSync=owner&&window.academicTitles?window.createTitleSync(owner,window.academicTitles,
      (title,text)=>{
        trackerTitleTranslations[title]={text};
        delete trackerTitleTranslationFailedAt[title];
        updateTranslation(title,text,false);
      },count=>{
        $('#trackerSyncRetry').hidden=!count;
        $('#trackerSyncInfo').textContent=count?count+' 条译文未同步，请在关闭页面前重试':'';
      }):null;
    $('#trackerImportTitles').hidden=!titleSync;
    $('#trackerImportTitles').disabled=false;
    $('#trackerSyncRetry').hidden=true;
    $('#trackerSyncInfo').textContent='';
  }

  function trackerTitleNeedsTranslation(title) {
    var value = String(title || '').trim();
    if (!value || /[\u3400-\u9fff]/.test(value)) return false;
    var letters = value.match(/\p{L}/gu) || [];
    var latin = value.match(/\p{Script=Latin}/gu) || [];
    return letters.length >= 8 && latin.length / letters.length >= 0.65;
  }

  function setTrackerTitleTranslation(article, text, isError) {
    if (!article) return;
    $$('[data-tracker-title-translation]').forEach(function (node) {
      if (String(node.dataset.trackerTitleTranslation) !== String(article.id)) return;
      node.textContent = text || '';
      node.classList.toggle('is-error', Boolean(isError));
      node.hidden = !text;
    });
  }

  var trackerEngine='auto';
  try {trackerEngine=localStorage.getItem('tracker-title-engine')||'auto';} catch (_) {}
  var translationEpoch = 0;
  var translationPause = null;
  var localTranslator;
  var localPair = {sourceLanguage:'en', targetLanguage:'zh'};
  var translationDb;
  function resetTranslationQueue() {
    translationEpoch++;
    titleBatch = null;
    if (typeof $ === 'function' && $('#trackerTranslationProgress')) showTitleBatch('',false);
    trackerTitleTranslationQueue.length = 0;
    trackerTitleTranslationQueued = Object.create(null);
    trackerTitleTranslationFailedAt = Object.create(null);
    translationPause = null;
  }

  function openTranslationCache() {
    if (!translationDb) translationDb = new Promise(function(resolve) {
      var req = indexedDB.open('academic-title-translations', 1);
      req.onupgradeneeded = function() {
        req.result.createObjectStore('titles', {keyPath:'title'}).createIndex('age','savedAt');
      };
      req.onsuccess = function() { resolve(req.result); };
      req.onerror = req.onblocked = function() { resolve(null); };
    }).catch(function(){return null;});
    return translationDb;
  }

  async function readTranslation(title) {
    if(titleSync){
      await titleSync.lookup(title,()=>trackerTitleTranslationQueue.filter(t=>!t.force).map(t=>t.title));
      return trackerTitleTranslations[title];
    }
    return null;
  }

  async function saveTrackerTitleTranslation(title,text,replace) {
    trackerTitleTranslations[title]={text};
    if(titleSync)await titleSync.save(title,text,replace);
  }

  async function importOldTitles(){
    const session=titleSync;
    if(!session)return;
    const button=$('#trackerImportTitles');
    button.disabled=true;
    try{
      const titles=new Set(state.journalTracker.articles.map(a=>String(a.title||'').trim()).filter(trackerTitleNeedsTranslation));
      let old={};
      try{old=JSON.parse(localStorage.getItem(trackerTitleTranslationStorageKey)||'{}')||{};}catch{}
      const items=new Map();
      function add(title,text){
        if(titles.has(title)&&typeof text==='string'&&/[一-鿿]/.test(text)&&text.length<=4000&&new Blob([title]).size<=2000)
          items.set(title,{title,translation:text});
      }
      for(const title of titles)add(title,old[title]?.text||old[title]);
      const db=await openTranslationCache();
      if(db)await new Promise((resolve,reject)=>{
        const req=db.transaction('titles').objectStore('titles').getAll();
        req.onsuccess=()=>{for(const entry of req.result)add(entry.title,entry.text);resolve();};
        req.onerror=reject;
      });
      if(session!==titleSync)return;
      if(!items.size){toast('本机没有与当前追踪文章匹配的旧译文');return;}
      if(!confirm('本机旧缓存未区分账号。确认将与当前追踪文章匹配的 '+items.size+' 条译文补入 '+account.email+' 的云端？已有译文不会被覆盖。'))return;
      const total=await session.importRows([...items.values()]);
      if(session===titleSync)toast('已核对 '+total+' 条译文，保留了云端已有内容');
    }catch{if(session===titleSync)toast('导入未完成，原缓存已保留，可重新导入');}
    finally{if(session===titleSync)button.disabled=false;}
  }

  function decodeTrackerTranslationEntities(value) {
    return String(value || '').replace(/&(?:amp|lt|gt|quot|#39|#x27);|&#(?:x[0-9a-f]+|\d+);/gi, function (entity) {
      var named = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&#x27;': "'" };
      var lower = entity.toLowerCase();
      if (named[lower]) return named[lower];
      var code = lower.indexOf('&#x') === 0 ? parseInt(lower.slice(3, -1), 16) : parseInt(lower.slice(2, -1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
    });
  }

  function translationError(message, retry, wait, epoch) {
    if (wait && epoch===translationEpoch) translationPause = {until:Date.now()+wait, message:message};
    return Object.assign(new Error(message), {retry:retry});
  }

  async function requestTitleTranslation(title) {
    if (!['auto','4b','8b'].includes(trackerEngine)) {
      return window.aiSettings.translate(trackerEngine,title);
    }
    if (trackerEngine !== 'auto') {
      const answer=await window.scholarAI.local('title',{model:trackerEngine,text:title},AbortSignal.timeout(90000));
      if (!answer.text) throw translationError('本机未返回译文');
      return answer.text;
    }
    if (new Blob([title]).size > 500) throw translationError('标题超过在线翻译长度限制');
    if (translationPause && Date.now() < translationPause.until) throw translationError(translationPause.message);
    var epoch = translationEpoch;
    var params = new URLSearchParams({q:title, langpair:'en|zh-CN', mt:'1'});
    var controller = new AbortController();
    var timeout;
    try {
      var result = await Promise.race([
        (async function(){
          var email = typeof window.__academicGetCurrentUserEmail === 'function'
            ? await window.__academicGetCurrentUserEmail().catch(function(){return '';}) : '';
          if (controller.signal.aborted || epoch!==translationEpoch) return;
          if (email) params.set('de', email);
          var response = await fetch('https://api.mymemory.translated.net/get?' + params, {
            credentials:'omit', signal:controller.signal
          });
          var body = await response.json().catch(function(){return {};});
          var code = response.ok ? Number(body.responseStatus) : response.status;
          var raw = String(body.responseData?.translatedText || '').trim();
          var detail = String(body.responseDetails || '') + ' ' + raw;
          if (body.quotaFinished === true || /MYMEMORY WARNING|DAILY LIMIT|QUOTA EXCEEDED/i.test(detail)) {
            throw translationError('今日翻译额度已用尽，稍后再试', false, 3600000, epoch);
          }
          if (code === 429) {
            var seconds = Number(response.headers.get('Retry-After')) || 60;
            throw translationError('翻译请求过于频繁，请稍后重试', false, Math.min(86400,Math.max(1,seconds))*1000, epoch);
          }
          if (code !== 200) throw translationError('翻译接口异常（'+(code || '无效响应')+'）', !code || code>=500 || code===408);
          var text = decodeTrackerTranslationEntities(raw).trim();
          if (!text || text===title) throw translationError('未返回有效译文', true);
          return text;
        })(),
        new Promise(function(_,reject){
          timeout=window.setTimeout(function(){
            controller.abort();
            reject(translationError('翻译请求超时',true));
          },12000);
        })
      ]);
      return result;
    } catch (err) {
      if (err && typeof err==='object' && 'retry' in err) throw err;
      throw translationError('翻译服务连接失败，请检查网络',true);
    } finally { window.clearTimeout(timeout); }
  }

  async function translateOffline(title, allowDownload) {
    if (!window.Translator) return '';
    if (!localTranslator) {
      if (!allowDownload && await window.Translator.availability(localPair) !== 'available') return '';
      localTranslator = window.Translator.create(localPair).catch(function(err){localTranslator=null;throw err;});
    }
    var translator = await localTranslator;
    var text = (await translator.translate(title)).trim();
    return text === title ? '' : text;
  }

  function updateTranslation(title, message, failed) {
    (state.journalTracker.articles || []).forEach(function(article){
      if (String(article.title || '').trim()===title) setTrackerTitleTranslation(article,message,failed);
    });
  }

  var titleBatch = null;

  function showTitleBatch(message, busy) {
    $('#trackerTranslatePage').disabled = busy;
    $('#trackerTranslateLocal').disabled = busy;
    $('#trackerTranslationProgress').textContent = message;
  }

  function completeBatchTitle(batch, success) {
    if (!batch || batch !== titleBatch) return;
    batch.done++;
    if (!success) batch.failed++;
    var busy = batch.done < batch.total;
    var label = batch.local || ['4b','8b'].includes(trackerEngine) ? '本机翻译' : '重新翻译';
    showTitleBatch(label + (busy ? '中 ' : '完成 ') + batch.done + '/' + batch.total +
      (batch.failed ? ' · ' + batch.failed + ' 条失败，已有译文已保留' : ''), busy);
    if (!busy) titleBatch = null;
  }

  async function translateTrackerPage(local) {
    if (titleBatch) return;
    var articles = new Map((state.journalTracker.articles || []).map(function(a){return [String(a.id),a];}));
    var titles = new Set();
    $$('#trackerArticles [data-tracker-title-translation]').forEach(function(node){
      if (node.closest('[hidden]') || !node.getClientRects().length) return;
      var title = String(articles.get(String(node.dataset.trackerTitleTranslation))?.title || '').trim();
      if (trackerTitleNeedsTranslation(title)) titles.add(title);
    });
    if (!titles.size) return showTitleBatch('本页没有需要翻译的英文标题', false);
    if (local && ['4b','8b'].includes(trackerEngine)) local=false;
    if (local && !window.Translator) return showTitleBatch('此浏览器不支持本机翻译，可使用一键重新翻译',false);
    var batch = titleBatch = {total:titles.size,done:0,failed:0,local:local};
    showTitleBatch(local ? '正在准备本机翻译…' : '正在重新翻译…',true);
    // Replace only tasks for this page, including retries waiting on timers.
    var tasks = Array.from(titles,function(title){
      var task = {title:title,epoch:translationEpoch,force:true,attempt:0,batch:batch};
      trackerTitleTranslationQueued[title] = task;
      delete trackerTitleTranslationFailedAt[title];
      if (!trackerTitleTranslations[title]) updateTranslation(title,local?'正在本机翻译…':'正在重新翻译…',false);
      return task;
    });
    trackerTitleTranslationQueue = trackerTitleTranslationQueue.filter(function(task){return !titles.has(task.title);});
    if (!local) {
      trackerTitleTranslationQueue.unshift(...tasks);
      processTrackerTitleTranslationQueue();
      return;
    }
    // The first create() must run in the click handler for language pack downloads.
    for (var task of tasks) {
      var text = await translateOffline(task.title,true).catch(function(){return '';});
      if (batch !== titleBatch) return;
      delete trackerTitleTranslationQueued[task.title];
      if (text) saveTrackerTitleTranslation(task.title,text,true).catch(function(){});
      var previous = trackerTitleTranslations[task.title]?.text;
      updateTranslation(task.title,text || previous || '本机翻译失败，请检查语言包',!text && !previous);
      completeBatchTitle(batch,Boolean(text));
    }
  }

  async function processTrackerTitleTranslationQueue() {
    if (trackerTitleTranslationRunning || !trackerTitleTranslationQueue.length) return;
    var task=trackerTitleTranslationQueue.shift(), title=task.title;
    trackerTitleTranslationRunning=true;
    var pending=false, delay=450, success=false;
    try {
      if (trackerTitleTranslationQueued[title] !== task) { delay=0; return; }
      var cached = !task.force && !task.attempt && (trackerTitleTranslations[title]||await readTranslation(title));
      if (trackerTitleTranslationQueued[title] !== task) return;
      var text = cached?.text || (!task.force && trackerTitleTranslations[title]?.text);
      if (text) {
        trackerTitleTranslations[title]={text:text};
        updateTranslation(title,text,false);
        delay=0;
        return;
      }
      try {
        text = await requestTitleTranslation(title);
      } catch (err) {
        if (trackerTitleTranslationQueued[title] !== task) return;
        if(trackerEngine!=='auto') throw err;
        text = await translateOffline(title,false).catch(function(){return '';});
        if (!text) throw err;
      }
      if (trackerTitleTranslationQueued[title] !== task) return;
      success=true;
      delete trackerTitleTranslationFailedAt[title];
      saveTrackerTitleTranslation(title,text,task.force).catch(function(){});
      updateTranslation(title,text,false);
    } catch (err) {
      if (trackerTitleTranslationQueued[title] !== task) return;
      if (err.retry && task.attempt < 3) {
        pending=true;
        task.attempt++;
        updateTranslation(title,err.message+'，等待重试 '+task.attempt+'/3',false);
        window.setTimeout(function(){
          if (trackerTitleTranslationQueued[title] !== task) return;
          trackerTitleTranslationQueue.push(task);
          processTrackerTitleTranslationQueue();
        },1000*Math.pow(2,task.attempt));
      } else {
        var message=err.message;
        if(titleSync&&message.includes('未能读取云端译文'))$('#trackerSyncRetry').hidden=false;
        var until=translationPause?.until || 0;
        if (until>Date.now()) message+='（'+new Date(until).toLocaleTimeString()+' 后可重试）';
        trackerTitleTranslationFailedAt[title]={message:message,until:Math.max(Date.now()+30000,until)};
        var previous = trackerTitleTranslations[title]?.text;
        updateTranslation(title,previous || message,!previous);
        delay=0;
      }
    } finally {
      if (!pending && trackerTitleTranslationQueued[title] === task) {
        delete trackerTitleTranslationQueued[title];
        completeBatchTitle(task.batch,success);
      }
      window.setTimeout(function(){trackerTitleTranslationRunning=false;processTrackerTitleTranslationQueue();},delay);
    }
  }

  function scheduleTrackerTitleTranslation(article) {
    var title=String(article?.title || '').trim();
    if (!article?.id || !trackerTitleNeedsTranslation(title)) return;
    if (trackerTitleTranslationQueued[title]) return;
    if (trackerTitleTranslations[title]?.text) return setTrackerTitleTranslation(article,trackerTitleTranslations[title].text,false);
    var failed=trackerTitleTranslationFailedAt[title];
    if (failed && Date.now()<failed.until) return setTrackerTitleTranslation(article,failed.message,true);
    setTrackerTitleTranslation(article,'正在自动翻译…',false);
    var task={title:title,attempt:0};
    trackerTitleTranslationQueued[title]=task;
    trackerTitleTranslationQueue.push(task);
    processTrackerTitleTranslationQueue();
  }

  function scheduleVisibleTrackerTitleTranslations() {
    $$('[data-tracker-title-translation]').forEach(function (node) {
      var article = (state.journalTracker.articles || []).find(function (item) { return String(item.id) === String(node.dataset.trackerTitleTranslation); });
      if (article) scheduleTrackerTitleTranslation(article);
    });
  }

  function trackerArticleCategoryMarkup(subscription) {
    var category = cleanTrackerCategoryName(subscription && subscription.category) || '未分类';
    var color = state.trackerCategoryColors[category];
    if (!color) return '';
    return '<button type="button" class="tracker-article-category" data-tracker-category-filter="' + escapeHtml(category) + '" title="按分类筛选：' + escapeHtml(category) + '"><i aria-hidden="true"></i>' + escapeHtml(category) + '</button>';
  }
  function filterTrackerArticlesByCategory(category) {
    state.trackerJournalCategoryFilter = cleanTrackerCategoryName(category) || '未分类';
    state.journalTrackerFilter = 'all';
    state.trackerArticlePages = { unread: 1, read: 1 };
    saveTrackerDisplayPreferences();
    if (trackerArticleDetailId) closeTrackerArticleDetail();
    renderJournalTracker();
    var articleList = $('#trackerArticles');
    if (articleList) articleList.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function trackerArticleDatesMarkup(article) {
    var publication = '<span class="tracker-publication-date">发表：' + escapeHtml(article.publication_date || '日期暂缺') + '</span>';
    var timestamp = Date.parse(article.discovered_at || '');
    var hint = '当前设备时区；首次收录时间不随信息补全或重复检查改变';
    if (!Number.isFinite(timestamp)) return publication + '<span class="tracker-ingestion-date" title="未记录有效的首次收录时间">首次收录：时间暂缺</span>';
    var date = new Date(timestamp);
    var label = trackerLocalDateKey(date) + ' ' + String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
    return publication + '<span class="tracker-ingestion-date" title="' + hint + '">首次收录：<time datetime="' + date.toISOString() + '">' + label + '</time></span>';
  }

  function trackerArticleSelectionMarkup(article) {
    var checked = (state.trackerSelectedArticleIds || []).indexOf(String(article.id)) >= 0;
    return '<label class="tracker-article-selection"><input type="checkbox" data-tracker-select="' + escapeHtml(article.id) + '" aria-label="选择文献：' + escapeHtml(article.title || '未命名文章') + '"' + (checked ? ' checked' : '') + (state.trackerReferenceImporting ? ' disabled' : '') + '>选择</label>';
  }

  function renderTrackerArticleDetail() {
    var detail = $('#trackerArticleDetail');
    if (!detail) return;
    var article = (state.journalTracker.articles || []).filter(function (item) { return String(item.id) === String(trackerArticleDetailId); })[0];
    if (!article) { trackerArticleDetailId = ''; detail.hidden = true; $('#trackerHero').hidden = false; $('#trackerStats').hidden = false; $('#trackerLayout').hidden = false; return; }
    var journal = trackerSubscriptionMap()[String(article.subscription_id)] || {};
    if (/^KEYWORD-/.test(journal.issn || '')) journal = trackerArticleJournal(article, journal);
    var title = article.title || '未命名文章';
    var titleTranslation = trackerTitleNeedsTranslation(title) ? '<p class="tracker-title-translation" title="在线翻译会将标题和可用的登录邮箱发送给 MyMemory，失败时可使用本机翻译。登录后译文同步至云端" data-tracker-title-translation="' + escapeHtml(article.id) + '" aria-live="polite">正在自动翻译…</p>' : '';
    var authors = Array.isArray(article.authors) && article.authors.length ? article.authors.join('；') : '作者信息暂缺';
    var keywords = Array.isArray(article.keywords) ? article.keywords : [];
    var sourceUrl = article.url || (article.doi ? 'https://doi.org/' + article.doi : '');
    var isRead = article.is_read === true;
    var desktopImported = Boolean(trackerZoteroImported['desktop:' + (article.doi || article.id)]);
    detail.innerHTML = '<button type="button" class="tracker-detail-back" data-tracker-back-to-list>← 返回文献列表</button>' +
      '<div class="tracker-detail-scroll"><div class="tracker-article-meta"><span class="tracker-article-journal">' + escapeHtml(journal.journal_title || '期刊') + '</span>' + trackerArticleCategoryMarkup(journal) + '<span class="tracker-read-badge ' + (isRead ? 'is-read' : 'is-unread') + '">' + (isRead ? '已读' : '未读') + '</span>' + trackerArticleDatesMarkup(article) + (article.doi ? '<span>DOI ' + escapeHtml(article.doi) + '</span>' : '') + '</div>' +
      '<h2 class="tracker-detail-title">' + escapeHtml(title) + '</h2>' + titleTranslation + trackerEasyScholarRankMarkup(journal) +
      '<section class="tracker-detail-section"><h3>作者</h3><p>' + escapeHtml(authors) + '</p></section>' +
      '<section class="tracker-detail-section"><h3>摘要 <span>' + escapeHtml(article.abstract_source || '来源暂缺') + '</span></h3><p class="tracker-article-abstract">' + escapeHtml(article.abstract || '该数据源尚未提供摘要。') + '</p></section>' +
      '<section class="tracker-detail-section"><h3>关键词</h3>' + (keywords.length ? '<div class="tracker-keywords">' + keywords.map(function (keyword) { return '<span>' + escapeHtml(keyword) + '</span>'; }).join('') + '</div><div class="tracker-provenance">关键词来源：' + escapeHtml(article.keyword_source || '未标明') + '</div>' : '<p>该数据源尚未提供关键词。</p>') + '</section>' +
      '<section class="tracker-detail-section"><h3>来源与标识</h3><p>期刊：' + escapeHtml(journal.journal_title || '未标明') + '</p><p>元数据来源：' + escapeHtml((article.metadata_sources || []).join('、') || '未标明') + '</p>' + (article.doi ? '<p>DOI：' + escapeHtml(article.doi) + '</p>' : '') + '</section>' +
      '<div class="tracker-article-actions">' + (sourceUrl ? '<a href="' + escapeHtml(sourceUrl) + '" target="_blank" rel="noopener">打开原文</a>' : '') + '<button type="button" data-tracker-read-toggle="' + escapeHtml(article.id) + '" data-tracker-is-read="' + isRead + '">' + (isRead ? '标为未读' : '标为已读') + '</button><button type="button" data-tracker-save-ref="' + escapeHtml(article.id) + '">加入文献库</button><button type="button" data-tracker-zotero-desktop="' + escapeHtml(article.id) + '">' + (desktopImported ? '重新导入' : '导入Zotero') + '</button></div></div>';
    detail.hidden = false;
    $('#trackerHero').hidden = true; $('#trackerStats').hidden = true; $('#trackerLayout').hidden = true;
    scheduleTrackerTitleTranslation(article);
  }
  function openTrackerArticleDetail(id) {
    trackerArticleDetailId = String(id || '');
    renderTrackerArticleDetail();
    if (!$('#trackerArticleDetail').hidden) $('#trackerArticleDetail').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function closeTrackerArticleDetail() {
    var closingId = trackerArticleDetailId;
    var article = (state.journalTracker.articles || []).filter(function (item) { return String(item.id) === String(closingId); })[0];
    trackerArticleDetailId = '';
    $('#trackerArticleDetail').hidden = true; $('#trackerHero').hidden = false; $('#trackerStats').hidden = false; $('#trackerLayout').hidden = false;
    if (article && article.is_read !== true) {
      saveTrackedArticleRead(closingId, true).then(function () { toast('已读完并标记为已读'); }).catch(function (error) {
        toast('已返回列表，但已读状态保存失败：' + ((error && error.message) || '请稍后重试'));
      });
    }
  }

  function trackerPublicationDateKey(value) {
    var match = String(value || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return '';
    var year = Number(match[1]); var month = Number(match[2]); var day = Number(match[3]);
    var parsed = new Date(year, month - 1, day);
    if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) return '';
    return match[1] + '-' + match[2] + '-' + match[3];
  }
  function trackerLocalDateKey(date) {
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }
  function trackerDateDaysAgoKey(daysAgo) {
    var date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - daysAgo);
    return trackerLocalDateKey(date);
  }
  function trackerVisibleArticles() {
    var articles = state.journalTracker.articles || [];
    var subscriptionById = trackerSubscriptionMap();
    var needle = (state.journalTrackerQuery || '').trim().toLowerCase();
    var range = state.trackerPublicationRange || 'all';
    var today = trackerDateDaysAgoKey(0);
    var rangeStart = range === '7days' ? trackerDateDaysAgoKey(6) : range === '30days' ? trackerDateDaysAgoKey(29) : '';
    var rangeFrom = range === 'custom' ? state.trackerPublicationFrom : '';
    var rangeTo = range === 'custom' ? state.trackerPublicationTo : '';
    var discoveryRange = state.trackerDiscoveryRange || 'all';
    var discoveryStart = discoveryRange === 'today' ? today : discoveryRange === '7days' ? trackerDateDaysAgoKey(6) : '';
    var now = Date.now();
    return articles.filter(function (article) {
      if (state.journalTrackerFilter !== 'all' && String(article.subscription_id) !== String(state.journalTrackerFilter)) return false;
      if (state.trackerJournalCategoryFilter !== 'all') {
        var subscription = subscriptionById[String(article.subscription_id)] || {};
        if ((String(subscription.category || '').trim() || '未分类') !== state.trackerJournalCategoryFilter) return false;
      }
      if (state.journalTrackerReadFilter === 'unread' && article.is_read === true) return false;
      if (state.journalTrackerReadFilter === 'read' && article.is_read !== true) return false;
      if (discoveryStart) {
        // Use first ingestion, never updated_at, publication_date or last_checked_at.
        var discoveredAt = Date.parse(article.discovered_at || '');
        if (!Number.isFinite(discoveredAt) || discoveredAt > now) return false;
        var discoveryDate = trackerLocalDateKey(new Date(discoveredAt));
        if (discoveryDate < discoveryStart || discoveryDate > today) return false;
      }
      var hasDateBounds = Boolean(rangeStart || (range === 'custom' && (rangeFrom || rangeTo)));
      if (hasDateBounds) {
        var publicationDate = trackerPublicationDateKey(article.publication_date);
        if (!publicationDate) return false;
        if (rangeStart && (publicationDate < rangeStart || publicationDate > today)) return false;
        if (range === 'custom' && ((rangeFrom && publicationDate < rangeFrom) || (rangeTo && publicationDate > rangeTo))) return false;
      }
      if (!needle) return true;
      return [article.title, (article.authors || []).join(' '), (article.keywords || []).join(' '), article.abstract].join(' ').toLowerCase().indexOf(needle) >= 0;
    });
  }

  function normalizeTrackerArticleSort(value) {
    // Keep legacy newest/oldest preferences as publication-date sorts.
    return ['discovered-newest', 'discovered-oldest', 'newest', 'oldest'].indexOf(value) >= 0 ? value : 'discovered-newest';
  }

  function sortTrackerArticles(items, mode) {
    mode = normalizeTrackerArticleSort(mode);
    var field = mode.indexOf('discovered-') === 0 ? 'discovered_at' : 'publication_date';
    var oldest = mode === 'oldest' || mode === 'discovered-oldest';
    return items.map(function (article, index) {
      var timestamp = Date.parse(article[field] || '');
      return { article: article, index: index, timestamp: Number.isFinite(timestamp) ? timestamp : null };
    }).sort(function (left, right) {
      // Unknown dates remain last in either direction; never substitute updated_at.
      if (left.timestamp === null && right.timestamp !== null) return 1;
      if (left.timestamp !== null && right.timestamp === null) return -1;
      if (left.timestamp !== null && right.timestamp !== null && left.timestamp !== right.timestamp) {
        return oldest ? left.timestamp - right.timestamp : right.timestamp - left.timestamp;
      }
      return left.index - right.index;
    }).map(function (item) { return item.article; });
  }

  function trackerCurrentPageArticles() {
    var visible = trackerVisibleArticles(), result = [];
    ['unread', 'read'].forEach(function (group) {
      if (state.trackerCollapsedGroups[group]) return;
      var items = sortTrackerArticles(visible.filter(function (article) { return group === 'read' ? article.is_read === true : article.is_read !== true; }), state.trackerArticleSorts[group]);
      var maximum = Math.max(1, Math.ceil(items.length / 15));
      var page = Math.max(1, Math.min(maximum, Number(state.trackerArticlePages[group]) || 1));
      result = result.concat(items.slice((page - 1) * 15, page * 15));
    });
    return result;
  }

  function renderJournalTracker() { renderTrackerView(false); }

  function renderTrackerView(sidebarOnly) {
    renderTrackerKeywordAvailability();
    if (!$('#trackerArticles')) return;
    var subscriptions = state.journalTracker.subscriptions || [];
    if (!sidebarOnly) autoQueryTrackerJournalRanks(subscriptions);
    var articles = state.journalTracker.articles || [];
    var subscriptionById = trackerSubscriptionMap();
    $('#trackerJournalCount').textContent = subscriptions.length;
    $('#trackerArticleCount').textContent = Number.isFinite(state.journalTracker.articleCount) ? state.journalTracker.articleCount : articles.length;
    $('#trackerSubscriptionCount').textContent = subscriptions.length;
    var checks = subscriptions.map(function (item) { return item.last_checked_at; }).filter(Boolean).sort().reverse();
    $('#trackerLastCheck').textContent = checks.length ? trackerDateLabel(checks[0], true) : '尚未检查';
    var refreshLogs = state.journalTracker.refreshLogs || [];
    var health = trackerHealth(subscriptions, Date.now());
    state.trackerHealthKey = trackerHealthKey(health);
    showTrackerHealth(health);
    var failingSubscriptions = health.failed;
    var fallbackSubscriptions = subscriptions.filter(function (item) { return item.enabled !== false && trackerSyncState(item).status === 'fallback'; });
    var runHistory = $('#trackerRunHistory');
    runHistory.hidden = !refreshLogs.length && !failingSubscriptions.length && !fallbackSubscriptions.length;
    if (!runHistory.hidden) {
      var latestLog = refreshLogs[0];
      var recentFailures = failingSubscriptions.slice(0, 4).map(function (item) {
        return '<li><b>' + escapeHtml(item.journal_title || item.issn) + '</b><span title="' + escapeHtml(item.last_error || '') + '">' + escapeHtml(item.last_error || '抓取失败') + '</span></li>';
      }).join('');
      var sourceLabels = { backfill: '自动补抓', scheduled: '后台定时', automatic: '自动检查', manual: '手动检查', category: '分类检查', retry: '失败重试', added: '添加订阅', feed: '修改来源' };
      var logRows = refreshLogs.slice(0, 8).map(function (log) {
        var journal = subscriptionById[String(log.subscription_id)] || {};
        var logTitle = journal.journal_title || journal.issn || '已移除的期刊';
        var outcome = log.ok ? (log.error ? '完成·有提示' : '成功') : '失败';
        var outcomeClass = log.ok ? (log.error ? 'is-warning' : 'is-success') : 'is-error';
        var detail = log.error ? '<small title="' + escapeHtml(log.error) + '">' + escapeHtml(log.error) + '</small>' : '';
        var discoveryLabel = trackerSourceLabel(log.details && log.details.discovery_source);
        return '<li><time>' + escapeHtml(trackerDateLabel(log.checked_at, true)) + '</time><span class="tracker-run-log-title" title="' + escapeHtml(logTitle) + '">' + escapeHtml(logTitle) + '</span><span class="tracker-run-source">' + escapeHtml(sourceLabels[log.source] || '检查') + '</span><span class="tracker-run-discovery">' + discoveryLabel + '</span><b class="' + outcomeClass + '">' + outcome + '</b><span class="tracker-run-count">' + escapeHtml(trackerCountSummary(log.details, Number(log.article_count || 0))) + '</span>' + detail + '</li>';
      }).join('');
      runHistory.innerHTML = '<div class="tracker-run-banner' + (failingSubscriptions.length ? ' has-failures' : fallbackSubscriptions.length ? ' has-warnings' : '') + '"><div class="tracker-run-banner-title"><span class="tracker-run-indicator"></span><div><b>' + (failingSubscriptions.length ? '期刊更新需要关注' : health.stale.length ? '有订阅超过 24 小时未更新' : fallbackSubscriptions.length ? '部分订阅使用后备来源' : health.done < health.total ? '本轮订阅尚未全部更新' : '期刊更新检查正常') + '</b><span>' + (failingSubscriptions.length ? failingSubscriptions.length + ' 本期刊更新失败，可在期刊下方立即重试。' : latestLog ? '最近检查：' + escapeHtml(trackerDateLabel(latestLog.checked_at, true)) + '。' : '') + (fallbackSubscriptions.length ? ' ' + fallbackSubscriptions.length + ' 本期刊已通过后备来源完成更新。' : '') + ' 每日北京时间 07:30 自动检查。</span></div></div>' + (recentFailures ? '<ul class="tracker-run-failures">' + recentFailures + '</ul>' : '') + (logRows ? '<details class="tracker-run-details"><summary>最近检查记录（' + refreshLogs.length + '）</summary><ol>' + logRows + '</ol></details>' : '') + '</div>';
    }
    var unreadCount = articles.filter(function (article) { return article.is_read !== true; }).length;
    var unreadLabel = $('#trackerUnreadCount');
    if (unreadLabel) { unreadLabel.textContent = unreadCount + ' 篇未读'; unreadLabel.hidden = unreadCount === 0; }
    var markAllReadButton = $('#trackerMarkAllRead');

    var journalCategories = orderedTrackerCategoryNames(Array.from(new Set(subscriptions.map(function (item) { return String(item.category || '').trim() || '未分类'; }).concat(state.trackerCustomCategories || []))));
    var categoryRefreshButton = $('#trackerRefreshCategory');
    var refreshCategory = state.trackerJournalCategoryFilter;
    var refreshSubscriptions = subscriptions.filter(function (item) { return (String(item.category || '').trim() || '未分类') === refreshCategory && item.enabled !== false; });
    var failureScopeSubscriptions = subscriptions.filter(function (item) {
      if (item.enabled === false) return false;
      if (state.journalTrackerFilter !== 'all' && String(item.id) !== String(state.journalTrackerFilter)) return false;
      if (state.trackerJournalCategoryFilter !== 'all' && (String(item.category || '').trim() || '未分类') !== state.trackerJournalCategoryFilter) return false;
      return true;
    });
    var failedSubscriptions = failureScopeSubscriptions.filter(function (item) { return trackerSyncState(item).status === 'error'; });
    var retryFailedButton = $('#trackerRetryFailed');
    var trackerRefreshBusy = trackerRefreshIsBusy();
    categoryRefreshButton.hidden = refreshCategory === 'all';
    categoryRefreshButton.disabled = refreshCategory === 'all' || refreshSubscriptions.length === 0 || trackerRefreshBusy;
    categoryRefreshButton.textContent = state.journalTrackerRefreshingCategory === refreshCategory ? '正在刷新…' : '刷新此分类（' + refreshSubscriptions.length + '）';
    categoryRefreshButton.title = refreshCategory === 'all' ? '先选择一个期刊分类' : refreshSubscriptions.length ? '仅检查“' + refreshCategory + '”中的 ' + refreshSubscriptions.length + ' 本启用期刊' : '该分类没有启用中的期刊';
    retryFailedButton.hidden = !failedSubscriptions.length || failedSubscriptions.length === failingSubscriptions.length;
    retryFailedButton.disabled = trackerRefreshBusy;
    retryFailedButton.textContent = state.journalTrackerRetryingFailed ? '正在重试…' : '重试筛选内失败（' + failedSubscriptions.length + '）';
    retryFailedButton.title = state.journalTrackerFilter !== 'all'
      ? '仅重试当前选中的失败期刊'
      : state.trackerJournalCategoryFilter !== 'all'
        ? '仅重试“' + state.trackerJournalCategoryFilter + '”分类中的失败期刊'
        : '仅重试全部启用且上次抓取失败的期刊';
    $('#trackerRefresh').disabled = trackerRefreshBusy;
    $('#trackerRefresh').textContent = state.journalTrackerRefreshingAll ? '正在检查…' : '立即检查更新';
    var addCategorySelect = $('#trackerAddCategory');
    var addCategoryValue = state.trackerAddCategory === undefined ? '' : state.trackerAddCategory;
    if (addCategoryValue === '未分类' || addCategoryValue === '__default__' || addCategoryValue === '__new_category__') addCategoryValue = '';
    var addCategoryOptions = journalCategories.filter(function (category) { return category !== '未分类'; });
    if (addCategoryOptions.length || state.journalTrackerLoaded) {
      if (addCategoryOptions.indexOf(addCategoryValue) < 0) addCategoryValue = addCategoryOptions[0] || '';
      if (state.trackerAddCategory !== addCategoryValue) rememberTrackerAddCategory(addCategoryValue);
    }
    addCategorySelect.innerHTML = '<option value="" disabled>请选择或新建分类</option>' + addCategoryOptions.map(function (category) {
      return '<option value="' + escapeHtml(category) + '">' + escapeHtml(category) + '</option>';
    }).join('') + '<option value="__new_category__">＋新建分类…</option>';
    addCategorySelect.value = addCategoryValue && addCategoryOptions.indexOf(addCategoryValue) >= 0 ? addCategoryValue : '';
    var categoryManageButton = $('#trackerCategoryManageToggle');
    categoryManageButton.textContent = state.trackerCategoryManageMode ? '完成' : '管理分类';
    categoryManageButton.setAttribute('aria-pressed', String(Boolean(state.trackerCategoryManageMode)));
    var categoryOptions = '<option value="">未分类</option>' + journalCategories.filter(function (category) { return category !== '未分类'; }).map(function (category) {
      return '<option value="' + escapeHtml(category) + '">' + escapeHtml(category) + '</option>';
    }).join('') + '<option value="__new_category__">＋ 新建分类…</option>';
    var selectedJournalIds = Object.keys(state.trackerSelectedJournalIds || {}).filter(function (id) { return state.trackerSelectedJournalIds[id]; });
    var bulkTools = state.trackerCategoryManageMode ? '<div class="tracker-category-bulk-tools"><span>已选 ' + selectedJournalIds.length + ' 本期刊</span><select id="trackerBulkCategory" aria-label="批量移动到分类">' + categoryOptions + '</select><button type="button" data-tracker-bulk-apply' + (selectedJournalIds.length ? '' : ' disabled') + '>批量移动</button><button type="button" data-tracker-bulk-clear>取消选择</button></div>' : '';
    $('#trackerSubscriptions').classList.toggle('is-managing-categories', Boolean(state.trackerCategoryManageMode));
    function renderTrackerSubscription(item) {
      var sync = trackerSyncState(item);
      var isSelected = String(state.journalTrackerFilter) === String(item.id);
      var isBulkSelected = Boolean(state.trackerSelectedJournalIds && state.trackerSelectedJournalIds[String(item.id)]);
      var currentCategory = String(item.category || '').trim();
      var itemCategoryOptions = '<option value=""' + (!currentCategory ? ' selected' : '') + '>未分类</option>' + journalCategories.filter(function (category) { return category !== '未分类'; }).map(function (category) {
        return '<option value="' + escapeHtml(category) + '"' + (category === currentCategory ? ' selected' : '') + '>' + escapeHtml(category) + '</option>';
      }).join('') + '<option value="__new_category__">＋ 新建分类…</option>';
      var issue = health.issues.get(item);
      return '<div class="tracker-subscription' + (issue === 'failed' ? ' is-error' : issue === 'stale' ? ' is-stale' : sync.status === 'fallback' ? ' is-warning' : '') + (isSelected ? ' is-selected' : '') + (isBulkSelected ? ' is-bulk-selected' : '') + '">' +
        (state.trackerCategoryManageMode ? '<label class="tracker-bulk-select"><input type="checkbox" data-tracker-bulk-select="' + escapeHtml(item.id) + '"' + (isBulkSelected ? ' checked' : '') + '><span class="sr-only">选择 ' + escapeHtml(item.journal_title || item.issn) + '</span></label>' : '') +
        '<button type="button" class="tracker-subscription-main" data-tracker-select-journal="' + escapeHtml(item.id) + '" aria-pressed="' + isSelected + '" aria-label="查看期刊：' + escapeHtml(item.journal_title || item.issn) + '" title="' + escapeHtml(item.journal_title || item.issn) + '">' +
        '<b title="' + escapeHtml(item.journal_title || item.issn) + '">' + (trackerIsKeyword(item) ? '关键词：' : '') + escapeHtml(item.journal_title || item.issn) + '</b><span>' + escapeHtml(trackerIsKeyword(item) ? '关键词追踪 · 标题/摘要匹配' : item.issn === 'NBER-WP' ? '工作论文系列' : String(item.issn || '').indexOf('MANUAL-') === 0 ? (item.publisher === '按刊名检索' ? '按刊名检索' : '手动 RSS') : (item.issn || '')) + '</span></button>' +
        '<select class="tracker-subscription-category" data-tracker-category="' + escapeHtml(item.id) + '" aria-label="设置 ' + escapeHtml(item.journal_title || item.issn) + ' 的分类">' + itemCategoryOptions + '</select>' +
        (issue === 'stale' ? '<small class="tracker-stale-label">超过 24 小时未成功更新</small>' : '') +
        renderTrackerSyncDetails(item, trackerRefreshBusy) +
        (trackerIsKeyword(item) ? '' : '<div class="tracker-feed-config"><input type="url" data-tracker-feed-input="' + escapeHtml(item.id) + '" value="' + escapeHtml(item.feed_url || '') + '" placeholder="官网 RSS / Atom 地址" aria-label="' + escapeHtml(item.journal_title || item.issn) + ' RSS 地址"><button type="button" data-tracker-feed-save="' + escapeHtml(item.id) + '">保存 RSS</button></div>') +
        '<button type="button" data-tracker-remove="' + escapeHtml(item.id) + '" title="停止追踪" aria-label="停止追踪 ' + escapeHtml(item.journal_title || item.issn) + '">×</button></div>';
    }
    var drafts = new Map();
    $('#trackerSubscriptions').querySelectorAll('[data-tracker-feed-input]').forEach(function (input) {
      if (input.value !== input.defaultValue) drafts.set(input.dataset.trackerFeedInput, input.value);
    });
    if (state.trackerIssuesOnly) {
      $('#trackerSubscriptions').innerHTML = health.issues.size
        ? health.failed.concat(health.stale).map(renderTrackerSubscription).join('')
        : '<div class="tracker-empty">暂无异常，点击上方按钮返回全部订阅。</div>';
    } else $('#trackerSubscriptions').innerHTML = '<div class="tracker-category-toolbar">' + (state.trackerCategoryManageMode ? '勾选期刊后可批量移动；使用 ↑↓ 排序，或重命名、删除分类。' : '拖动分类左侧把手排序；可按分类整理和折叠期刊。') + '</div>' + bulkTools + (journalCategories.length ? journalCategories.map(function (category) {
      var grouped = subscriptions.filter(function (item) { return (String(item.category || '').trim() || '未分类') === category; });
      var isCollapsed = Boolean(state.trackerJournalCategoryCollapsed[category]);
      var categoryIndex = journalCategories.indexOf(category);
      var categoryColor = state.trackerCategoryColors[category] || '';
      var colorPicker = state.trackerCategoryManageMode && category !== '未分类' ? '<label class="tracker-category-color-picker" title="设置分类颜色"><span>色</span><input type="color" data-tracker-category-color="' + escapeHtml(category) + '" value="' + (categoryColor || '#346b64') + '" aria-label="设置 ' + escapeHtml(category) + ' 的颜色"></label>' : '';
      var categoryActions = state.trackerCategoryManageMode ? '<div class="tracker-journal-category-actions">' + colorPicker + '<button type="button" data-tracker-category-move="-1" data-tracker-category-name="' + escapeHtml(category) + '" aria-label="上移分类 ' + escapeHtml(category) + '" title="上移"' + (categoryIndex <= 0 ? ' disabled' : '') + '>↑</button><button type="button" data-tracker-category-move="1" data-tracker-category-name="' + escapeHtml(category) + '" aria-label="下移分类 ' + escapeHtml(category) + '" title="下移"' + (categoryIndex >= journalCategories.length - 1 ? ' disabled' : '') + '>↓</button>' + (category !== '未分类' ? '<button type="button" data-tracker-category-rename="' + escapeHtml(category) + '">重命名</button><button type="button" data-tracker-category-delete="' + escapeHtml(category) + '">删除</button>' : '') + '</div>' : '';
      var dragHandle = journalCategories.length > 1 ? '<button type="button" class="tracker-category-drag-handle" draggable="true" data-tracker-category-drag="' + escapeHtml(category) + '" aria-label="拖动排序：' + escapeHtml(category) + '" title="拖动调整分类顺序">⠿</button>' : '';
      var colorDot = '<i class="tracker-category-color-dot"' + (categoryColor ? ' style="--tracker-category-color:' + categoryColor + '"' : '') + ' aria-hidden="true"></i>';
      return '<section class="tracker-journal-category" data-tracker-category-name="' + escapeHtml(category) + '"><div class="tracker-journal-category-heading">' + dragHandle + '<button type="button" class="tracker-journal-category-toggle" data-tracker-category-toggle="' + escapeHtml(category) + '" aria-expanded="' + !isCollapsed + '">' + colorDot + '<span>' + escapeHtml(category) + '</span><b>' + grouped.length + '</b><span aria-hidden="true">' + (isCollapsed ? '▸' : '▾') + '</span></button>' + categoryActions + '</div><div class="tracker-journal-category-items"' + (isCollapsed ? ' hidden' : '') + '>' + (grouped.length ? grouped.map(renderTrackerSubscription).join('') : '<div class="tracker-category-empty">此分类暂无期刊；添加期刊时可选择此分类。</div>') + '</div></section>';
    }).join('') : '<div class="tracker-empty"><b>还没有追踪期刊</b><span>输入期刊名称搜索；添加后可在每本期刊下选择或新建分类。</span></div>');

    if (drafts.size) $('#trackerSubscriptions').querySelectorAll('[data-tracker-feed-input]').forEach(function (input) {
      if (drafts.has(input.dataset.trackerFeedInput)) input.value = drafts.get(input.dataset.trackerFeedInput);
    });
    if (sidebarOnly) return;
    var select = $('#trackerJournalFilter');
    var selected = state.journalTrackerFilter;
    select.innerHTML = '<option value="all">全部订阅</option>' + subscriptions.map(function (item) { return '<option value="' + escapeHtml(item.id) + '">' + (trackerIsKeyword(item) ? '关键词：' : '') + escapeHtml(item.journal_title || item.issn) + '</option>'; }).join('');
    if (selected !== 'all' && subscriptions.some(function (item) { return String(item.id) === String(selected); })) select.value = selected;
    else { state.journalTrackerFilter = 'all'; select.value = 'all'; }

    var categoryCounts = {};
    articles.forEach(function (article) {
      var subscription = subscriptionById[String(article.subscription_id)] || {};
      var category = String(subscription.category || '').trim() || '未分类';
      if (!categoryCounts[category]) categoryCounts[category] = { total: 0, unread: 0 };
      categoryCounts[category].total += 1;
      if (article.is_read !== true) categoryCounts[category].unread += 1;
    });
    var categoryFilter = $('#trackerCategoryFilter');
    var selectedCategory = state.trackerJournalCategoryFilter;
    categoryFilter.innerHTML = '<option value="all">全部分类</option>' + journalCategories.map(function (category) {
      var counts = categoryCounts[category] || { total: 0, unread: 0 };
      return '<option value="' + escapeHtml(category) + '">' + escapeHtml(category) + ' · ' + counts.total + ' 篇 / ' + counts.unread + ' 未读</option>';
    }).join('');
    if (selectedCategory !== 'all' && journalCategories.indexOf(selectedCategory) >= 0) categoryFilter.value = selectedCategory;
    else { state.trackerJournalCategoryFilter = 'all'; categoryFilter.value = 'all'; }
    var dateRangeSelect = $('#trackerPublicationRange');
    var customDateRange = $('#trackerCustomDateRange');
    var customDateFrom = $('#trackerPublicationFrom');
    var customDateTo = $('#trackerPublicationTo');
    var dateRangeHint = $('#trackerDateRangeHint');
    if (dateRangeSelect) dateRangeSelect.value = state.trackerPublicationRange || 'all';
    var discoveryRangeSelect = $('#trackerDiscoveryRange');
    var discoveryRangeHint = $('#trackerDiscoveryRangeHint');
    if (discoveryRangeSelect) discoveryRangeSelect.value = state.trackerDiscoveryRange || 'all';
    if (discoveryRangeHint) discoveryRangeHint.hidden = !state.trackerDiscoveryRange || state.trackerDiscoveryRange === 'all';
    if (customDateRange) customDateRange.hidden = state.trackerPublicationRange !== 'custom';
    if (customDateFrom) customDateFrom.value = state.trackerPublicationFrom || '';
    if (customDateTo) customDateTo.value = state.trackerPublicationTo || '';
    if (dateRangeHint) dateRangeHint.hidden = !(state.trackerPublicationRange === 'custom' && state.trackerPublicationFrom && state.trackerPublicationTo && state.trackerPublicationFrom > state.trackerPublicationTo);

    $('#trackerReadFilter').value = state.journalTrackerReadFilter;
    var visible = trackerVisibleArticles();
    var visibleIds = new Set(visible.map(function (article) { return String(article.id); }));
    state.trackerSelectedArticleIds = (state.trackerSelectedArticleIds || []).filter(function (id) { return visibleIds.has(String(id)); });
    var visibleCountLabel = state.journalTrackerReadFilter === 'all' ? '全部 ' : state.journalTrackerReadFilter === 'read' ? '已读 ' : '未读 ';
    $('#trackerVisibleCount').textContent = visibleCountLabel + visible.length + ' 篇';
    var visibleUnread = visible.filter(function (article) { return article.is_read !== true; });
    if (markAllReadButton) {
      markAllReadButton.disabled = visibleUnread.length === 0;
      markAllReadButton.textContent = '标为已读（' + visibleUnread.length + '）';
      markAllReadButton.title = visibleUnread.length ? '仅标记当前筛选范围内的 ' + visibleUnread.length + ' 篇未读文章' : '当前筛选范围没有未读文章';
    }
    var emptyIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5"/><circle cx="17" cy="17" r="4"/><path d="M20 20l2 2"/></svg>';
    function renderArticleCard(article) {
      var journal = subscriptionById[String(article.subscription_id)] || {};
      if (/^KEYWORD-/.test(journal.issn || '')) journal = trackerArticleJournal(article, journal);
      var authors = Array.isArray(article.authors) && article.authors.length ? article.authors.join('；') : '作者信息暂缺';
      var keywords = Array.isArray(article.keywords) ? article.keywords : [];
      var title = article.title || '未命名文章';
      var titleTranslation = trackerTitleNeedsTranslation(title) ? '<p class="tracker-title-translation" title="在线翻译会将标题和可用的登录邮箱发送给 MyMemory，失败时可使用本机翻译。登录后译文同步至云端" data-tracker-title-translation="' + escapeHtml(article.id) + '" aria-live="polite">正在自动翻译…</p>' : '';
      var abstractText = article.abstract || '';
      var sourceUrl = article.url || (article.doi ? 'https://doi.org/' + article.doi : '');
      var isRead = article.is_read === true;
      var desktopImported = Boolean(trackerZoteroImported['desktop:' + (article.doi || article.id)]);
      return '<article class="tracker-article' + (isRead ? '' : ' is-unread') + '">' +
      '<div class="tracker-article-meta">' + trackerArticleSelectionMarkup(article) + '<span class="tracker-article-journal">' + escapeHtml(journal.journal_title || '期刊') + '</span>' + trackerArticleCategoryMarkup(journal) + '<span class="tracker-read-badge ' + (isRead ? 'is-read' : 'is-unread') + '">' + (isRead ? '已读' : '未读') + '</span>' + trackerArticleDatesMarkup(article) + (article.doi ? '<span>DOI ' + escapeHtml(article.doi) + '</span>' : '') + '</div>' +
        '<h4><button type="button" class="tracker-article-title" data-tracker-open-detail="' + escapeHtml(article.id) + '">' + escapeHtml(title) + '</button></h4>' + titleTranslation + trackerEasyScholarRankMarkup(journal) + '<p class="tracker-article-authors">' + escapeHtml(authors) + '</p>' +
        (keywords.length ? '<div class="tracker-keywords">' + keywords.map(function (keyword) { return '<span>' + escapeHtml(keyword) + '</span>'; }).join('') + '</div><div class="tracker-provenance">关键词来源：' + escapeHtml(article.keyword_source || '未标明') + '</div>' : '<div class="tracker-provenance">该数据源尚未提供关键词</div>') +
        '<div class="tracker-provenance">文章 / 元数据来源：' + escapeHtml((article.metadata_sources || []).join('、') || '未标明') + '</div>' +
        '<details' + (abstractText ? '' : ' disabled') + '><summary>' + (abstractText ? '查看摘要 · ' + escapeHtml(article.abstract_source || '元数据') : '摘要暂未公开') + '</summary>' + (abstractText ? '<p class="tracker-article-abstract">' + escapeHtml(abstractText) + '</p>' : '') + '</details>' +
        '<div class="tracker-article-actions">' + (sourceUrl ? '<a href="' + escapeHtml(sourceUrl) + '" target="_blank" rel="noopener">打开原文</a>' : '') + '<button type="button" data-tracker-read-toggle="' + escapeHtml(article.id) + '" data-tracker-is-read="' + isRead + '">' + (isRead ? '标为未读' : '标为已读') + '</button><button type="button" data-tracker-save-ref="' + escapeHtml(article.id) + '">加入文献库</button><button type="button" data-tracker-zotero-desktop="' + escapeHtml(article.id) + '">' + (desktopImported ? '重新导入' : '导入Zotero') + '</button></div></article>';
    }
    function renderArticleGroup(key, label, items) {
      if (!items.length) return '';
      var collapsed = Boolean(state.trackerCollapsedGroups[key]);
      var sortMode = normalizeTrackerArticleSort(state.trackerArticleSorts[key]);
      var sortedItems = sortTrackerArticles(items, sortMode);
      var pageSize = 15;
      var pageCount = Math.max(1, Math.ceil(sortedItems.length / pageSize));
      var currentPage = Math.max(1, Math.min(pageCount, Number(state.trackerArticlePages[key]) || 1));
      state.trackerArticlePages[key] = currentPage;
      var startIndex = (currentPage - 1) * pageSize;
      var pageItems = sortedItems.slice(startIndex, startIndex + pageSize);
      var pager = pageCount > 1 ? '<nav class="tracker-article-pager" aria-label="' + label + '分页"><button type="button" data-tracker-page="' + key + '" data-tracker-page-target="first"' + (currentPage <= 1 ? ' disabled' : '') + '>首页</button><button type="button" data-tracker-page="' + key + '" data-tracker-page-delta="-1"' + (currentPage <= 1 ? ' disabled' : '') + '>上一页</button><span>第 ' + currentPage + ' / ' + pageCount + ' 页 · ' + (startIndex + 1) + '–' + Math.min(startIndex + pageSize, sortedItems.length) + ' / ' + sortedItems.length + ' 篇</span><label>跳至 <input type="number" data-tracker-page-input="' + key + '" min="1" max="' + pageCount + '" step="1" value="' + currentPage + '" aria-label="跳转到' + label + '页码，最大 ' + pageCount + ' 页"> 页</label><button type="button" data-tracker-page-jump="' + key + '">跳转</button><button type="button" data-tracker-page="' + key + '" data-tracker-page-delta="1"' + (currentPage >= pageCount ? ' disabled' : '') + '>下一页</button><button type="button" data-tracker-page="' + key + '" data-tracker-page-target="last"' + (currentPage >= pageCount ? ' disabled' : '') + '>尾页</button></nav>' : '';
      var sortOptions = [['discovered-newest', '收录时间：最新优先'], ['discovered-oldest', '收录时间：最早优先'], ['newest', '发表时间：最新优先'], ['oldest', '发表时间：最早优先']].map(function (option) {
        return '<option value="' + option[0] + '"' + (sortMode === option[0] ? ' selected' : '') + '>' + option[1] + '</option>';
      }).join('');
      return '<section class="tracker-article-group" data-tracker-group-section="' + key + '"><div class="tracker-article-group-header"><button type="button" class="tracker-article-group-toggle" data-tracker-group-toggle="' + key + '" aria-expanded="' + !collapsed + '"><span>' + label + '</span><b>' + sortedItems.length + '</b><span class="tracker-group-chevron" aria-hidden="true">' + (collapsed ? '▸' : '▾') + '</span></button><label class="tracker-article-sort">排序<select data-tracker-sort="' + key + '" aria-label="' + label + '排序" title="收录时间为首次收录，信息补全不会改变排序时间">' + sortOptions + '</select></label></div><div class="tracker-article-group-items"' + (collapsed ? ' hidden' : '') + '>' + pageItems.map(renderArticleCard).join('') + pager + '</div></section>';
    }
    if (visible.length) {
      var unreadArticles = visible.filter(function (article) { return article.is_read !== true; });
      var readArticles = visible.filter(function (article) { return article.is_read === true; });
      $('#trackerArticles').innerHTML = renderArticleGroup('unread', '未读文章', unreadArticles) + renderArticleGroup('read', '已读文章', readArticles);
    } else $('#trackerArticles').innerHTML = '<div class="tracker-empty">' + emptyIcon + '<b>' + (articles.length ? '没有匹配的文章' : '等待第一批最新文章') + '</b><span>' + (state.trackerDiscoveryRange && state.trackerDiscoveryRange !== 'all' ? '当前收录时段没有匹配的文章，可切换为“全部收录时间”或放宽其他筛选条件。' : subscriptions.length ? '点击“立即检查更新”，系统会优先读取官网 RSS，并由 Semantic Scholar 与 Crossref 补充元数据。' : '先在左侧添加要追踪的期刊，首次添加后会立即抓取近期文章。') + '</span></div>';

    renderTrackerBulkSelection();
    renderTrackerArticleDetail();
    scheduleVisibleTrackerTitleTranslations();

    var badge = $('#navTrackerBadge');
    badge.textContent = unreadCount;
    badge.hidden = !unreadCount || state.panel === 'journal-tracker';
  }

  function scrollTrackerArticleGroupToTop(group) {
    var articleList = $('#trackerArticles');
    var section = articleList && articleList.querySelector('[data-tracker-group-section="' + group + '"]');
    if (!section) return;
    articleList.scrollTop += section.getBoundingClientRect().top - articleList.getBoundingClientRect().top;
  }

  var trackerJournalSearchRequestId = 0;
  var trackerKeywordPendingOwner = '';
  function renderTrackerKeywordAvailability() {
    var button = $('#trackerKeywordSubmit'), hint = $('#trackerKeywordAvailability');
    if (!button || !hint) return;
    var ready = state.journalTracker.keywordTrackingVersion === 1, pending = account && trackerKeywordPendingOwner === account.id;
    button.disabled = !account || !ready || Boolean(pending);
    button.textContent = !account ? '登录后追踪' : pending ? '正在添加…' : ready ? '追踪关键词' : '后端待部署';
    hint.hidden = Boolean(account && ready);
    hint.textContent = !account ? '登录后可使用关键词追踪。' : '关键词追踪后端待部署，现有期刊追踪仍可使用。';
  }
  async function addTrackerKeyword(event) {
    event.preventDefault();
    var owner = account && account.id, query = $('#trackerKeywordQuery').value.trim(), button = $('#trackerKeywordSubmit');
    if (!owner) { toast('请先登录后添加关键词追踪'); return; }
    if (state.journalTracker.keywordTrackingVersion !== 1) { setTrackerStatus('关键词追踪后端待部署，暂时不能添加。', true); return; }
    if (trackerKeywordPendingOwner === owner || trackerRefreshIsBusy()) return;
    if (query.length < 2 || query.length > 150) { setTrackerStatus('请输入2至150字的关键词或短语', true); return; }
    var category = state.trackerAddCategory || '关键词追踪';
    trackerKeywordPendingOwner = owner; button.disabled = true; button.textContent = '正在添加…';
    setTrackerStatus('正在保存关键词并检索最新文献…', false);
    try {
      var result = await journalTrackerRequest({ action: 'add-keyword', query: query, category: category });
      if (!account || account.id !== owner) return;
      if (!result || result.keywordTrackingVersion !== 1) throw new Error('关键词追踪后端尚未更新，请先部署新版 journal-tracker 函数');
      state.trackerArticlePages = { unread: 1, read: 1 };
      applyJournalTrackerData(result);
      if ($('#trackerKeywordQuery').value.trim() === query) $('#trackerKeywordQuery').value = '';
      setTrackerStatus(result.warning || (result.existing ? '该关键词已在追踪列表中' : '关键词已保存，将与期刊一起每天07:30检查更新'), Boolean(result.warning));
      toast(result.existing ? '该关键词已追踪' : '已添加关键词追踪');
    } catch (error) { if (account && account.id === owner) setTrackerStatus(error.message || '关键词添加失败，请重试', true); }
    finally {
      if (trackerKeywordPendingOwner === owner) { trackerKeywordPendingOwner = ''; renderTrackerKeywordAvailability(); }
    }
  }
  function hideTrackerJournalSearchResults(clearQuery) {
    trackerJournalSearchRequestId += 1;
    trackerJournalSearchCandidates = [];
    var container = $('#trackerSearchResults');
    container.hidden = true;
    container.replaceChildren();
    if (clearQuery) $('#trackerJournalQuery').value = '';
    var formButton = $('#trackerSearchForm button[type="submit"]');
    formButton.disabled = false;
    formButton.textContent = '查找';
  }

  function searchTrackerJournals(event) {
    event.preventDefault();
    var query = $('#trackerJournalQuery').value.trim();
    if (query.length < 2) { hideTrackerJournalSearchResults(false); toast('请输入期刊名称或 ISSN'); return; }
    hideTrackerJournalSearchResults(false);
    var requestId = ++trackerJournalSearchRequestId;
    var formButton = $('#trackerSearchForm button');
    formButton.disabled = true; formButton.textContent = '查找中…';
    setTrackerStatus('', false);
    journalTrackerRequest({ action: 'search', query: query }).then(function (result) {
      if (requestId !== trackerJournalSearchRequestId || $('#trackerJournalQuery').value.trim() !== query) return;
      var journals = Array.isArray(result.journals) ? result.journals : [];
      renderTrackerJournalCandidates(journals, query);
    }).catch(function (error) { if (requestId === trackerJournalSearchRequestId) setTrackerStatus((error && error.message) || '期刊查找失败', true); }).then(function () { if (requestId === trackerJournalSearchRequestId) { formButton.disabled = false; formButton.textContent = '查找'; } });
  }

  function normalizeTrackerJournalTitle(value) {
    return String(value || '').normalize('NFKC').toLocaleLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '');
  }

  function trackerJournalSubscription(journal) {
    var issns = String(journal && journal.issn || '').split(/[;,，；/\s]+/).map(function (value) {
      return value.replace(/[^0-9x]/gi, '').toUpperCase();
    }).filter(Boolean);
    var title = normalizeTrackerJournalTitle(journal && (journal.title || journal.journal_title));
    return (state.journalTracker.subscriptions || []).find(function (subscription) {
      if (/^KEYWORD-/.test(subscription.issn || '')) return false;
      var trackedIssns = String(subscription.issn || '').split(/[;,，；/\s]+/).map(function (value) {
        return value.replace(/[^0-9x]/gi, '').toUpperCase();
      }).filter(Boolean);
      if (issns.length && trackedIssns.some(function (issn) { return issns.indexOf(issn) >= 0; })) return true;
      var trackedTitle = normalizeTrackerJournalTitle(subscription.journal_title || subscription.title);
      return Boolean(title && trackedTitle && title === trackedTitle);
    });
  }

  var trackerJournalSearchCandidates = [];
  function renderTrackerJournalCandidates(journals, query) {
    var container = $('#trackerSearchResults');
    trackerJournalSearchCandidates = journals;
    container.hidden = false;
    var header = '<div class="tracker-search-results-head"><span>查找结果</span><button type="button" data-tracker-close-results aria-label="清除期刊查找结果">清除</button></div>';
    if (journals.length) {
      container.innerHTML = header + journals.map(function (journal) {
        var fullTitle = journal.title || journal.issn;
        var subscription = trackerJournalSubscription(journal);
        var action = subscription
          ? '<button type="button" class="tracker-untrack" data-tracker-remove="' + escapeHtml(subscription.id) + '" aria-label="取消追踪 ' + escapeHtml(fullTitle) + '">取消追踪</button>'
          : '<button type="button" data-tracker-add="' + escapeHtml(journal.issn) + '" aria-label="追踪 ' + escapeHtml(fullTitle) + '">追踪</button>';
        var identifierLabel = journal.issn === 'NBER-WP' ? '工作论文系列' : journal.issn;
        return '<div class="tracker-search-result"><div><b title="' + escapeHtml(fullTitle) + '" aria-label="期刊全名：' + escapeHtml(fullTitle) + '">' + escapeHtml(fullTitle) + '</b><span>' + escapeHtml(identifierLabel) + (journal.publisher ? ' · ' + escapeHtml(journal.publisher) : '') + '</span></div>' + action + '</div>';
      }).join('');
    } else {
      container.innerHTML = header + '<div class="tracker-empty"><b>没有找到期刊</b><span>请检查名称，或改用完整刊名、ISSN 搜索。</span></div>';
    }
  }

  function addTrackerJournal(issn, button) {
    if (button) { button.disabled = true; button.textContent = '添加中…'; }
    setTrackerStatus('正在创建订阅并抓取近期文章，首次更新可能需要十几秒…', false);
    var category = $('#trackerAddCategory').value;
    if (!category || category === '__default__' || category === '__new_category__' || category === '未分类') {
      if (button) { button.disabled = false; button.textContent = '追踪'; }
      setTrackerStatus('请先为新期刊选择分类，或新建分类。', true);
      return;
    }
    var addPayload = { action: 'add', issn: issn, category: category };
    journalTrackerRequest(addPayload).then(function (result) {
      applyJournalTrackerData(result);
      hideTrackerJournalSearchResults(true);
      setTrackerStatus(result.warning ? '订阅已保存，但首次检查未找到文章：' + result.warning : '', false);
      toast(result.warning ? '订阅已保存；可为该期刊补充官网 RSS' : '期刊已加入每日追踪');
    }).catch(function (error) {
      setTrackerStatus((error && error.message) || '添加期刊失败', true);
      if (button) { button.disabled = false; button.textContent = '追踪'; }
    });
  }

  function persistTrackerFeed(body, automatic) {
    return journalTrackerRequest({ action: 'set-feed', id: body.id, feedUrl: body.feedUrl }).then(function (result) {
      applyJournalTrackerData(result);
      if (!automatic) toast(body.feedUrl ? 'RSS 地址已保存并开始同步' : '已清除 RSS 地址，将使用 Crossref 后备');
    });
  }

  function queueTrackerFeedAutoSave(input) {
    if (!input) return;
    var body = { id: input.dataset.trackerFeedInput, feedUrl: input.value.trim() };
    queueAutoSave('tracker-feed:' + body.id, body, persistTrackerFeed);
  }

  function saveTrackerFeed(id, button) {
    var input = $('[data-tracker-feed-input="' + CSS.escape(String(id)) + '"]');
    if (!input) return;
    if (button) { button.disabled = true; button.textContent = '保存中…'; }
    saveImmediately('tracker-feed:' + id, { id: id, feedUrl: input.value.trim() }, persistTrackerFeed).then(function () {
      var slot = autoSaveSlots['tracker-feed:' + id];
      if (slot && slot.dirty) {
        toast('RSS 地址暂未同步成功，将自动重试');
        if (button) { button.disabled = false; button.textContent = '保存 RSS'; }
      }
    });
  }

  function saveTrackerJournalCategory(id, category) {
    journalTrackerRequest({ action: 'set-category', id: id, category: category }).then(function (result) {
      updateTrackerCategoryCatalog({ action: 'set-category', category: category });
      applyJournalTrackerData(result);
      toast(category ? '期刊已归入「' + category + '」' : '期刊已移至未分类');
    }).catch(function (error) {
      renderJournalTracker();
      toast((error && error.message) || '保存期刊分类失败');
    });
  }

  function cleanTrackerCategoryName(value) {
    return String(value || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 60);
  }

  function runTrackerCategoryAction(payload, successMessage) {
    journalTrackerRequest(payload).then(function (result) {
      state.trackerSelectedJournalIds = {};
      updateTrackerCategoryCatalog(payload);
      applyJournalTrackerData(result);
      toast(successMessage);
    }).catch(function (error) {
      toast((error && error.message) || '分类操作失败');
    });
  }

  function renameTrackerCategory(category) {
    var proposed = window.prompt('将分类「' + category + '」重命名为（最多 60 个字符）：', category);
    if (proposed === null) return;
    var nextName = cleanTrackerCategoryName(proposed);
    if (!nextName || nextName === '未分类' || nextName === '__new_category__') { toast('请输入有效的分类名称'); return; }
    if (nextName === category) return;
    var exists = (state.journalTracker.subscriptions || []).some(function (item) { return cleanTrackerCategoryName(item.category) === nextName; });
    if (exists && !confirm('分类「' + nextName + '」已存在。继续后会将两个分类合并，是否继续？')) return;
    var hasAssignedJournals = (state.journalTracker.subscriptions || []).some(function (item) { return cleanTrackerCategoryName(item.category) === category; });
    if (!hasAssignedJournals) {
      updateTrackerCategoryCatalog({ action: 'rename-category', from: category, to: nextName });
      if (state.trackerAddCategory === category) rememberTrackerAddCategory(nextName);
      if (state.trackerJournalCategoryFilter === category) state.trackerJournalCategoryFilter = nextName;
      saveTrackerDisplayPreferences();
      renderJournalTracker();
      toast('分类已重命名');
      return;
    }
    runTrackerCategoryAction({ action: 'rename-category', from: category, to: nextName }, exists ? '分类已合并' : '分类已重命名');
  }

  function deleteTrackerCategory(category) {
    if (!confirm('删除分类「' + category + '」？其中的期刊不会删除，会移入“未分类”。')) return;
    runTrackerCategoryAction({ action: 'delete-category', category: category }, '分类已删除，期刊已移入未分类');
  }

  function applyTrackerBulkCategory() {
    var ids = Object.keys(state.trackerSelectedJournalIds || {}).filter(function (id) { return state.trackerSelectedJournalIds[id]; });
    if (!ids.length) { toast('请先选择期刊'); return; }
    var category = $('#trackerBulkCategory').value;
    if (category === '__new_category__') {
      var proposed = window.prompt('输入新的期刊分类名称（最多 60 个字符）：');
      if (proposed === null) return;
      category = cleanTrackerCategoryName(proposed);
      if (!category || category === '未分类' || category === '__new_category__') { toast('请输入有效的分类名称'); return; }
    }
    runTrackerCategoryAction({ action: 'set-categories', ids: ids, category: category }, category ? '已将 ' + ids.length + ' 本期刊移动到「' + category + '」' : '已将 ' + ids.length + ' 本期刊移入未分类');
  }

  function removeTrackerJournal(id) {
    var subscription = (state.journalTracker.subscriptions || []).filter(function (item) { return String(item.id) === String(id); })[0];
    if (!subscription || !confirm('停止追踪“' + (subscription.journal_title || subscription.issn) + '”？已抓取的该期刊文章也会删除。')) return;
    journalTrackerRequest({ action: 'remove', id: id }).then(function (result) {
      applyJournalTrackerData(result);
      if (!$('#trackerSearchResults').hidden) renderTrackerJournalCandidates(trackerJournalSearchCandidates);
      toast('已停止追踪该期刊');
    }).catch(function (error) { toast((error && error.message) || '删除失败'); });
  }

  function refreshJournalTracker() {
    if (trackerRefreshIsBusy()) return;
    var button = $('#trackerRefresh');
    state.journalTrackerRefreshingAll = true;
    renderJournalTracker();
    button.disabled = true; button.textContent = '正在检查…';
    setTrackerStatus('正在逐个检查期刊更新并补齐摘要、主题词…', false);
    journalTrackerRequest({ action: 'refresh' }).then(function (result) {
      applyJournalTrackerData(result);
      var failed = (result.results || []).filter(function (item) { return !item.ok; }).length;
      setTrackerStatus(failed ? failed + ' 个期刊暂时抓取失败，其他期刊已完成更新。' : '', Boolean(failed));
      toast(failed ? '检查完成，部分期刊需稍后重试' : '文献追踪已更新');
    }).catch(function (error) { setTrackerStatus((error && error.message) || '检查更新失败', true); }).then(function () {
      state.journalTrackerRefreshingAll = false;
      renderJournalTracker();
    });
  }

  function refreshTrackerCategory() {
    var category = state.trackerJournalCategoryFilter;
    if (category === 'all' || trackerRefreshIsBusy()) return;
    var subscriptions = (state.journalTracker.subscriptions || []).filter(function (item) { return (String(item.category || '').trim() || '未分类') === category && item.enabled !== false; });
    if (!subscriptions.length) { toast('该分类没有启用中的期刊'); return; }
    state.journalTrackerRefreshingCategory = category;
    renderJournalTracker();
    setTrackerStatus('正在检查“' + category + '”中的 ' + subscriptions.length + ' 本期刊…', false);
    journalTrackerRequest({ action: 'refresh-category', category: category }).then(function (result) {
      applyJournalTrackerData(result);
      var results = Array.isArray(result.results) ? result.results : [];
      var failed = results.filter(function (item) { return !item.ok; }).length;
      var succeeded = results.length - failed;
      setTrackerStatus('分类“' + category + '”检查完成：' + succeeded + ' 本成功' + (failed ? '，' + failed + ' 本失败' : '') + '。', Boolean(failed));
      toast(failed ? '分类检查完成，部分期刊稍后重试' : '分类“' + category + '”已更新');
    }).catch(function (error) {
      setTrackerStatus((error && error.message) || '分类检查更新失败', true);
    }).then(function () {
      state.journalTrackerRefreshingCategory = '';
      renderJournalTracker();
    });
  }

  async function retryFailedTrackerJournals(allScopes) {
    if (trackerRefreshIsBusy() || !account) return;
    var owner = account.id, session = titleSync;
    var category = allScopes ? 'all' : state.trackerJournalCategoryFilter;
    var journalId = allScopes ? 'all' : state.journalTrackerFilter;
    var queue = trackerHealth(state.journalTracker.subscriptions, Date.now()).failed.filter(function (item) {
      return (journalId === 'all' || String(item.id) === String(journalId)) &&
        (category === 'all' || (String(item.category || '').trim() || '未分类') === category);
    });
    if (!queue.length) { toast('当前范围没有失败的订阅'); return; }
    function sameOwner() { return account && account.id === owner && session === titleSync; }
    state.journalTrackerRetryingFailed = true;
    var unknown = 0, latest = null, target = state.journalTracker;
    try {
      renderTrackerView(true);
      for (var i = 0; i < queue.length && sameOwner(); i++) {
        setTrackerStatus('正在重试 ' + (i + 1) + ' / ' + queue.length + ' · ' + queue[i].journal_title, false);
        try {
          // Keep each retry independent so a slow publisher cannot time out the entire batch.
          var result = await journalTrackerRequest({ action: 'retry-failed', category: category, journalId: queue[i].id });
          if (!sameOwner()) return;
          if (!Array.isArray(result.subscriptions) || !Array.isArray(result.articles)) { unknown++; continue; }
          if (target !== state.journalTracker) { latest = null; unknown++; continue; }
          latest = result;
          state.journalTracker.subscriptions = result.subscriptions;
          state.journalTracker.refreshLogs = result.refreshLogs || [];
          renderTrackerView(true);
        } catch (_) { unknown++; }
      }
    } finally {
      if (sameOwner()) {
        state.journalTrackerRetryingFailed = false;
        if (latest && target === state.journalTracker) applyJournalTrackerData(latest);
        else renderTrackerView(true);
        var ids = new Set(queue.map(function (item) { return item.id; }));
        var remaining = state.journalTracker.subscriptions.filter(function (item) {
          return ids.has(item.id) && item.enabled !== false && trackerSyncState(item).status === 'error';
        }).length;
        var msg = '重试结束，当前仍显示失败 ' + remaining + ' 条' + (unknown ? '，有 ' + unknown + ' 次请求未确认，请稍后核对' : '');
        setTrackerStatus(msg, Boolean(remaining || unknown));
        toast(msg);
      }
    }
  }

  function refreshOneTrackerJournal(id) {
    if (trackerRefreshIsBusy()) return;
    var subscription = trackerSubscriptionMap()[String(id)];
    if (!subscription || subscription.enabled === false) return;
    state.journalTrackerRefreshingId = String(id);
    renderJournalTracker();
    setTrackerStatus('正在检查“' + (subscription.journal_title || subscription.issn) + '”…', false);
    return journalTrackerRequest({ action: 'refresh', id: id }).then(function (result) {
      applyJournalTrackerData(result);
      var outcome = (result.results || []).find(function (item) { return String(item.id) === String(id); });
      if (!outcome) throw new Error('没有返回该期刊的检查结果，请重新载入后重试');
      if (!outcome.ok) {
        setTrackerStatus(outcome.error || '该期刊暂时无法更新，可查看期刊下方的失败原因。', true);
        toast('该期刊检查失败');
      } else {
        setTrackerStatus('该期刊检查完成：' + trackerCountSummary(outcome.details, Number(outcome.processed || 0)) + '。' + (outcome.warning || ''), false);
        toast(outcome.warning ? '已通过后备来源完成检查' : '该期刊检查完成');
      }
    }).catch(function (error) {
      setTrackerStatus((error && error.message) || '期刊检查失败，请稍后重试', true);
    }).then(function () {
      state.journalTrackerRefreshingId = '';
      renderJournalTracker();
    });
  }

  function resetTrackerPagination() {
    state.trackerArticlePages = { unread: 1, read: 1 };
    var articleList = $('#trackerArticles');
    if (articleList) articleList.scrollTop = 0;
  }

  function setTrackerArticlePage(group, value) {
    if (group !== 'unread' && group !== 'read') return;
    var matchedArticles = trackerVisibleArticles().filter(function (article) {
      return group === 'read' ? article.is_read === true : article.is_read !== true;
    });
    var maximumPage = Math.max(1, Math.ceil(matchedArticles.length / 15));
    var requestedPage = value === 'first' ? 1 : value === 'last' ? maximumPage : Number(value);
    state.trackerArticlePages[group] = Math.max(1, Math.min(maximumPage, Number.isFinite(requestedPage) ? Math.floor(requestedPage) : 1));
    renderJournalTracker();
    scrollTrackerArticleGroupToTop(group);
  }

  function setTrackerArticleSort(group, value) {
    if (group !== 'unread' && group !== 'read') return;
    state.trackerArticleSorts[group] = normalizeTrackerArticleSort(value);
    state.trackerArticlePages[group] = 1;
    saveTrackerDisplayPreferences();
    renderJournalTracker();
    scrollTrackerArticleGroupToTop(group);
  }

  function setTrackerDiscoveryRange(value) {
    state.trackerDiscoveryRange = ['all', 'today', '7days'].indexOf(value) >= 0 ? value : 'all';
    state.trackerArticlePages = { unread: 1, read: 1 };
    saveTrackerDisplayPreferences();
    renderJournalTracker();
    var articleList = $('#trackerArticles');
    if (articleList) articleList.scrollTop = 0;
  }

  function loadTrackerReferenceFolders() {
    if (state.trackerReferenceFoldersLoading || state.trackerReferenceImporting) return Promise.resolve(false);
    state.trackerReferenceFoldersLoading = true;
    state.trackerReferenceFoldersError = '';
    renderTrackerBulkSelection();
    return api('/api/references/folders').then(function (result) {
      if (!result.ok || !Array.isArray(result.folders)) throw new Error(result.error || '文件夹加载失败');
      state.trackerReferenceFolders = result.folders;
      var selectedId = String(state.trackerReferenceFolderId || '');
      if (selectedId && !result.folders.some(function (folder) { return String(folder.id) === selectedId; })) {
        state.trackerReferenceFolderId = '';
        toast('原目标文件夹已不存在，已切回“未分类”，请确认后再保存');
      }
      return true;
    }).catch(function (error) {
      state.trackerReferenceFoldersError = (error && error.message) || '文件夹加载失败';
      return false;
    }).then(function (result) { state.trackerReferenceFoldersLoading = false; renderTrackerBulkSelection(); return result; });
  }
  function renderTrackerReferenceFolders() {
    var select = $('#trackerReferenceFolder'), status = $('#trackerReferenceFolderStatus');
    if (!select) return;
    var folderId = String(state.trackerReferenceFolderId || '');
    select.innerHTML = '<option value="">未分类</option>' + (state.trackerReferenceFolders || []).map(function (folder) {
      return '<option value="' + escapeHtml(String(folder.id)) + '"' + (String(folder.id) === folderId ? ' selected' : '') + '>' + escapeHtml(folder.name || '未命名文件夹') + '</option>';
    }).join('');
    select.value = folderId;
    select.disabled = state.trackerReferenceImporting || state.trackerReferenceFoldersLoading || Boolean(state.trackerReferenceFoldersError);
    $('#trackerReferenceFolderRefresh').disabled = state.trackerReferenceImporting || state.trackerReferenceFoldersLoading;
    status.textContent = state.trackerReferenceFoldersLoading ? '正在加载文件夹…' : state.trackerReferenceFoldersError ? '文件夹加载失败，请点击刷新文件夹重试。' : '';
    status.hidden = !status.textContent;
    status.title = state.trackerReferenceFoldersError || '';
  }
  function renderTrackerBulkSelection() {
    var selected = state.trackerSelectedArticleIds || [], busy = state.trackerReferenceImporting;
    var count = $('#trackerSelectedCount'), importButton = $('#trackerImportSelected');
    if (!count || !importButton) return;
    count.textContent = '已选 ' + selected.length + ' 篇（可跨页选择）';
    importButton.textContent = busy ? '正在保存…' : '批量加入文献库（' + selected.length + '）';
    var folderUnavailable = state.trackerReferenceFoldersLoading || Boolean(state.trackerReferenceFoldersError);
    importButton.disabled = busy || folderUnavailable || !selected.length;
    renderTrackerReferenceFolders();
    $('#trackerSelectPage').disabled = busy || !trackerCurrentPageArticles().length;
    $('#trackerClearSelection').disabled = busy || !selected.length;
    document.querySelectorAll('[data-tracker-select]').forEach(function (checkbox) {
      checkbox.disabled = busy;
      checkbox.checked = selected.indexOf(String(checkbox.dataset.trackerSelect)) >= 0;
    });
    document.querySelectorAll('[data-tracker-save-ref]').forEach(function (button) { button.disabled = busy || folderUnavailable; });
    var report = state.trackerReferenceImportReport, result = $('#trackerImportResult');
    result.hidden = !report;
    if (!report) { result.replaceChildren(); return; }
    result.innerHTML = '<p>' + escapeHtml(report.message) + '</p>' + (report.failures && report.failures.length ? '<details><summary>查看失败项</summary><ul>' + report.failures.map(function (item) { return '<li>' + escapeHtml(item.title || item.articleId || '未命名文章') + '：' + escapeHtml(item.error || '保存失败') + '</li>'; }).join('') + '</ul></details>' : '');
  }
  function selectTrackerArticle(id, checked) {
    if (state.trackerReferenceImporting) return;
    id = String(id);
    if (!trackerVisibleArticles().some(function (article) { return String(article.id) === id; })) return;
    var selected = state.trackerSelectedArticleIds || [];
    if (checked && selected.indexOf(id) < 0) {
      if (selected.length >= 200) toast('一次最多选择 200 篇文章');
      else selected.push(id);
    } else if (!checked) selected = selected.filter(function (item) { return item !== id; });
    state.trackerSelectedArticleIds = selected;
    renderTrackerBulkSelection();
  }
  function selectTrackerCurrentPage() {
    if (state.trackerReferenceImporting) return;
    var selected = (state.trackerSelectedArticleIds || []).slice();
    trackerCurrentPageArticles().forEach(function (article) { var id = String(article.id); if (selected.length < 200 && selected.indexOf(id) < 0) selected.push(id); });
    state.trackerSelectedArticleIds = selected;
    if (selected.length === 200) toast('一次最多选择 200 篇文章');
    renderTrackerBulkSelection();
  }
  function importTrackedArticlesToLibrary(ids) {
    if (state.trackerReferenceImporting) return Promise.resolve(false);
    if (state.trackerReferenceFoldersLoading || state.trackerReferenceFoldersError) { toast('请等待文件夹载入，或点击“刷新文件夹”重试'); return Promise.resolve(false); }
    var folderId = String(state.trackerReferenceFolderId || '');
    ids = Array.from(new Set(ids.map(String)));
    if (!ids.length || ids.length > 200) { toast('请选择 1 至 200 篇文章'); return Promise.resolve(false); }
    var articles = state.journalTracker.articles || [], subscriptions = trackerSubscriptionMap();
    var requested = ids.map(function (id) { return articles.find(function (article) { return String(article.id) === id; }); });
    if (requested.some(function (article) { return !article; })) { toast('部分文章已变化，请重新选择'); return Promise.resolve(false); }
    var items = requested.map(function (article) {
      var journal = subscriptions[String(article.subscription_id)] || {};
      if (/^KEYWORD-/.test(journal.issn || '')) journal = trackerArticleJournal(article, journal);
      return { trackerArticleId: String(article.id), title: article.title || '', authors: (article.authors || []).join('；'),
        year: String(article.publication_date || '').slice(0, 4), source: journal.journal_title || '', doi: article.doi || '', url: article.url || '',
        abstract: article.abstract || '', abstractSource: article.abstract_source || '', keywords: (article.keywords || []).join('，'), keywordsSource: article.keyword_source || '' };
    });
    state.trackerReferenceImporting = true;
    state.trackerReferenceImportReport = { message: '正在保存 ' + items.length + ' 篇文章，请稍候…' };
    renderTrackerBulkSelection();
    return api('/api/references', { method: 'POST', body: JSON.stringify({ action: 'import-tracked', items: items, folderId: folderId }) }).then(function (saved) {
      if (!saved.ok) throw new Error(saved.error || '保存失败，请重试');
      if (saved.importVersion !== 2 || String(saved.importFolderId || '') !== folderId || !Array.isArray(saved.importResults) || saved.importResults.length !== ids.length || !saved.referenceLibrary || !Array.isArray(saved.referenceLibrary.items) || new Set(saved.importResults.map(function (item) { return String(item && item.articleId); })).size !== ids.length || saved.importResults.some(function (item) { return !item || ids.indexOf(String(item.articleId)) < 0 || ['added', 'duplicate', 'failed'].indexOf(item.status) < 0; })) throw new Error('保存结果不完整，请刷新页面后重试');
      var completed = saved.importResults.filter(function (item) { return item.status === 'added' || item.status === 'duplicate'; }).map(function (item) { return String(item.articleId); });
      var added = saved.importResults.filter(function (item) { return item.status === 'added'; }).length;
      var duplicates = saved.importResults.filter(function (item) { return item.status === 'duplicate'; }).length;
      var failures = saved.importResults.filter(function (item) { return item.status === 'failed'; });
      state.referenceLibrary = saved.referenceLibrary;
      state.trackerReferenceFolders = saved.referenceLibrary.folders || [];
      state.trackerSelectedArticleIds = (state.trackerSelectedArticleIds || []).filter(function (id) { return completed.indexOf(String(id)) < 0; });
      var message = '加入文献库完成：新增 ' + added + ' 篇，已存在 ' + duplicates + ' 篇，失败 ' + failures.length + ' 篇。新条目保存到“' + (saved.importFolderName || '未分类') + '”；已有条目保持原文件夹。' + (failures.length ? '失败项可再次保存；批量选择中的失败项保留勾选。' : '可在“文献与引用”查看。');
      state.trackerReferenceImportReport = { message: message, failures: failures };
      toast('文献库：新增 ' + added + ' 篇 · 已存在 ' + duplicates + ' 篇 · 失败 ' + failures.length + ' 篇');
      return true;
    }).catch(function (error) {
      state.trackerReferenceImportReport = { message: '加入文献库失败：' + ((error && error.message) || '请重试') + '。选择已保留，可再次保存。' };
      toast('加入文献库失败，选择已保留');
      return false;
    }).then(function (result) { state.trackerReferenceImporting = false; renderTrackerBulkSelection(); return result; });
  }
  function saveTrackedArticleToLibrary(id) { return importTrackedArticlesToLibrary([id]); }

  var trackerZoteroImportedKey = 'academic-workbench-zotero-imported-v1';
  var trackerZoteroImported = Object.create(null);
  var trackerZoteroBridgeChannel = 'academic-workbench-zotero-bridge-v1';
  var trackerZoteroBridgeRequests = Object.create(null);
  var trackerZoteroPendingImports = Object.create(null);
  var trackerZoteroPendingArticleId = '';
  var trackerZoteroPendingButton = null;
  try { trackerZoteroImported = JSON.parse(localStorage.getItem(trackerZoteroImportedKey) || '{}') || Object.create(null); } catch (_) {}
  window.addEventListener('message', function (event) {
    if (event.source !== window || event.origin !== location.origin || !event.data || event.data.channel !== trackerZoteroBridgeChannel || event.data.type !== 'result') return;
    var requestId = String(event.data.requestId || '');
    var pending = trackerZoteroBridgeRequests[requestId];
    if (!pending) return;
    clearTimeout(pending.timeout);
    delete trackerZoteroBridgeRequests[requestId];
    if (event.data.ok) pending.resolve(event.data.result || {});
    else pending.reject(new Error(event.data.error || 'Zotero 桌面端未能确认导入'));
  });
  function openTrackerZoteroSetup() { $('#trackerZoteroTestResult').textContent = ''; $('#trackerZoteroOverlay').hidden = false; }
  function closeTrackerZoteroSetup() { $('#trackerZoteroOverlay').hidden = true; }
  function trackerZoteroCreators(article) {
    return (Array.isArray(article.authors) ? article.authors : []).map(function (author) {
      var name = String(author || '').trim();
      if (!name) return null;
      var parts = name.split(/\s*,\s*/);
      if (parts.length > 1) return { creatorType: 'author', firstName: parts.slice(1).join(' '), lastName: parts[0] };
      var words = name.split(/\s+/);
      return words.length > 1 ? { creatorType: 'author', firstName: words.slice(0, -1).join(' '), lastName: words[words.length - 1] } : { creatorType: 'author', name: name };
    }).filter(Boolean);
  }
  function createTrackedZoteroItem(article) {
    var journal = trackerSubscriptionMap()[String(article.subscription_id)] || {};
    if (/^KEYWORD-/.test(journal.issn || '')) journal = trackerArticleJournal(article, journal);
    return {
      itemType: 'journalArticle', title: article.title || '未命名文章', creators: trackerZoteroCreators(article),
      publicationTitle: journal.journal_title || '', date: article.publication_date || '', DOI: article.doi || '',
      url: article.url || (article.doi ? 'https://doi.org/' + article.doi : ''), abstractNote: article.abstract || '',
      tags: (Array.isArray(article.keywords) ? article.keywords : []).filter(Boolean).map(function (tag) { return { tag: String(tag) }; })
    };
  }
  function persistTrackerZoteroImport(storageKey, value) {
    trackerZoteroImported[storageKey] = value;
    try { localStorage.setItem(trackerZoteroImportedKey, JSON.stringify(trackerZoteroImported)); } catch (_) {}
  }
  function requestTrackerZoteroBridge(type, payload, timeoutMs) {
    var requestId = 'zotero-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
    return new Promise(function (resolve, reject) {
      var timeout = setTimeout(function () { delete trackerZoteroBridgeRequests[requestId]; reject(new Error('未收到 Zotero Bridge 响应。若已安装，请确认正在使用安装它的 Chrome 用户，并刷新工作台；只有该用户的扩展列表中确实没有它时，才需要从固定文件夹加载一次。')); }, timeoutMs || 4000);
      trackerZoteroBridgeRequests[requestId] = { resolve: resolve, reject: reject, timeout: timeout };
      window.postMessage({ channel: trackerZoteroBridgeChannel, type: type, requestId: requestId, payload: payload || {} }, location.origin);
    });
  }
  function testTrackerZoteroConnection() {
    var result = $('#trackerZoteroTestResult');
    result.textContent = '正在检测…';
    requestTrackerZoteroBridge('ping', {}, 5000).then(function (response) {
      result.textContent = '已连接' + (response.version ? ' · Zotero ' + response.version : ' · Zotero Connector 正在运行');
    }).catch(function (error) { result.textContent = (error && error.message) || '连接失败'; });
  }
  function openTrackerZoteroTargetPicker(id, button) {
    var article = (state.journalTracker.articles || []).filter(function (item) { return String(item.id) === String(id); })[0];
    if (!article) return;
    if (trackerZoteroPendingImports[String(id)]) return;
    trackerZoteroPendingArticleId = String(id);
    trackerZoteroPendingButton = button || document.querySelector('[data-tracker-zotero-desktop="' + CSS.escape(String(id)) + '"]');
    if (trackerZoteroPendingButton) { trackerZoteroPendingButton.disabled = true; trackerZoteroPendingButton.textContent = '读取分类…'; }
    requestTrackerZoteroBridge('collections', {}, 7000).then(function (response) {
      var targets = Array.isArray(response.targets) ? response.targets : [];
      if (!targets.length) throw new Error('Zotero 没有返回可用文库或分类，请升级 Zotero Connector 后重试');
      var select = $('#trackerZoteroTargetSelect');
      select.innerHTML = targets.map(function (target) {
        var indent = '　'.repeat(Math.max(0, Math.min(8, Number(target.level || 0))));
        return '<option value="' + escapeHtml(target.id) + '">' + escapeHtml(indent + target.name) + '</option>';
      }).join('');
      var currentTarget = response.id !== undefined && response.id !== null ? 'C' + response.id : 'L' + response.libraryID;
      if (targets.some(function (target) { return String(target.id) === currentTarget; })) select.value = currentTarget;
      $('#trackerZoteroTargetOverlay').hidden = false;
      if (trackerZoteroPendingButton) { trackerZoteroPendingButton.disabled = false; trackerZoteroPendingButton.textContent = trackerZoteroImported['desktop:' + (article.doi || article.id)] ? '重新导入' : '导入Zotero'; }
    }).catch(function (error) {
      if (trackerZoteroPendingButton) { trackerZoteroPendingButton.disabled = false; trackerZoteroPendingButton.textContent = trackerZoteroImported['desktop:' + (article.doi || article.id)] ? '重新导入' : '导入Zotero'; }
      trackerZoteroPendingArticleId = ''; trackerZoteroPendingButton = null;
      toast((error && error.message) || '读取 Zotero 分类失败');
    });
  }
  function closeTrackerZoteroTargetPicker() {
    $('#trackerZoteroTargetOverlay').hidden = true;
    if (trackerZoteroPendingButton) trackerZoteroPendingButton.disabled = false;
    trackerZoteroPendingArticleId = ''; trackerZoteroPendingButton = null;
  }
  function confirmTrackerZoteroTarget() {
    var id = trackerZoteroPendingArticleId;
    var targetId = $('#trackerZoteroTargetSelect').value;
    var button = trackerZoteroPendingButton;
    var article = (state.journalTracker.articles || []).filter(function (item) { return String(item.id) === String(id); })[0];
    if (!article || !targetId) { toast('请选择 Zotero 文库或分类'); return; }
    $('#trackerZoteroTargetOverlay').hidden = true;
    trackerZoteroPendingArticleId = ''; trackerZoteroPendingButton = null;
    importTrackedArticleToZoteroDesktop(id, button, targetId);
  }
  function importTrackedArticleToZoteroDesktop(id, button, targetId) {
    var article = (state.journalTracker.articles || []).filter(function (item) { return String(item.id) === String(id); })[0];
    if (!article || trackerZoteroPendingImports[String(id)]) return;
    trackerZoteroPendingImports[String(id)] = true;
    var storageKey = 'desktop:' + (article.doi || article.id);
    var target = button || document.querySelector('[data-tracker-zotero-desktop="' + CSS.escape(String(id)) + '"]');
    if (target) { target.disabled = true; target.textContent = '发送中…'; }
    var articleItem = createTrackedZoteroItem(article);
    articleItem.id = 'academic-workbench-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
    var connectorPayload = {
      items: [articleItem],
      uri: articleItem.url || 'https://silencelight-eco.github.io/academic-research-hub/',
      sessionID: 'academic-workbench-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10)
    };
    connectorPayload.target = targetId;
    return requestTrackerZoteroBridge('import', connectorPayload, 20000).then(function (result) {
      persistTrackerZoteroImport(storageKey, { importedAt: new Date().toISOString(), status: 'confirmed', result: result });
      var message = result.collectionApplied === false ? '条目已导入 Zotero，但分类移动失败；请检查 Connector 版本后手动归类' : 'Zotero 桌面端已确认接收条目并归入所选分类';
      var currentArticle = (state.journalTracker.articles || []).filter(function (item) { return String(item.id) === String(id); })[0];
      // Only a confirmed import counts as reading. Re-importing an already-read
      // article must not reset its read_at or extend the three-day retention.
      if (currentArticle && currentArticle.is_read === true) {
        toast(message);
        renderJournalTracker();
        return;
      }
      if (target) target.textContent = '已导入，保存已读…';
      return saveTrackedArticleRead(id, true).then(function () {
        toast(message + '；已自动标记为已读');
      }, function (error) {
        renderJournalTracker();
        toast('已导入 Zotero，但自动标记已读失败：' + ((error && error.message) || '请手动标为已读'));
      });
    }).catch(function (error) {
      if (target) { target.disabled = false; target.textContent = trackerZoteroImported[storageKey] ? '重新导入' : '导入Zotero'; }
      toast((error && error.message) || '桌面导入失败，请先测试本机连接');
    }).then(function () { delete trackerZoteroPendingImports[String(id)]; });
  }
  function handleTrackerArticleAction(event) {
    var readButton = event.target.closest('[data-tracker-read-toggle]');
    if (readButton) { setTrackedArticleRead(readButton.dataset.trackerReadToggle, readButton.dataset.trackerIsRead !== 'true', readButton); return; }
    var desktopButton = event.target.closest('[data-tracker-zotero-desktop]');
    if (desktopButton) { openTrackerZoteroTargetPicker(desktopButton.dataset.trackerZoteroDesktop, desktopButton); return; }
    var saveButton = event.target.closest('[data-tracker-save-ref]');
    if (saveButton) saveTrackedArticleToLibrary(saveButton.dataset.trackerSaveRef);
  }

  function saveTrackedArticleRead(id, isRead) {
    return journalTrackerRequest({ action: 'set-read', id: id, isRead: isRead }).then(function (result) {
      if (result.readStateVersion !== 1 || !(result.articles || []).some(function (article) { return String(article.id) === String(id) && article.is_read === isRead; })) {
        throw new Error('云端文献追踪函数尚未更新，阅读状态未保存。请在 Supabase 重新部署 journal-tracker 后重试。');
      }
      if (isRead) { state.trackerCollapsedGroups.read = true; try { localStorage.setItem('academic-workbench-tracker-collapsed-v1', JSON.stringify(state.trackerCollapsedGroups)); } catch (_) {} saveTrackerDisplayPreferences(); }
      applyJournalTrackerData(result);
      return result;
    });
  }

  function setTrackedArticleRead(id, isRead, button) {
    var previousText = button.textContent;
    button.disabled = true;
    button.textContent = '保存中…';
    saveTrackedArticleRead(id, isRead).then(function () {
      toast(isRead ? '已标记为已读' : '已标记为未读');
    }).catch(function (error) {
      button.disabled = false;
      button.textContent = previousText;
      toast((error && error.message) || '阅读状态保存失败');
    });
  }

  function markAllTrackedArticlesRead(button) {
    var selectedArticles = trackerVisibleArticles().filter(function (article) { return article.is_read !== true; });
    if (!selectedArticles.length) return;
    var scope = [];
    if (state.journalTrackerFilter !== 'all') {
      var selectedSubscription = (state.journalTracker.subscriptions || []).filter(function (item) { return String(item.id) === String(state.journalTrackerFilter); })[0];
      scope.push('期刊：' + (selectedSubscription ? selectedSubscription.journal_title || selectedSubscription.issn : '当前期刊'));
    } else if (state.trackerJournalCategoryFilter !== 'all') scope.push('分类：' + state.trackerJournalCategoryFilter);
    else scope.push('全部期刊');
    var query = (state.journalTrackerQuery || '').trim();
    if (query) scope.push('搜索词：' + query);
    if (state.journalTrackerReadFilter === 'unread') scope.push('仅未读');
    if (state.trackerDiscoveryRange === 'today') scope.push('收录时间：今日新增');
    if (state.trackerDiscoveryRange === '7days') scope.push('收录时间：最近 7 天新增');
    if (state.trackerPublicationRange === '7days') scope.push('最近 7 天');
    if (state.trackerPublicationRange === '30days') scope.push('最近 30 天');
    if (state.trackerPublicationRange === 'custom') scope.push('发表日期：' + (state.trackerPublicationFrom || '不限') + ' 至 ' + (state.trackerPublicationTo || '不限'));
    if (!confirm('将当前筛选范围内的 ' + selectedArticles.length + ' 篇未读文章标记为已读？\n范围：' + scope.join('；'))) return;
    button.disabled = true;
    button.textContent = '正在标记…';
    var selectedIds = selectedArticles.map(function (article) { return String(article.id); });
    var batches = [];
    for (var offset = 0; offset < selectedIds.length; offset += 300) batches.push(selectedIds.slice(offset, offset + 300));
    var latestResult = null;
    var updatedTotal = 0;
    var markPromise = Promise.resolve();
    batches.forEach(function (batch) {
      markPromise = markPromise.then(function () {
        return journalTrackerRequest({ action: 'mark-selected-read', ids: batch }).then(function (result) {
          var updatedArticles = result.articles || [];
          var selectedStillUnread = updatedArticles.some(function (article) { return batch.indexOf(String(article.id)) >= 0 && article.is_read !== true; });
          if (result.readStateVersion !== 1 || selectedStillUnread) throw new Error('部分文章未能标记为已读，请刷新后重试。');
          latestResult = result;
          updatedTotal += Number(result.updatedCount || 0);
        });
      });
    });
    markPromise.then(function () {
      state.trackerCollapsedGroups.read = true;
      try { localStorage.setItem('academic-workbench-tracker-collapsed-v1', JSON.stringify(state.trackerCollapsedGroups)); } catch (_) {}
      saveTrackerDisplayPreferences();
      if (latestResult) applyJournalTrackerData(latestResult);
      toast('已将 ' + updatedTotal + ' 篇文章标记为已读');
    }).catch(function (error) {
      if (latestResult) applyJournalTrackerData(latestResult);
      toast((error && error.message) || '批量标记失败');
    }).then(function () {
      var current = $('#trackerMarkAllRead');
      if (current) {
        var currentUnread = trackerVisibleArticles().filter(function (article) { return article.is_read !== true; }).length;
        current.disabled = currentUnread === 0;
        current.textContent = '标为已读（' + currentUnread + '）';
      }
    });
  }

  // ===== 事件绑定 =====
  function bindEvents() {
    // 导航
    $$('.nav-item').forEach(function (btn) {
      btn.addEventListener('click', function () { switchPanel(btn.dataset.panel); });
    });

    $('#trackerSearchForm').addEventListener('submit', searchTrackerJournals);
    $('#trackerKeywordForm').addEventListener('submit', addTrackerKeyword);
    $('#trackerJournalQuery').addEventListener('input', function () { hideTrackerJournalSearchResults(false); });
    $('#trackerRefresh').addEventListener('click', refreshJournalTracker);
    $('#trackerRefreshCategory').addEventListener('click', refreshTrackerCategory);
    $('#trackerRetryFailed').addEventListener('click', function () { retryFailedTrackerJournals(false); });
    $('#trackerRetryAllFailed').addEventListener('click', function () { retryFailedTrackerJournals(true); });
    $('#trackerIssuesOnly').addEventListener('click', function () {
      state.trackerIssuesOnly = !state.trackerIssuesOnly;
      renderTrackerView(true);
    });
    window.setInterval(function () {
      if (state.panel === 'journal-tracker') pollTrackerHealth();
    }, 2 * 60 * 1000);
    window.setInterval(function () {
      if (state.panel !== 'journal-tracker') pollTrackerHealth();
    }, 10 * 60 * 1000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) pollTrackerHealth(); });
    $('#trackerMarkAllRead').addEventListener('click', function () { markAllTrackedArticlesRead(this); });
    $('#trackerSearchResults').addEventListener('click', function (event) {
      if (event.target.closest('[data-tracker-close-results]')) { hideTrackerJournalSearchResults(true); return; }
      var removeButton = event.target.closest('[data-tracker-remove]');
      if (removeButton) { removeTrackerJournal(removeButton.dataset.trackerRemove); return; }
      var addButton = event.target.closest('[data-tracker-add]');
      if (addButton) addTrackerJournal(addButton.dataset.trackerAdd, addButton);
    });
    $('#trackerCategoryManageToggle').addEventListener('click', function () { state.trackerIssuesOnly = false; state.trackerCategoryManageMode = !state.trackerCategoryManageMode; if (!state.trackerCategoryManageMode) state.trackerSelectedJournalIds = {}; renderJournalTracker(); });
    $('#trackerSubscriptions').addEventListener('click', function (event) {
      var moveButton = event.target.closest('[data-tracker-category-move]');
      if (moveButton) { moveTrackerCategory(moveButton.dataset.trackerCategoryName, Number(moveButton.dataset.trackerCategoryMove)); return; }
      var renameButton = event.target.closest('[data-tracker-category-rename]');
      if (renameButton) { renameTrackerCategory(renameButton.dataset.trackerCategoryRename); return; }
      var deleteButton = event.target.closest('[data-tracker-category-delete]');
      if (deleteButton) { deleteTrackerCategory(deleteButton.dataset.trackerCategoryDelete); return; }
      if (event.target.closest('[data-tracker-bulk-apply]')) { applyTrackerBulkCategory(); return; }
      if (event.target.closest('[data-tracker-bulk-clear]')) { state.trackerSelectedJournalIds = {}; renderJournalTracker(); }
    });
    $('#trackerSubscriptions').addEventListener('dragstart', function (event) {
      var handle = event.target.closest('[data-tracker-category-drag]');
      if (!handle || !event.dataTransfer) return;
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', handle.dataset.trackerCategoryDrag);
      var section = handle.closest('[data-tracker-category-name]');
      if (section) section.classList.add('is-dragging');
    });
    $('#trackerSubscriptions').addEventListener('dragover', function (event) {
      var section = event.target.closest('[data-tracker-category-name]');
      if (!section) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
      section.classList.add('is-drop-target');
    });
    $('#trackerSubscriptions').addEventListener('dragleave', function (event) {
      var section = event.target.closest('[data-tracker-category-name]');
      if (section && !section.contains(event.relatedTarget)) section.classList.remove('is-drop-target');
    });
    $('#trackerSubscriptions').addEventListener('drop', function (event) {
      var section = event.target.closest('[data-tracker-category-name]');
      if (!section || !event.dataTransfer) return;
      event.preventDefault();
      var source = event.dataTransfer.getData('text/plain');
      var bounds = section.getBoundingClientRect();
      dropTrackerCategoryBefore(source, section.dataset.trackerCategoryName, event.clientY > bounds.top + bounds.height / 2);
    });
    $('#trackerSubscriptions').addEventListener('dragend', function () {
      $$('.tracker-journal-category.is-dragging, .tracker-journal-category.is-drop-target').forEach(function (section) { section.classList.remove('is-dragging', 'is-drop-target'); });
    });
    $('#trackerSubscriptions').addEventListener('change', function (event) {
      var colorPicker = event.target.closest('[data-tracker-category-color]');
      if (colorPicker) {
        setTrackerCategoryColor(colorPicker.dataset.trackerCategoryColor, colorPicker.value);
        renderJournalTracker();
        return;
      }
      var checkbox = event.target.closest('[data-tracker-bulk-select]');
      if (!checkbox) return;
      if (checkbox.checked) state.trackerSelectedJournalIds[checkbox.dataset.trackerBulkSelect] = true;
      else delete state.trackerSelectedJournalIds[checkbox.dataset.trackerBulkSelect];
      renderJournalTracker();
    });
    $('#trackerSubscriptions').addEventListener('click', function (event) {
      var categoryToggle = event.target.closest('[data-tracker-category-toggle]');
      if (categoryToggle) {
        var category = categoryToggle.dataset.trackerCategoryToggle;
        state.trackerJournalCategoryCollapsed[category] = !state.trackerJournalCategoryCollapsed[category];
        try { localStorage.setItem('academic-workbench-journal-categories-collapsed-v1', JSON.stringify(state.trackerJournalCategoryCollapsed)); } catch (_) {}
        renderJournalTracker();
        return;
      }
      var rankButton = event.target.closest('[data-tracker-journal-rank]');
      if (rankButton) { queryTrackerJournalRank(rankButton.dataset.trackerJournalRank, rankButton); return; }
      var refreshOneButton = event.target.closest('[data-tracker-refresh-one]');
      if (refreshOneButton) { refreshOneTrackerJournal(refreshOneButton.dataset.trackerRefreshOne); return; }
      var selectButton = event.target.closest('[data-tracker-select-journal]');
      if (selectButton) {
        state.journalTrackerFilter = selectButton.dataset.trackerSelectJournal;
        state.trackerJournalCategoryFilter = 'all';
        state.trackerArticlePages = { unread: 1, read: 1 };
        saveTrackerDisplayPreferences();
        renderJournalTracker();
        $('#trackerArticles').scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      var saveButton = event.target.closest('[data-tracker-feed-save]');
      if (saveButton) { saveTrackerFeed(saveButton.dataset.trackerFeedSave, saveButton); return; }
      var button = event.target.closest('[data-tracker-remove]');
      if (button) removeTrackerJournal(button.dataset.trackerRemove);
    });
    $('#trackerSubscriptions').addEventListener('input', function (event) {
      var feedInput = event.target.closest('[data-tracker-feed-input]');
      if (feedInput) queueTrackerFeedAutoSave(feedInput);
    });
    $('#trackerSubscriptions').addEventListener('change', function (event) { var categorySelect = event.target.closest('[data-tracker-category]'); if (!categorySelect) return; var selectedCategory = categorySelect.value; if (selectedCategory === '__new_category__') { var name = window.prompt('输入新的期刊分类名称（最多 60 个字符）：'); if (name === null) { renderJournalTracker(); return; } selectedCategory = name.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 60); if (!selectedCategory || selectedCategory === '未分类' || selectedCategory === '__new_category__') { renderJournalTracker(); toast('请输入有效的分类名称'); return; } } saveTrackerJournalCategory(categorySelect.dataset.trackerCategory, selectedCategory); });
    $('#trackerAddCategory').addEventListener('change', function () {
      var selectedCategory = this.value;
      var createdCategory = false;
      if (selectedCategory === '__new_category__') {
        var proposed = window.prompt('输入新的期刊分类名称（最多 60 个字符）：');
        if (proposed === null) { this.value = state.trackerAddCategory || ''; return; }
        selectedCategory = cleanTrackerCategoryName(proposed);
        if (!selectedCategory || selectedCategory === '未分类' || selectedCategory === '__default__' || selectedCategory === '__new_category__') {
          this.value = state.trackerAddCategory || '';
          toast('请输入有效的分类名称');
          return;
        }
        createdCategory = true;
      }
      rememberTrackerAddCategory(selectedCategory);
      window.academicPreferences?.set(account?.id,'journalCategory',state.trackerAddCategory);
      if (createdCategory) {
        rememberTrackerCategory(selectedCategory);
        renderJournalTracker();
      } else this.value = selectedCategory;
    });
    $('#trackerArticles').addEventListener('click', function (event) {
      var categoryButton = event.target.closest('[data-tracker-category-filter]');
      if (categoryButton) { filterTrackerArticlesByCategory(categoryButton.dataset.trackerCategoryFilter); return; }
      var jumpButton = event.target.closest('[data-tracker-page-jump]');
      if (jumpButton) {
        var jumpGroup = jumpButton.dataset.trackerPageJump;
        if (jumpGroup === 'unread' || jumpGroup === 'read') {
          var pageInput = jumpButton.closest('.tracker-article-pager').querySelector('[data-tracker-page-input]');
          var requestedPage = pageInput ? Number(pageInput.value) : 1;
          setTrackerArticlePage(jumpGroup, requestedPage);
        }
        return;
      }
      var pageButton = event.target.closest('[data-tracker-page]');
      if (pageButton) {
        var pageGroup = pageButton.dataset.trackerPage;
        if (pageGroup === 'unread' || pageGroup === 'read') {
          setTrackerArticlePage(pageGroup, pageButton.dataset.trackerPageTarget || (Number(state.trackerArticlePages[pageGroup]) || 1) + Number(pageButton.dataset.trackerPageDelta || 0));
        }
        return;
      }
      var groupButton = event.target.closest('[data-tracker-group-toggle]');
      if (groupButton) {
        var group = groupButton.dataset.trackerGroupToggle;
        state.trackerCollapsedGroups[group] = !state.trackerCollapsedGroups[group];
        try { localStorage.setItem('academic-workbench-tracker-collapsed-v1', JSON.stringify(state.trackerCollapsedGroups)); } catch (_) {}
        saveTrackerDisplayPreferences();
        renderJournalTracker();
        return;
      }
      var rankButton = event.target.closest('[data-tracker-journal-rank]');
      if (rankButton) { queryTrackerJournalRank(rankButton.dataset.trackerJournalRank, rankButton); return; }
      if (event.target.closest('[data-tracker-open-detail]')) { openTrackerArticleDetail(event.target.closest('[data-tracker-open-detail]').dataset.trackerOpenDetail); return; }
      handleTrackerArticleAction(event);
    });
    $('#trackerArticles').addEventListener('change', function (event) {
      var selection = event.target.closest('[data-tracker-select]');
      if (selection) { selectTrackerArticle(selection.dataset.trackerSelect, selection.checked); return; }
      var sortSelect = event.target.closest('[data-tracker-sort]');
      if (!sortSelect) return;
      var sortGroup = sortSelect.dataset.trackerSort;
      setTrackerArticleSort(sortGroup, sortSelect.value);
    });
    $('#trackerArticles').addEventListener('keydown', function (event) { if (event.key !== 'Enter' || !event.target.closest('[data-tracker-page-input]')) return; event.preventDefault(); var pager = event.target.closest('.tracker-article-pager'); var jumpButton = pager && pager.querySelector('[data-tracker-page-jump]'); if (jumpButton) jumpButton.click(); });
    $('#trackerArticleDetail').addEventListener('click', function (event) {
      var categoryButton = event.target.closest('[data-tracker-category-filter]');
      if (categoryButton) { filterTrackerArticlesByCategory(categoryButton.dataset.trackerCategoryFilter); return; }
      if (event.target.closest('[data-tracker-back-to-list]')) { closeTrackerArticleDetail(); return; }
      var rankButton = event.target.closest('[data-tracker-journal-rank]');
      if (rankButton) { queryTrackerJournalRank(rankButton.dataset.trackerJournalRank, rankButton); return; }
      handleTrackerArticleAction(event);
    });
    window.aiSettings.init(account?.id,trackerEngine,function(engine){
      resetTranslationQueue();
      trackerEngine=engine;
      $('#trackerAI').value=engine;
      if(!$('#panel-tracker')?.hidden && document.getElementById('trackerAI').getClientRects().length) scheduleVisibleTrackerTitleTranslations();
    });
    $('#trackerAI').onchange=function(){
      if(!window.aiSettings.select(this.value)) this.value=trackerEngine;
    };
    $('#trackerImportTitles').onclick=importOldTitles;
    $('#trackerSyncRetry').onclick=async function(){
      const session=titleSync;
      if(!session)return;
      await session.retry().catch(()=>{});
      if(session!==titleSync)return;
      trackerTitleTranslationFailedAt=Object.create(null);
      scheduleVisibleTrackerTitleTranslations();
    };
    $('#trackerTranslatePage').addEventListener('click', function(){translateTrackerPage(false);});
    $('#trackerTranslateLocal').addEventListener('click', function(){translateTrackerPage(true);});
    $('#trackerEasyScholarSetup').addEventListener('click', openTrackerEasyScholarSettings);
    $('#trackerEasyScholarCancel').addEventListener('click', closeTrackerEasyScholarSettings);
    $('#trackerEasyScholarOverlay').addEventListener('click', function (event) { if (event.target === this) closeTrackerEasyScholarSettings(); });
    $('#trackerEasyScholarForm').addEventListener('submit', saveTrackerEasyScholarSettings);
    $('#trackerZoteroSetup').addEventListener('click', openTrackerZoteroSetup);
    $('#trackerZoteroTest').addEventListener('click', testTrackerZoteroConnection);
    $('#trackerZoteroCancel').addEventListener('click', closeTrackerZoteroSetup);
    $('#trackerZoteroOverlay').addEventListener('click', function (event) { if (event.target === this) closeTrackerZoteroSetup(); });
    $('#trackerZoteroTargetCancel').addEventListener('click', closeTrackerZoteroTargetPicker);
    $('#trackerZoteroTargetConfirm').addEventListener('click', confirmTrackerZoteroTarget);
    $('#trackerZoteroTargetOverlay').addEventListener('click', function (event) { if (event.target === this) closeTrackerZoteroTargetPicker(); });
    $('#trackerArticleSearch').addEventListener('input', function () { state.journalTrackerQuery = this.value; state.trackerArticlePages = { unread: 1, read: 1 }; renderJournalTracker(); });
    $('#trackerJournalFilter').addEventListener('change', function () { state.journalTrackerFilter = this.value; state.trackerJournalCategoryFilter = 'all'; state.trackerArticlePages = { unread: 1, read: 1 }; saveTrackerDisplayPreferences(); renderJournalTracker(); });
    $('#trackerCategoryFilter').addEventListener('change', function () { state.trackerJournalCategoryFilter = this.value; state.journalTrackerFilter = 'all'; state.trackerArticlePages = { unread: 1, read: 1 }; saveTrackerDisplayPreferences(); renderJournalTracker(); });
    $('#trackerReadFilter').addEventListener('change', function () { state.journalTrackerReadFilter = this.value; state.trackerArticlePages = { unread: 1, read: 1 }; if (this.value === 'all') { state.trackerCollapsedGroups.unread = false; state.trackerCollapsedGroups.read = false; } else if (this.value === 'read') state.trackerCollapsedGroups.read = false; else state.trackerCollapsedGroups.unread = false; saveTrackerDisplayPreferences(); renderJournalTracker(); });
    $('#trackerSelectPage').addEventListener('click', selectTrackerCurrentPage);
    $('#trackerClearSelection').addEventListener('click', function () { if (state.trackerReferenceImporting) return; state.trackerSelectedArticleIds = []; renderTrackerBulkSelection(); });
    $('#trackerImportSelected').addEventListener('click', function () { importTrackedArticlesToLibrary(state.trackerSelectedArticleIds || []); });
    $('#trackerReferenceFolder').addEventListener('change', function () { if (!state.trackerReferenceImporting && !state.trackerReferenceFoldersLoading && !state.trackerReferenceFoldersError) state.trackerReferenceFolderId = this.value; });
    $('#trackerReferenceFolderRefresh').addEventListener('click', loadTrackerReferenceFolders);
    $('#trackerPublicationRange').addEventListener('change', function () { state.trackerPublicationRange = ['all', '7days', '30days', 'custom'].indexOf(this.value) >= 0 ? this.value : 'all'; state.trackerArticlePages = { unread: 1, read: 1 }; saveTrackerDisplayPreferences(); renderJournalTracker(); });
    $('#trackerDiscoveryRange').addEventListener('change', function () { setTrackerDiscoveryRange(this.value); });
    $('#trackerPublicationFrom').addEventListener('change', function () { state.trackerPublicationFrom = this.value; state.trackerArticlePages = { unread: 1, read: 1 }; saveTrackerDisplayPreferences(); renderJournalTracker(); });
    $('#trackerPublicationTo').addEventListener('change', function () { state.trackerPublicationTo = this.value; state.trackerArticlePages = { unread: 1, read: 1 }; saveTrackerDisplayPreferences(); renderJournalTracker(); });

    // 概览里的"查看全部"
    $$('.btn-goto').forEach(function (btn) {
      btn.addEventListener('click', function () { switchPanel(btn.dataset.goto); });
    });

    // 今日工作台：动态内容，用事件委托跳转面板
    var todayBoardEl = $('#todayBoard');
    if (todayBoardEl) {
      todayBoardEl.addEventListener('click', function (e) {
        if (handlePeerReviewReminderClick(e)) return;
        if (handleSubmissionReminderClick(e)) return;
        var el = e.target.closest('[data-goto]');
        if (!el) return;
        switchPanel(el.dataset.goto);
      });
    }

    // 主题切换
    $('#themeToggle').addEventListener('click', toggleTheme);
    $('#themeSelect').addEventListener('change', function () { selectThemePalette(this.value); });
    $$('[data-theme-palette]').forEach(function (button) {
      button.addEventListener('click', function () { selectThemePalette(button.dataset.themePalette); });
    });
    $('#accountButton').addEventListener('click', function () { if (account) openAccountMenu(); else openAuth(); });
    $('#backupOpen').addEventListener('click', openBackupModal);
    $('#storagePanel').addEventListener('toggle', function () {
      if (this.open && account) window.academicStoragePanel?.show(account.id, () => account?.id, autoSaveSlots);
    });
    $('#backupModalClose').addEventListener('click', closeBackupModal);
    $('#backupModalBackdrop').addEventListener('click', closeBackupModal);
    $('#backupExport').addEventListener('click', exportWorkspaceBackup);
    $('#autoBackupEnabled').addEventListener('change', toggleAutomaticBackup);
    $('#autoBackupRun').addEventListener('click', createAutomaticBackupNow);
    $('#autoBackupList').addEventListener('click', function (event) {
      var download = event.target.closest('[data-auto-backup-download]');
      if (download) { downloadAutomaticBackup(download.dataset.autoBackupDownload); return; }
      var restore = event.target.closest('[data-auto-backup-restore]');
      if (restore) previewAutomaticBackup(restore.dataset.autoBackupRestore);
    });
    $('#backupImport').addEventListener('click', function () { $('#backupFileInput').click(); });
    $('#backupFileInput').addEventListener('change', importWorkspaceBackup);
    $('#backupRestoreCancel').addEventListener('click', cancelBackupRestorePreview);
    $('#backupRestoreConfirm').addEventListener('click', restorePendingWorkspaceBackup);
    $('#syncConflictReload').addEventListener('click', useCloudWorkspace);
    $('#syncConflictKeepLocal').addEventListener('click', keepLocalWorkspace);
    window.addEventListener('academic-workspace-conflict', function (event) { showWorkspaceConflict(event.detail); });
    $('#versionHistoryClose').addEventListener('click', closeVersionHistory);
    $('#versionHistoryBackdrop').addEventListener('click', closeVersionHistory);
    $('#historyCompare').addEventListener('click', function () { showHistoryChanges(true); });
    $('#historyOriginal').addEventListener('click', function () { showHistoryChanges(false); });
    $('#versionHistoryList').addEventListener('click', function (event) { var entry = event.target.closest('[data-version-index]'); if (entry) renderVersionHistory(Number(entry.dataset.versionIndex)); });
    $('#versionHistoryRestore').addEventListener('click', restoreSelectedVersion);
    $('#authClose').addEventListener('click', closeAuth);
    $('#authModalBackdrop').addEventListener('click', closeAuth);
    $('#authSwitch').addEventListener('click', toggleAuthMode);
    $('#authEmail').addEventListener('input', function () {
      if (registering) { approvedEmail = ''; registrationStep(false); }
    });
    $('#authForgot').addEventListener('click', requestPasswordReset);
    $('#authForm').addEventListener('submit', submitAuth);
    $('#changePasswordButton').addEventListener('click', openPasswordModal);
    $('#logoutButton').addEventListener('click', logoutAccount);
    $('#passwordModalClose').addEventListener('click', closePasswordModal);
    $('#passwordModalBackdrop').addEventListener('click', closePasswordModal);
    $('#passwordForm').addEventListener('submit', submitPasswordChange);
    document.addEventListener('click', function (event) { var menu = $('#accountMenu'); if (menu && !menu.hidden && !menu.contains(event.target) && !$('#accountButton').contains(event.target)) closeAccountMenu(); });
    window.addEventListener('academic-password-recovery', openPasswordModal);
    if (window.__academicPasswordRecovery) openPasswordModal();
    $('#progressModalClose').addEventListener('click', closeProgressModal);
    $('#progressModalBackdrop').addEventListener('click', closeProgressModal);
    $('#progressForm').addEventListener('submit', saveStudyDates);
    ['progressStart', 'progressEnd'].forEach(function (id) {
      $('#' + id).addEventListener('input', queueStudyProgressAutoSave);
      $('#' + id).addEventListener('change', queueStudyProgressAutoSave);
    });

    // 天气：点击右上角角标打开模态框
    var weatherChip = $('#weatherChip');
    if (weatherChip) {
      weatherChip.style.cursor = 'pointer';
      weatherChip.addEventListener('click', openWeatherModal);
    }
    // 天气模态框：关闭按钮 + 遮罩
    var weatherModalClose = $('#weatherModalClose');
    if (weatherModalClose) weatherModalClose.addEventListener('click', closeWeatherModal);
    var weatherModalOverlay = $('#weatherModalOverlay');
    if (weatherModalOverlay) weatherModalOverlay.addEventListener('click', closeWeatherModal);
    // ESC 键关闭模态框
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeWeatherModal();
    });

    // 待办添加
    $('#todoAddBtn').addEventListener('click', addTodo);
    $('#todoInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') addTodo(); });

    // 待办列表事件委托
    $('#todoBoard').addEventListener('click', function (e) {
      // 分组折叠
      var groupHeader = e.target.closest('.todo-group-header');
      if (groupHeader) {
        var group = groupHeader.closest('.todo-group');
        if (group) {
          group.classList.toggle('collapsed');
          if (group.dataset.group === 'done') {
            state.todoDoneCollapsed = group.classList.contains('collapsed');
          }
        }
        return;
      }
      var btn = e.target.closest('[data-action]');
      if (!btn) return;
      var id = parseInt(btn.dataset.id);
      if (btn.dataset.action === 'toggle') toggleTodo(id);
      else if (btn.dataset.action === 'delete') deleteTodo(id);
      else if (btn.dataset.action === 'pomo') startPomo(id);
      else if (btn.dataset.action === 'open-revision') openRevisionTodo(id);
    });

    // 日志类型筛选
    $('#journalTypeFilters').addEventListener('click', function (e) {
      var filter = e.target.closest('.journal-filter');
      if (!filter) return;
      state.journalTypeFilter = filter.dataset.type;
      renderJournal();
    });

    // 日志删除（事件委托）
    $('#journalTimeline').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-action="delete-journal"]');
      if (!btn) return;
      deleteJournal(parseInt(btn.dataset.id));
    });

    // 日志 → 摘要卡片互链跳转（事件委托）
    $('#journalTimeline').addEventListener('click', function (e) {
      var link = e.target.closest('.journal-card-link');
      if (!link) return;
      jumpToCard(link.dataset.cardTitle);
    });

    // 论文添加
    $('#pubAddBtn').addEventListener('click', addPublication);
    $('#phdConfigureBtn').addEventListener('click', configureStudyProgress);
    $('#gradCJrnlAchieved').addEventListener('change', saveGraduationCounts);
    $('#gradCJrnlRequired').addEventListener('change', saveGraduationCounts);

    $('#kbNewDoc').addEventListener('click', newKnowledgeDoc);
    bindResearchTransferEvents();
    $('#kbNewFolder').addEventListener('click', newKnowledgeFolder);
    $('#noteTitle').addEventListener('input', function () { renderNotePreview(); queueNoteAutoSave(); });
    $('#noteEditor').addEventListener('input', function () { renderNotePreview(); queueNoteAutoSave(); });
    bindNoteTextColor();
    $('#noteStyle').addEventListener('change', function () { renderNotePreview(); queueNoteAutoSave(); });
    $('#noteSave').addEventListener('click', saveNoteStudio);
    $('#variableHistory').addEventListener('click', function () { openVersionHistory('variable'); });
    $('#noteHistory').addEventListener('click', function () { openVersionHistory('note'); });
    $('#noteCopy').addEventListener('click', copyNoteForWechat);
    $('#noteNew').addEventListener('click', newNoteStudio);
    $('#noteTrash').addEventListener('click', function () { afterCurrentEditorSaved('note-studio', function () { state.noteTrashOpen = !state.noteTrashOpen; renderNoteStudio(); }); });
    document.addEventListener('click', function (e) { var clearTrash = e.target.closest('[data-empty-trash]'); if (clearTrash) emptyRecycleBin(clearTrash.dataset.emptyTrash); });
    $('#noteDelete').addEventListener('click', trashNoteStudio);
    $('#noteList').addEventListener('click', function (e) { var restore = e.target.closest('[data-note-restore]'); if (restore) { restoreNoteStudio(restore.dataset.noteRestore); return; } var purge = e.target.closest('[data-note-purge]'); if (purge) { purgeNoteStudio(purge.dataset.notePurge); return; } var note = e.target.closest('[data-note-id]'); if (!note) return; var selectedId = Number(note.dataset.noteId); if (selectedId === Number(state.noteId)) return; afterCurrentEditorSaved('note-studio', function () { state.noteId = selectedId; renderNoteStudio(); }); });
    $('#promptNew').addEventListener('click', newPrompt);
    $('#promptSave').addEventListener('click', savePrompt);
    $('#promptHistory').addEventListener('click', function () { openVersionHistory('prompt'); });
    $('#promptCopy').addEventListener('click', copyPromptResult);
    $('#promptDelete').addEventListener('click', trashPrompt);
    $('#promptTrash').addEventListener('click', function () { afterCurrentEditorSaved('prompt-library', function () { state.promptTrashOpen = !state.promptTrashOpen; renderPromptLibrary(); }); });
    ['promptTitle', 'promptTags', 'promptBody'].forEach(function (id) { $('#' + id).addEventListener('input', function () { renderPromptResult(); queuePromptAutoSave(); }); });
    $('#promptCategory').addEventListener('change', queuePromptAutoSave);
    $('#promptVariables').addEventListener('input', renderPromptResult);
    $('#promptList').addEventListener('input', function (e) {
      if (e.target.id !== 'promptSearch') return;
      var start = e.target.selectionStart, end = e.target.selectionEnd;
      state.promptQuery = e.target.value;
      renderPromptFolderTree();
      var search = $('#promptSearch');
      if (search) { search.focus(); search.setSelectionRange(start, end); }
    });
    $('#promptList').addEventListener('keydown', function (event) {
      if (event.target.id !== 'promptSearch' || event.key !== 'Escape' || !state.promptQuery) return;
      event.preventDefault();
      state.promptQuery = '';
      renderPromptFolderTree();
      var search = $('#promptSearch');
      if (search) { search.focus(); search.setSelectionRange(0, 0); }
    });
    $('#promptList').addEventListener('click', function (e) { if (Date.now() < state.promptSuppressClickUntil) { e.preventDefault(); return; } var restore = e.target.closest('[data-prompt-restore]'); if (restore) { restorePrompt(restore.dataset.promptRestore); return; } var purge = e.target.closest('[data-prompt-purge]'); if (purge) { purgePrompt(purge.dataset.promptPurge); return; } if (e.target.closest('[data-prompt-category-create]')) { state.promptCategoryCreating = true; renderPromptLibrary(); $('#promptCategoryName').focus(); return; } if (e.target.closest('[data-prompt-category-cancel]')) { state.promptCategoryCreating = false; renderPromptLibrary(); return; } var renameCancel = e.target.closest('[data-prompt-folder-rename-cancel]'); if (renameCancel) { state.promptCategoryRenaming = null; renderPromptLibrary(); return; } var renameFolder = e.target.closest('[data-prompt-folder-rename]'); if (renameFolder) { state.promptCategoryRenaming = renameFolder.dataset.promptFolderRename; renderPromptLibrary(); $('#promptFolderRenameName').focus(); $('#promptFolderRenameName').select(); return; } if (e.target.closest('[data-prompt-folder-delete]')) { deletePromptCategory(e.target.closest('[data-prompt-folder-delete]').dataset.promptFolderDelete); return; } var folderNew = e.target.closest('[data-prompt-folder-new]'); if (folderNew) { newPrompt(folderNew.dataset.promptFolderNew); return; } var folderToggle = e.target.closest('[data-prompt-folder-toggle]'); if (folderToggle) { var folderName = folderToggle.dataset.promptFolderToggle; var expanded = folderToggle.getAttribute('aria-expanded') === 'true'; afterCurrentEditorSaved('prompt-library', function () { state.promptCategoryFilter = folderName; state.promptCollapsedCategories[folderName] = expanded; renderPromptLibrary(); }); return; } var allPrompts = e.target.closest('[data-prompt-category="all"]'); if (allPrompts) { afterCurrentEditorSaved('prompt-library', function () { state.promptCategoryFilter = 'all'; renderPromptLibrary(); }); return; } var prompt = e.target.closest('[data-prompt-id]'); if (!prompt) return; var selectedId = Number(prompt.dataset.promptId); if (selectedId === Number(state.promptId)) return; afterCurrentEditorSaved('prompt-library', function () { state.promptId = selectedId; renderPromptLibrary(); }); });
    $('#promptList').addEventListener('submit', function (e) { if (e.target.id === 'promptCategoryCreateForm') { e.preventDefault(); createPromptCategory($('#promptCategoryName').value); return; } if (e.target.id === 'promptCategoryRenameForm') { e.preventDefault(); renamePromptCategory(state.promptCategoryRenaming, $('#promptFolderRenameName').value); } });
    $('#promptList').addEventListener('click', function (e) { var folderMove = e.target.closest('[data-prompt-folder-move]'); if (folderMove) { shiftPromptFolder(folderMove.dataset.promptFolderMove, Number(folderMove.dataset.direction)); return; } var itemMove = e.target.closest('[data-prompt-item-move]'); if (itemMove) shiftPromptItem(itemMove.dataset.promptItemMove, Number(itemMove.dataset.direction)); });
    $('#promptList').addEventListener('dragstart', function (e) { var folder = e.target.closest('[data-prompt-folder-toggle]'); var prompt = e.target.closest('[data-prompt-id]'); if (folder) state.promptDrag = { type: 'folder', category: folder.dataset.promptFolderToggle }; else if (prompt) state.promptDrag = { type: 'prompt', id: String(prompt.dataset.promptId) }; else { e.preventDefault(); return; } e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'prompt-library-item'); setTimeout(function () { var dragged = e.target.closest('.prompt-folder,.prompt-list-item'); if (dragged) dragged.classList.add('is-dragging'); }, 0); });
    $('#promptList').addEventListener('dragover', function (e) { if (!state.promptDrag) return; var target = e.target.closest('[data-prompt-folder-toggle],[data-prompt-id],.prompt-folder-contents'); if (target) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; target.classList.add('is-drop-target'); } });
    $('#promptList').addEventListener('dragleave', function (e) { var target = e.target.closest('.is-drop-target'); if (target && !target.contains(e.relatedTarget)) target.classList.remove('is-drop-target'); });
    $('#promptList').addEventListener('drop', function (e) { if (!state.promptDrag) return; var folder = e.target.closest('[data-prompt-folder-toggle]') || (e.target.closest('.prompt-folder') && e.target.closest('.prompt-folder').querySelector('[data-prompt-folder-toggle]')); var prompt = e.target.closest('[data-prompt-id]'); var dragged = state.promptDrag; e.preventDefault(); $$('.is-drop-target', this).forEach(function (node) { node.classList.remove('is-drop-target'); }); if (dragged.type === 'folder') { var targetCategory = folder ? folder.dataset.promptFolderToggle : (prompt && ((state.promptLibrary.prompts || []).find(function (item) { return String(item.id) === String(prompt.dataset.promptId); }) || {}).category); if (targetCategory) reorderPromptFolder(dragged.category, targetCategory); } else if (prompt && String(prompt.dataset.promptId) !== dragged.id) reorderPromptItem(dragged.id, String(prompt.dataset.promptId)); else if (folder) movePromptToFolder(dragged.id, folder.dataset.promptFolderToggle); state.promptSuppressClickUntil = Date.now() + 350; state.promptDrag = null; });
    $('#promptList').addEventListener('dragend', function () { state.promptDrag = null; $$('.is-dragging,.is-drop-target', this).forEach(function (node) { node.classList.remove('is-dragging', 'is-drop-target'); }); });
    $('#promptList').addEventListener('dblclick', function (event) { if (state.promptTrashOpen || event.target.closest('button, [data-prompt-id], [data-prompt-folder-toggle]')) return; if (event.target === this || event.target.closest('[data-prompt-create]')) newPrompt(); });
    $('#promptList').addEventListener('keydown', function (event) { if (!event.target.closest('[data-prompt-create]') || (event.key !== 'Enter' && event.key !== ' ')) return; event.preventDefault(); newPrompt(); });
    $('#projectNew').addEventListener('click', newResearchProject);
    $('#projectSave').addEventListener('click', saveResearchProject);
    $('#projectExport').addEventListener('click', exportResearchProject);
    $('#projectYearExport').addEventListener('click', exportAnnualResearchReport);
    $('#projectDelete').addEventListener('click', trashResearchProject);
    $('#projectTrash').addEventListener('click', function () { afterCurrentEditorSaved('research-projects', function () { state.projectTrashOpen = !state.projectTrashOpen; renderResearchProjects(); }); });
    $('#projectList').addEventListener('click', function (e) { var restore = e.target.closest('[data-project-restore]'); if (restore) { restoreResearchProject(restore.dataset.projectRestore); return; } var purge = e.target.closest('[data-project-purge]'); if (purge) { purgeResearchProject(purge.dataset.projectPurge); return; } var category = e.target.closest('[data-project-category]'); if (category) { var nextCategory = category.dataset.projectCategory; var first = (state.researchProjects.projects || []).filter(function (item) { return nextCategory === 'all' || ((item.category || '通用').trim() || '通用') === nextCategory; })[0]; afterCurrentEditorSaved('research-projects', function () { state.projectCategoryFilter = nextCategory; state.projectId = first ? first.id : null; renderResearchProjects(); }); return; } var project = e.target.closest('[data-project-id]'); if (!project) return; var selectedId = Number(project.dataset.projectId); if (selectedId === Number(state.projectId)) return; afterCurrentEditorSaved('research-projects', function () { state.projectId = selectedId; renderResearchProjects(); }); });
    $('#projectLinkType').addEventListener('change', function () { state.projectLinkType = this.value; renderProjectLinkControls(activeResearchProject()); });
    $('#projectLinkAdd').addEventListener('click', addProjectLink);
    document.addEventListener('click', function (event) {
      var back = event.target.closest('[data-linked-project]');
      if (back) { openLinkedProject(back.dataset.linkedProject); return; }
      var remove = event.target.closest('[data-project-link-remove]');
      if (remove) { removeProjectLink(remove.dataset.projectLinkRemove, remove.dataset.linkId); return; }
      var open = event.target.closest('[data-project-link-open]');
      if (open) openProjectLinkedRecord(open.dataset.projectLinkOpen, open.dataset.linkId);
    });
    ['projectTitle', 'projectCategory', 'projectStatus', 'projectProgress', 'projectStart', 'projectEnd', 'projectGoal', 'projectMembers', 'projectMilestones', 'projectResources'].forEach(function (id) { $('#' + id).addEventListener('input', function () { renderProjectSummary(); queueResearchProjectAutoSave(); }); });
    $('#projectStatus').addEventListener('change', function () { renderProjectSummary(); queueResearchProjectAutoSave(); });
    bindPeerReviewEvents();
    bindReplicationEvents();
    $('#variableDuplicate').addEventListener('click', duplicateVariable);
    $('#variableImport').addEventListener('click', function () { if (state.variableTrashOpen) { toast('请先退出回收站再导入'); return; } $('#variableImportFile').click(); });
    $('#variableImportFile').addEventListener('change', importVariableCsvFile);
    $('#variableImportDuplicateToggle').addEventListener('change', renderVariableImportPreview);
    $('#variableImportUpdateToggle').addEventListener('change', renderVariableImportPreview);
    $('#variableImportMapping').addEventListener('change', function (event) {
      var select = event.target.closest('[data-variable-import-field]');
      if (!select || !pendingVariableCsvImport) return;
      pendingVariableCsvImport.mapping[select.dataset.variableImportField] = Number(select.value);
      $('#variableImportUpdateToggle').checked = false;
      renderVariableImportPreview();
    });
    $('#variableImportIssuesDownload').addEventListener('click', downloadVariableImportIssues);
    $('#variableImportClose').addEventListener('click', closeVariableImportPreview);
    $('#variableImportCancel').addEventListener('click', closeVariableImportPreview);
    $('#variableImportConfirm').addEventListener('click', commitVariableCsvImport);
    $('#variableImportModal').addEventListener('click', function (event) { if (event.target === $('#variableImportBackdrop')) closeVariableImportPreview(); });
    $('#variableTemplate').addEventListener('click', downloadVariableCsvTemplate);
    $('#variableExport').addEventListener('click', exportVariableCsv);
    $('#variableImportUndo').addEventListener('click', openVariableImportHistory);
    $('#variableImportHistoryClose').addEventListener('click', closeVariableImportHistory);
    $('#variableImportHistoryBackdrop').addEventListener('click', closeVariableImportHistory);
    $('#variableImportHistoryList').addEventListener('click', function (event) {
      var button = event.target.closest('[data-variable-import-undo]');
      if (button) undoVariableCsvImport(button.dataset.variableImportUndo);
    });
    $('#dcSave').addEventListener('click', saveDataCodeItem);
    dataCodeFields().forEach(function (id) {
      $('#' + id).addEventListener('input', queueDataCodeAutoSave);
      $('#' + id).addEventListener('change', queueDataCodeAutoSave);
    });
    $$('.dc-repro [data-dc-check]').forEach(function (checkbox) {
      checkbox.addEventListener('change', function () { renderDataCodeProgress(); queueDataCodeAutoSave(); });
    });
    $('#variableSave').addEventListener('click', saveVariable);
    $('#variableSaveInline').addEventListener('click', saveVariable);
    $('#variableDelete').addEventListener('click', trashVariable);
    $('#variableTrash').addEventListener('click', function () { afterCurrentEditorSaved('variable-library', function () { state.variableTrashOpen = !state.variableTrashOpen; renderVariableLibrary(); }); });
    $('#variableSearch').addEventListener('input', function (event) { if (!event.isComposing) updateVariableSearch(this.value); });
    $('#variableSearch').addEventListener('compositionend', function () { updateVariableSearch(this.value); });
    $('#variableSearchMode').addEventListener('change', function () { state.variableSearchMode = this.value; updateVariableSearch($('#variableSearch').value); });
    $('#variableSearchClear').addEventListener('click', function () { $('#variableSearch').value = ''; updateVariableSearch(''); $('#variableSearch').focus(); });
    $('#variableCategories').addEventListener('click', function (event) { var category = event.target.closest('[data-variable-category]'); if (!category) return; var nextCategory = category.dataset.variableCategory; afterCurrentEditorSaved('variable-library', function () { state.variableCategoryFilter = nextCategory; state.variableId = null; renderVariableLibrary(); }); });
    $('#variableList').addEventListener('click', function (event) { if (Date.now() < (state.variableSuppressClickUntil || 0)) { event.preventDefault(); return; } var restore = event.target.closest('[data-variable-restore]'); if (restore) { restoreVariable(restore.dataset.variableRestore); return; } var purge = event.target.closest('[data-variable-purge]'); if (purge) { purgeVariable(purge.dataset.variablePurge); return; } var add = event.target.closest('[data-variable-role-add]'); if (add) { afterCurrentEditorSaved('variable-library', function () { newVariable([add.dataset.variableRoleAdd]); }); return; } var collapse = event.target.closest('[data-variable-collapse]'); if (collapse) { toggleVariableRole(collapse.dataset.variableCollapse, collapse); return; } var item = event.target.closest('[data-variable-id]'); if (!item) return; var target = event.target.closest('[data-variable-search-target]'); openVariableSearchResult(String(item.dataset.variableId), target && target.dataset.variableSearchTarget); });
    $('#variableList').addEventListener('dragstart', function (event) { var item = event.target.closest('[data-variable-id]'); if (!item || state.variableTrashOpen) { event.preventDefault(); return; } state.variableDragId = String(item.dataset.variableId); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', state.variableDragId); item.classList.add('is-dragging'); });
    $('#variableList').addEventListener('dragover', function (event) { if (!state.variableDragId) return; var target = event.target.closest('[data-variable-id]'); if (!target || String(target.dataset.variableId) === state.variableDragId) return; var source = $$('[data-variable-id]', this).filter(function (node) { return String(node.dataset.variableId) === state.variableDragId; })[0]; if (!source || source.closest('.variable-role-group') !== target.closest('.variable-role-group')) return; event.preventDefault(); event.dataTransfer.dropEffect = 'move'; target.classList.add('is-drop-target'); });
    $('#variableList').addEventListener('drop', function (event) { if (!state.variableDragId) return; var target = event.target.closest('[data-variable-id]'); if (!target || String(target.dataset.variableId) === state.variableDragId) return; var source = $$('[data-variable-id]', this).filter(function (node) { return String(node.dataset.variableId) === state.variableDragId; })[0]; event.preventDefault(); if (source && source.closest('.variable-role-group') === target.closest('.variable-role-group')) reorderVariableItems(state.variableDragId, String(target.dataset.variableId)); state.variableSuppressClickUntil = Date.now() + 350; state.variableDragId = null; });
    $('#variableList').addEventListener('dragend', function () { state.variableDragId = null; $$('.is-dragging,.is-drop-target', this).forEach(function (node) { node.classList.remove('is-dragging', 'is-drop-target'); }); });
    bindVariableSearchLocationEvents();
    $('#variableEditor').addEventListener('dblclick', function (event) {
      if (state.variableTrashOpen || state.variableCreating || state.variableCreatePending) return;
      var field = event.target.closest('#variableName, #variableDefinition, [data-variable-source], [data-variable-paper], [data-variable-measure], [data-variable-instrument]');
      if (!field) return;
      event.preventDefault();
      state.variableCreatePending = true;
      var active = activeVariable();
      var roles = active ? normalizeVariableMeasureReferences(active)[0].role : null;
      var saveCurrent = active ? saveVariable() : Promise.resolve();
      saveCurrent.then(function () { return newVariable(roles); }).catch(function (error) { toast((error && error.message) || '请先保存当前变量后再新建'); }).then(function () { state.variableCreatePending = false; });
    });
    ['variableName', 'variableDefinition'].forEach(function (id) { $('#' + id).addEventListener('input', queueVariableAutoSave); $('#' + id).addEventListener('change', queueVariableAutoSave); });
    $('#variableMeasureReferences').addEventListener('input', function (event) {
      if (event.target.matches('[data-variable-measure], [data-variable-instrument]')) resizeVariableMeasureTextarea(event.target);
      var paperField = event.target.closest('[data-variable-paper]');
      if (paperField && paperField.dataset.variablePaperLinkedText && paperField.value !== paperField.dataset.variablePaperLinkedText) {
        delete paperField.dataset.variablePaperReferenceId;
        delete paperField.dataset.variablePaperLinkedText;
      }
      if (event.target.matches('[data-variable-source], [data-variable-measure], [data-variable-instrument], [data-variable-paper]')) queueVariableAutoSave();
    });
    window.addEventListener('resize', function () { $$('[data-variable-measure], [data-variable-instrument]', $('#variableMeasureReferences')).forEach(resizeVariableMeasureTextarea); });
    if (window.ResizeObserver) {
      var lastVariableMeasureWidth = -1;
      new ResizeObserver(function (observations) {
        var width = observations[0] && observations[0].contentRect.width;
        if (width === lastVariableMeasureWidth) return;
        lastVariableMeasureWidth = width;
        $$('[data-variable-measure], [data-variable-instrument]', $('#variableMeasureReferences')).forEach(resizeVariableMeasureTextarea);
      }).observe($('#variableMeasureReferences'));
    }
    $('#variableMeasureReferences').addEventListener('change', function (event) {
      if (event.target.matches('[data-variable-role], [data-variable-source], [data-variable-measure], [data-variable-instrument], [data-variable-paper]')) queueVariableAutoSave();
    });
    $('#variableMeasureReferences').addEventListener('focusout', function (event) {
      var paperItem = event.target.closest('.variable-reference-paper-item');
      if (paperItem && !(event.relatedTarget && paperItem.contains(event.relatedTarget))) {
        var recentMenu = $('[data-variable-reference-recent]', paperItem);
        if (recentMenu) recentMenu.hidden = true;
        paperItem.classList.remove('is-picker-open');
      }
    });
    $('#variableMeasureReferences').addEventListener('focusin', function (event) {
      if (state.variableSearchNavigating) return;
      var input = event.target.closest('[data-variable-paper]');
      if (input) openVariableRecentReferences(input);
    });
    $('#variableMeasureReferenceAdd').addEventListener('click', addVariableMeasureReference);
    $('#variableMeasureReferences').addEventListener('pointerdown', function (event) {
      if (event.target.closest('[data-variable-reference-pick]')) event.preventDefault();
    });
    $('#variableMeasureReferences').addEventListener('click', function (event) {
      var showRecent = event.target.closest('[data-variable-reference-recent-show]');
      if (showRecent) {
        var showRow = showRecent.closest('.variable-reference-paper-item');
        var showInput = showRow && $('[data-variable-paper]', showRow);
        if (showInput && !showInput.disabled) { showInput.focus(); openVariableRecentReferences(showInput); }
        return;
      }
      var recentPick = event.target.closest('[data-variable-reference-pick]');
      if (recentPick) {
        var recentItem = recentPick.closest('.variable-reference-paper-item');
        var recentInput = recentItem && $('[data-variable-paper]', recentItem);
        var reference = latestVariableReferences().find(function (item) { return item.key === recentPick.dataset.variableReferencePick; });
        if (recentInput && !recentInput.disabled && reference) {
          recentInput.value = reference.text;
          delete recentInput.dataset.variablePaperReferenceId;
          delete recentInput.dataset.variablePaperLinkedText;
          queueVariableAutoSave();
          recentInput.focus();
          var recentMenu = $('[data-variable-reference-recent]', recentItem);
          if (recentMenu) recentMenu.hidden = true;
          recentItem.classList.remove('is-picker-open');
        }
        return;
      }
      var paperInput = event.target.closest('[data-variable-paper]');
      if (paperInput) {
        openVariableRecentReferences(paperInput);
        return;
      }
      var createMeasure = event.target.closest('[data-variable-measure-new]');
      if (createMeasure) { addVariableMeasureOnly(Number(createMeasure.dataset.variableMeasureNew)); return; }
      var createInstrument = event.target.closest('[data-variable-instrument-new]');
      if (createInstrument) { addVariableInstrumentOnly(Number(createInstrument.dataset.variableInstrumentNew)); return; }
      var createReference = event.target.closest('[data-variable-reference-new]');
      if (createReference) { addVariableReferenceOnly(Number(createReference.dataset.variableReferenceNew)); return; }
      var removeMeasure = event.target.closest('[data-variable-measure-remove]');
      if (removeMeasure) { removeVariableMeasureOnly(Number(removeMeasure.dataset.variableMeasureRemove), Number(removeMeasure.dataset.variableMeasureIndex)); return; }
      var removeInstrument = event.target.closest('[data-variable-instrument-remove]');
      if (removeInstrument) { removeVariableInstrumentOnly(Number(removeInstrument.dataset.variableInstrumentRemove), Number(removeInstrument.dataset.variableInstrumentIndex)); return; }
      var removePaper = event.target.closest('[data-variable-reference-remove-paper]');
      if (removePaper) { removeVariableReferenceOnly(Number(removePaper.dataset.variableReferenceRemovePaper), Number(removePaper.dataset.variableReferenceIndex)); return; }
      var removeReference = event.target.closest('[data-variable-reference-remove]');
      if (removeReference) removeVariableMeasureReference(Number(removeReference.dataset.variableReferenceRemove));
    });
    document.addEventListener('click', function (event) {
      if ($('#variableMeasureReferences').contains(event.target)) return;
      $$('.variable-reference-paper-item.is-picker-open', $('#variableMeasureReferences')).forEach(function (item) {
        item.classList.remove('is-picker-open');
        var menu = $('[data-variable-reference-recent]', item);
        if (menu) menu.hidden = true;
      });
    });
    $('#refNew').addEventListener('click', newReference);
    $('#refSave').addEventListener('click', saveReference);
    $('#refDelete').addEventListener('click', trashReference);
    $('#refTrash').addEventListener('click', function () { afterCurrentEditorSaved('references', function () { state.referenceTrashOpen = !state.referenceTrashOpen; renderReferenceLibrary(); }); });
    $('#refImport').addEventListener('click', importReferenceBibtex);
    $('#refFetchDoi').addEventListener('click', fetchReferenceDoi);
    $('#refBatchDoi').addEventListener('click', fetchReferenceDoiBatch);
    $('#refDoiBatchPreview').addEventListener('click', function (event) {
      if (event.target.closest('[data-ref-doi-batch-stop]')) { if (state.referenceDoiBatchController) state.referenceDoiBatchController.abort(); event.target.closest('[data-ref-doi-batch-stop]').textContent = '正在停止…'; return; }
      if (event.target.closest('[data-ref-doi-batch-cancel]')) { $('#refDoiBatchPreview').hidden = true; state.referenceDoiBatchEntries = []; return; }
      if (event.target.closest('[data-ref-doi-batch-apply]')) applyReferenceDoiBatch();
    });
    $('#refCopyCitation').addEventListener('click', function () { copyReference(referenceCitation(activeReference()), '引用'); });
    $('#refCopyInTextCitation').addEventListener('click', function () { copyReference(referenceInTextCitation(activeReference()), '文内引用'); });
    $('#refCopyBibtex').addEventListener('click', function () { copyReference(referenceBibtex(activeReference()), 'BibTeX'); });
    $('#refCopyBibliography').addEventListener('click', copyFilteredReferenceBibliography);
    $('#refDownloadBibliography').addEventListener('click', downloadFilteredReferenceBibliography);
    $('#refExportBibtex').addEventListener('click', function () { downloadReferenceMetadata('bib'); });
    $('#refExportRis').addEventListener('click', function () { downloadReferenceMetadata('ris'); });
    $('#refQualityCheck').addEventListener('click', function () { state.referenceAuditEnabled = true; renderReferenceQualityAudit(); });
    $('#refShowMerged').addEventListener('click', function () { state.referenceShowMerged = !state.referenceShowMerged; renderReferenceLibrary(); });
    $('#refFolderAll').addEventListener('click', function () { afterCurrentEditorSaved('references', function () { state.referenceFolderId = 'all'; state.referenceId = null; renderReferenceLibrary(); }); });
    $('#refFolderNew').addEventListener('click', function () {
      var form = $('#refFolderCreateForm');
      form.hidden = !form.hidden;
      if (!form.hidden) { $('#refFolderNameInput').value = ''; $('#refFolderNameInput').focus(); }
    });
    $('#refFolderCreateForm').addEventListener('submit', function (event) { event.preventDefault(); createReferenceFolder($('#refFolderNameInput').value); });
    $('#refFolderCreateCancel').addEventListener('click', function () { $('#refFolderCreateForm').hidden = true; $('#refFolderNameInput').value = ''; });
    $('#refFolderNameInput').addEventListener('keydown', function (event) { if (event.key === 'Escape') { $('#refFolderCreateForm').hidden = true; this.value = ''; } });
    $('#refBulkClear').addEventListener('click', function () { state.referenceSelectedIds = []; renderReferenceFolders(); });
    $('#refBulkFolder').addEventListener('change', function () { state.referenceBulkFolderId = this.value; });
    $('#refBulkMove').addEventListener('click', moveSelectedReferencesToFolder);
    $('#refFolders').addEventListener('click', function (event) {
      var rename = event.target.closest('[data-ref-folder-rename]');
      if (rename) { renameReferenceFolder(rename.dataset.refFolderRename); return; }
      var remove = event.target.closest('[data-ref-folder-delete]');
      if (remove) { deleteReferenceFolder(remove.dataset.refFolderDelete); return; }
      var toggle = event.target.closest('[data-ref-folder-toggle]');
      if (toggle) { toggleReferenceFolder(toggle.dataset.refFolderToggle); return; }
      var reference = event.target.closest('[data-ref-id]');
      if (reference) {
        var selectedId = reference.dataset.refId;
        var section = reference.closest('[data-ref-folder-section]');
        var folderId = section ? section.dataset.refFolderSection : 'all';
        if (String(selectedId) === String(state.referenceId) && String(folderId) === String(state.referenceFolderId)) return;
        afterCurrentEditorSaved('references', function () { state.referenceFolderId = folderId; state.referenceId = selectedId; renderReferenceLibrary(); });
        return;
      }
      var select = event.target.closest('[data-ref-folder-select]');
      if (!select) return;
      var folderId = select.dataset.refFolderSelect;
      if (String(folderId) === String(state.referenceFolderId)) {
        toggleReferenceFolder(folderId);
        return;
      }
      afterCurrentEditorSaved('references', function () {
        state.referenceFolderId = folderId;
        state.referenceCollapsedFolders[folderId] = false;
        state.referenceId = null;
        renderReferenceLibrary();
      });
    });
    $('#refFolders').addEventListener('change', function (event) {
      var selection = event.target.closest('[data-ref-select-id]');
      if (selection) {
        var selectedId = String(selection.dataset.refSelectId);
        state.referenceSelectedIds = state.referenceSelectedIds.filter(function (id) { return String(id) !== selectedId; });
        if (selection.checked) state.referenceSelectedIds.push(selectedId);
        renderReferenceBulkControls();
        return;
      }
      var move = event.target.closest('[data-ref-move-id]');
      if (move) moveReferenceToFolder(move.dataset.refMoveId, move.value);
    });
    $('#refFolders').addEventListener('dragover', function (event) {
      if (state.referenceDraggingFolderId) {
        var folderTarget = event.target.closest('.ref-folder-section[data-ref-folder-section]');
        if (!folderTarget || ['all', 'unfiled'].indexOf(folderTarget.dataset.refFolderSection) >= 0 || String(folderTarget.dataset.refFolderSection) === String(state.referenceDraggingFolderId)) return;
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
        $$('.ref-folder-section.is-reorder-target', $('#refFolders')).forEach(function (row) { if (row !== folderTarget) row.classList.remove('is-reorder-target'); });
        folderTarget.classList.add('is-reorder-target');
        return;
      }
      var target = event.target.closest('[data-ref-folder-select]');
      if (!target || !state.referenceDraggingId || ['all'].indexOf(target.dataset.refFolderSelect) >= 0) return;
      event.preventDefault();
      $$('.ref-folder-section.is-drop-target', $('#refFolders')).forEach(function (row) { if (row !== target.closest('.ref-folder-section')) row.classList.remove('is-drop-target'); });
      target.closest('.ref-folder-section').classList.add('is-drop-target');
    });
    $('#refFolders').addEventListener('dragleave', function (event) {
      var section = event.target.closest('.ref-folder-section');
      if (section && !section.contains(event.relatedTarget)) section.classList.remove('is-drop-target');
    });
    $('#refFolders').addEventListener('drop', function (event) {
      if (state.referenceDraggingFolderId) {
        var folderTarget = event.target.closest('.ref-folder-section[data-ref-folder-section]');
        $$('.ref-folder-section.is-reorder-target', $('#refFolders')).forEach(function (row) { row.classList.remove('is-reorder-target'); });
        if (!folderTarget || ['all', 'unfiled'].indexOf(folderTarget.dataset.refFolderSection) >= 0) return;
        event.preventDefault();
        var folderRowBounds = $('.ref-folder-row', folderTarget).getBoundingClientRect();
        reorderReferenceFolder(state.referenceDraggingFolderId, folderTarget.dataset.refFolderSection, event.clientY >= folderRowBounds.top + folderRowBounds.height / 2);
        return;
      }
      var target = event.target.closest('[data-ref-folder-select]');
      $$('.ref-folder-section.is-drop-target', $('#refFolders')).forEach(function (row) { row.classList.remove('is-drop-target'); });
      if (!target || !state.referenceDraggingId || target.dataset.refFolderSelect === 'all') return;
      event.preventDefault();
      moveReferenceToFolder(state.referenceDraggingId, target.dataset.refFolderSelect === 'unfiled' ? '' : target.dataset.refFolderSelect);
    });
    $('#refUnmerge').addEventListener('click', function () { unmergeReference(state.referenceId); });
    $('#refQualityAudit').addEventListener('click', function (event) {
      var mergeButton = event.target.closest('[data-ref-audit-merge]');
      if (mergeButton) { mergeReferenceAuditGroup(Number(mergeButton.dataset.refAuditMerge)); return; }
      var button = event.target.closest('[data-ref-audit-id]');
      if (!button) return;
      var id = button.dataset.refAuditId;
      if (String(id) === String(state.referenceId)) return;
      afterCurrentEditorSaved('references', function () { state.referenceId = id; renderReferenceLibrary(); });
    });
    $('#refCitationStyle').addEventListener('change', function () {
      state.referenceCitationStyle = this.value;
      try { localStorage.setItem('academic-workbench-reference-citation-style-v1', this.value); } catch (_) {}
      renderReferencePreview();
    });
    $('#refSearch').addEventListener('input', function () { state.referenceQuery = this.value; renderReferenceLibrary(); });
    $('#refTypeFilter').addEventListener('change', function () { state.referenceTypeFilter = this.value; renderReferenceLibrary(); });
    $('#refList').addEventListener('click', function (e) { var restore = e.target.closest('[data-ref-restore]'); if (restore) { restoreReference(restore.dataset.refRestore); return; } var purge = e.target.closest('[data-ref-purge]'); if (purge) { purgeReference(purge.dataset.refPurge); return; } var item = e.target.closest('[data-ref-id]'); if (!item) return; var selectedId = item.dataset.refId; if (String(selectedId) === String(state.referenceId)) return; afterCurrentEditorSaved('references', function () { state.referenceId = selectedId; renderReferenceLibrary(); }); });
    $('#refFolders').addEventListener('dragstart', function (event) {
      var folderHandle = event.target.closest('[data-ref-folder-drag]');
      if (folderHandle) {
        if (state.referenceTrashOpen) { event.preventDefault(); return; }
        state.referenceDraggingFolderId = folderHandle.dataset.refFolderDrag;
        folderHandle.closest('.ref-folder-section').classList.add('is-dragging');
        if (event.dataTransfer) { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', 'folder:' + state.referenceDraggingFolderId); }
        return;
      }
      var item = event.target.closest('[data-ref-id]');
      if (!item || state.referenceTrashOpen) { event.preventDefault(); return; }
      state.referenceDraggingId = item.dataset.refId;
      item.classList.add('is-dragging');
      if (event.dataTransfer) { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', state.referenceDraggingId); }
    });
    $('#refFolders').addEventListener('dragend', function () {
      state.referenceDraggingId = null;
      state.referenceDraggingFolderId = null;
      $$('.ref-list-item.is-dragging').forEach(function (item) { item.classList.remove('is-dragging'); });
      $$('.ref-folder-section.is-drop-target,.ref-folder-section.is-reorder-target,.ref-folder-section.is-dragging').forEach(function (row) { row.classList.remove('is-drop-target', 'is-reorder-target', 'is-dragging'); });
    });
    referenceFields().filter(function (id) { return id !== 'refFolder'; }).forEach(function (id) { $('#' + id).addEventListener('input', queueReferenceAutoSave); $('#' + id).addEventListener('change', queueReferenceAutoSave); });
    $('#refFolder').addEventListener('change', function () {
      var folderId = this.value;
      state.referenceFolderId = folderId ? String(folderId) : 'unfiled';
      state.referenceCollapsedFolders[state.referenceFolderId] = false;
      saveImmediately('reference:' + state.referenceId, readReferencePayload(), persistReference).then(renderReferenceLibrary).catch(function (error) { toast(error.message || '移动文献失败'); });
    });
    ['refAbstract', 'refKeywords'].forEach(function (id) { $('#' + id).addEventListener('input', function () { var source = $('#' + id + 'Source'); if (source) source.textContent = '来源：手动编辑'; queueReferenceAutoSave(); }); });
    $('#kbTrashToggle').addEventListener('click', function () { afterCurrentEditorSaved('knowledge-base', function () { state.kbTrashOpen = !state.kbTrashOpen; state.kbDraft = null; renderKnowledgeBase(); }); });
    $('#kbFolders').addEventListener('click', function (e) { var remove = e.target.closest('[data-kb-delete-folder]'); if (remove) { deleteKnowledgeFolder(remove.dataset.kbDeleteFolder); return; } var item = e.target.closest('[data-kb-folder]'); if (!item) return; var folderId = item.dataset.kbFolder; afterCurrentEditorSaved('knowledge-base', function () { state.kbFolderId = folderId; renderKnowledgeBase(); }); });
    $('#kbDocs').addEventListener('click', function (e) { var restore = e.target.closest('[data-kb-restore-trash]'); if (restore) { restoreKnowledgeTrash(restore.dataset.kbRestoreTrash); return; } var purge = e.target.closest('[data-kb-purge-trash]'); if (purge) { purgeKnowledgeTrash(purge.dataset.kbPurgeTrash); return; } var remove = e.target.closest('[data-kb-delete-doc]'); if (remove) { deleteKnowledgeDoc(remove.dataset.kbDeleteDoc); return; } var heading = e.target.closest('[data-kb-heading]'); if (heading) { var headingDocId = Number(heading.dataset.kbDoc); var headingText = heading.dataset.kbHeading; afterCurrentEditorSaved('knowledge-base', function () { state.kbDocId = headingDocId; state.kbDraft = null; state.kbHeadingTarget = headingText; state.kbEditorMode = 'rich'; renderKnowledgeBase(); setTimeout(scrollToKnowledgeHeading, 0); }); return; } var item = e.target.closest('[data-kb-doc]'); if (!item) return; var selectedId = Number(item.dataset.kbDoc); if (selectedId === Number(state.kbDocId)) return; afterCurrentEditorSaved('knowledge-base', function () { state.kbDocId = selectedId; state.kbDraft = null; renderKnowledgeBase(); }); });
    $('#kbDocs').addEventListener('dragstart', function (e) { var item = e.target.closest('[data-kb-doc]'); if (!item) return; state.kbDraggingDocId = Number(item.dataset.kbDoc); item.classList.add('is-dragging'); e.dataTransfer.effectAllowed = 'move'; });
    $('#kbDocs').addEventListener('dragend', function () { state.kbDraggingDocId = null; $$('.kb-doc.is-dragging').forEach(function (item) { item.classList.remove('is-dragging'); }); });
    $('#kbDocs').addEventListener('dragover', function (e) { if (state.kbDraggingDocId) e.preventDefault(); });
    $('#kbDocs').addEventListener('drop', function (e) { var target = e.target.closest('[data-kb-doc]'); if (!target || !state.kbDraggingDocId) return; e.preventDefault(); reorderKnowledgeDoc(state.kbDraggingDocId, Number(target.dataset.kbDoc)); });
    $('#kbEditor').addEventListener('click', function (e) { var history = e.target.closest('[data-version-history]'); if (history) { openVersionHistory('knowledge'); return; } var action = e.target.closest('[data-kb-command]'); if (action) { runKnowledgeRichCommand(action.dataset.kbCommand); return; } var toggle = e.target.closest('[data-kb-mode]'); if (!toggle) return; var draft = readKnowledgeDraft(); var mode = toggle.dataset.kbMode; queueKnowledgeAutoSave(); afterCurrentEditorSaved('knowledge-base', function () { state.kbDraft = draft; state.kbEditorMode = mode; renderKnowledgeBase(); }); });
    $('#kbEditor').addEventListener('input', function (e) { if (e.target.closest('#kbDocTitle, #kbDocContent, #kbRichEditor')) queueKnowledgeAutoSave(); });
    $('#kbEditor').addEventListener('change', function (e) { if (e.target.closest('#kbDocFolder')) queueKnowledgeAutoSave(); });
    window.addEventListener('message', function (event) {
      if (event.origin !== location.origin || !event.data) return;
      if (event.data.type === 'academic-research-hub-submissions-changed' && event.source === $('.research-hub-frame').contentWindow) {
        if (state.panel === 'dashboard') renderTodayBoard();
        return;
      }
      if (event.data.type === 'academic-research-hub-open-knowledge-base') { switchPanel('knowledge-base'); return; }
      if (event.data.type === 'academic-research-hub-request-data-code-migration' && event.source) {
        api('/api/data-code-library').then(function (res) {
          if (!res.ok) return;
          event.source.postMessage({ type: 'academic-research-hub-data-code-migration', library: res.dataCodeLibrary || { items: [], trash: [] } }, event.origin);
        }).catch(function () {});
      }
      if (event.data.type === 'academic-research-hub-request-project-links' && event.source === $('.research-hub-frame').contentWindow) {
        api('/api/research-projects').then(function (res) {
          if (!res.ok) return;
          state.researchProjects = res.researchProjects || { projects: [], trash: [] };
          publishPaperProjectLinks();
        }).catch(function () {});
      }
      if (event.data.type === 'academic-research-hub-open-project' && event.source === $('.research-hub-frame').contentWindow) {
        if (((state.researchProjects || {}).projects || []).some(function (project) { return String(project.id) === String(event.data.id); })) openLinkedProject(event.data.id);
      }
    });
    window.addEventListener('storage', function (event) {
      if (state.panel === 'dashboard' && (event.key === 'research-hub-fields-v1' || event.key === 'research-hub-cards-v1')) renderTodayBoard();
    });
    window.addEventListener('pagehide', flushAutoSavesOnPageHide);

    // 论文删除（事件委托）
    $('#pubList').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-action="delete-pub"]');
      if (!btn) return;
      deletePublication(parseInt(btn.dataset.id));
    });

    $$('.academic-record-grid').forEach(function (grid) { grid.addEventListener('click', function (e) {
      var add = e.target.closest('[data-academic-add]');
      if (add) { academicEditorKind = add.dataset.academicAdd || ''; renderAcademicRecords(); return; }
      var cancel = e.target.closest('[data-academic-cancel]');
      if (cancel) { var openForm = cancel.closest('[data-academic-form]'); if (openForm) queueAcademicRecordAutoSave(openForm); flushAllAutoSaves(); academicEditorKind = ''; renderAcademicRecords(); return; }
      var remove = e.target.closest('[data-academic-delete]');
      if (remove) deleteAcademicRecord(parseInt(remove.dataset.academicDelete));
    }); grid.addEventListener('input', function (e) {
      var form = e.target.closest('[data-academic-form]');
      if (form) queueAcademicRecordAutoSave(form);
    }); grid.addEventListener('change', function (e) {
      var form = e.target.closest('[data-academic-form]');
      if (form) queueAcademicRecordAutoSave(form);
    }); grid.addEventListener('dblclick', function (e) {
      if (e.target.closest('button, input, textarea, select, form')) return;
      var card = e.target.closest('.academic-record-card');
      if (!card) return;
      academicEditorKind = card.dataset.academicKind || '';
      renderAcademicRecords();
    }); grid.addEventListener('submit', function (e) {
      var form = e.target.closest('[data-academic-form]');
      if (!form) return;
      e.preventDefault();
      saveAcademicRecord(form);
    }); });

    // 资讯 tab
    $('#newsTabs').addEventListener('click', function (e) {
      var tab = e.target.closest('.news-tab');
      if (!tab) return;
      state.activeNewsTab = tab.dataset.tab;
      renderNews();
    });

    // 文件夹点击
    $('#sectionsGrid').addEventListener('click', function (e) {
      var card = e.target.closest('.section-card');
      if (!card) return;
      openFolder(card.dataset.path);
    });

    // 日志添加
    $('#journalAddBtn').addEventListener('click', addJournal);

    // 刷新资讯
    var refreshBtn = $('#refreshBtn');
    if (refreshBtn) refreshBtn.addEventListener('click', refreshNews);

    // 资讯：开放获取条目「送转写」（捕获阶段拦截，避免触发外链跳转）
    var newsListEl = $('#newsList');
    if (newsListEl) {
      newsListEl.addEventListener('click', function (e) {
        var btn = e.target.closest('.news-transcribe-btn');
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();
        sendToTranscribe(btn.dataset.pdf, btn.dataset.title || '');
      }, true);
      // 资讯：一键轻收录（只存元数据，不转写）
      newsListEl.addEventListener('click', function (e) {
        var btn = e.target.closest('.news-quick-add-btn');
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();
        quickAddFromNews(btn.dataset);
      }, true);
    }

    // 资讯：只看与研究领域相关
    var relToggle = $('#newsRelToggle');
    if (relToggle) {
      relToggle.addEventListener('click', function () {
        state.relevanceOnly = !state.relevanceOnly;
        this.classList.toggle('active', state.relevanceOnly);
        renderNews();
      });
    }

    // ===== 摘要卡片：勾选模式 / 浮动操作条 / BibTeX / 综述模态 =====
    var selToggle = $('#summarySelectToggle');
    if (selToggle) {
      selToggle.addEventListener('click', function () { setSumSelectMode(!sumSelectMode); });
    }
    var actClear = $('#sumActionClear');
    if (actClear) actClear.addEventListener('click', function () { sumSelected = []; renderSummaryCards(); updateSumActionBar(); });
    var actBib = $('#sumActionBib');
    if (actBib) actBib.addEventListener('click', exportBibtex);
    var bibBtn = $('#summaryBibBtn');
    if (bibBtn) bibBtn.addEventListener('click', exportBibtex);
    var actReview = $('#sumActionReview');
    if (actReview) actReview.addEventListener('click', openReviewModal);
    var rvClose = $('#reviewModalClose');
    if (rvClose) rvClose.addEventListener('click', closeReviewModal);
    var rvOverlay = $('#reviewModalOverlay');
    if (rvOverlay) rvOverlay.addEventListener('click', closeReviewModal);
    var rvRun = $('#reviewRunBtn');
    if (rvRun) {
      rvRun.addEventListener('click', runReview);
      $('#reviewTopicInput').addEventListener('keydown', function (e) {
        if (e.key === 'Enter') runReview();
      });
    }
    var rvCopy = $('#reviewCopyBtn');
    if (rvCopy) {
      rvCopy.addEventListener('click', function () {
        if (!reviewMarkdown) return;
        navigator.clipboard.writeText(reviewMarkdown).then(function () { toast('综述草稿已复制'); },
          function () { toast('复制失败，请手动选择文本'); });
      });
    }
    var rvDl = $('#reviewDownloadBtn');
    if (rvDl) {
      rvDl.addEventListener('click', function () {
        if (reviewMarkdown) downloadTextFile(reviewMarkdown, '综述草稿.md');
      });
    }

    // ===== 专注浮条（其他面板也能看到正在跑的一轮）=====
    var pomoPause = $('#pomoPauseBtn');
    if (pomoPause) {
      pomoPause.addEventListener('click', function (e) {
        e.stopPropagation();
        if (focusState.paused) focusResume(); else focusPause();
      });
    }
    var pomoStop = $('#pomoStopBtn');
    if (pomoStop) {
      pomoStop.addEventListener('click', function (e) { e.stopPropagation(); focusGiveUp(); });
    }
    // 点浮条空白处 → 跳到专注面板
    var pomoTimer = $('#pomoTimer');
    if (pomoTimer) {
      pomoTimer.addEventListener('click', function () { switchPanel('focus'); });
    }

    // ===== 专注面板 =====
    var focusStartBtn = $('#focusStartBtn');
    if (focusStartBtn) {
      focusStartBtn.addEventListener('click', function () {
        // 完成态的按钮承担「再来一轮」：先清掉完成态再开始
        if (focusState.done) { resetFocusState(); focusRenderAll(); }
        focusStart();
      });
    }
    var focusPauseBtn = $('#focusPauseBtn');
    if (focusPauseBtn) {
      focusPauseBtn.addEventListener('click', function () {
        if (focusState.paused) focusResume(); else focusPause();
      });
    }
    var focusGiveUpBtn = $('#focusGiveUpBtn');
    if (focusGiveUpBtn) focusGiveUpBtn.addEventListener('click', focusGiveUp);

    var focusPresets = $('#focusPresets');
    if (focusPresets) {
      focusPresets.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-preset]');
        if (!btn) return;
        focusApplyPreset(btn.dataset.preset);
      });
    }
    var focusApplyCustom = $('#focusApplyCustom');
    if (focusApplyCustom) focusApplyCustom.addEventListener('click', focusApplyCustomTime);
    var focusCustomMinutes = $('#focusCustomMinutes');
    if (focusCustomMinutes) focusCustomMinutes.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); focusApplyCustomTime(); }
    });

    var focusNext = $('#focusNext');
    if (focusNext) {
      focusNext.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-focus-next]');
        if (!btn) return;
        var act = btn.dataset.focusNext;
        if (act === 'dismiss') { resetFocusState(); focusRenderAll(); return; }
        var wasBreak = focusState.mode === 'break';
        resetFocusState();
        focusRenderAll();
        if (act === 'break') focusBegin('break');
        else if (act === 'again') focusStart();
        if (wasBreak && act === 'again') toast('开始专注 ' + focusPreset + ' 分钟');
      });
    }

    // ===== 标签 AI 建议 =====
    var tagAiBtn = $('#summaryTagAiBtn');
    if (tagAiBtn) tagAiBtn.addEventListener('click', suggestSummaryTags);
    var tagSuggest = $('#summaryTagSuggest');
    if (tagSuggest) {
      tagSuggest.addEventListener('click', function (e) {
        var chip = e.target.closest('.sum-tag-suggest-chip');
        if (chip) { toggleSuggestChip(parseInt(chip.dataset.si, 10)); return; }
        if (e.target.closest('#sumTagAdoptBtn')) { adoptSuggestedTags(); return; }
        if (e.target.closest('#sumTagSuggestClose')) { closeTagSuggest(); }
      });
    }

    // ===== 综述引用 [n] 点击 → 跳原文卡片 =====
    var rvBody = $('#reviewModalBody');
    if (rvBody) {
      rvBody.addEventListener('click', function (e) {
        var a = e.target.closest('.review-cite');
        if (!a) return;
        var cid = a.dataset.cardId;
        if (!cid) return;
        closeReviewModal();
        switchPanel('summaries');
        openSummaryDetail(cid);
      });
    }

    // 文献工具子标签页
    $('#litTabs').addEventListener('click', function (e) {
      var tab = e.target.closest('.lit-tab');
      if (!tab) return;
      state.activeLitTab = tab.dataset.lit;
      $$('.lit-tab').forEach(function (t) { t.classList.toggle('active', t === tab); });
      $$('.lit-subpanel').forEach(function (p) {
        p.classList.toggle('active', p.id === 'lit-' + state.activeLitTab);
      });
      if (state.activeLitTab === 'arxiv' && !state.lit.arxiv) loadArxiv();
      staggerCards('literature');
    });

    // 期刊筛选
    $('#journalFilters').addEventListener('click', function (e) {
      var btn = e.target.closest('.journal-filter');
      if (!btn) return;
      state.journalFilter = btn.dataset.filter;
      renderJournalFilters();
      renderJournals();
    });

    // 术语搜索
    $('#glossarySearch').addEventListener('input', function (e) {
      state.glossaryQuery = e.target.value;
      renderGlossary();
    });

    // 检索式复制
    $('#queryList').addEventListener('click', function (e) {
      var btn = e.target.closest('.btn-copy');
      if (!btn) return;
      var idx = parseInt(btn.dataset.query);
      var q = state.lit.queries.items[idx];
      if (q && q.query) {
        navigator.clipboard.writeText(q.query).then(function () {
          toast('检索式已复制');
        }).catch(function () {
          // 降级：用 textarea
          var ta = document.createElement('textarea');
          ta.value = q.query;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
          toast('检索式已复制');
        });
      }
    });

    // arXiv 追踪刷新
    $('#arxivRefreshBtn').addEventListener('click', function () {
      var btn = this;
      btn.classList.add('loading');
      loadArxiv(true).then(function () {
        btn.classList.remove('loading');
        toast('arXiv 列表已刷新');
      });
    });

    // 前沿瞭望：列表点击 / 返回 / 刷新 / 打开归档目录
    $('#frontierList').addEventListener('click', function (e) {
      var item = e.target.closest('.hs-item');
      if (!item) return;
      openFrontier(item.dataset.file);
    });
    $('#frontierBackBtn').addEventListener('click', closeFrontier);
    $('#frontierRefreshBtn').addEventListener('click', function () {
      var btn = this;
      btn.classList.add('loading');
      loadFrontier().then(function () {
        btn.classList.remove('loading');
        toast('前沿瞭望归档已刷新');
      });
    });
    $('#frontierFolderBtn').addEventListener('click', function () {
      api('/api/open', {
        method: 'POST',
        body: JSON.stringify({ path: '09_工作台程序/data/frontier' })
      }).then(function (r) { if (!r.ok) toast('打开目录失败'); });
    });

    // 热点日报：列表点击 / 返回 / 刷新 / 打开归档目录
    $('#hotspotList').addEventListener('click', function (e) {
      var item = e.target.closest('.hs-item');
      if (!item) return;
      openHotspot(item.dataset.file);
    });
    $('#hotspotBackBtn').addEventListener('click', closeHotspot);
    $('#hotspotRefreshBtn').addEventListener('click', function () {
      var btn = this;
      btn.classList.add('loading');
      loadHotspots().then(function () {
        btn.classList.remove('loading');
        toast('热点日报归档已刷新');
      });
    });
    $('#hotspotFolderBtn').addEventListener('click', function () {
      api('/api/open', {
        method: 'POST',
        body: JSON.stringify({ path: '09_工作台程序/data/hotspots' })
      }).then(function (r) { if (!r.ok) toast('打开目录失败'); });
    });

    // ===== 摘要卡片库 =====
    $$('.sum-filter-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        $$('.sum-filter-btn').forEach(function (b) { b.classList.remove('active'); });
        this.classList.add('active');
        summaryFilter = this.dataset.filter;
        loadSummaryCards();
      });
    });
    $('#summaryRefreshBtn').addEventListener('click', function () {
      var btn = this;
      btn.classList.add('loading');
      loadSummaryCards();
      setTimeout(function () { btn.classList.remove('loading'); toast('摘要卡片已刷新'); }, 500);
    });
    $('#summaryFolderBtn').addEventListener('click', function () {
      api('/api/open', {
        method: 'POST',
        body: JSON.stringify({ path: '09_工作台程序/data/summaries' })
      }).then(function (r) { if (!r.ok) toast('打开目录失败'); });
    });

    // ===== 译文库 =====
    $('#transFolderBtn').addEventListener('click', function () {
      api('/api/open', {
        method: 'POST',
        body: JSON.stringify({ path: '09_工作台程序/data/translations' })
      }).then(function (r) { if (!r.ok) toast('打开目录失败'); });
    });
    $('#transRefreshBtn').addEventListener('click', function () {
      transLoaded = false;
      loadTranslations(true);
      toast('已刷新译文列表');
    });
    $('#transSearch').addEventListener('input', function () {
      transQuery = this.value || '';
      renderTranslations();
    });
    $('#transBackBtn').addEventListener('click', closeTranslationDetail);
    $('#transDeleteBtn').addEventListener('click', deleteTranslation);
    $('#pdfTransSaveBtn').addEventListener('click', saveCurrentTranslation);

    // ===== 原文精读（PDF 面板的「精读」标签）=====
    $('#pdfReadStartBtn').addEventListener('click', startPdfReading);
    $('#pdfReadCancelBtn').addEventListener('click', cancelPdfReading);
    $('#pdfReadRetryBtn').addEventListener('click', function () {
      if (readTaskState.timer) { toast('正在生成中，等它跑完或先取消'); return; }
      startPdfReading();
    });
    $('#readTaskCancel').addEventListener('click', cancelReadTask);
    $('#pdfReadCopyBtn').addEventListener('click', copyCurrentReading);

    // ===== 精读库面板 =====
    $('#readRefreshBtn').addEventListener('click', function () {
      readLoaded = false;
      loadReadings(true);
      toast('已刷新精读列表');
    });
    $('#readSearch').addEventListener('input', function () {
      readQuery = this.value || '';
      renderReadings();
    });
    $('#readBackBtn').addEventListener('click', closeReadingDetail);
    $('#readDeleteBtn').addEventListener('click', deleteReading);
    $('#readFolderBtn').addEventListener('click', function () {
      api('/api/open', {
        method: 'POST',
        body: JSON.stringify({ path: '09_工作台程序/data/readings' })
      }).then(function (r) { if (!r.ok) toast('文件夹没打开，可能路径不对'); });
    });

    // ===== 关联条：三个详情页共用一套点击委托 =====
    bindXrefBar('#summaryXref');
    bindXrefBar('#transXref');
    bindXrefBar('#readXref');

    // 译文库 / 精读库列表提前取一次：侧栏徽标与「关联」条都要用（无正文，很轻）
    loadTranslations();
    loadReadings();

    // ===== 科技爱好者周刊 =====
    $('#weeklyRefreshBtn').addEventListener('click', function () {
      var btn = this;
      btn.classList.add('loading');
      loadWeekly(true).then(function () {
        btn.classList.remove('loading');
        toast('周刊已刷新');
      });
    });
    $('#weeklyArchiveBtn').addEventListener('click', function () {
      window.open('https://github.com/ruanyf/weekly/tree/master/docs', '_blank', 'noopener');
    });
    $('#summaryBackBtn').addEventListener('click', function () {
      $('#summariesDetailView').style.display = 'none';
      $('#summariesListView').style.display = '';
    });

    // 摘要卡片：全文检索
    var sSearch = $('#summarySearch');
    if (sSearch) {
      sSearch.addEventListener('input', function () {
        summaryQuery = this.value || '';
        renderSummaryCards();
      });
    }
    // 摘要卡片：标签筛选
    var sTagFilter = $('#summaryTagFilter');
    if (sTagFilter) {
      sTagFilter.addEventListener('click', function (e) {
        var btn = e.target.closest('.sum-tag-btn');
        if (!btn) return;
        summaryTagActive = btn.dataset.tag || '';
        renderSummaryCards();
      });
    }
    // 摘要卡片：详情内标签编辑（点 chip 删除）
    var sChips = $('#summaryTagChips');
    if (sChips) {
      sChips.addEventListener('click', function (e) {
        var chip = e.target.closest('.sum-tag-chip');
        if (!chip) return;
        var cur = summaryAll.filter(function (s) { return s.id === summaryCurrentId; })[0];
        var tags = ((cur && cur.tags) || []).filter(function (t) { return t !== chip.dataset.tag; });
        saveSummaryTags(tags);
      });
    }
    // 摘要卡片：详情内标签编辑（回车添加）
    var sTagInput = $('#summaryTagInput');
    if (sTagInput) {
      sTagInput.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        var val = (this.value || '').trim();
        if (!val) return;
        var cur = summaryAll.filter(function (s) { return s.id === summaryCurrentId; })[0];
        var tags = (cur && cur.tags) ? cur.tags.slice() : [];
        if (tags.indexOf(val) < 0) tags.push(val);
        this.value = '';
        saveSummaryTags(tags);
      });
    }

    // 初始化加载摘要卡片
    loadSummaryCards();

    // ===== PDF 转写 =====
    var dz = $('#pdfDropzone');
    var fileInput = $('#pdfFileInput');
    // 点击选择文件（点到已选文件信息区不重复触发）
    dz.addEventListener('click', function (e) {
      if (e.target.closest('#pdfFileInfo')) return;
      fileInput.click();
    });
    fileInput.addEventListener('change', function () {
      if (fileInput.files && fileInput.files[0]) handlePdfFile(fileInput.files[0]);
    });
    // 拖拽
    ['dragenter', 'dragover'].forEach(function (ev) {
      dz.addEventListener(ev, function (e) {
        e.preventDefault();
        e.stopPropagation();
        dz.classList.add('dragging');
      });
    });
    ['dragleave', 'dragend', 'drop'].forEach(function (ev) {
      dz.addEventListener(ev, function (e) {
        e.preventDefault();
        e.stopPropagation();
        dz.classList.remove('dragging');
      });
    });
    dz.addEventListener('drop', function (e) {
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) handlePdfFile(f);
    });
    $('#pdfFileClear').addEventListener('click', function (e) {
      e.stopPropagation();
      clearPdfFile();
    });
    // 引擎切换：重新校验已选文件大小（不同引擎上限不同）
    $$('input[name="pdfEngine"]').forEach(function (r) {
      r.addEventListener('change', function () {
        if (state.pdf.file) {
          var v = validatePdfFile(state.pdf.file, getPdfEngine());
          if (!v.ok) { showPdfFileError(v.msg); toast(v.msg); }
          else showPdfFileError('');
        }
        updatePdfStartState();
      });
    });
    // 开始转写
    $('#pdfStartBtn').addEventListener('click', startPdfJob);
    // 结果视图切换：双栏 / 仅预览 / 仅源码
    $$('.pdf-tab').forEach(function (t) {
      t.addEventListener('click', function () { switchPdfView(t.dataset.pdfview); });
    });
    $('#pdfCopyBtn').addEventListener('click', copyPdfMarkdown);
    $('#pdfDownloadBtn').addEventListener('click', downloadPdfMarkdown);
    $('#pdfRetryBtn').addEventListener('click', retryPdfJob);
    $('#pdfOpenFolderBtn').addEventListener('click', openPdfJobFolder);
    // P0 一键入库
    $('#pdfIngestBtn').addEventListener('click', openPdfIngest);
    $('#pdfIngestClose').addEventListener('click', closePdfIngest);
    $('#pdfIngestCancel').addEventListener('click', closePdfIngest);
    $('#pdfIngestOverlay').addEventListener('click', closePdfIngest);
    $('#pdfIngestConfirm').addEventListener('click', confirmPdfIngest);
    $('#piAiBtn').addEventListener('click', runPdfAiSummarize);
    // 全文翻译
    $('#pdfTransStartBtn').addEventListener('click', startPdfTranslation);
    $('#pdfTransCancelBtn').addEventListener('click', cancelPdfTranslation);
    $('#pdfTransRetryBtn').addEventListener('click', function () {
      if (confirm('重新翻译将覆盖当前译文，确定继续？')) {
        startPdfTranslation();
      }
    });
    // 同步两个深度按钮组的 active 状态
    function setSumDepthActive(depth) {
      $$('.sum-depth-btn, .sum-switch-btn').forEach(function (b) {
        b.classList.toggle('active', b.dataset.depth === depth);
      });
    }

    // 空状态的三个大深度按钮
    $$('.sum-depth-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var depth = this.dataset.depth;
        setSumDepthActive(depth);
        startPdfSummary(depth);
      });
    });

    // 结果区域的小切换按钮
    $$('.sum-switch-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var depth = this.dataset.depth;
        setSumDepthActive(depth);
        startPdfSummary(depth);
      });
    });

    // 保存按钮
    $('#pdfSumSaveBtn').addEventListener('click', savePdfSummary);

    $('#pdfSumRetryBtn').addEventListener('click', function () {
      // 重新生成时使用当前选中的深度
      var active = document.querySelector('.sum-switch-btn.active') || document.querySelector('.sum-depth-btn.active');
      var depth = active ? active.dataset.depth : 'standard';
      startPdfSummary(depth);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('#pdfIngestModal').hidden) closePdfIngest();
    });
  }

  // ===== 操作：待办 =====
  function addTodo() {
    var input = $('#todoInput');
    var prioritySelect = $('#todoPriority');
    var text = input.value.trim();
    if (!text) return;
    var priority = prioritySelect ? prioritySelect.value : '普通';
    api('/api/todos', { method: 'POST', body: JSON.stringify({ action: 'add', text: text, priority: priority }) })
      .then(function (res) {
        if (res.ok) {
          state.todos = res.todos;
          input.value = '';
          renderTodos();
          renderDashboardTodos();
          updateTodoBadge();
          toast('已添加待办');
        }
      });
  }

  function toggleTodo(id) {
    api('/api/todos', { method: 'POST', body: JSON.stringify({ action: 'toggle', id: id }) })
      .then(function (res) {
        if (res.ok) {
          state.todos = res.todos;
          renderTodos();
          renderDashboardTodos();
          updateTodoBadge();
        }
      });
  }

  function deleteTodo(id) {
    api('/api/todos', { method: 'POST', body: JSON.stringify({ action: 'delete', id: id }) })
      .then(function (res) {
        if (res.ok) {
          state.todos = res.todos;
          renderTodos();
          renderDashboardTodos();
          updateTodoBadge();
          toast('已删除');
        }
      });
  }

  // ===== 返修提交前：只读核对私有材料 =====
  window.__academicCheckRevisionMaterials = async function (sourceWindow, reference) {
    var frame = $('.research-hub-frame');
    if (!frame || frame.contentWindow !== sourceWindow) throw new Error('材料检查来源无效');
    if (!account) throw new Error('请先登录，材料状态尚未确认');
    if (navigator.onLine === false) throw new Error('当前离线，材料状态尚未确认');
    if (activeWorkspaceConflict) throw new Error('请先处理工作区同步冲突，再核对材料');
    var owner = autoSaveDraftAccountKey();
    reference = reference || {};
    var paperKey = String(reference.paperKey || ''), roundId = String(reference.fileRoundId || '');
    if (!/^[A-Za-z0-9_-]{1,120}$/.test(paperKey) || (roundId && !/^r[A-Za-z0-9_-]{8,64}$/.test(roundId))) throw new Error('材料轮次标识无效');
    var paper = projectPaperTargets().find(function (entry) { return entry.id === paperKey && ['submitted', 'published'].indexOf(entry.kind) >= 0; });
    if (!paper) throw new Error('原论文已删除或尚未加载');
    if (!roundId) return { ok: true, materials: {
      revision: { state: 'unknown', message: '本轮材料尚未关联归档，请先归档或人工核对' },
      response: { state: 'unknown', message: '本轮材料尚未关联归档，请先归档或人工核对' }
    } };
    if (!(Array.isArray(paper.item.submissionFileRounds) ? paper.item.submissionFileRounds : []).some(function (round) { return round.id === roundId; })) throw new Error('本轮材料关联尚未确认，请刷新检查');
    if (!window.__academicAttachments) throw new Error('附件组件尚未就绪，材料状态未确认');
    var results = await Promise.all(['revision', 'response'].map(async function (type) {
      try {
        var files = await window.__academicAttachments.list('paper', 'submission_' + roundId + '_' + type);
        if (!Array.isArray(files)) throw new Error('附件服务未返回可确认的记录');
        return { state: files.length ? 'present' : 'missing', count: files.length };
      } catch (error) { return { state: 'unknown', message: String(error.message || '读取附件失败').slice(0, 300) }; }
    }));
    if (!account || autoSaveDraftAccountKey() !== owner) throw new Error('账号已切换，材料检查结果已作废');
    return { ok: true, materials: { revision: results[0], response: results[1] } };
  };

  // ===== 返修意见与待办联动 =====
  var revisionTodoPending = new Map();
  window.__academicAddRevisionTodo = function (sourceWindow, reference) {
    var frame = $('.research-hub-frame');
    if (!frame || frame.contentWindow !== sourceWindow) return Promise.reject(new Error('待办来源无效'));
    if (!account) return Promise.reject(new Error('请先登录后加入待办'));
    reference = reference || {};
    var paperKey = String(reference.paperKey || ''), roundId = String(reference.roundId || ''), itemId = String(reference.itemId || '');
    if (!/^[A-Za-z0-9_-]{1,120}$/.test(paperKey) || !/^r[A-Za-z0-9_-]{8,64}$/.test(roundId) || !/^r[A-Za-z0-9_-]{8,64}$/.test(itemId)) return Promise.reject(new Error('返修意见标识无效'));
    var owner = autoSaveDraftAccountKey(), token = JSON.stringify([owner, paperKey, roundId, itemId]);
    if (revisionTodoPending.has(token)) return revisionTodoPending.get(token);
    // Save the latest checklist first. The API then derives the task from that
    // confirmed workspace, never from arbitrary text supplied by a frame.
    var pending = window.__academicSavePipeline(sourceWindow).then(function (saved) {
      if (!account || autoSaveDraftAccountKey() !== owner) throw new Error('账号已切换，请重新操作');
      if (!saved || saved.scope !== 'cloud') throw new Error('请先同步论文管线后重试');
      return api('/api/todos', { method: 'POST', body: JSON.stringify({ action: 'add-revision', paperKey: paperKey, roundId: roundId, itemId: itemId, accountEmail: owner }) });
    }).then(function (result) {
      if (!account || autoSaveDraftAccountKey() !== owner) throw new Error('账号已切换，请重新操作');
      if (!result || result.ok !== true || !Array.isArray(result.todos) || ['added', 'duplicate'].indexOf(result.status) < 0) throw new Error(result && result.error || '待办保存失败');
      state.todos = result.todos;
      renderTodos(); renderDashboardTodos(); updateTodoBadge();
      if (state.panel === 'dashboard') renderTodayBoard();
      return result;
    }).finally(function () { revisionTodoPending.delete(token); });
    revisionTodoPending.set(token, pending);
    return pending;
  };

  function openRevisionTodo(id) {
    var todo = (state.todos || []).find(function (item) { return String(item.id) === String(id); });
    var source = todo && todo.source;
    if (!source || source.type !== 'submission-revision') return;
    var paper = projectPaperTargets().find(function (entry) { return entry.id === source.paperKey; });
    if (!paper) { toast('原论文已删除或尚未加载，待办内容仍然保留'); return; }
    var round = (paper.item.submissionRevisionRounds || []).find(function (entry) { return entry.id === source.roundId; });
    var item = round && (round.items || []).find(function (entry) { return entry.id === source.itemId; });
    if (!item) toast('原返修意见已删除，已为你打开对应论文');
    afterCurrentEditorSaved(state.panel, function () {
      openPipelinePaper('revision', paper.id, item ? { roundId: source.roundId, itemId: source.itemId } : null);
    });
  }
  // ===== 操作：日志 =====
  function addJournal() {
    var input = $('#journalInput');
    var typeSelect = $('#journalType');
    var content = input.value.trim();
    if (!content) return;
    var type = typeSelect ? typeSelect.value : '日常';
    api('/api/journal', { method: 'POST', body: JSON.stringify({ content: content, type: type }) })
      .then(function (res) {
        if (res.ok) {
          state.journal = res.journal;
          input.value = '';
          renderJournal();
          renderDashboardJournal();
          toast('已记录');
        }
      });
  }

  function deleteJournal(id) {
    if (!confirm('确定删除这条日志？')) return;
    api('/api/journal', { method: 'POST', body: JSON.stringify({ action: 'delete', id: id }) })
      .then(function (res) {
        if (res.ok) {
          state.journal = res.journal;
          renderJournal();
          renderDashboardJournal();
          toast('已删除');
        }
      });
  }

  // ===== 毕业条件 & 论文 =====
  function renderGraduation() {
    var grad = (state.overview && state.overview.graduation) || { c_journal: { required: 2, achieved: 0, items: [] } };
    var cj = grad.c_journal;
    $('#gradCJrnlAchieved').value = cj.achieved;
    $('#gradCJrnlRequired').value = cj.required;
    $('#gradCJrnlName').textContent = cj.label || 'C刊/SCI论文';
    $('#gradCJrnlHint').textContent = '需发表 ' + cj.required + ' 篇 ' + (cj.label || 'C刊/SCI论文');
    var pct = cj.required > 0 ? Math.min(100, cj.achieved / cj.required * 100) : 0;
    $('#gradCJrnlBar').style.width = pct + '%';
    // 论文列表
    var pubList = $('#pubList');
    if (cj.items && cj.items.length > 0) {
      pubList.innerHTML = cj.items.map(function (p) {
        return '<div class="pub-item">' +
          '<div class="pub-info">' +
          '<span class="pub-title">' + escapeHtml(p.title || '') + '</span>' +
          (p.journal ? '<span class="pub-journal">' + escapeHtml(p.journal) + '</span>' : '') +
          (p.date ? '<span class="pub-date">' + escapeHtml(p.date) + '</span>' : '') +
          '</div>' +
          '<button class="pub-delete" data-action="delete-pub" data-id="' + p.id + '" aria-label="删除">×</button>' +
          '</div>';
      }).join('');
    } else {
      pubList.innerHTML = '<div class="pub-empty">暂无论文记录，发表后点击上方按钮登记</div>';
    }
  }

  function addPublication() {
    var title = prompt('论文标题：');
    if (!title || !title.trim()) return;
    var journal = prompt('发表期刊（可选）：') || '';
    var date = prompt('发表时间（可选，如 2026-09）：') || '';
    api('/api/publications', { method: 'POST', body: JSON.stringify({ action: 'add', title: title.trim(), type: 'c_journal', journal: journal.trim(), date: date.trim() }) })
      .then(function (res) {
        if (res.ok) {
          state.overview.graduation = res.graduation;
          renderGraduation();
          toast('已登记论文');
        }
      });
  }

  function deletePublication(id) {
    if (!confirm('确定删除这条论文记录？')) return;
    api('/api/publications', { method: 'POST', body: JSON.stringify({ action: 'delete', id: id }) })
      .then(function (res) {
        if (res.ok) {
          state.overview.graduation = res.graduation;
          renderGraduation();
          toast('已删除');
        }
      });
  }

  function configureStudyProgress() {
    var current = (state.overview && state.overview.phd) || {};
    $('#progressStart').value = current.start || '';
    $('#progressEnd').value = current.end || '';
    $('#progressError').hidden = true;
    $('#progressModal').hidden = false;
  }

  function closeProgressModal(alreadySaved) {
    if (!alreadySaved) { queueStudyProgressAutoSave(); flushAllAutoSaves(); }
    $('#progressModal').hidden = true;
    $('#progressError').hidden = true;
  }

  function readStudyProgressPayload() {
    var start = $('#progressStart').value;
    var end = $('#progressEnd').value;
    if (!window.__academicCalculateStudyProgress({ start: start, end: end }).configured) return null;
    return { label: '学业进度', stage: '', start: start, end: end };
  }

  function persistStudyProgress(body, automatic) {
    return api('/api/study-progress', { method: 'POST', body: JSON.stringify(body) }).then(function (res) {
      if (!res.ok) throw new Error(res.error || '学习时间保存失败');
      state.overview.phd = res.phd;
      renderOverview();
      if (!automatic) { closeProgressModal(true); toast('学习时间已保存'); }
    });
  }

  function queueStudyProgressAutoSave() {
    var body = readStudyProgressPayload();
    if (body) queueAutoSave('study-progress', body, persistStudyProgress);
  }

  function saveStudyDates(event) {
    event.preventDefault();
    var body = readStudyProgressPayload();
    var error = $('#progressError');
    if (!body) { error.textContent = '预计毕业日期必须晚于入学日期'; error.hidden = false; return; }
    error.hidden = true;
    saveImmediately('study-progress', body, persistStudyProgress).then(function () {
      var slot = autoSaveSlots['study-progress'];
      if (slot && slot.dirty) { error.textContent = '保存失败，日期仍待同步；请检查网络后重试。'; error.hidden = false; }
    });
  }

  function saveGraduationCounts() {
    var achieved = Number($('#gradCJrnlAchieved').value);
    var required = Number($('#gradCJrnlRequired').value);
    if (!Number.isInteger(achieved) || !Number.isInteger(required) || achieved < 0 || required < 0) { toast('请输入非负整数'); renderGraduation(); return; }
    api('/api/graduation-settings', { method: 'POST', body: JSON.stringify({ label: 'C刊/SCI论文', achieved: achieved, required: required }) }).then(function (res) {
      if (!res.ok) { toast(res.error || '请先登录后保存'); return; }
      state.overview.graduation = res.graduation; renderGraduation(); toast('毕业条件已保存');
    });
  }

  // ===== 学术履历：基金 / 获奖 / 会议 =====
  function renderAcademicRecords() {
    var roots = $$('.academic-record-grid');
    if (!roots.length) return;
    var records = (state.overview && state.overview.academic_records) || {};
    var groups = [
      { key: 'funding', title: '基金项目', hint: '主持或参与的课题', add: '+ 登记基金' },
      { key: 'awards', title: '学术获奖', hint: '竞赛、荣誉与表彰', add: '+ 登记获奖' },
      { key: 'conferences', title: '学术会议', hint: '参会、报告与海报', add: '+ 登记会议' }
    ];
    var markup = groups.map(function (group) {
      var items = Array.isArray(records[group.key]) ? records[group.key] : [];
      var latest = items.slice(0, 2).map(function (item) {
        var details = item.details || {};
        if (group.key === 'conferences') {
          var fields = [
            details.location ? '<span><b>地点</b>' + escapeHtml(details.location) + '</span>' : '',
            details.time ? '<span><b>时间</b>' + escapeHtml(details.time) + '</span>' : '',
            details.paper ? '<span><b>报告论文</b>' + escapeHtml(details.paper) + '</span>' : ''
          ].filter(Boolean).join('');
          if (!fields && item.meta) fields = '<span><b>备注</b>' + escapeHtml(item.meta) + '</span>';
          if (!fields) fields = '<span class="academic-conference-empty">尚未补充会议详情</span>';
          return '<li class="academic-conference-entry"><div class="academic-conference-main"><span class="academic-record-title">' + escapeHtml(item.title || '') + '</span><div class="academic-conference-fields">' + fields + '</div></div><button class="academic-record-delete" data-academic-delete="' + item.id + '" aria-label="删除">×</button></li>';
        }
        var displayMeta = item.meta || [details.location, details.time, details.paper].filter(Boolean).join(' · ') || item.date || '';
        return '<li><span class="academic-record-title">' + escapeHtml(item.title || '') + '</span><span class="academic-record-meta" title="' + escapeHtml(displayMeta) + '">' + escapeHtml(displayMeta) + '</span><button class="academic-record-delete" data-academic-delete="' + item.id + '" aria-label="删除">×</button></li>';
      }).join('');
      var editor = '';
      if (academicEditorKind === group.key) {
        var savedDraft = ((state.overview || {}).academic_record_drafts || {})[group.key] || {};
        var savedDetails = savedDraft.details || {};
        var fields = '<label>名称<input name="title" required maxlength="160" placeholder="填写' + group.title + '名称" value="' + escapeHtml(savedDraft.title || '') + '"></label>';
        if (group.key === 'conferences') fields += '<label>会议地点<input name="location" maxlength="160" placeholder="如：北京" value="' + escapeHtml(savedDetails.location || '') + '"></label><label>会议时间<input name="time" maxlength="80" placeholder="如：2026-09-19" value="' + escapeHtml(savedDetails.time || '') + '"></label><label>报告论文/题目<input name="paper" maxlength="240" placeholder="填写报告论文或题目" value="' + escapeHtml(savedDetails.paper || '') + '"></label>';
        else fields += '<label>年份<input name="year" type="number" min="1900" max="2100" placeholder="可选" value="' + escapeHtml(savedDetails.year || '') + '"></label><label>补充说明<input name="meta" maxlength="240" placeholder="可填写单位、等级、项目编号或角色" value="' + escapeHtml(savedDraft.meta || '') + '"></label>';
        editor = '<form class="academic-record-editor" data-academic-form data-academic-kind="' + group.key + '"><div class="academic-editor-fields">' + fields + '</div><small class="academic-record-autosave">填写内容会自动保存为草稿，提交后登记。</small><div class="academic-editor-actions"><button type="submit">保存</button><button type="button" data-academic-cancel>取消</button></div></form>';
      }
      return '<article class="academic-record-card academic-' + group.key + '" data-academic-kind="' + group.key + '"><div class="academic-record-top"><div><div class="academic-record-kicker">' + group.title + '</div><div class="academic-record-count">' + items.length + '</div></div><span class="academic-record-hint">' + group.hint + '</span></div>' + (editor || (latest ? '<ul class="academic-record-list">' + latest + '</ul>' : '<div class="academic-record-empty">尚未登记</div>')) + (editor ? '' : '<button class="academic-record-add" type="button" data-academic-add="' + group.key + '">' + group.add + '</button>') + '</article>';
    }).join('');
    roots.forEach(function (root) { root.innerHTML = markup; });
  }

  function readAcademicRecordDraft(form) {
    var kind = form.dataset.academicKind;
    var title = (form.elements.title.value || '').trim();
    var details = kind === 'conferences' ? {
      location: (form.elements.location.value || '').trim(),
      time: (form.elements.time.value || '').trim(),
      paper: (form.elements.paper.value || '').trim()
    } : { year: form.elements.year ? (form.elements.year.value || '').trim() : '' };
    var meta = kind === 'conferences' ? [details.location, details.time, details.paper].filter(Boolean).join(' · ') : (form.elements.meta.value || '').trim();
    return { kind: kind, title: title, meta: meta, details: details };
  }

  function persistAcademicRecord(body, automatic) {
    return api('/api/academic-records', { method: 'POST', body: JSON.stringify(body) }).then(function (res) {
      if (!res.ok) throw new Error(res.error || '学术履历保存失败');
      state.overview.academic_records = res.records;
      state.overview.academic_record_drafts = res.drafts || {};
      if (body.action === 'add') {
        academicEditorKind = '';
        renderAcademicRecords();
        if (!automatic) toast(body.kind === 'conferences' ? '已登记学术会议' : '已登记学术履历');
      }
    });
  }

  function queueAcademicRecordAutoSave(form) {
    if (!form) return;
    var draft = readAcademicRecordDraft(form);
    var hasContent = Boolean(draft.title || draft.meta || draft.details.year || draft.details.location || draft.details.time || draft.details.paper);
    var body = { action: hasContent ? 'save-draft' : 'clear-draft', kind: draft.kind, draft: draft };
    if (hasContent) state.overview.academic_record_drafts[draft.kind] = draft;
    else delete state.overview.academic_record_drafts[draft.kind];
    queueAutoSave('academic-record-draft:' + draft.kind, body, persistAcademicRecord);
  }

  function saveAcademicRecord(form) {
    var draft = readAcademicRecordDraft(form);
    if (!draft.title) { form.elements.title.focus(); return; }
    var body = Object.assign({ action: 'add' }, draft);
    saveImmediately('academic-record-draft:' + draft.kind, body, persistAcademicRecord).then(function () {
      var slot = autoSaveSlots['academic-record-draft:' + draft.kind];
      if (slot && slot.dirty) toast('保存失败，草稿仍待同步；请检查网络后重试');
    });
  }

  function deleteAcademicRecord(id) {
    if (!confirm('确定删除这条学术履历？')) return;
    api('/api/academic-records', { method: 'POST', body: JSON.stringify({ action: 'delete', id: id }) }).then(function (res) {
      if (!res.ok) return;
      state.overview.academic_records = res.records; renderAcademicRecords();
    });
  }

  // ===== 论文复现 =====
  var replicationFields = { title: 'replicationTitle', authors: 'replicationAuthors', doi: 'replicationDoi', citation: 'replicationCitation', status: 'replicationStatus', environment: 'replicationEnvironment', runOrder: 'replicationRunOrder', results: 'replicationResults', notes: 'replicationNotes', folderId: 'replicationFolder' };
  var replicationFileTypes = { paper: '论文 PDF', supplement: '附件', data: '数据', code: '代码', result: '复现结果文档' };
  var replicationFileCache = {};
  var replicationFileOwner = '';
  var replicationUploads = {};
  var replicationUploadJob = null;
  var replicationLoadRequest = 0;
  var replicationFolderEditingId = '';
  var replicationGitHubViews = {};
  function activeReplication() {
    return state.replications.items.find(function (item) { return String(item.id) === String(state.replicationId); });
  }
  function applyReplications(library) {
    state.replications = Object.assign({ items: [], trash: [], folders: [] }, library || {});
    if (!(state.replications.folders || []).some(function (folder) { return folder.id === state.replicationFolderId; })) state.replicationFolderId = '';
    state.replications.items.forEach(function (item) {
      var slot = autoSaveSlots['replication:' + item.id];
      if (slot && slot.dirty) Object.keys(replicationFields).forEach(function (field) { if (slot.payload[field] !== undefined) item[field] = slot.payload[field]; });
      if (slot && slot.dirty && slot.payload.checks) item.checks = slot.payload.checks;
      if (slot && slot.dirty && slot.payload.localFiles) item.localFiles = slot.payload.localFiles;
      if (slot && slot.dirty && slot.payload.authorList) item.authorList = slot.payload.authorList.slice();
      if (slot && slot.dirty && slot.payload.githubFiles) item.githubFiles = JSON.parse(JSON.stringify(slot.payload.githubFiles));
    });
  }
  function renderReplicationList() {
    var query = (state.replicationQuery || '').toLowerCase();
    var entries = state.replicationTrashOpen ? state.replications.trash : state.replications.items;
    var filtered = entries.filter(function (entry) {
      var item = entry.item || entry;
      return (Object.keys(replicationFields).map(function (field) { return item[field] || ''; }).join(' ') + ' ' + JSON.stringify(item.checks || []) + ' ' + (item.localFiles || []).map(function (file) { return [file.name, file.path, file.notes].join(' '); }).join(' ') + ' ' + (item.githubFiles || []).map(function (file) { return [file.name, file.repo, file.tag].join(' '); }).join(' ')).toLowerCase().indexOf(query) >= 0;
    });
    function taskHtml(entry) {
      var item = entry.item || entry;
      if (state.replicationTrashOpen) return '<div class="peer-review-task"><strong>' + escapeHtml(item.title) + '</strong><button type="button" data-replication-restore="' + escapeAttribute(entry.id) + '">恢复</button></div>';
      return '<button type="button" class="peer-review-task' + (String(item.id) === String(state.replicationId) ? ' is-active' : '') + '" data-replication-open="' + escapeAttribute(item.id) + '"><strong>' + escapeHtml(item.title) + '</strong><small>' + escapeHtml(item.status || '未开始') + ' · ' + escapeHtml(item.authors || '未填写作者') + '</small></button>';
    }
    if (state.replicationTrashOpen) { $('#replicationList').innerHTML = filtered.map(taskHtml).join('') || '<p class="replication-help">回收站暂无匹配记录</p>'; return; }
    var folders = (state.replications.folders || []).concat([{ id: '', name: '未分类' }]);
    var folderIds = new Set(folders.map(function (folder) { return folder.id; }));
    state.replicationFolderCollapsed = state.replicationFolderCollapsed || {};
    $('#replicationList').innerHTML = folders.map(function (folder) {
      var grouped = filtered.filter(function (item) {
        var folderId = folderIds.has(item.folderId) ? item.folderId : '';
        return folderId === folder.id;
      });
      if (query && !grouped.length) return '';
      var expanded = query || (state.replicationFolderCollapsed[folder.id] === undefined ? grouped.some(function (item) { return String(item.id) === String(state.replicationId); }) : !state.replicationFolderCollapsed[folder.id]);
      return '<details class="peer-review-folder" data-replication-folder="' + escapeAttribute(folder.id) + '"' + (expanded ? ' open' : '') + '><summary><span title="' + escapeAttribute(folder.name) + '">' + escapeHtml(folder.name) + ' (' + grouped.length + ')</span>' + (folder.id ? '<button type="button" data-replication-folder-rename="' + escapeAttribute(folder.id) + '">重命名</button><button type="button" data-replication-folder-delete="' + escapeAttribute(folder.id) + '">删除</button>' : '') + '</summary><div>' + (grouped.map(taskHtml).join('') || '<p class="replication-help">此文件夹暂无复现任务</p>') + '</div></details>';
    }).join('') || '<p class="replication-help">暂无匹配记录</p>';
  }
  function resizeReplicationCitation() {
    var input = $('#replicationCitation');
    if (!input || !input.isConnected || (window.CSS && window.CSS.supports('field-sizing', 'content'))) return;
    input.style.height = 'auto';
    input.style.height = Math.max(40, input.scrollHeight + 2) + 'px';
  }
  function replicationAuthorNames(item) {
    if (!item) return [];
    if (!Array.isArray(item.authorList)) item.authorList = item.authors ? String(item.authors).split(/[;；、，\r\n]+/).map(function (name) { return name.trim(); }).filter(Boolean) : [''];
    if (!item.authorList.length) item.authorList = [''];
    return item.authorList;
  }
  function renderReplicationAuthors(item, locked) {
    var names = replicationAuthorNames(item), root = $('#replicationAuthorList');
    root.innerHTML = names.map(function (name, index) {
      return '<div class="replication-author-row"><label>作者' + (index + 1) + '<input type="text" data-replication-author-index="' + index + '" data-replication-author-task="' + escapeAttribute(item.id) + '" aria-label="作者' + (index + 1) + '" maxlength="1000" value="' + escapeAttribute(name) + '"' + (locked ? ' disabled' : '') + '></label><button type="button" data-replication-author-remove="' + index + '" data-replication-author-task="' + escapeAttribute(item.id) + '" aria-label="删除作者' + (index + 1) + '"' + (locked ? ' disabled' : '') + '>×</button></div>';
    }).join('');
    $('#replicationAuthorAdd').disabled = locked || !item || names.length >= 100;
    $('#replicationAuthors').value = names.filter(function (name) { return name.trim(); }).join('；');
  }
  function replicationAuthorInput(event) {
    var input = event.target.closest('[data-replication-author-index]'), item = activeReplication();
    if (!input || !item || !account || state.replicationBusy || state.replicationLoading || state.replicationTrashOpen || input.dataset.replicationAuthorTask !== String(item.id)) return;
    var index = Number(input.dataset.replicationAuthorIndex), names = replicationAuthorNames(item);
    if (!Number.isInteger(index) || index < 0 || index >= names.length) return;
    names[index] = input.value;
    queueReplicationAutoSave();
  }
  function changeReplicationAuthor(index, taskId) {
    var item = activeReplication();
    if (!item || !account || state.replicationBusy || state.replicationLoading || state.replicationTrashOpen || taskId && taskId !== String(item.id)) return;
    var names = replicationAuthorNames(item);
    if (index === undefined) { if (names.length >= 100) { toast('每篇最多添加100位作者'); return; } names.push(''); }
    else { index = Number(index); if (!Number.isInteger(index) || index < 0 || index >= names.length) return; names.splice(index, 1); if (!names.length) names.push(''); }
    queueReplicationAutoSave(); renderReplicationAuthors(item, false);
    if (index === undefined) { var inputs = $$('[data-replication-author-index]', $('#replicationAuthorList')); if (inputs.length) inputs[inputs.length - 1].focus(); }
  }
  function renderReplications() {
    var item = state.replicationTrashOpen ? null : activeReplication();
    var locked = state.replicationBusy || state.replicationLoading || !account;
    $('#replicationSearch').value = state.replicationQuery || '';
    renderReplicationList();
    $('#replicationFolder').innerHTML = '<option value="">未分类</option>' + (state.replications.folders || []).map(function (folder) { return '<option value="' + escapeAttribute(folder.id) + '">' + escapeHtml(folder.name) + '</option>'; }).join('');
    $('#replicationEditor').hidden = !item;
    $('#replicationEmpty').hidden = Boolean(item);
    $('#replicationEmpty').textContent = !account ? '登录后新建论文复现任务并使用云端附件。' : state.replicationTrashOpen ? '选择左侧记录恢复任务及其材料入口。' : '新建或选择一篇论文，上传材料并记录复现过程。';
    Object.keys(replicationFields).forEach(function (field) {
      var input = $('#' + replicationFields[field]);
      input.value = item ? item[field] || '' : '';
      input.disabled = locked || !item;
    });
    renderReplicationAuthors(item, locked || !item);
    resizeReplicationCitation();
    ['replicationNew', 'replicationTrash', 'replicationSearch'].forEach(function (id) { $('#' + id).disabled = locked; });
    ['replicationFolderNew', 'replicationFolderName', 'replicationFolderSubmit'].forEach(function (id) { $('#' + id).disabled = locked || state.replicationTrashOpen; });
    if (state.replicationTrashOpen) $('#replicationFolderForm').hidden = true;
    ['replicationSave', 'replicationDelete', 'replicationExport', 'replicationCheckAdd'].forEach(function (id) { $('#' + id).disabled = locked || !item; });
    renderReplicationChecks(item, locked || !item);
    $$('#replicationFiles button, #replicationResultFiles button').forEach(function (button) { button.disabled = locked || !item; });
    $('#replicationTrash').textContent = state.replicationTrashOpen ? '返回复现列表' : '回收站';
    var slot = item && autoSaveSlots['replication:' + item.id];
    $('#replicationSaveStatus').textContent = slot && slot.dirty ? '修改待保存 · 每 3 分钟及切换任务、模块时自动保存' : item ? '修改会自动保存' + (item.updated ? ' · 最近保存 ' + item.updated : '') : '';
    Object.keys(replicationFileTypes).forEach(function (kind) { renderReplicationFileList(kind); renderReplicationUploadStatus(kind); renderReplicationLocalFiles(kind); renderReplicationGitHubFiles(kind); });
    if (item && account && !state.replicationLoading) Object.keys(replicationFileTypes).forEach(function (kind) { loadReplicationFileList(kind); });
  }
  function loadReplications() {
    var request = ++replicationLoadRequest, owner = account && account.id;
    if (!owner) { renderReplications(); return Promise.resolve(); }
    state.replicationLoading = true; renderReplications();
    return api('/api/replications').then(function (result) {
      if (!account || account.id !== owner || request !== replicationLoadRequest) return;
      if (!result.ok) throw new Error(result.error || '复现任务载入失败');
      applyReplications(result.replications);
      if (!activeReplication()) state.replicationId = (state.replications.items[0] || {}).id || null;
    }).catch(function (error) { if (account && account.id === owner && request === replicationLoadRequest) toast(error.message); }).then(function () {
      if (account && account.id === owner && request === replicationLoadRequest) { state.replicationLoading = false; renderReplications(); }
    });
  }
  function persistReplication(payload) {
    var owner = account && account.id;
    return api('/api/replications', { method: 'POST', body: JSON.stringify(payload) }).then(function (result) {
      if (!account || account.id !== owner) throw new Error('账号已变化，保存响应已忽略');
      if (!result.ok) throw new Error(result.error || '复现任务保存失败');
      applyReplications(result.replications);
      replicationLoadRequest++;
      if (state.replicationLoading) { state.replicationLoading = false; renderReplications(); }
      renderReplicationList();
      var slot = autoSaveSlots['replication:' + payload.id];
      if (String(state.replicationId) === String(payload.id)) $('#replicationSaveStatus').textContent = slot && slot.dirty && JSON.stringify(slot.payload) !== JSON.stringify(payload) ? '最新修改待保存' : '已同步保存';
    });
  }
  function queueReplicationAutoSave() {
    var item = activeReplication();
    if (!item || state.replicationBusy || state.replicationLoading || state.replicationTrashOpen || !account) return;
    var payload = { action: 'save', id: item.id };
    var previousFolderId = item.folderId || '';
    payload.authorList = replicationAuthorNames(item).slice();
    $('#replicationAuthors').value = payload.authorList.filter(function (name) { return name.trim(); }).join('；');
    Object.keys(replicationFields).forEach(function (field) { payload[field] = $('#' + replicationFields[field]).value; item[field] = payload[field]; });
    payload.checks = readReplicationChecks(); item.checks = payload.checks;
    payload.localFiles = JSON.parse(JSON.stringify(item.localFiles || []));
    payload.githubFiles = JSON.parse(JSON.stringify(item.githubFiles || []));
    renderReplicationCheckProgress();
    if (previousFolderId !== item.folderId) {
      state.replicationFolderCollapsed = state.replicationFolderCollapsed || {};
      state.replicationFolderCollapsed[item.folderId] = false; state.replicationFolderId = item.folderId;
    }
    queueAutoSave('replication:' + item.id, payload, persistReplication);
    renderReplicationList();
    $('#replicationSaveStatus').textContent = '修改待保存 · 每 3 分钟及切换任务、模块时自动保存';
  }
  function saveReplication() {
    if (!activeReplication() || state.replicationBusy || state.replicationLoading || state.replicationTrashOpen || !account) return Promise.resolve(false);
    queueReplicationAutoSave();
    var owner = account.id, saved = false;
    state.replicationBusy = true; renderReplications();
    return afterCurrentEditorSaved('replications', function () {
      if (!account || account.id !== owner) return;
      saved = true; toast('复现任务已保存');
    }).then(function () {
      if (account && account.id === owner) { state.replicationBusy = false; renderReplications(); }
      return saved;
    });
  }
  function mutateReplication(action, id) {
    if (state.replicationBusy || state.replicationLoading || !account) return Promise.resolve(false);
    if (action === 'trash' && !confirm('将此复现任务移入回收站？')) return Promise.resolve(false);
    queueReplicationAutoSave();
    var owner = account.id, changed = false;
    state.replicationBusy = true; renderReplications();
    return afterCurrentEditorSaved('replications', function () {
      if (!account || account.id !== owner) return;
      return api('/api/replications', { method: 'POST', body: JSON.stringify({ action: action, id: id, folderId: action === 'create' ? state.replicationFolderId || '' : undefined }) }).then(function (result) {
        if (!account || account.id !== owner) return;
        if (!result.ok) throw new Error(result.error || '复现操作失败');
        applyReplications(result.replications);
        if (action === 'create') {
          state.replicationTrashOpen = false; state.replicationQuery = ''; $('#replicationSearch').value = ''; state.replicationId = result.createdId;
          state.replicationFolderCollapsed = state.replicationFolderCollapsed || {}; state.replicationFolderCollapsed[state.replicationFolderId || ''] = false;
        }
        if (action === 'trash') state.replicationId = (state.replications.items[0] || {}).id || null;
        changed = true;
      });
    }).then(function () {
      if (account && account.id === owner) { state.replicationBusy = false; renderReplications(); }
      return changed;
    });
  }
  function replicationFileContext(id, kind) {
    if (!Object.prototype.hasOwnProperty.call(replicationFileTypes, kind) || !/^[A-Za-z0-9_-]{1,80}$/.test(String(id || ''))) throw new Error('复现材料分类或任务编号无效');
    return 'replication_' + id + '_' + kind;
  }
  function replicationAttachmentCache() {
    var owner = account && account.id || '';
    if (replicationFileOwner !== owner) { replicationFileCache = {}; replicationUploads = {}; replicationGitHubViews = {}; replicationFileOwner = owner; }
    return replicationFileCache;
  }
  function renderReplicationFileList(kind) {
    var node = $('#replicationFileList_' + kind), item = activeReplication(), cache = replicationAttachmentCache();
    if (!node) return;
    if (!item || !account || state.replicationTrashOpen) { node.innerHTML = ''; return; }
    var entry = cache[replicationFileContext(item.id, kind)];
    if (!entry || entry.loading) { node.innerHTML = '<p class="replication-help">正在读取文件…</p>'; return; }
    if (entry.error) { node.innerHTML = (entry.bulkStatus ? '<p class="replication-file-error">' + escapeHtml(entry.bulkStatus) + '</p>' : '') + '<p class="replication-file-error">文件读取失败，请点击刷新重试。</p>'; return; }
    var contextId = replicationFileContext(item.id, kind), selected = new Set(entry.selected || []);
    entry.selected = entry.files.filter(function (file) { return selected.has(String(file.id)); }).map(function (file) { return String(file.id); });
    var locked = entry.busy || state.replicationBusy || state.replicationLoading || (window.__academicAttachmentBulk && window.__academicAttachmentBulk.busy(account.id, 'paper', contextId));
    var selectingLocked = locked || Boolean(entry.review);
    node.innerHTML = entry.files.length ? '<div class="attachment-bulk-toolbar"><label><input type="checkbox" data-replication-file-all="' + kind + '"' + (entry.selected.length === entry.files.length ? ' checked' : '') + (selectingLocked ? ' disabled' : '') + '>全选当前列表</label><span>已选 ' + entry.selected.length + ' / ' + entry.files.length + '</span><button type="button" data-replication-bulk="review" data-replication-file-kind="' + kind + '"' + (!entry.selected.length || selectingLocked ? ' disabled' : '') + '>删除所选</button></div>' : '';
    if (entry.review) node.innerHTML += '<section class="attachment-bulk-review" aria-label="确认批量删除"><p>将永久删除以下 ' + entry.review.files.length + ' 个' + escapeHtml(replicationFileTypes[kind]) + '文件，此操作无法恢复。</p><ul>' + entry.review.files.map(function (file) { return '<li>' + escapeHtml(file.file_name) + '</li>'; }).join('') + '</ul><div><button type="button" data-replication-bulk="confirm" data-replication-file-kind="' + kind + '" data-replication-bulk-token="' + escapeAttribute(entry.review.token) + '">确认删除 ' + entry.review.files.length + ' 个文件</button><button type="button" data-replication-bulk="cancel" data-replication-file-kind="' + kind + '">取消</button></div></section>';
    if (entry.bulkStatus) node.innerHTML += '<p role="status" aria-live="polite" class="' + (entry.bulkError ? 'replication-file-error' : 'replication-help') + '">' + escapeHtml(entry.bulkStatus) + '</p>';
    node.innerHTML += entry.files.map(function (file) {
      var date = new Date(file.created_at), dateText = Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('zh-CN');
      return '<div class="replication-file-row"><input type="checkbox" data-replication-file-select="' + escapeAttribute(file.id) + '" data-replication-file-kind="' + kind + '" aria-label="选择文件：' + escapeAttribute(file.file_name) + '"' + (selected.has(String(file.id)) ? ' checked' : '') + (selectingLocked ? ' disabled' : '') + '><div class="replication-file-detail"><strong title="' + escapeAttribute(file.file_name) + '">' + escapeHtml(file.file_name) + '</strong><small>' + escapeHtml(formatBytes(file.file_size || 0)) + (dateText ? ' · ' + escapeHtml(dateText) : '') + '</small></div><div class="replication-file-actions"><button type="button" data-replication-file-action="download" data-replication-file-kind="' + kind + '" data-replication-file-id="' + escapeAttribute(file.id) + '"' + (locked ? ' disabled' : '') + '>下载</button><button type="button" data-replication-file-action="remove" data-replication-file-kind="' + kind + '" data-replication-file-id="' + escapeAttribute(file.id) + '"' + (locked || entry.review ? ' disabled' : '') + '>删除</button></div></div>';
    }).join('') || '<p class="replication-help">暂无文件</p>';
    if (entry.busy) node.innerHTML += '<p class="replication-help">正在处理文件…</p>';
    var all = $('[data-replication-file-all="' + kind + '"]', node); if (all) all.indeterminate = entry.selected.length > 0 && entry.selected.length < entry.files.length;
  }
  function selectReplicationFiles(kind, id, checked, all) {
    var item = activeReplication(), owner = account && account.id;
    if (!item || !owner || state.replicationTrashOpen || state.replicationBusy || state.replicationLoading) return;
    var contextId = replicationFileContext(item.id, kind), entry = replicationAttachmentCache()[contextId];
    if (!entry || entry.loading || entry.error || entry.busy || entry.review || (window.__academicAttachmentBulk && window.__academicAttachmentBulk.busy(owner, 'paper', contextId))) return;
    var selected = new Set(entry.selected || []);
    entry.files.forEach(function (file) { var fileId = String(file.id); if (all || fileId === String(id)) { if (checked) selected.add(fileId); else selected.delete(fileId); } });
    entry.selected = Array.from(selected); renderReplicationFileList(kind);
  }
  async function replicationFileBulkAction(kind, action, token) {
    var item = activeReplication(), owner = account && account.id;
    if (!item || !owner || state.replicationTrashOpen || state.replicationBusy || state.replicationLoading || !Object.prototype.hasOwnProperty.call(replicationFileTypes, kind)) return false;
    var contextId = replicationFileContext(item.id, kind), entry = replicationAttachmentCache()[contextId], bulk = window.__academicAttachmentBulk;
    if (!entry || entry.loading || entry.error || entry.busy || (bulk && bulk.busy(owner, 'paper', contextId))) return false;
    if (action === 'cancel') { entry.review = null; renderReplicationFileList(kind); return true; }
    if (action === 'review') {
      var selected = new Set(entry.selected || []), files = entry.files.filter(function (file) { return selected.has(String(file.id)); }).map(function (file) { return { id: String(file.id), file_name: file.file_name }; });
      if (!files.length) return false;
      entry.review = { token: Date.now() + '-' + Math.random().toString(36).slice(2), files: files, owner: owner, contextId: contextId }; renderReplicationFileList(kind); return true;
    }
    var review = entry.review;
    if (action !== 'confirm' || !review || review.token !== token || review.owner !== owner || review.contextId !== contextId) return false;
    if (!bulk) { toast('批量文件组件尚未就绪，请刷新页面'); return false; }
    entry.review = null; entry.busy = true; entry.bulkError = false; entry.bulkStatus = '正在准备删除…'; renderReplicationFileList(kind);
    try {
      var result = await bulk.remove({ owner: owner, kind: 'paper', contextId: contextId, files: review.files, progress: function (progress) {
        entry.bulkStatus = '正在删除 ' + progress.index + '/' + progress.total + ' · ' + progress.name;
        if (account && account.id === owner && activeReplication() && replicationFileContext(state.replicationId, kind) === contextId) renderReplicationFileList(kind);
      } });
      entry.files = entry.files.filter(function (file) { return !result.removed.includes(String(file.id)); }); entry.selected = result.remaining;
      entry.bulkStatus = bulk.summary(result); entry.bulkError = result.failed.length > 0 || result.stopped;
      return !result.remaining.length;
    } catch (error) { entry.bulkStatus = error.message || '批量删除失败'; entry.bulkError = true; return false; }
    finally {
      if (account && account.id === owner && window.dispatchEvent && typeof CustomEvent !== 'undefined') window.dispatchEvent(new CustomEvent('academic-attachments-changed', { detail: { kind: 'paper', contextId: contextId } }));
      entry.busy = false;
      if (account && account.id === owner && replicationAttachmentCache()[contextId] === entry && activeReplication() && replicationFileContext(state.replicationId, kind) === contextId) await loadReplicationFileList(kind, true);
    }
  }
  function loadReplicationFileList(kind, force) {
    var item = activeReplication(), owner = account && account.id;
    if (!item || !owner || state.replicationTrashOpen || state.panel !== 'replications') return Promise.resolve();
    var contextId = replicationFileContext(item.id, kind), taskId = String(item.id), cache = replicationAttachmentCache(), entry = cache[contextId];
    if (entry && (entry.busy || !force && (entry.loading || Date.now() - entry.checkedAt < 60000))) return entry.promise || Promise.resolve();
    entry = { loading: true, files: [], selected: entry && entry.selected || [], bulkStatus: entry && entry.bulkStatus || '', bulkError: entry && entry.bulkError }; cache[contextId] = entry;
    renderReplicationFileList(kind);
    entry.promise = Promise.resolve().then(function () {
      if (!account || account.id !== owner || replicationAttachmentCache()[contextId] !== entry) return;
      if (!window.__academicAttachments) throw new Error('附件组件尚未就绪');
      return window.__academicAttachments.list('paper', contextId);
    }).then(function (files) {
      if (!Array.isArray(files)) throw new Error('未能确认文件列表');
      entry.files = files;
    }).catch(function (error) { entry.error = error.message || '读取文件失败'; }).then(function () {
      entry.loading = false; entry.checkedAt = Date.now();
      if (account && account.id === owner && String(state.replicationId) === taskId && state.panel === 'replications' && replicationAttachmentCache()[contextId] === entry) renderReplicationFileList(kind);
    });
    return entry.promise;
  }
  async function replicationFileAction(kind, fileId, action) {
    var item = activeReplication(), owner = account && account.id;
    if (!item || !owner || state.replicationTrashOpen || ['download', 'remove'].indexOf(action) < 0) return false;
    var contextId = replicationFileContext(item.id, kind), entry = replicationAttachmentCache()[contextId];
    var file = entry && entry.files.find(function (row) { return String(row.id) === String(fileId); });
    if (!file || entry.busy || (window.__academicAttachmentBulk && window.__academicAttachmentBulk.busy(owner, 'paper', contextId))) return false;
    if (action === 'remove' && !confirm('永久删除文件“' + file.file_name + '”？')) return false;
    entry.busy = true; renderReplicationFileList(kind);
    try {
      if (action === 'remove') await window.__academicAttachments.remove(file.id, { owner: owner, kind: 'paper', contextId: contextId });
      else {
        var result = await window.__academicAttachments.download(file.id);
        if (!account || account.id !== owner) return false;
        if (result.url) {
          var link = document.createElement('a'); link.href = result.url; link.download = result.name;
          document.body.appendChild(link); link.click(); link.remove();
        } else downloadBlob(result.blob, result.name);
      }
      return true;
    } catch (error) { if (account && account.id === owner) toast(error.message || '文件操作失败'); return false; }
    finally {
      entry.busy = false;
      if (account && account.id === owner) {
        if (action === 'remove') {
          delete replicationAttachmentCache()[contextId];
          if (activeReplication() && replicationFileContext(state.replicationId, kind) === contextId) loadReplicationFileList(kind, true);
        } else renderReplicationFileList(kind);
      }
    }
  }
  async function openReplicationFiles(kind) {
    var item = activeReplication(), owner = account && account.id;
    if (!item || !owner || !window.__academicOpenAttachments) return false;
    var contextId;
    try { contextId = replicationFileContext(item.id, kind); }
    catch (error) { toast(error.message); return false; }
    var id = String(item.id);
    if (!await saveReplication()) return false;
    if (!account || account.id !== owner || state.panel !== 'replications' || state.replicationTrashOpen || String(state.replicationId) !== id) return false;
    return window.__academicOpenAttachments('paper', contextId, (activeReplication() || item).title + ' · ' + replicationFileTypes[kind], '此窗口使用现有云端存储，单文件50 MB；大文件可回到复现材料区使用 GitHub Releases 关联或保存本地路径。');
  }
  function renderReplicationUploadStatus(kind) {
    var node = $('#replicationUploadStatus_' + kind), item = activeReplication();
    if (!node) return;
    replicationAttachmentCache();
    var job = item && account && !state.replicationTrashOpen && replicationUploads[replicationFileContext(item.id, kind)];
    node.textContent = job ? job.message : '';
    node.hidden = !job;
    node.className = job && job.error ? 'replication-upload-status is-error' : 'replication-upload-status';
    if (!job || !job.running) renderReplicationLocalFiles(kind);
  }
  function replicationGitHubView(kind) {
    replicationAttachmentCache();
    var item = activeReplication(), key = item && replicationFileContext(item.id, kind);
    if (!key) return null;
    if (!replicationGitHubViews[key]) {
      var previous = (item.githubFiles || []).filter(function (file) { return file.kind === kind; }).slice(-1)[0];
      replicationGitHubViews[key] = { open: false, repo: previous ? previous.repo : 'SilenceLight-Eco/academic-research-hub', tag: previous ? previous.tag : 'research-materials', manual: '', assets: [], selected: [], busy: false, request: 0, status: '' };
    }
    return replicationGitHubViews[key];
  }
  function renderReplicationGitHubFiles(kind) {
    var root = $('#replicationGitHubFiles_' + kind), item = activeReplication(), helper = window.__academicGitHubReleases;
    if (!root) return;
    if (!item || !account || state.replicationTrashOpen) { root.innerHTML = ''; return; }
    var view = replicationGitHubView(kind), files = (item.githubFiles || []).filter(function (file) { return file.kind === kind; });
    var locked = state.replicationBusy || state.replicationLoading || !helper, disabled = locked ? ' disabled' : '';
    var busy = locked || view.busy, controls = busy ? ' disabled' : '';
    var attrs = ' data-replication-github-kind="' + kind + '"';
    var html = '<div class="replication-github-heading"><strong>GitHub Releases 附件' + (files.length ? ' (' + files.length + ')' : '') + '</strong><button type="button" data-replication-github-action="toggle"' + attrs + disabled + '>' + (view.open ? '收起' : '＋ 关联 GitHub 附件') + '</button></div>';
    html += files.map(function (file) {
      var url = ''; try { url = helper.parseAssetUrl(file.url).url; } catch (_) { /* An invalid imported reference must never become a clickable URL. */ }
      return '<div class="replication-github-file"><div>' + (url ? '<a href="' + escapeAttribute(url) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(file.name) + '</a>' : '<strong>' + escapeHtml(file.name) + '</strong>') + '<small>GitHub · ' + escapeHtml(file.repo) + ' · ' + escapeHtml(file.tag) + (file.size !== null ? ' · ' + escapeHtml(formatBytes(file.size)) : '') + '</small></div><button type="button" data-replication-github-action="remove"' + attrs + ' data-replication-github-id="' + escapeAttribute(file.id) + '" data-replication-github-task="' + escapeAttribute(item.id) + '"' + disabled + '>移除关联</button></div>';
    }).join('');
    if (view.open) {
      var uploadUrl = ''; try { uploadUrl = helper.releaseUrl(view.repo, view.tag); } catch (_) { /* Invalid sources stay editable. */ }
      html += '<div class="replication-github-panel"><p class="replication-github-notice">此方式关联公开 Release 附件。文件上传到公开仓库后，任何人均可下载。单个文件须小于2 GiB，不占用 Supabase 文件空间。</p><div class="replication-github-source"><label>GitHub 仓库<input type="text" data-replication-github-field="repo"' + attrs + ' maxlength="180" value="' + escapeAttribute(view.repo) + '" placeholder="用户名/仓库名"' + controls + '></label><label>Release 标签<input type="text" data-replication-github-field="tag"' + attrs + ' maxlength="120" value="' + escapeAttribute(view.tag) + '"' + controls + '></label></div><p class="replication-help">先在 GitHub 的 Release 页面点击编辑，上传文件并保存，再回到此处读取、选择附件。</p><div class="replication-github-actions">' + (uploadUrl ? '<a data-replication-github-open href="' + escapeAttribute(uploadUrl) + '" target="_blank" rel="noopener noreferrer">1. 前往 GitHub 上传</a>' : '') + '<button type="button" data-replication-github-action="read"' + attrs + controls + '>2. 读取附件</button></div><p role="status" aria-live="polite" data-replication-github-status>' + escapeHtml(view.status) + '</p><div class="replication-github-candidates" data-replication-github-candidates>';
      if (view.assets.length) {
        var available = view.assets.filter(function (asset) { return !files.some(function (file) { return file.url === asset.url; }); });
        html += '<label class="replication-github-check"><input type="checkbox" data-replication-github-all' + attrs + (available.length && available.every(function (asset) { return view.selected.includes(asset.url); }) ? ' checked' : '') + (!available.length || busy ? ' disabled' : '') + '>全选可关联附件</label>' + view.assets.map(function (asset) {
          var linked = files.some(function (file) { return file.url === asset.url; });
          return '<label class="replication-github-check"><input type="checkbox" data-replication-github-select="' + escapeAttribute(asset.url) + '"' + attrs + (view.selected.includes(asset.url) ? ' checked' : '') + (linked || busy ? ' disabled' : '') + '><span>' + escapeHtml(asset.name) + '<small>' + escapeHtml(formatBytes(asset.size)) + (linked ? ' · 已关联' : '') + '</small></span></label>';
        }).join('') + '<button type="button" data-replication-github-action="attach"' + attrs + (!view.selected.length || busy ? ' disabled' : '') + '>3. 关联所选 (' + view.selected.length + ')</button>';
      }
      html += '</div><div class="replication-github-manual"><label>或粘贴附件下载链接<input type="url" data-replication-github-field="manual"' + attrs + ' value="' + escapeAttribute(view.manual) + '" maxlength="2500" placeholder="https://github.com/…/releases/download/…/文件名"' + controls + '></label><button type="button" data-replication-github-action="manual"' + attrs + controls + '>关联链接</button></div><p class="replication-help">路径与关联信息随任务保存。移除关联不会删除 GitHub 上的原文件。</p></div>';
    }
    root.innerHTML = html;
  }
  function replicationGitHubInput(event) {
    var input = event.target.closest('[data-replication-github-field]');
    if (!input || !account || !activeReplication() || state.replicationBusy || state.replicationLoading || state.replicationTrashOpen) return;
    var kind = input.dataset.replicationGithubKind, field = input.dataset.replicationGithubField;
    if (!Object.prototype.hasOwnProperty.call(replicationFileTypes, kind)) return;
    var view = replicationGitHubView(kind);
    if (!view || view.busy || ['repo', 'tag', 'manual'].indexOf(field) < 0) return;
    view[field] = input.value;
    if (field !== 'manual') {
      view.assets = []; view.selected = []; view.request++; view.status = '来源已修改，请重新读取附件。';
      var root = $('#replicationGitHubFiles_' + kind), candidates = $('[data-replication-github-candidates]', root), status = $('[data-replication-github-status]', root);
      if (candidates) candidates.innerHTML = ''; if (status) status.textContent = view.status;
      var link = $('a[data-replication-github-open]', root);
      if (link) { try { link.href = window.__academicGitHubReleases.releaseUrl(view.repo, view.tag); link.hidden = false; } catch (_) { link.hidden = true; } }
    }
  }
  function replicationGitHubSelection(event) {
    var input = event.target.closest('[data-replication-github-select],[data-replication-github-all]');
    if (!input || !account || !activeReplication() || state.replicationBusy || state.replicationLoading || state.replicationTrashOpen) return;
    var kind = input.dataset.replicationGithubKind;
    if (!Object.prototype.hasOwnProperty.call(replicationFileTypes, kind)) return;
    var view = replicationGitHubView(kind), files = activeReplication().githubFiles || [];
    if (!view || view.busy) return;
    var available = view.assets.filter(function (asset) { return !files.some(function (file) { return file.kind === kind && file.url === asset.url; }); });
    if (input.dataset.replicationGithubSelect !== undefined) {
      var url = input.dataset.replicationGithubSelect;
      view.selected = view.selected.filter(function (value) { return value !== url; });
      if (input.checked && available.some(function (asset) { return asset.url === url; })) view.selected.push(url);
    } else view.selected = input.checked ? available.map(function (asset) { return asset.url; }) : [];
    renderReplicationGitHubFiles(kind);
  }
  async function replicationGitHubAction(button) {
    var item = activeReplication(), owner = account && account.id, kind = button.dataset.replicationGithubKind, helper = window.__academicGitHubReleases;
    if (!item || !owner || !helper || state.replicationBusy || state.replicationLoading || state.replicationTrashOpen || !Object.prototype.hasOwnProperty.call(replicationFileTypes, kind)) return;
    var view = replicationGitHubView(kind), action = button.dataset.replicationGithubAction, taskId = String(item.id);
    if (action === 'toggle') { view.open = !view.open; renderReplicationGitHubFiles(kind); return; }
    if (view.busy) return;
    if (action === 'read') {
      var request = ++view.request, repo = view.repo, tag = view.tag;
      view.busy = true; view.status = '正在读取 GitHub Release…'; view.assets = []; view.selected = []; renderReplicationGitHubFiles(kind);
      try {
        var result = await helper.readRelease(repo, tag);
        if (!account || account.id !== owner || request !== view.request || replicationGitHubViews[replicationFileContext(taskId, kind)] !== view) return;
        view.assets = result.assets; view.status = result.assets.length ? '读取到 ' + result.assets.length + ' 个附件，请选择需要关联的文件。' + (result.truncated ? '仅显示前500项，其他文件可粘贴链接关联。' : '') : '此 Release 暂无附件，请先上传并保存。';
      } catch (error) { view.status = error.message || '读取失败，可直接粘贴附件下载链接'; }
      finally { view.busy = false; if (account && account.id === owner && activeReplication() && String(state.replicationId) === taskId) renderReplicationGitHubFiles(kind); }
      return;
    }
    try {
      var files = item.githubFiles || [];
      if (action === 'remove') {
        if (button.dataset.replicationGithubTask !== taskId) return;
        var remove = files.find(function (file) { return file.id === button.dataset.replicationGithubId && file.kind === kind; });
        if (!remove || !confirm('移除此附件关联？GitHub 上的原文件不会删除。')) return;
        item.githubFiles = files.filter(function (file) { return file !== remove; });
      } else {
        var selected;
        if (action === 'manual') { selected = [Object.assign(helper.parseAssetUrl(view.manual), { assetId: null, size: null })]; }
        else if (action === 'attach') selected = view.assets.filter(function (asset) { return view.selected.includes(asset.url); });
        else return;
        if (!selected.length) throw new Error('请先读取并选择需要关联的附件');
        var additions = selected.filter(function (asset) { return !files.some(function (file) { return file.kind === kind && file.url === asset.url; }); }).map(function (asset) {
          return Object.assign({}, asset, { id: 'gh-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10), kind: kind, addedAt: new Date().toISOString() });
        });
        if (!additions.length) throw new Error('所选附件已经关联，无需重复添加');
        item.githubFiles = helper.validateFiles(files.concat(additions));
        view.manual = ''; view.selected = []; view.status = '已关联 ' + additions.length + ' 个附件';
      }
      queueReplicationAutoSave(); renderReplicationGitHubFiles(kind);
    } catch (error) { view.status = error.message || '关联失败'; renderReplicationGitHubFiles(kind); }
  }
  function renderReplicationLocalFiles(kind) {
    var root = $('#replicationLocalFiles_' + kind), item = activeReplication();
    if (!root) return;
    if (!account || !item || state.replicationTrashOpen) { root.innerHTML = ''; return; }
    var locked = state.replicationBusy || state.replicationLoading;
    var disabled = locked ? ' disabled' : '';
    var rows = (item.localFiles || []).filter(function (file) { return file.kind === kind; });
    var job = replicationUploads[replicationFileContext(item.id, kind)];
    var failed = job && !job.running && job.owner === account.id ? job.failedFiles || [] : [];
    root.innerHTML = '<div class="replication-local-heading"><strong>本地文件路径' + (rows.length ? ' (' + rows.length + ')' : '') + '</strong><button type="button" data-replication-local-action="add" data-replication-local-kind="' + kind + '"' + disabled + '>＋ 本地文件路径</button></div><p class="replication-help">仅保存路径，不上传文件；可复制到文件管理器打开，其他设备需另行存放文件。</p>' +
      failed.filter(function (name, index) { return failed.indexOf(name) === index && !rows.some(function (row) { return row.name === name; }); }).map(function (name) {
        return '<button type="button" class="replication-local-failed" data-replication-local-action="add" data-replication-local-kind="' + kind + '" data-replication-local-name="' + escapeAttribute(name) + '"' + disabled + '>记录失败文件路径：' + escapeHtml(name) + '</button>';
      }).join('') + rows.map(function (file) {
        return '<div class="replication-local-row" data-replication-local-id="' + escapeAttribute(file.id) + '" data-replication-local-task="' + escapeAttribute(item.id) + '"><label>文件名称<input type="text" data-replication-local-field="name" aria-label="本地文件名称" maxlength="255" value="' + escapeAttribute(file.name) + '"' + disabled + '></label><label class="replication-local-path">本地路径<input type="text" data-replication-local-field="path" aria-label="本地文件路径" maxlength="4096" placeholder="如 D:\\研究材料\\数据.csv" value="' + escapeAttribute(file.path) + '"' + disabled + '></label><label>说明<input type="text" data-replication-local-field="notes" aria-label="本地文件说明" maxlength="4000" value="' + escapeAttribute(file.notes) + '"' + disabled + '></label><div class="replication-local-actions"><button type="button" data-replication-local-action="copy" data-replication-local-kind="' + kind + '"' + disabled + '>复制路径</button><button type="button" data-replication-local-action="remove" data-replication-local-kind="' + kind + '"' + disabled + '>删除记录</button></div></div>';
      }).join('');
  }
  function replicationLocalFileInput(event) {
    var input = event.target.closest('[data-replication-local-field]'), item = activeReplication();
    if (!input || !item || !account || state.replicationBusy || state.replicationLoading || state.replicationTrashOpen) return;
    var row = input.closest('[data-replication-local-id]'), field = input.dataset.replicationLocalField;
    if (!row || row.dataset.replicationLocalTask !== String(item.id) || ['name', 'path', 'notes'].indexOf(field) < 0) return;
    var file = (item.localFiles || []).find(function (file) { return file.id === row.dataset.replicationLocalId; });
    if (!file) return;
    file[field] = input.value;
    queueReplicationAutoSave();
  }
  async function replicationLocalFileAction(button) {
    var item = activeReplication(), owner = account && account.id, kind = button.dataset.replicationLocalKind;
    if (!item || !owner || state.replicationBusy || state.replicationLoading || state.replicationTrashOpen || !Object.prototype.hasOwnProperty.call(replicationFileTypes, kind)) return;
    item.localFiles = item.localFiles || [];
    var action = button.dataset.replicationLocalAction, row = button.closest('[data-replication-local-id]');
    if (row && row.dataset.replicationLocalTask !== String(item.id)) return;
    var file = row && item.localFiles.find(function (file) { return file.id === row.dataset.replicationLocalId && file.kind === kind; });
    if (action === 'copy') {
      if (!file || !file.path.trim()) { toast('请先填写本地文件路径'); return; }
      try { await navigator.clipboard.writeText(file.path); if (account && account.id === owner) toast('路径已复制，可粘贴到文件管理器打开'); }
      catch (_) { var pathInput = row.querySelector('[data-replication-local-field="path"]'); if (pathInput) { pathInput.focus(); pathInput.select(); } toast('请按 Ctrl+C 复制所选路径'); }
      return;
    }
    if (action === 'add') {
      if (item.localFiles.length >= 200) { toast('每个复现任务最多记录200条本地文件路径'); return; }
      item.localFiles.push({ id: 'local-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10), kind: kind, name: button.dataset.replicationLocalName || '', path: '', notes: '' });
    } else if (action === 'remove' && file) {
      if (!confirm('删除这条本地路径记录？电脑上的文件不会删除。')) return;
      item.localFiles = item.localFiles.filter(function (entry) { return entry !== file; });
    } else return;
    queueReplicationAutoSave(); renderReplicationLocalFiles(kind);
    if (action === 'add') { var pathInputs = $$('[data-replication-local-field="path"]', $('#replicationLocalFiles_' + kind)); if (pathInputs.length) pathInputs[pathInputs.length - 1].focus(); }
  }
  async function uploadReplicationFiles(kind, selectedFiles) {
    var item = activeReplication(), owner = account && account.id;
    if (!item || !owner || state.replicationTrashOpen) { toast('请先登录并选择复现任务'); return false; }
    if (state.replicationBusy || state.replicationLoading) { toast('当前内容正在保存或载入，请稍后拖入文件'); return false; }
    if (replicationUploadJob && replicationUploadJob.owner === owner && replicationUploadJob.running) { toast('当前文件批次正在上传，请稍候'); return false; }
    var files = Array.from(selectedFiles || []), contextId;
    try {
      contextId = replicationFileContext(item.id, kind);
      if (!window.__academicAttachments || !window.__academicAttachments.upload) throw new Error('附件组件尚未就绪，请稍后重试');
      if (!files.length) throw new Error('请拖入需要上传的文件');
      files.forEach(function (file) {
        if (!file || typeof file.name !== 'string' || !file.name || file.name.length > 255 || !Number.isFinite(file.size) || file.size < 0) throw new Error('文件名或文件大小无效');
        if (file.size > 5000000000000) throw new Error(file.name + ' 超过R2单文件5 TB上限');
      });
    } catch (error) { toast(error.message); return false; }
    replicationAttachmentCache();
    var job = { owner: owner, taskId: String(item.id), running: true, message: '正在保存任务，准备上传…', error: false, failedFiles: [] };
    replicationUploadJob = job; replicationUploads[contextId] = job; renderReplicationUploadStatus(kind);
    var succeeded = 0, failures = [];
    try {
      if (!await saveReplication()) { job.message = '任务尚未保存，上传未开始，请保存成功后重试。'; job.error = true; return false; }
      if (!account || account.id !== owner || state.panel !== 'replications' || state.replicationTrashOpen || String(state.replicationId) !== job.taskId) { job.message = '任务或账号已切换，请重新拖入文件。'; job.error = true; return false; }
      for (let i = 0; i < files.length; i++) {
        if (!account || account.id !== owner) { job.message = '账号已切换，本批次上传已停止。'; job.error = true; return false; }
        let file = files[i];
        job.activeIndex = i;
        job.message = '正在上传 ' + (i + 1) + '/' + files.length + ' · ' + file.name + '（0%）'; renderReplicationUploadStatus(kind);
        try {
          await window.__academicAttachments.upload('paper', contextId, file, function (percent) {
            if (!job.running || job.activeIndex !== i || !account || account.id !== owner) return;
            job.message = '正在上传 ' + (i + 1) + '/' + files.length + ' · ' + file.name + '（' + Math.max(0, Math.min(100, Math.round(percent))) + '%）';
            renderReplicationUploadStatus(kind);
          });
          succeeded++;
        } catch (error) { failures.push(file.name + ' · ' + (error.message || '上传失败')); job.failedFiles.push(file.name); }
        if (!account || account.id !== owner) { job.message = '账号已切换，本批次上传已停止。'; job.error = true; return false; }
        if (account && account.id === owner) {
          delete replicationAttachmentCache()[contextId];
          if (String(state.replicationId) === job.taskId) await loadReplicationFileList(kind, true);
        }
      }
      job.error = failures.length > 0;
      job.message = succeeded + ' 个文件上传成功' + (failures.length ? '，' + failures.length + ' 个失败\n' + failures.join('\n') : '，已保存到云端');
      return !job.error;
    } finally {
      job.running = false;
      if (account && account.id === owner) renderReplicationUploadStatus(kind);
    }
  }
  function bindReplicationEvents() {
    $('#replicationAuthorAdd').addEventListener('click', function () { changeReplicationAuthor(); });
    $('#panel-replications').addEventListener('input', function (event) { replicationAuthorInput(event); replicationLocalFileInput(event); replicationGitHubInput(event); });
    $('#panel-replications').addEventListener('change', function (event) {
      replicationGitHubSelection(event);
      var all = event.target.closest('[data-replication-file-all]'); if (all) { selectReplicationFiles(all.dataset.replicationFileAll, null, all.checked, true); return; }
      var file = event.target.closest('[data-replication-file-select]'); if (file) selectReplicationFiles(file.dataset.replicationFileKind, file.dataset.replicationFileSelect, file.checked, false);
    });
    $('#replicationCheckAdd').addEventListener('click', function () {
      var item = activeReplication();
      if (!item || state.replicationBusy || state.replicationLoading || state.replicationTrashOpen) return;
      var rows = readReplicationChecks();
      if (rows.length >= 300) { toast('核对表最多支持300项'); return; }
      rows.push({ id: 'check-' + Date.now() + '-' + Math.random().toString(36).slice(2, 9), label: '', original: '', reproduced: '', difference: '', explanation: '', status: '待核对' });
      item.checks = rows; renderReplicationChecks(item, false); queueReplicationAutoSave();
      var last = $('#replicationChecks tr:last-child textarea'); if (last) last.focus();
    });
    ['input', 'change'].forEach(function (event) { $('#replicationChecks').addEventListener(event, queueReplicationAutoSave); });
    $('#replicationChecks').addEventListener('click', function (event) {
      var button = event.target.closest('[data-replication-check-remove]'), item = activeReplication();
      if (!button || !item || state.replicationBusy || state.replicationLoading || state.replicationTrashOpen) return;
      item.checks = readReplicationChecks().filter(function (row) { return row.id !== button.dataset.replicationCheckRemove; });
      renderReplicationChecks(item, false); queueReplicationAutoSave();
    });
    $('#replicationExport').addEventListener('click', exportReplicationReport);
    $('#panel-replications').addEventListener('dragenter', function (event) {
      if (!event.dataTransfer || !Array.from(event.dataTransfer.types || []).includes('Files')) return;
      var zone = event.target.closest('[data-replication-drop]');
      if (!zone) return;
      event.preventDefault();
      zone.dataset.dragDepth = Number(zone.dataset.dragDepth || 0) + 1;
      zone.classList.add('is-dragover');
    });
    $('#panel-replications').addEventListener('dragleave', function (event) {
      var zone = event.target.closest('[data-replication-drop]');
      if (!zone) return;
      zone.dataset.dragDepth = Math.max(0, Number(zone.dataset.dragDepth || 0) - 1);
      if (!Number(zone.dataset.dragDepth)) zone.classList.remove('is-dragover');
    });
    $('#panel-replications').addEventListener('dragover', function (event) {
      if (event.dataTransfer && Array.from(event.dataTransfer.types || []).includes('Files')) { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; }
    });
    $('#panel-replications').addEventListener('drop', function (event) {
      if (!event.dataTransfer || !Array.from(event.dataTransfer.types || []).includes('Files')) return;
      event.preventDefault();
      var zone = event.target.closest('[data-replication-drop]');
      if (!zone) { toast('请将文件拖到相应的材料区域'); return; }
      zone.dataset.dragDepth = 0; zone.classList.remove('is-dragover');
      var directory = Array.from(event.dataTransfer.items || []).some(function (item) { var entry = item.webkitGetAsEntry && item.webkitGetAsEntry(); return entry && entry.isDirectory; });
      if (directory) { toast('文件夹请先压缩为ZIP文件再上传'); return; }
      return uploadReplicationFiles(zone.dataset.replicationDrop, event.dataTransfer.files);
    });
    $('#replicationFolderNew').addEventListener('click', function () { editReplicationFolder(''); });
    $('#replicationFolderCancel').addEventListener('click', function () { $('#replicationFolderForm').hidden = true; });
    $('#replicationFolderForm').addEventListener('submit', function (event) { event.preventDefault(); saveReplicationFolder(replicationFolderEditingId ? 'rename-folder' : 'create-folder', replicationFolderEditingId); });
    $('#replicationList').addEventListener('toggle', function (event) {
      if (event.target.matches && event.target.matches('[data-replication-folder]') && event.target.isConnected) {
        state.replicationFolderCollapsed = state.replicationFolderCollapsed || {};
        state.replicationFolderCollapsed[event.target.dataset.replicationFolder] = !event.target.open;
      }
    }, true);
    $('#replicationNew').addEventListener('click', function () { mutateReplication('create'); });
    $('#replicationSave').addEventListener('click', saveReplication);
    $('#replicationDelete').addEventListener('click', function () { mutateReplication('trash', state.replicationId); });
    $('#replicationTrash').addEventListener('click', function () {
      if (state.replicationBusy || state.replicationLoading) return;
      afterCurrentEditorSaved('replications', function () { state.replicationTrashOpen = !state.replicationTrashOpen; renderReplications(); });
    });
    $('#replicationSearch').addEventListener('input', function () { state.replicationQuery = this.value; renderReplicationList(); });
    $('#replicationList').addEventListener('click', function (event) {
      if (state.replicationBusy || state.replicationLoading) return;
      var rename = event.target.closest('[data-replication-folder-rename]'), remove = event.target.closest('[data-replication-folder-delete]');
      if (rename || remove) {
        event.preventDefault(); event.stopPropagation();
        if (rename) editReplicationFolder(rename.dataset.replicationFolderRename);
        else saveReplicationFolder('delete-folder', remove.dataset.replicationFolderDelete);
        return;
      }
      var summary = event.target.closest('summary');
      if (summary) {
        var folder = summary.closest('[data-replication-folder]');
        if (folder) state.replicationFolderId = folder.dataset.replicationFolder;
        return;
      }
      var restore = event.target.closest('[data-replication-restore]'), open = event.target.closest('[data-replication-open]');
      if (restore) mutateReplication('restore', restore.dataset.replicationRestore);
      if (open) afterCurrentEditorSaved('replications', function () { state.replicationId = open.dataset.replicationOpen; renderReplications(); });
    });
    $('#panel-replications').addEventListener('click', function (event) {
      var github = event.target.closest('[data-replication-github-action]');
      if (github) { replicationGitHubAction(github); return; }
      var author = event.target.closest('[data-replication-author-remove]');
      if (author) { changeReplicationAuthor(author.dataset.replicationAuthorRemove, author.dataset.replicationAuthorTask); return; }
      var local = event.target.closest('[data-replication-local-action]');
      if (local) { replicationLocalFileAction(local); return; }
      var bulk = event.target.closest('[data-replication-bulk]');
      if (bulk) { replicationFileBulkAction(bulk.dataset.replicationFileKind, bulk.dataset.replicationBulk, bulk.dataset.replicationBulkToken); return; }
      var action = event.target.closest('[data-replication-file-action]');
      if (action) { replicationFileAction(action.dataset.replicationFileKind, action.dataset.replicationFileId, action.dataset.replicationFileAction); return; }
      var refresh = event.target.closest('[data-replication-file-refresh]');
      if (refresh) { loadReplicationFileList(refresh.dataset.replicationFileRefresh, true); return; }
      var button = event.target.closest('[data-replication-file]');
      if (button) openReplicationFiles(button.dataset.replicationFile);
    });
    window.addEventListener('academic-attachments-changed', function (event) {
      var detail = event.detail, item = activeReplication();
      if (!account || !detail || detail.kind !== 'paper') return;
      var busyEntry = replicationAttachmentCache()[detail.contextId]; if (busyEntry && busyEntry.busy) return;
      delete replicationAttachmentCache()[detail.contextId];
      if (!item || state.replicationTrashOpen) return;
      Object.keys(replicationFileTypes).forEach(function (kind) {
        if (replicationFileContext(item.id, kind) === detail.contextId) loadReplicationFileList(kind, true);
      });
    });
    window.addEventListener('academic-attachment-upload-failed', function (event) {
      var detail = event.detail, item = activeReplication();
      if (!account || !item || !detail || detail.owner !== account.id || detail.kind !== 'paper' || typeof detail.name !== 'string') return;
      Object.keys(replicationFileTypes).forEach(function (kind) {
        if (replicationFileContext(item.id, kind) !== detail.contextId) return;
        var job = replicationUploads[detail.contextId];
        if (!job) job = replicationUploads[detail.contextId] = { owner: account.id, taskId: String(item.id), running: false, failedFiles: [], message: '上传未完成，可记录本地文件路径。', error: true };
        if (job.owner !== account.id) return;
        job.failedFiles = job.failedFiles || []; job.failedFiles.push(detail.name);
        renderReplicationUploadStatus(kind);
      });
    });
    Object.keys(replicationFields).forEach(function (field) {
      ['input', 'change'].forEach(function (type) {
        $('#' + replicationFields[field]).addEventListener(type, function () {
          if (field === 'citation') resizeReplicationCitation();
          queueReplicationAutoSave();
        });
      });
    });
    window.addEventListener('resize', resizeReplicationCitation);
  }

  function readReplicationChecks() {
    return $$('#replicationChecks tr[data-replication-check]').map(function (row) {
      var result = { id: row.dataset.replicationCheck };
      ['label', 'original', 'reproduced', 'difference', 'explanation', 'status'].forEach(function (field) { result[field] = $('[data-check-field="' + field + '"]', row).value; });
      return result;
    });
  }
  function renderReplicationCheckProgress() {
    var rows = (activeReplication() || {}).checks || [];
    var completed = rows.filter(function (row) { return row.status !== '待核对'; }).length;
    $('#replicationCheckProgress').textContent = '已核对 ' + completed + ' / ' + rows.length;
  }
  function renderReplicationChecks(item, disabled) {
    var rows = item && item.checks || [], statuses = ['待核对', '一致', '存在差异', '无法复现'];
    $('#replicationChecks').innerHTML = rows.length ? rows.map(function (row) {
      var cells = ['label', 'original', 'reproduced', 'difference', 'explanation'].map(function (field) {
        var labels = { label: '表图／核对项', original: '原文结果', reproduced: '复现结果', difference: '差异', explanation: '原因与说明' };
        return '<td><textarea data-check-field="' + field + '" aria-label="' + labels[field] + '" maxlength="' + (field === 'label' ? 300 : 10000) + '"' + (disabled ? ' disabled' : '') + '>' + escapeHtml(row[field] || '') + '</textarea></td>';
      }).join('');
      return '<tr data-replication-check="' + escapeAttribute(row.id) + '">' + cells + '<td><select data-check-field="status" aria-label="核对状态"' + (disabled ? ' disabled' : '') + '>' + statuses.map(function (status) { return '<option' + (row.status === status ? ' selected' : '') + '>' + status + '</option>'; }).join('') + '</select></td><td><button type="button" data-replication-check-remove="' + escapeAttribute(row.id) + '"' + (disabled ? ' disabled' : '') + '>删除</button></td></tr>';
    }).join('') : '<tr><td colspan="7" class="file-empty">尚未添加核对项</td></tr>';
    renderReplicationCheckProgress();
  }
  async function exportReplicationReport() {
    var item = activeReplication(), owner = account && account.id;
    if (!item || !owner) return;
    var id = item.id;
    try {
      if (!await saveReplication() || !account || account.id !== owner || state.replicationId !== id) return;
      item = activeReplication();
      var tools = window.__academicResearchTools;
      downloadBlob(new Blob([tools.replicationReport(item)], { type: 'text/markdown;charset=utf-8' }), tools.safeName(item.title, '论文复现') + '-复现报告.md');
    } catch (error) { if (account && account.id === owner) toast(error.message || '报告导出失败'); }
  }
  function editReplicationFolder(id) {
    if (state.replicationBusy || state.replicationLoading || state.replicationTrashOpen || !account) return;
    var folder = (state.replications.folders || []).find(function (entry) { return entry.id === id; });
    if (id && !folder) return;
    replicationFolderEditingId = id;
    $('#replicationFolderName').value = folder ? folder.name : '';
    $('#replicationFolderSubmit').textContent = id ? '保存名称' : '创建文件夹';
    $('#replicationFolderForm').hidden = false;
    $('#replicationFolderName').focus();
  }
  function saveReplicationFolder(action, folderId) {
    if (state.replicationBusy || state.replicationLoading || state.replicationTrashOpen || !account) return Promise.resolve(false);
    var name = $('#replicationFolderName').value.trim();
    if (action !== 'delete-folder' && (!name || name.length > 80)) { toast('请输入1至80字的文件夹名称'); return Promise.resolve(false); }
    if (action === 'delete-folder' && !confirm('删除此文件夹，并将其中的复现任务移到“未分类”？')) return Promise.resolve(false);
    queueReplicationAutoSave();
    var owner = account.id, saved = false;
    state.replicationBusy = true; renderReplications();
    return afterCurrentEditorSaved('replications', function () {
      if (!account || account.id !== owner) return;
      return api('/api/replications', { method: 'POST', body: JSON.stringify({ action: action, folderId: folderId, name: name }) }).then(function (result) {
        if (!account || account.id !== owner) return;
        if (!result.ok) throw new Error(result.error || '文件夹保存失败');
        applyReplications(result.replications);
        if (action === 'create-folder') {
          state.replicationQuery = '';
          state.replicationFolderId = result.createdFolderId;
          state.replicationFolderCollapsed = state.replicationFolderCollapsed || {}; state.replicationFolderCollapsed[result.createdFolderId] = false;
        }
        if (action === 'delete-folder' && state.replicationFolderId === folderId) state.replicationFolderId = '';
        $('#replicationFolderForm').hidden = true; replicationFolderEditingId = ''; saved = true;
      });
    }).then(function () {
      if (account && account.id === owner) { state.replicationBusy = false; renderReplications(); }
      return saved;
    });
  }

  // ===== 数据与代码：版本、关联关系与复现检查 =====
  function loadDataCodeLibrary() { return Promise.all([api('/api/data-code-library'), api('/api/research-projects')]).then(function (results) { var res = results[0], projects = results[1]; if (!res.ok) { toast(res.error || '请先登录后使用数据与代码'); return; } state.dataCodeLibrary = Object.assign({ items: [], trash: [] }, res.dataCodeLibrary || {}); if (projects.ok) state.researchProjects = Object.assign({ projects: [], trash: [] }, projects.researchProjects || {}); if (!state.dataCodeId && state.dataCodeLibrary.items[0]) state.dataCodeId = state.dataCodeLibrary.items[0].id; renderDataCodeLibrary(); }); }
  function activeDataCodeItem() { return (state.dataCodeLibrary.items || []).filter(function (item) { return Number(item.id) === Number(state.dataCodeId); })[0] || null; }
  function dataCodeFields() { return ['dcTitle', 'dcCategory', 'dcKind', 'dcProject', 'dcPaper', 'dcVersion', 'dcSource', 'dcCoverage', 'dcEnvironment', 'dcLocation', 'dcDescription', 'dcVariables', 'dcRunOrder']; }
  function pipelinePaperTitles() { try { var fields = JSON.parse(localStorage.getItem('research-hub-fields-v1') || '{}'); return Array.from(new Set(Object.keys(fields).map(function (key) { return fields[key] && fields[key].title; }).filter(Boolean))); } catch (error) { return []; } }
  function renderDataCodeLibrary() {
    var library = state.dataCodeLibrary || { items: [], trash: [] }, items = library.items || [], trash = library.trash || [], list = $('#dcList');
    $('#dcTrash').textContent = state.dataCodeTrashOpen ? '返回资源库' : '回收站' + (trash.length ? ' (' + trash.length + ')' : '');
    if (state.dataCodeTrashOpen) { list.innerHTML = recycleBinToolbar('dataCode', '数据与代码', trash.length) + (trash.length ? trash.map(function (entry) { return '<div class="dc-trash-row"><div><b>' + escapeHtml((entry.item || {}).title || '未命名资源') + '</b><span>' + escapeHtml(entry.deletedAt || '') + '</span></div><div><button type="button" data-dc-restore="' + entry.id + '">恢复</button><button type="button" data-dc-purge="' + entry.id + '">彻底删除</button></div></div>'; }).join('') : '<div class="dc-list-empty">回收站为空</div>'); dataCodeFields().forEach(function (id) { $('#' + id).value = ''; $('#' + id).disabled = true; }); $$('[data-dc-check]').forEach(function (box) { box.checked = false; box.disabled = true; }); $('#dcDelete').hidden = true; renderDataCodeProgress(); return; }
    var categories = Array.from(new Set(items.map(function (item) { return (item.category || '通用').trim() || '通用'; }))).sort();
    var visible = state.dataCodeCategoryFilter === 'all' ? items : items.filter(function (item) { return ((item.category || '通用').trim() || '通用') === state.dataCodeCategoryFilter; });
    if (!visible.some(function (item) { return Number(item.id) === Number(state.dataCodeId); })) state.dataCodeId = visible[0] ? visible[0].id : null;
    var active = activeDataCodeItem();
    list.innerHTML = items.length ? '<div class="dc-category-list"><button type="button" class="dc-category' + (state.dataCodeCategoryFilter === 'all' ? ' is-active' : '') + '" data-dc-category="all">全部 <span>' + items.length + '</span></button>' + categories.map(function (category) { return '<button type="button" class="dc-category' + (state.dataCodeCategoryFilter === category ? ' is-active' : '') + '" data-dc-category="' + escapeHtml(category) + '">' + escapeHtml(category) + '<span>' + items.filter(function (item) { return ((item.category || '通用').trim() || '通用') === category; }).length + '</span></button>'; }).join('') + '</div><div class="dc-list-label">资源记录 <span>' + visible.length + '</span></div>' + (visible.length ? visible.map(function (item) { var checks = item.checks || {}, done = Object.keys(checks).filter(function (key) { return checks[key]; }).length; return '<button type="button" class="dc-list-item' + (Number(item.id) === Number(state.dataCodeId) ? ' is-active' : '') + '" data-dc-id="' + item.id + '"><b>' + escapeHtml(item.title || '未命名资源') + '</b><span>' + escapeHtml(item.category || '通用') + ' · ' + escapeHtml(item.kind || '数据集') + ' · 复现 ' + done + '/5</span></button>'; }).join('') : '<div class="dc-list-empty">此分类暂无资源</div>') : '<div class="dc-list-empty">还没有数据或代码记录<br>点击右上角新建</div>';
    dataCodeFields().forEach(function (id) { $('#' + id).disabled = !active; }); $$('[data-dc-check]').forEach(function (box) { box.disabled = !active; }); $('#dcDelete').hidden = !active;
    $('#dcProject').innerHTML = '<option value="">未关联</option>' + ((state.researchProjects && state.researchProjects.projects) || []).map(function (project) { return '<option value="' + project.id + '">' + escapeHtml(project.title || '未命名项目') + '</option>'; }).join(''); $('#dcPaperOptions').innerHTML = pipelinePaperTitles().map(function (title) { return '<option value="' + escapeHtml(title) + '"></option>'; }).join('');
    $('#dcTitle').value = active ? active.title || '' : ''; $('#dcCategory').value = active ? active.category || '通用' : ''; $('#dcKind').value = active ? active.kind || '数据集' : '数据集'; $('#dcProject').value = active ? String(active.projectId || '') : ''; $('#dcPaper').value = active ? active.paperTitle || '' : ''; $('#dcVersion').value = active ? active.version || '' : ''; $('#dcSource').value = active ? active.source || '' : ''; $('#dcCoverage').value = active ? active.coverage || '' : ''; $('#dcEnvironment').value = active ? active.environment || '' : ''; $('#dcLocation').value = active ? active.location || '' : ''; $('#dcDescription').value = active ? active.description || '' : ''; $('#dcVariables').value = active ? active.variables || '' : ''; $('#dcRunOrder').value = active ? active.runOrder || '' : '';
    $$('[data-dc-check]').forEach(function (box) { box.checked = Boolean(active && active.checks && active.checks[box.dataset.dcCheck]); }); renderDataCodeProgress();
  }
  function renderDataCodeProgress() { var boxes = $$('[data-dc-check]'), done = boxes.filter(function (box) { return box.checked; }).length, percent = Math.round(done / Math.max(1, boxes.length) * 100), target = $('#dcReproProgress'); if (target) target.innerHTML = '<div><span>复现完整度</span><b>' + percent + '%</b></div><i><em style="width:' + percent + '%"></em></i>'; }
  function newDataCodeItem() { api('/api/data-code-library', { method: 'POST', body: JSON.stringify({ action: 'create' }) }).then(function (res) { if (!res.ok) { toast(res.error || '新建失败'); return; } state.dataCodeLibrary = res.dataCodeLibrary; state.dataCodeTrashOpen = false; state.dataCodeCategoryFilter = 'all'; state.dataCodeId = res.dataCodeLibrary.items[0].id; renderDataCodeLibrary(); $('#dcTitle').focus(); }); }
  function readDataCodePayload() { var checks = {}; $$('[data-dc-check]').forEach(function (box) { checks[box.dataset.dcCheck] = box.checked; }); return { action: 'save', id: state.dataCodeId, title: $('#dcTitle').value, category: $('#dcCategory').value, kind: $('#dcKind').value, projectId: $('#dcProject').value, paperTitle: $('#dcPaper').value, version: $('#dcVersion').value, source: $('#dcSource').value, coverage: $('#dcCoverage').value, environment: $('#dcEnvironment').value, location: $('#dcLocation').value, description: $('#dcDescription').value, variables: $('#dcVariables').value, runOrder: $('#dcRunOrder').value, checks: checks }; }
  function persistDataCodeItem(body, automatic) { return api('/api/data-code-library', { method: 'POST', body: JSON.stringify(body) }).then(function (res) { if (!res.ok) throw new Error(res.error || '保存失败'); state.dataCodeLibrary = res.dataCodeLibrary; state.dataCodeCategoryFilter = (body.category || '通用').trim() || '通用'; if (!automatic) { renderDataCodeLibrary(); toast('数据与代码记录已同步保存'); } }); }
  function queueDataCodeAutoSave() { if (!state.dataCodeId || state.dataCodeTrashOpen) return; var body = readDataCodePayload(); queueAutoSave('data-code:' + body.id, body, persistDataCodeItem); }
  function saveDataCodeItem() { if (!state.dataCodeId) return; var body = readDataCodePayload(); return saveImmediately('data-code:' + body.id, body, persistDataCodeItem); }
  function trashDataCodeItem() { if (!state.dataCodeId || !confirm('确定将此资源移入回收站吗？')) return; api('/api/data-code-library', { method: 'POST', body: JSON.stringify({ action: 'trash', id: state.dataCodeId }) }).then(function (res) { if (!res.ok) { toast(res.error || '移入回收站失败'); return; } state.dataCodeLibrary = res.dataCodeLibrary; state.dataCodeId = null; renderDataCodeLibrary(); toast('资源已移入回收站'); }); }
  function restoreDataCodeItem(id) { api('/api/data-code-library', { method: 'POST', body: JSON.stringify({ action: 'restore', id: id }) }).then(function (res) { if (!res.ok) { toast(res.error || '恢复失败'); return; } state.dataCodeLibrary = res.dataCodeLibrary; renderDataCodeLibrary(); toast('资源已恢复'); }); }
  function purgeDataCodeItem(id) { if (!confirm('确定彻底删除此资源记录吗？此操作无法恢复。')) return; api('/api/data-code-library', { method: 'POST', body: JSON.stringify({ action: 'purge', id: id }) }).then(function (res) { if (!res.ok) { toast(res.error || '彻底删除失败'); return; } state.dataCodeLibrary = res.dataCodeLibrary; renderDataCodeLibrary(); toast('已彻底删除'); }); }

  // ===== 文献与引用：可同步的个人文献库 =====
  function loadReferenceLibrary() {
    return Promise.all([api('/api/references'), api('/api/research-projects'), api('/api/knowledge-base')]).then(function (results) {
      var library = results[0];
      if (!library.ok) { toast(library.error || '请先登录后使用文献与引用'); return; }
      state.referenceLibrary = Object.assign({ items: [], trash: [], folders: [] }, library.referenceLibrary || {});
      if (results[1].ok) state.researchProjects = Object.assign({ projects: [], trash: [] }, results[1].researchProjects || {});
      if (results[2].ok) state.knowledgeBase = Object.assign({ folders: [], docs: [] }, results[2].knowledgeBase || {});
      if (!state.referenceId && state.referenceLibrary.items[0]) state.referenceId = state.referenceLibrary.items[0].id;
      renderReferenceLibrary();
    });
  }

  function activeReference() { return (state.referenceLibrary.items || []).filter(function (item) { return String(item.id) === String(state.referenceId); })[0] || null; }
  function referenceFields() { return ['refTitle', 'refAuthors', 'refYear', 'refType', 'refSource', 'refLocator', 'refTags', 'refDoi', 'refUrl', 'refFolder', 'refAbstract', 'refKeywords', 'refProject', 'refKnowledge', 'refNotes']; }
  function referenceAuthorToken(value) { return (String(value || '').split(/[；;，,]/)[0].trim().replace(/\s+/g, '') || 'anonymous').replace(/[^\w\u4e00-\u9fff-]/g, '').slice(0, 20); }
  function referenceKey(item) { return referenceAuthorToken(item.authors) + (String(item.year || '').replace(/\D/g, '').slice(0, 4) || 'n.d.'); }
  function referenceCitation(item) {
    if (!item) return '';
    var author = (item.authors || '作者未知').trim(), year = (item.year || '无年份').trim();
    var title = (item.title || '未命名文献').trim(), source = (item.source || '').trim(), locator = (item.locator || '').trim();
    var doi = item.doi ? 'https://doi.org/' + item.doi.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '') : '';
    var typeCode = { '期刊论文': 'J', '书籍': 'M', '会议论文': 'C', '报告': 'R', '网页': 'EB/OL' }[item.type] || 'J';
    if (state.referenceCitationStyle === 'gb7714-numeric') {
      var allItems = (state.referenceLibrary.items || []).filter(function (entry) { return !entry.mergedInto; }), sourceIndex = allItems.findIndex(function (entry) { return String(entry.id) === String(item.id); });
      var number = sourceIndex >= 0 ? sourceIndex + 1 : 1;
      var gb = '[' + number + '] ' + author + '. ' + title + '[' + typeCode + '].';
      if (source) gb += ' ' + source + ',';
      gb += ' ' + year;
      if (locator) gb += ', ' + locator;
      gb += '.';
      if (doi) gb += ' DOI: ' + doi.replace('https://doi.org/', '') + '.';
      else if (item.url) gb += ' ' + item.url;
      return gb;
    }
    if (state.referenceCitationStyle === 'gb7714-author-date') {
      var gbad = author + '. ' + title + '[' + typeCode + '].';
      if (source) gbad += ' ' + source + ',';
      gbad += ' ' + year;
      if (locator) gbad += ', ' + locator;
      gbad += '.';
      if (doi) gbad += ' DOI: ' + doi.replace('https://doi.org/', '') + '.';
      else if (item.url) gbad += ' ' + item.url;
      return gbad;
    }
    var apa = author + ' (' + (item.year || 'n.d.') + '). ' + title + '.';
    if (source) apa += ' ' + source + '.';
    if (locator) apa += ' ' + locator + '.';
    if (doi) apa += ' ' + doi;
    else if (item.url) apa += ' ' + item.url;
    return apa;
  }
  function referenceInTextCitation(item) {
    if (!item) return '';
    var style = state.referenceCitationStyle, year = (item.year || (style === 'apa7' ? 'n.d.' : '无年份')).trim();
    var authors = String(item.authors || '作者未知').split(/[；;]+/).map(function (author) { return author.trim(); }).filter(Boolean);
    var first = authors[0] || '作者未知';
    var familyName = first.indexOf(',') >= 0 ? first.split(',')[0].trim() : first;
    var isChinese = /[\u4e00-\u9fff]/.test(first);
    var authorText = familyName;
    if (authors.length > 2) authorText += isChinese ? '等' : ' et al.';
    else if (authors.length === 2) {
      var second = authors[1].indexOf(',') >= 0 ? authors[1].split(',')[0].trim() : authors[1];
      authorText += isChinese ? '、' + second : ' & ' + second;
    }
    if (style === 'gb7714-numeric') {
      var items = (state.referenceLibrary.items || []).filter(function (entry) { return !entry.mergedInto; }), index = items.findIndex(function (entry) { return String(entry.id) === String(item.id); });
      return '[' + (index >= 0 ? index + 1 : 1) + ']';
    }
    if (style === 'gb7714-author-date') return '（' + authorText + '，' + year + '）';
    return '(' + authorText + ', ' + year + ')';
  }
  function referenceBibtex(item) {
    if (!item) return '';
    var typeMap = { '期刊论文': 'article', '书籍': 'book', '会议论文': 'inproceedings', '报告': 'techreport', '网页': 'misc' };
    var fields = [['author', item.authors], ['title', item.title], ['year', item.year], [item.type === '书籍' ? 'publisher' : item.type === '会议论文' ? 'booktitle' : item.type === '报告' ? 'institution' : 'journal', item.source], ['pages', item.locator], ['doi', item.doi], ['url', item.url]];
    return '@' + (typeMap[item.type] || 'misc') + '{' + referenceKey(item) + ',\n' + fields.filter(function (field) { return field[1]; }).map(function (field) { return '  ' + field[0] + ' = {' + String(field[1]).replace(/[{}]/g, '') + '}'; }).join(',\n') + '\n}';
  }
  function renderReferencePreview() {
    var active = activeReference();
    var citation = referenceCitation(active), bibtex = referenceBibtex(active);
    var isMergedAlias = !!(active && active.mergedInto);
    $('#refCitationStyle').value = state.referenceCitationStyle;
    $('#refCitationPreview').textContent = isMergedAlias ? '此条目已并入主条目，不参与参考文献表导出。' : citation || '选择或新建一篇文献后，这里会生成引用。';
    $('#refInTextCitationPreview').textContent = isMergedAlias ? '此条目已并入主条目，请使用主条目生成文内引用。' : referenceInTextCitation(active) || '选择文献后，这里会生成文内引用。';
    $('#refBibtex').textContent = bibtex;
    $('#refCopyCitation').disabled = isMergedAlias;
    $('#refCopyInTextCitation').disabled = isMergedAlias;
  }
  function renderReferenceFolders() {
    var library = state.referenceLibrary || {}, folders = Array.isArray(library.folders) ? library.folders : [], items = library.items || [], root = $('#refFolders');
    if (!folders.some(function (folder) { return String(folder.id) === String(state.referenceFolderId); }) && ['all', 'unfiled'].indexOf(state.referenceFolderId) < 0) state.referenceFolderId = 'all';
    function folderItems(id) {
      var needle = (state.referenceQuery || '').trim().toLowerCase();
      return items.filter(function (item) {
        var inFolder = id === 'all' || (id === 'unfiled' ? !String(item.folderId || '') : String(item.folderId || '') === String(id));
        var content = [item.title, item.authors, item.tags, item.source, item.doi].join(' ').toLowerCase();
        return inFolder && (state.referenceShowMerged || !item.mergedInto) && (!needle || content.indexOf(needle) >= 0) && (state.referenceTypeFilter === 'all' || item.type === state.referenceTypeFilter);
      });
    }
    function referenceRow(item) {
      var mergedTarget = item.mergedInto ? (items.filter(function (entry) { return String(entry.id) === String(item.mergedInto); })[0] || {}).title : '';
      var folderOptions = '<option value=""' + (!String(item.folderId || '') ? ' selected' : '') + '>未分类</option>' + folders.map(function (folder) { return '<option value="' + escapeHtml(String(folder.id)) + '"' + (String(folder.id) === String(item.folderId || '') ? ' selected' : '') + '>' + escapeHtml(folder.name || '未命名文件夹') + '</option>'; }).join('');
      var itemId = String(item.id), checked = state.referenceSelectedIds.some(function (id) { return String(id) === itemId; });
      return '<div class="ref-list-entry"><label class="ref-multi-select" title="选择此文献"><input type="checkbox" data-ref-select-id="' + escapeHtml(itemId) + '"' + (checked ? ' checked' : '') + '><span class="sr-only">选择文献</span></label><div class="ref-list-entry-main"><button type="button" draggable="true" class="ref-list-item' + (String(item.id) === String(state.referenceId) ? ' is-active' : '') + (item.mergedInto ? ' is-merged-alias' : '') + '" data-ref-id="' + escapeHtml(itemId) + '" title="可拖到文件夹，或使用下方菜单移动"><b>' + escapeHtml(item.title || '未命名文献') + '</b><span>' + escapeHtml(item.authors || '作者待补充') + ' · ' + escapeHtml(item.year || '年份待补充') + '</span><i>' + escapeHtml(item.mergedInto ? '已并入：' + (mergedTarget || '主条目') : (item.type || '期刊论文')) + '</i></button><label class="ref-list-move"><span>移动到</span><select data-ref-move-id="' + escapeHtml(itemId) + '" aria-label="移动《' + escapeHtml(item.title || '未命名文献') + '》到文件夹">' + folderOptions + '</select></label></div></div>';
    }
    function folderRow(id, label, canManage) {
      var selected = String(state.referenceFolderId) === String(id);
      var collapsed = state.referenceCollapsedFolders[id] !== false;
      var entries = folderItems(id);
      var tools = canManage ? '<div class="ref-folder-tools"><button type="button" data-ref-folder-rename="' + escapeHtml(String(id)) + '" title="重命名文件夹" aria-label="重命名' + escapeHtml(label) + '">✎</button><button type="button" data-ref-folder-delete="' + escapeHtml(String(id)) + '" title="删除文件夹" aria-label="删除' + escapeHtml(label) + '">×</button></div>' : '';
      return '<section class="ref-folder-section' + (selected ? ' is-active' : '') + '" data-ref-folder-section="' + escapeHtml(String(id)) + '"><div class="ref-folder-row"><button type="button" class="ref-folder-toggle" data-ref-folder-toggle="' + escapeHtml(String(id)) + '" aria-expanded="' + (!collapsed) + '" aria-label="' + (collapsed ? '展开' : '折叠') + label + '"><span aria-hidden="true">' + (collapsed ? '›' : '⌄') + '</span></button>' + (canManage ? '<button type="button" class="ref-folder-drag" draggable="true" data-ref-folder-drag="' + escapeHtml(String(id)) + '" title="拖动以调整文件夹顺序" aria-label="拖动排序：' + escapeHtml(label) + '">⠿</button>' : '') + '<button type="button" class="ref-folder-select" data-ref-folder-select="' + escapeHtml(String(id)) + '" title="' + escapeHtml(label) + '"><span class="ref-folder-glyph" aria-hidden="true">▰</span><span class="ref-folder-name">' + escapeHtml(label) + '</span><span class="ref-folder-count">' + entries.length + '</span></button>' + tools + '</div><div class="ref-folder-contents"' + (collapsed ? ' hidden' : '') + '>' + (entries.length ? entries.map(referenceRow).join('') : '<div class="ref-folder-empty">此文件夹暂无文献</div>') + '</div></section>';
    }
    $('#refFolderAll').classList.toggle('is-active', String(state.referenceFolderId) === 'all');
    root.innerHTML = folderRow('unfiled', '未分类', false) + folders.map(function (folder) { return folderRow(folder.id, folder.name || '未命名文件夹', true); }).join('');
    renderReferenceBulkControls();
  }
  function renderReferenceBulkControls() {
    var items = ((state.referenceLibrary || {}).items || []), existing = Object.create(null);
    items.forEach(function (item) { existing[String(item.id)] = true; });
    state.referenceSelectedIds = state.referenceSelectedIds.filter(function (id, index, ids) { return existing[String(id)] && ids.findIndex(function (other) { return String(other) === String(id); }) === index; });
    var bar = $('#refBulkBar'), select = $('#refBulkFolder');
    bar.hidden = !state.referenceSelectedIds.length;
    $('#refBulkCount').textContent = '已选 ' + state.referenceSelectedIds.length + ' 篇';
    var selectedValue = state.referenceBulkFolderId;
    select.innerHTML = '<option value="">未分类</option>' + (((state.referenceLibrary || {}).folders || []).map(function (folder) { return '<option value="' + escapeHtml(String(folder.id)) + '">' + escapeHtml(folder.name || '未命名文件夹') + '</option>'; }).join(''));
    if (selectedValue && !((state.referenceLibrary || {}).folders || []).some(function (folder) { return String(folder.id) === String(selectedValue); })) selectedValue = '';
    state.referenceBulkFolderId = selectedValue;
    select.value = selectedValue;
  }
  function toggleReferenceFolder(id) {
    var section = $$('.ref-folder-section[data-ref-folder-section]', $('#refFolders')).find(function (entry) { return String(entry.dataset.refFolderSection) === String(id); });
    if (!section) return;
    var contents = $('.ref-folder-contents', section), toggle = $('[data-ref-folder-toggle]', section);
    var expanded = !!(contents && contents.hidden);
    state.referenceCollapsedFolders[id] = !expanded;
    if (contents) contents.hidden = !expanded;
    if (toggle) {
      toggle.setAttribute('aria-expanded', String(expanded));
      toggle.setAttribute('aria-label', (expanded ? '折叠' : '展开') + ($('.ref-folder-name', section) || {}).textContent);
      var glyph = $('span', toggle); if (glyph) glyph.textContent = expanded ? '⌄' : '›';
    }
  }
  function reorderReferenceFolder(sourceId, targetId, afterTarget) {
    sourceId = String(sourceId || ''); targetId = String(targetId || '');
    var folders = ((state.referenceLibrary || {}).folders || []).slice();
    if (!sourceId || !targetId || sourceId === targetId || !folders.some(function (folder) { return String(folder.id) === sourceId; }) || !folders.some(function (folder) { return String(folder.id) === targetId; })) return;
    afterCurrentEditorSaved('references', function () {
      var currentFolders = ((state.referenceLibrary || {}).folders || []).slice();
      var sourceIndex = currentFolders.findIndex(function (folder) { return String(folder.id) === sourceId; });
      var targetIndex = currentFolders.findIndex(function (folder) { return String(folder.id) === targetId; });
      if (sourceIndex < 0 || targetIndex < 0) return;
      var moved = currentFolders.splice(sourceIndex, 1)[0];
      targetIndex = currentFolders.findIndex(function (folder) { return String(folder.id) === targetId; });
      currentFolders.splice(targetIndex + (afterTarget ? 1 : 0), 0, moved);
      var orderedIds = currentFolders.map(function (folder) { return String(folder.id); });
      return api('/api/references', { method: 'POST', body: JSON.stringify({ action: 'folder-reorder', ids: orderedIds }) }).then(function (res) {
        if (!res.ok) throw new Error(res.error || '调整文件夹顺序失败');
        state.referenceLibrary = res.referenceLibrary;
        renderReferenceFolders();
        toast('文件夹顺序已保存');
      }).catch(function (error) { toast(error.message || '调整文件夹顺序失败'); });
    });
  }
  function createReferenceFolder(name) {
    name = String(name || '').trim();
    if (!name) { $('#refFolderNameInput').focus(); return; }
    afterCurrentEditorSaved('references', function () { return api('/api/references', { method: 'POST', body: JSON.stringify({ action: 'folder-create', name: name.trim() }) }).then(function (res) {
      if (!res.ok) { toast(res.error || '新建文件夹失败'); $('#refFolderNameInput').focus(); return; }
      state.referenceLibrary = res.referenceLibrary; state.referenceFolderId = String(res.folderId || 'all'); state.referenceId = null;
      state.referenceCollapsedFolders[state.referenceFolderId] = false;
      $('#refFolderCreateForm').hidden = true; $('#refFolderNameInput').value = '';
      renderReferenceLibrary(); toast('文件夹已创建');
    }).catch(function (error) { toast(error.message || '新建文件夹失败'); }); });
  }
  function moveReferenceToFolder(referenceId, folderId) {
    var current = ((state.referenceLibrary || {}).items || []).find(function (item) { return String(item.id) === String(referenceId); });
    if (!current || String(current.folderId || '') === String(folderId || '')) return;
    afterCurrentEditorSaved('references', function () {
      var item = ((state.referenceLibrary || {}).items || []).find(function (entry) { return String(entry.id) === String(referenceId); });
      if (!item) return;
      var payload = Object.assign({}, item, { action: 'save', folderId: String(folderId || '') });
      return api('/api/references', { method: 'POST', body: JSON.stringify(payload) }).then(function (res) {
        if (!res.ok) { toast(res.error || '移动文献失败'); return; }
        state.referenceLibrary = res.referenceLibrary;
        state.referenceFolderId = folderId ? String(folderId) : 'unfiled';
        state.referenceCollapsedFolders[state.referenceFolderId] = false;
        state.referenceId = String(referenceId);
        state.referenceSelectedIds = state.referenceSelectedIds.filter(function (id) { return String(id) !== String(referenceId); });
        renderReferenceLibrary();
        var destination = folderId ? ((state.referenceLibrary.folders || []).find(function (folder) { return String(folder.id) === String(folderId); }) || {}).name : '未分类';
        toast('已移动到“' + (destination || '文件夹') + '”');
      }).catch(function (error) { toast(error.message || '移动文献失败'); });
    });
  }
  function moveSelectedReferencesToFolder() {
    var selectedIds = state.referenceSelectedIds.map(String), folderId = String($('#refBulkFolder').value || '');
    var items = (state.referenceLibrary || {}).items || [];
    var movingIds = selectedIds.filter(function (id) { var item = items.find(function (entry) { return String(entry.id) === id; }); return item && String(item.folderId || '') !== folderId; });
    if (!selectedIds.length) { toast('请先勾选要移动的文献'); return; }
    if (!movingIds.length) { toast('所选文献已经都在目标文件夹中'); return; }
    var button = $('#refBulkMove'); button.disabled = true; button.textContent = '正在移动…';
    afterCurrentEditorSaved('references', function () {
      return api('/api/references', { method: 'POST', body: JSON.stringify({ action: 'bulk-move', ids: movingIds, folderId: folderId }) }).then(function (res) {
        if (!res.ok) throw new Error(res.error || '批量移动失败');
        state.referenceLibrary = res.referenceLibrary;
        state.referenceSelectedIds = [];
        state.referenceFolderId = folderId || 'unfiled';
        state.referenceCollapsedFolders[state.referenceFolderId] = false;
        state.referenceId = movingIds[0];
        renderReferenceLibrary();
        toast('已将 ' + res.movedCount + ' 篇文献移动到“' + (folderId ? (((state.referenceLibrary.folders || []).find(function (folder) { return String(folder.id) === folderId; }) || {}).name || '文件夹') : '未分类') + '”');
      }).catch(function (error) { toast(error.message || '批量移动失败'); });
    }).finally(function () { button.disabled = false; button.textContent = '批量移动'; });
  }
  function renameReferenceFolder(id) {
    var folder = ((state.referenceLibrary || {}).folders || []).find(function (entry) { return String(entry.id) === String(id); });
    if (!folder) return;
    var name = prompt('重命名文件夹：', folder.name || '');
    if (!name || !name.trim() || name.trim() === folder.name) return;
    afterCurrentEditorSaved('references', function () { return api('/api/references', { method: 'POST', body: JSON.stringify({ action: 'folder-rename', id: id, name: name.trim() }) }).then(function (res) {
      if (!res.ok) { toast(res.error || '重命名失败'); return; }
      state.referenceLibrary = res.referenceLibrary; renderReferenceLibrary(); toast('文件夹已重命名');
    }).catch(function (error) { toast(error.message || '重命名失败'); }); });
  }
  function deleteReferenceFolder(id) {
    var folder = ((state.referenceLibrary || {}).folders || []).find(function (entry) { return String(entry.id) === String(id); });
    if (!folder || !confirm('删除文件夹“' + (folder.name || '未命名文件夹') + '”？其中的文献会保留并移入“未分类”。')) return;
    afterCurrentEditorSaved('references', function () { return api('/api/references', { method: 'POST', body: JSON.stringify({ action: 'folder-delete', id: id }) }).then(function (res) {
      if (!res.ok) { toast(res.error || '删除文件夹失败'); return; }
      state.referenceLibrary = res.referenceLibrary;
      if (String(state.referenceFolderId) === String(id)) { state.referenceFolderId = 'unfiled'; state.referenceCollapsedFolders.unfiled = false; state.referenceId = null; }
      renderReferenceLibrary(); toast('文件夹已删除，文献已保留在未分类');
    }).catch(function (error) { toast(error.message || '删除文件夹失败'); }); });
  }
  function renderReferenceLibrary() {
    var library = state.referenceLibrary || { items: [], trash: [], folders: [] }, items = library.items || [], trash = library.trash || [], list = $('#refList');
    library.folders = Array.isArray(library.folders) ? library.folders : [];
    $('#refTrash').textContent = state.referenceTrashOpen ? '返回文献库' : '回收站' + (trash.length ? ' (' + trash.length + ')' : '');
    if (state.referenceTrashOpen) {
      $('#refFolderNew').disabled = true; $('#refFolderNew').hidden = true;
      $('#refFolderAll').hidden = true;
      $('#refFolderCreateForm').hidden = true;
      state.referenceSelectedIds = []; $('#refBulkBar').hidden = true;
      $('#refFolders').hidden = true; list.hidden = false;
      $('#refBibliographyCount').textContent = '回收站内容不参与导出';
      $('#refQualityAudit').hidden = true;
      $('#refUnmerge').hidden = true;
    }
    if (state.referenceTrashOpen) {
      list.innerHTML = recycleBinToolbar('reference', '文献与引用', trash.length) + (trash.length ? trash.map(function (entry) { return '<div class="ref-trash-row"><div><b>' + escapeHtml((entry.item || {}).title || '未命名文献') + '</b><span>' + escapeHtml(entry.deletedAt || '') + '</span></div><div><button type="button" data-ref-restore="' + entry.id + '">恢复</button><button type="button" data-ref-purge="' + entry.id + '">彻底删除</button></div></div>'; }).join('') : '<div class="ref-empty">回收站为空</div>');
      referenceFields().forEach(function (id) { $('#' + id).value = ''; $('#' + id).disabled = true; }); $('#refDelete').hidden = true; renderReferencePreview(); renderProjectBacklinks('reference', null, $('.ref-editor')); return;
    }
    $('#refFolderNew').disabled = false; $('#refFolderNew').hidden = false;
    $('#refFolderAll').hidden = false;
    $('#refFolders').hidden = false; list.hidden = true; list.innerHTML = '';
    renderReferenceFolders();
    var visible = filteredReferenceItems();
    var exportableCount = visible.filter(function (item) { return !item.mergedInto; }).length;
    var mergedCount = visible.length - exportableCount;
    $('#refBibliographyCount').textContent = '当前筛选：' + exportableCount + ' 篇可导出' + (mergedCount ? ' · ' + mergedCount + ' 个已合并项' : '');
    $('#refShowMerged').textContent = state.referenceShowMerged ? '隐藏已合并项' : '显示已合并项';
    if (!visible.some(function (item) { return String(item.id) === String(state.referenceId); })) state.referenceId = visible[0] ? visible[0].id : null;
    var active = activeReference();
    $('#refProject').innerHTML = '<option value="">未关联</option>' + ((state.researchProjects && state.researchProjects.projects) || []).map(function (project) { return '<option value="' + project.id + '">' + escapeHtml(project.title || '未命名项目') + '</option>'; }).join('');
    $('#refKnowledge').innerHTML = '<option value="">未关联</option>' + ((state.knowledgeBase && state.knowledgeBase.docs) || []).map(function (doc) { return '<option value="' + doc.id + '">' + escapeHtml(doc.title || '未命名文档') + '</option>'; }).join('');
    $('#refFolder').innerHTML = '<option value="">未分类</option>' + (library.folders || []).map(function (folder) { return '<option value="' + escapeHtml(String(folder.id)) + '">' + escapeHtml(folder.name || '未命名文件夹') + '</option>'; }).join('');
    referenceFields().forEach(function (id) { $('#' + id).disabled = !active; }); $('#refDelete').hidden = !active; $('#refUnmerge').hidden = !(active && active.mergedInto);
    $('#refTitle').value = active ? active.title || '' : ''; $('#refAuthors').value = active ? active.authors || '' : ''; $('#refYear').value = active ? active.year || '' : ''; $('#refType').value = active ? active.type || '期刊论文' : '期刊论文'; $('#refSource').value = active ? active.source || '' : ''; $('#refLocator').value = active ? active.locator || '' : ''; $('#refTags').value = active ? active.tags || '' : ''; $('#refDoi').value = active ? active.doi || '' : ''; $('#refUrl').value = active ? active.url || '' : ''; $('#refFolder').value = active ? String(active.folderId || '') : ''; $('#refAbstract').value = active ? active.abstract || '' : ''; $('#refKeywords').value = active ? active.keywords || '' : ''; $('#refAbstractSource').textContent = active && active.abstractSource ? '来源：' + active.abstractSource : ''; $('#refKeywordsSource').textContent = active && active.keywordsSource ? '来源：' + active.keywordsSource : ''; $('#refProject').value = active ? String(active.projectId || '') : ''; $('#refKnowledge').value = active ? String(active.knowledgeDocId || '') : ''; $('#refNotes').value = active ? active.notes || '' : '';
    renderReferencePreview();
    renderProjectBacklinks('reference', active && active.id, $('.ref-editor'));
    if (state.referenceAuditEnabled) renderReferenceQualityAudit();
  }
  function filteredReferenceItems() {
    var items = (state.referenceLibrary && state.referenceLibrary.items) || [], needle = (state.referenceQuery || '').trim().toLowerCase();
    return items.filter(function (item) {
      var content = [item.title, item.authors, item.tags, item.source, item.doi].join(' ').toLowerCase();
      var folderFilter = state.referenceFolderId || 'all';
      var folderMatches = folderFilter === 'all' || (folderFilter === 'unfiled' ? !String(item.folderId || '') : String(item.folderId || '') === String(folderFilter));
      return folderMatches && (state.referenceShowMerged || !item.mergedInto) && (!needle || content.indexOf(needle) >= 0) && (state.referenceTypeFilter === 'all' || item.type === state.referenceTypeFilter);
    });
  }
  function referenceBibliographyItems() {
    var items = filteredReferenceItems().filter(function (item) { return !item.mergedInto; }).slice();
    if (state.referenceCitationStyle !== 'gb7714-numeric') {
      items.sort(function (left, right) {
        var a = String(left.authors || '作者未知').split(/[；;]+/)[0].trim();
        var b = String(right.authors || '作者未知').split(/[；;]+/)[0].trim();
        return a.localeCompare(b, 'zh-CN', { sensitivity: 'base' }) || String(left.year || '').localeCompare(String(right.year || '')) || String(left.title || '').localeCompare(String(right.title || ''), 'zh-CN');
      });
    }
    return items;
  }
  function copyFilteredReferenceBibliography() {
    var items = referenceBibliographyItems();
    if (!items.length) { toast('当前筛选下没有可导出的文献'); return; }
    copyReference(items.map(referenceCitation).join('\n\n'), '参考文献表（' + items.length + ' 篇）');
  }
  function downloadFilteredReferenceBibliography() {
    var items = referenceBibliographyItems();
    if (!items.length) { toast('当前筛选下没有可导出的文献'); return; }
    var blob = new Blob([items.map(referenceCitation).join('\n\n') + '\n'], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob), anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = '参考文献表-' + new Date().toISOString().slice(0, 10) + '.txt';
    document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
    toast('已下载参考文献表（' + items.length + ' 篇）');
  }
  function downloadReferenceMetadata(format) {
    var items = referenceBibliographyItems();
    if (!items.length) { toast('当前文件夹和筛选条件下没有可导出的文献'); return; }
    var exporter = window.AcademicReferenceExport;
    if (!exporter) { toast('导出组件尚未加载，请刷新页面后重试'); return; }
    var extension = format === 'ris' ? 'ris' : 'bib';
    var content = format === 'ris' ? exporter.toRis(items) : exporter.toBibtex(items);
    var folderName = '全部文献';
    if (state.referenceFolderId === 'unfiled') folderName = '未分类';
    else if (state.referenceFolderId !== 'all') folderName = (((state.referenceLibrary || {}).folders || []).find(function (folder) { return String(folder.id) === String(state.referenceFolderId); }) || {}).name || '文献库';
    var blob = new Blob([format === 'ris' ? '\uFEFF' + content : content], { type: format === 'ris' ? 'application/x-research-info-systems;charset=utf-8' : 'application/x-bibtex;charset=utf-8' });
    var url = URL.createObjectURL(blob), anchor = document.createElement('a');
    anchor.href = url; anchor.download = exporter.filename(folderName, extension);
    document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
    toast('已导出 ' + items.length + ' 篇文献（' + extension.toUpperCase() + '）');
  }
  function normalizeReferenceDoi(value) {
    return String(value || '').trim().replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '').replace(/[\s?#].*$/, '').toLowerCase();
  }
  function normalizeReferenceTitle(value) {
    return String(value || '').toLocaleLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '').trim();
  }
  function findReferenceDuplicates(items) {
    var parent = items.map(function (_, index) { return index; });
    function root(index) { while (parent[index] !== index) { parent[index] = parent[parent[index]]; index = parent[index]; } return index; }
    function join(left, right) { var a = root(left), b = root(right); if (a !== b) parent[b] = a; }
    var buckets = Object.create(null);
    items.forEach(function (item, index) {
      var doi = normalizeReferenceDoi(item.doi), title = normalizeReferenceTitle(item.title), year = String(item.year || '').replace(/\D/g, '').slice(0, 4);
      var keys = [];
      if (doi) keys.push('doi:' + doi);
      if (title.length >= 8 && year) keys.push('title-year:' + title + ':' + year);
      keys.forEach(function (key) { if (buckets[key] != null) join(index, buckets[key]); else buckets[key] = index; });
    });
    var groups = Object.create(null);
    items.forEach(function (item, index) { var key = root(index); (groups[key] || (groups[key] = [])).push(item); });
    return Object.keys(groups).map(function (key) { return groups[key]; }).filter(function (group) { return group.length > 1; });
  }
  function missingReferenceFields(item) {
    var missing = [];
    if (!String(item.title || '').trim()) missing.push('标题');
    if (!String(item.authors || '').trim()) missing.push('作者');
    if (!String(item.year || '').trim()) missing.push('年份');
    if (['期刊论文', '书籍', '会议论文', '报告'].indexOf(item.type) >= 0 && !String(item.source || '').trim()) missing.push('期刊/出版社');
    if (item.type === '网页' && !String(item.url || '').trim()) missing.push('网页链接');
    return missing;
  }
  function renderReferenceQualityAudit() {
    var panel = $('#refQualityAudit');
    if (!panel || state.referenceTrashOpen) return;
    var items = filteredReferenceItems().filter(function (item) { return !item.mergedInto; }), duplicates = findReferenceDuplicates(items);
    state.referenceAuditGroups = duplicates;
    var incomplete = items.map(function (item) { return { item: item, missing: missingReferenceFields(item) }; }).filter(function (entry) { return entry.missing.length; });
    var duplicateHtml = duplicates.length ? duplicates.map(function (group) {
      var groupIndex = duplicates.indexOf(group);
      return '<li class="ref-audit-duplicate"><strong>第 ' + (groupIndex + 1) + ' 组 · 选择要保留的主条目</strong><div class="ref-merge-choices">' + group.map(function (item, itemIndex) { return '<label><input type="radio" name="ref-merge-primary-' + groupIndex + '" value="' + escapeHtml(String(item.id)) + '"' + (itemIndex === 0 ? ' checked' : '') + '><span>' + escapeHtml(item.title || '未命名文献') + ' · ' + escapeHtml(item.authors || '作者待补充') + ' · ' + escapeHtml(item.year || '年份待补充') + '</span><button type="button" data-ref-audit-id="' + escapeHtml(String(item.id)) + '">查看</button></label>'; }).join('') + '</div><button type="button" class="ref-audit-merge" data-ref-audit-merge="' + groupIndex + '">将本组合并到所选主条目</button></li>';
    }).join('') : '<li class="ref-audit-clean">未发现重复项</li>';
    var incompleteHtml = incomplete.length ? incomplete.map(function (entry) {
      return '<li><button type="button" data-ref-audit-id="' + escapeHtml(String(entry.item.id)) + '">' + escapeHtml(entry.item.title || '未命名文献') + '</button><span>缺少：' + escapeHtml(entry.missing.join('、')) + '</span></li>';
    }).join('') : '<li class="ref-audit-clean">关键字段完整</li>';
    panel.innerHTML = '<div class="ref-audit-head"><strong>质量检查</strong><span>' + items.length + ' 篇 · ' + duplicates.length + ' 组疑似重复 · ' + incomplete.length + ' 篇缺少关键字段</span></div><p>范围与当前搜索、类型筛选一致。合并会保留原条目为可恢复别名，不删除其附件或关联；主条目已有字段优先，空字段按组内顺序补齐。</p><div class="ref-audit-columns"><section><h4>疑似重复</h4><ul>' + duplicateHtml + '</ul></section><section><h4>缺少关键字段</h4><ul>' + incompleteHtml + '</ul></section></div>';
    panel.hidden = false;
  }
  function mergeReferenceAuditGroup(groupIndex) {
    var group = state.referenceAuditGroups[groupIndex];
    if (!group || group.length < 2) { toast('这组记录已变化，请重新检查'); return; }
    var choice = $('#refQualityAudit').querySelector('input[name="ref-merge-primary-' + groupIndex + '"]:checked');
    var primary = group.filter(function (item) { return choice && String(item.id) === String(choice.value); })[0];
    if (!primary) { toast('请先选择合并后保留的主条目'); return; }
    var duplicates = group.filter(function (item) { return String(item.id) !== String(primary.id); });
    var conflictFields = { title: '标题', authors: '作者', year: '年份', type: '类型', source: '期刊/出版社', locator: '卷期/页码', doi: 'DOI', url: '原文链接', projectId: '关联项目', knowledgeDocId: '关联知识库' };
    var conflicts = Object.keys(conflictFields).filter(function (key) {
      var base = String(primary[key] || '').trim();
      return base && duplicates.some(function (item) { var other = String(item[key] || '').trim(); return other && other.toLowerCase() !== base.toLowerCase(); });
    }).map(function (key) { return conflictFields[key]; });
    var message = '将 ' + duplicates.length + ' 篇重复项并入：' + (primary.title || '未命名文献') + '。\n\n主条目优先；主条目为空时按列表顺序补入首个非空值。标签和阅读笔记合并。原重复项完整保留为“已并入”别名，可恢复独立状态；附件、项目关联和知识库关联仍留在原条目上。';
    if (conflicts.length) message += '\n\n字段存在差异（主条目值优先）：' + conflicts.join('、');
    if (!confirm(message)) return;
    afterCurrentEditorSaved('references', function () {
      return api('/api/references', { method: 'POST', body: JSON.stringify({ action: 'merge-duplicates', primaryId: primary.id, duplicateIds: duplicates.map(function (item) { return item.id; }) }) }).then(function (res) {
        if (!res.ok) throw new Error(res.error || '合并失败');
        state.referenceLibrary = res.referenceLibrary;
        state.referenceId = primary.id;
        state.referenceShowMerged = true;
        renderReferenceLibrary();
        toast('已合并 ' + Number(res.mergedCount || duplicates.length) + ' 篇；原条目仍可恢复');
      }).catch(function (error) { toast(error.message || '合并失败，请重试'); });
    });
  }
  function unmergeReference(id) {
    var active = activeReference();
    if (!active || !active.mergedInto || String(active.id) !== String(id)) { toast('请选择一条已合并的文献'); return; }
    if (!confirm('将此条目恢复为独立文献？主条目中已补入的字段不会回滚，原附件和关联保持不变。')) return;
    api('/api/references', { method: 'POST', body: JSON.stringify({ action: 'unmerge', id: id }) }).then(function (res) {
      if (!res.ok) throw new Error(res.error || '恢复失败');
      state.referenceLibrary = res.referenceLibrary;
      renderReferenceLibrary();
      toast('已恢复为独立文献');
    }).catch(function (error) { toast(error.message || '恢复失败，请重试'); });
  }
  function readReferencePayload() { return { action: 'save', id: state.referenceId, title: $('#refTitle').value, authors: $('#refAuthors').value, year: $('#refYear').value, type: $('#refType').value, source: $('#refSource').value, locator: $('#refLocator').value, tags: $('#refTags').value, doi: $('#refDoi').value, url: $('#refUrl').value, folderId: $('#refFolder').value, abstract: $('#refAbstract').value, keywords: $('#refKeywords').value, abstractSource: $('#refAbstractSource').textContent.replace(/^来源：/, ''), keywordsSource: $('#refKeywordsSource').textContent.replace(/^来源：/, ''), projectId: $('#refProject').value, knowledgeDocId: $('#refKnowledge').value, notes: $('#refNotes').value }; }
  function persistReference(body, automatic) { return api('/api/references', { method: 'POST', body: JSON.stringify(body) }).then(function (res) { if (!res.ok) throw new Error(res.error || '保存失败'); state.referenceLibrary = res.referenceLibrary; if (!automatic) { renderReferenceLibrary(); toast('文献已同步保存'); } }); }
  function queueReferenceAutoSave() { if (!state.referenceId || state.referenceTrashOpen) return; var body = readReferencePayload(); renderReferencePreview(); if (state.referenceAuditEnabled) renderReferenceQualityAudit(); queueAutoSave('reference:' + body.id, body, persistReference); }
  function saveReference() { if (!state.referenceId) return; return saveImmediately('reference:' + state.referenceId, readReferencePayload(), persistReference); }
  function newReference() { return afterCurrentEditorSaved('references', function () { var folderId = ['all', 'unfiled'].indexOf(state.referenceFolderId) >= 0 ? '' : state.referenceFolderId; return api('/api/references', { method: 'POST', body: JSON.stringify({ action: 'create', folderId: folderId }) }).then(function (res) { if (!res.ok) { toast(res.error || '新建失败'); return false; } state.referenceLibrary = res.referenceLibrary; state.referenceTrashOpen = false; if (state.referenceFolderId === 'all') state.referenceFolderId = 'unfiled'; state.referenceCollapsedFolders[state.referenceFolderId] = false; state.referenceId = res.referenceLibrary.items[0].id; renderReferenceLibrary(); $('#refTitle').focus(); return true; }); }); }
  function trashReference() { if (!state.referenceId || !confirm('确定将此文献移入回收站吗？')) return; api('/api/references', { method: 'POST', body: JSON.stringify({ action: 'trash', id: state.referenceId }) }).then(function (res) { if (!res.ok) { toast(res.error || '移入回收站失败'); return; } state.referenceLibrary = res.referenceLibrary; state.referenceId = null; renderReferenceLibrary(); toast('文献已移入回收站'); }); }
  function restoreReference(id) { api('/api/references', { method: 'POST', body: JSON.stringify({ action: 'restore', id: id }) }).then(function (res) { if (res.ok) { state.referenceLibrary = res.referenceLibrary; renderReferenceLibrary(); } }); }
  function purgeReference(id) { if (!confirm('确定彻底删除这篇文献吗？此操作无法恢复。')) return; api('/api/references', { method: 'POST', body: JSON.stringify({ action: 'purge', id: id }) }).then(function (res) { if (res.ok) { state.referenceLibrary = res.referenceLibrary; renderReferenceLibrary(); } }); }
  function copyReference(value, label) { if (!value) { toast('暂无可复制内容'); return; } if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(value).then(function () { toast(label + '已复制'); }); else { var area = document.createElement('textarea'); area.value = value; document.body.appendChild(area); area.select(); document.execCommand('copy'); area.remove(); toast(label + '已复制'); } }
  function importReferenceBibtex() { var raw = prompt('粘贴一条 BibTeX 文献：'); if (!raw || !raw.trim()) return; var fields = {}; raw.replace(/(\w+)\s*=\s*[{"]([^}"]+)[}"]/g, function (_, key, value) { fields[key.toLowerCase()] = value.trim(); return _; }); if (!fields.title) { toast('未识别到 BibTeX 标题'); return; } newReference().then(function (created) { if (!created) return; $('#refTitle').value = fields.title || ''; $('#refAuthors').value = fields.author || ''; $('#refYear').value = fields.year || ''; $('#refSource').value = fields.journal || fields.booktitle || fields.publisher || fields.institution || ''; $('#refLocator').value = [fields.volume, fields.number ? '(' + fields.number + ')' : '', fields.pages].filter(Boolean).join(', '); $('#refDoi').value = fields.doi || ''; $('#refUrl').value = fields.url || ''; queueReferenceAutoSave(); }); }
  function referenceDoiProposals(reference, metadata, auxiliary) {
    auxiliary = auxiliary || {};
    var proposed = {}, title = (metadata.title || [])[0] || '', authors = (metadata.author || []).map(function (author) { return [author.family, author.given].filter(Boolean).join(', '); }).filter(Boolean).join('; ');
    var dates = [metadata.published, metadata.issued, metadata.created], dateParts = [];
    for (var dateIndex = 0; dateIndex < dates.length && !dateParts.length; dateIndex += 1) dateParts = ((dates[dateIndex] || {})['date-parts'] || [[]])[0] || [];
    var year = dateParts[0] ? String(dateParts[0]) : '';
    var source = (metadata['container-title'] || [])[0] || metadata.publisher || '', locator = [metadata.volume, metadata.issue ? '(' + metadata.issue + ')' : '', metadata.page].filter(Boolean).join(', '), url = metadata.URL || '';
    if ((!String(reference.title || '').trim() || reference.title === '未命名文献') && title) proposed.title = title;
    if (!String(reference.authors || '').trim() && authors) proposed.authors = authors;
    if (!String(reference.year || '').trim() && year) proposed.year = year;
    if (!String(reference.source || '').trim() && source) proposed.source = source;
    if (!String(reference.locator || '').trim() && locator) proposed.locator = locator;
    if (!String(reference.url || '').trim() && url) proposed.url = url;
    if (!String(reference.abstract || '').trim() && auxiliary.abstract) { proposed.abstract = auxiliary.abstract; proposed.abstractSource = auxiliary.abstractSource || ''; }
    if (!String(reference.keywords || '').trim() && auxiliary.keywords) { proposed.keywords = auxiliary.keywords; proposed.keywordsSource = auxiliary.keywordsSource || ''; }
    return proposed;
  }
  function openAlexAbstractText(invertedIndex) {
    if (!invertedIndex || typeof invertedIndex !== 'object') return '';
    var words = [];
    Object.keys(invertedIndex).forEach(function (word) { (Array.isArray(invertedIndex[word]) ? invertedIndex[word] : []).forEach(function (position) { if (Number.isInteger(position) && position >= 0 && position < 20000) words[position] = word; }); });
    return words.filter(function (word) { return typeof word === 'string'; }).join(' ').replace(/\s+([,.;:!?])/g, '$1').trim();
  }
  async function fetchReferenceAbstractAndKeywords(doi, requester, signal) {
    var normalizedDoi = normalizeReferenceDoi(doi), semanticAbstract = '', openAlexAbstract = '', keywords = '';
    var semanticRequest = (async function () {
      try {
        var response = await requester('https://api.semanticscholar.org/graph/v1/paper/' + encodeURIComponent('DOI:' + normalizedDoi) + '?fields=abstract,externalIds', { signal: signal });
        if (!response.ok) return;
        var paper = await response.json(), reportedDoi = normalizeReferenceDoi(((paper || {}).externalIds || {}).DOI);
        if ((!reportedDoi || reportedDoi === normalizedDoi) && paper && typeof paper.abstract === 'string') semanticAbstract = paper.abstract.trim();
      } catch (_) {}
    })();
    var openAlexRequest = (async function () {
      try {
        var response = await requester('https://api.openalex.org/works/doi:' + encodeURIComponent(normalizedDoi) + '?select=doi,abstract_inverted_index,keywords', { signal: signal });
        if (!response.ok) return;
        var work = await response.json(), reportedDoi = normalizeReferenceDoi((work || {}).doi);
        if (reportedDoi && reportedDoi !== normalizedDoi) return;
        openAlexAbstract = openAlexAbstractText(work && work.abstract_inverted_index);
        keywords = (work && Array.isArray(work.keywords) ? work.keywords : []).map(function (entry) { return String((entry || {}).display_name || '').trim(); }).filter(Boolean).slice(0, 5).join('；');
      } catch (_) {}
    })();
    await Promise.all([semanticRequest, openAlexRequest]);
    return { abstract: semanticAbstract || openAlexAbstract, abstractSource: semanticAbstract ? 'Semantic Scholar' : openAlexAbstract ? 'OpenAlex（倒排索引重建）' : '', keywords: keywords, keywordsSource: keywords ? 'OpenAlex（算法主题词，并非作者原始关键词）' : '' };
  }
  function renderReferenceDoiBatchProgress(current, total) {
    var panel = $('#refDoiBatchPreview');
    panel.innerHTML = '<div class="ref-doi-batch-head"><strong>正在查询 DOI 元数据</strong><span>第 ' + current + '/' + total + ' 篇；单篇超时后会自动跳过</span></div><div class="ref-doi-batch-progress"><span style="width:' + Math.round(current / total * 100) + '%"></span></div><div class="ref-doi-batch-actions"><button type="button" data-ref-doi-batch-stop>停止查询</button></div>';
    panel.hidden = false;
  }
  function renderReferenceDoiBatchPreview(failures, stopped) {
    var panel = $('#refDoiBatchPreview'), fieldLabels = { title: '标题', authors: '作者', year: '年份', source: '期刊/出版社', locator: '卷期/页码', url: '原文链接', abstract: '摘要', keywords: '关键词' };
    var entries = state.referenceDoiBatchEntries;
    var rows = entries.map(function (entry) {
      var changes = Object.keys(entry.fields).filter(function (key) { return ['abstractSource', 'keywordsSource'].indexOf(key) < 0; }).map(function (key) { var sourceKey = key === 'abstract' ? 'abstractSource' : key === 'keywords' ? 'keywordsSource' : ''; var source = sourceKey && entry.fields[sourceKey] ? ' <small>（' + escapeHtml(entry.fields[sourceKey]) + '）</small>' : ''; var value = key === 'abstract' ? String(entry.fields[key]).slice(0, 520) + (String(entry.fields[key]).length > 520 ? '…' : '') : entry.fields[key]; return '<li><b>' + escapeHtml(fieldLabels[key] || key) + '：</b>' + escapeHtml(value) + source + '</li>'; }).join('');
      return '<label class="ref-doi-batch-item"><input type="checkbox" data-ref-doi-batch-id="' + escapeHtml(String(entry.id)) + '" checked><span><strong>' + escapeHtml(entry.title || '未命名文献') + '</strong><small>DOI：' + escapeHtml(entry.doi) + '</small><ul>' + changes + '</ul></span></label>';
    }).join('');
    var failureHtml = failures && failures.length ? '<p class="ref-doi-batch-errors">' + failures.length + ' 篇未能查询：' + escapeHtml(failures.slice(0, 5).join('、')) + (failures.length > 5 ? '等' : '') + '</p>' : '';
    panel.innerHTML = '<div class="ref-doi-batch-head"><strong>DOI 补全预览' + (stopped ? '（已停止）' : '') + '</strong><span>仅补空白字段，不覆盖已有内容；共找到 ' + entries.length + ' 篇可补全</span></div>' + failureHtml + (rows ? '<div class="ref-doi-batch-list">' + rows + '</div><div class="ref-doi-batch-actions"><button type="button" data-ref-doi-batch-cancel>取消</button><button type="button" data-ref-doi-batch-apply>应用勾选项</button></div>' : '<p class="ref-doi-batch-empty">没有查到可补充的字段。</p><div class="ref-doi-batch-actions"><button type="button" data-ref-doi-batch-cancel>关闭</button></div>');
    panel.hidden = false;
  }
  async function fetchReferenceDoiBatch() {
    if (state.referenceTrashOpen) { toast('请先返回文献库'); return; }
    var candidates = filteredReferenceItems().filter(function (item) { return !item.mergedInto && normalizeReferenceDoi(item.doi) && (!String(item.title || '').trim() || item.title === '未命名文献' || !String(item.authors || '').trim() || !String(item.year || '').trim() || !String(item.source || '').trim() || !String(item.locator || '').trim() || !String(item.url || '').trim() || !String(item.abstract || '').trim() || !String(item.keywords || '').trim()); });
    if (!candidates.length) { toast('当前筛选中没有带 DOI 且缺少信息的文献'); return; }
    if (candidates.length > 20) toast('本次先查询前 20 篇；可缩小筛选范围后继续');
    candidates = candidates.slice(0, 20);
    var button = $('#refBatchDoi'), requester = window.__nativeFetch || window.fetch.bind(window), failures = [];
    var batchController = new AbortController(); state.referenceDoiBatchController = batchController;
    button.disabled = true; state.referenceDoiBatchEntries = []; renderReferenceDoiBatchProgress(0, candidates.length);
    try {
      for (var index = 0; index < candidates.length; index += 1) {
        if (batchController.signal.aborted) break;
        var reference = candidates[index]; button.textContent = '查询中 ' + (index + 1) + '/' + candidates.length; renderReferenceDoiBatchProgress(index + 1, candidates.length);
        var requestController = new AbortController(), timedOut = false;
        var timeoutId = setTimeout(function (controller) { return function () { timedOut = true; controller.abort(); }; }(requestController), 10000);
        var cancelCurrentRequest = function (controller) { return function () { controller.abort(); }; }(requestController);
        batchController.signal.addEventListener('abort', cancelCurrentRequest, { once: true });
        try {
          var doi = normalizeReferenceDoi(reference.doi);
          var crossrefPromise = requester('https://api.crossref.org/works/' + encodeURIComponent(doi), { signal: requestController.signal }).then(function (response) { return response.ok ? response.json() : null; }).catch(function () { return null; });
          var auxiliaryPromise = fetchReferenceAbstractAndKeywords(doi, requester, requestController.signal);
          var results = await Promise.all([crossrefPromise, auxiliaryPromise]), result = results[0], auxiliary = results[1];
          var fields = referenceDoiProposals(reference, result && result.message || {}, auxiliary);
          if (Object.keys(fields).length) state.referenceDoiBatchEntries.push({ id: reference.id, title: reference.title, doi: reference.doi, fields: fields });
          else failures.push((reference.title || reference.doi) + '（未找到可补充数据）');
        } catch (_) { if (!batchController.signal.aborted) failures.push((reference.title || reference.doi) + (timedOut ? '（超时）' : '（查询失败）')); }
        finally { clearTimeout(timeoutId); batchController.signal.removeEventListener('abort', cancelCurrentRequest); }
        if (index < candidates.length - 1) await new Promise(function (resolve) { setTimeout(resolve, 300); });
      }
      renderReferenceDoiBatchPreview(failures, batchController.signal.aborted);
    } finally { state.referenceDoiBatchController = null; button.disabled = false; button.textContent = '批量补全文献信息'; }
  }
  function applyReferenceDoiBatch() {
    var panel = $('#refDoiBatchPreview'), selectedIds = Array.from(panel.querySelectorAll('[data-ref-doi-batch-id]:checked')).map(function (input) { return input.dataset.refDoiBatchId; });
    var entries = state.referenceDoiBatchEntries.filter(function (entry) { return selectedIds.indexOf(String(entry.id)) >= 0; }).map(function (entry) { return { id: entry.id, fields: entry.fields }; });
    if (!entries.length) { toast('请至少勾选一篇文献'); return; }
    afterCurrentEditorSaved('references', function () {
      return api('/api/references', { method: 'POST', body: JSON.stringify({ action: 'batch-enrich', entries: entries }) }).then(function (result) {
        if (!result.ok) throw new Error(result.error || '批量补全保存失败');
        state.referenceLibrary = result.referenceLibrary; state.referenceDoiBatchEntries = []; panel.hidden = true;
        renderReferenceLibrary(); toast('已为 ' + Number(result.updatedCount || 0) + ' 篇文献补全 ' + Number(result.filledFieldCount || 0) + ' 个空白字段');
      }).catch(function (error) { toast(error.message || '批量补全失败，请重试'); });
    });
  }
  async function fetchReferenceDoi() {
    var doi = normalizeReferenceDoi($('#refDoi').value);
    if (!doi) { toast('请先输入 DOI'); return; }
    var button = $('#refFetchDoi'), requester = window.__nativeFetch || window.fetch.bind(window), controller = new AbortController();
    button.disabled = true; button.textContent = '获取中…';
    var timeoutId = setTimeout(function () { controller.abort(); }, 10000);
    try {
      var results = await Promise.all([
        requester('https://api.crossref.org/works/' + encodeURIComponent(doi), { signal: controller.signal }).then(function (res) { return res.ok ? res.json() : null; }).catch(function () { return null; }),
        fetchReferenceAbstractAndKeywords(doi, requester, controller.signal)
      ]);
      var response = results[0], metadata = response && response.message || {};
      var current = Object.assign({}, activeReference() || {}, {
        title: $('#refTitle').value, authors: $('#refAuthors').value, year: $('#refYear').value,
        source: $('#refSource').value, locator: $('#refLocator').value, url: $('#refUrl').value,
        abstract: $('#refAbstract').value, keywords: $('#refKeywords').value
      });
      var proposed = referenceDoiProposals(current, metadata, results[1]);
      if (!Object.keys(proposed).length) throw new Error('暂未从 Crossref、Semantic Scholar 或 OpenAlex 找到可补充的空白信息');
      Object.keys(proposed).forEach(function (field) {
        if (field === 'abstractSource') $('#refAbstractSource').textContent = '来源：' + proposed[field];
        else if (field === 'keywordsSource') $('#refKeywordsSource').textContent = '来源：' + proposed[field];
        else if (field === 'abstract') $('#refAbstract').value = proposed[field];
        else if (field === 'keywords') $('#refKeywords').value = proposed[field];
        else if (Object.prototype.hasOwnProperty.call({ title: 1, authors: 1, year: 1, source: 1, locator: 1, url: 1 }, field)) {
          var fieldIds = { title: 'refTitle', authors: 'refAuthors', year: 'refYear', source: 'refSource', locator: 'refLocator', url: 'refUrl' };
          if (!String($('#' + fieldIds[field]).value || '').trim() || (field === 'title' && $('#' + fieldIds[field]).value === '未命名文献')) $('#' + fieldIds[field]).value = proposed[field];
        }
      });
      queueReferenceAutoSave();
      toast(Object.keys(proposed).length ? '已补全 DOI 元数据；摘要与关键词按来源标注' : '未找到可补充的空白字段');
    } catch (error) { toast(error.name === 'AbortError' ? '查询超时，请稍后重试' : error.message || 'DOI 自动补全失败，请手动填写'); }
    finally { clearTimeout(timeoutId); button.disabled = false; button.textContent = 'DOI 自动补全'; }
  }

  // ===== 研究项目：以稳定记录 ID 关联现有内容，不复制正文 =====
  var projectLinkTypes = { paper: '论文管线', reference: '文献与引用', variable: '变量库', knowledge: '知识库', note: '公众号笔记' };
  function normalizedProjectLinks(links) {
    if (!Array.isArray(links)) return [];
    return links.filter(function (link) { return link && projectLinkTypes[link.type] && typeof link.id === 'string' && link.id; });
  }
  function publishPaperProjectLinks() {
    var frame = $('.research-hub-frame');
    if (!frame || !frame.contentWindow) return;
    frame.contentWindow.postMessage({
      type: 'academic-research-hub-project-links',
      projects: ((state.researchProjects || {}).projects || []).map(function (project) {
        return { id: project.id, title: project.title || '未命名项目', links: normalizedProjectLinks(project.links).filter(function (link) { return link.type === 'paper'; }) };
      })
    }, location.origin);
  }
  function projectPaperTargets() {
    var cards, fields;
    try { cards = JSON.parse(localStorage.getItem('research-hub-cards-v1') || '{}') || {}; fields = JSON.parse(localStorage.getItem('research-hub-fields-v1') || '{}') || {}; } catch (_) { return []; }
    var results = [];
    [['research', '在研'], ['submitted', '在投'], ['published', '已发表']].forEach(function (kind) {
      Object.keys(((cards[kind[0]] || {}).added) || {}).forEach(function (key) {
        var paper = Object.assign({}, cards[kind[0]].added[key], fields[key] || {});
        results.push({ id: key, kind: kind[0], title: kind[1] + ' · ' + (paper.title || paper.doi || '未命名论文'), item: paper });
      });
    });
    return results;
  }
  function projectLinkTargets(type) {
    if (type === 'paper') return projectPaperTargets();
    var source = type === 'reference' ? (state.referenceLibrary || {}).items : type === 'variable' ? (state.variableLibrary || {}).items : type === 'knowledge' ? (state.knowledgeBase || {}).docs : type === 'note' ? (state.noteStudio || {}).notes : [];
    return (source || []).map(function (item) { return { id: String(item.id), title: item.title || item.name || '未命名记录', item: item }; });
  }
  function projectLinksFor(project) {
    var links = normalizedProjectLinks(project && project.links).map(function (link) { return { type: link.type, id: link.id, implicit: false }; });
    ((state.referenceLibrary || {}).items || []).forEach(function (reference) {
      if (String(reference.projectId || '') !== String(project && project.id)) return;
      if (!links.some(function (link) { return link.type === 'reference' && link.id === String(reference.id); })) links.push({ type: 'reference', id: String(reference.id), implicit: true });
    });
    return links;
  }
  function renderProjectLinkControls(project) {
    var type = state.projectLinkType || 'paper';
    if (!projectLinkTypes[type]) type = 'paper';
    $('#projectLinkType').value = type;
    var targets = projectLinkTargets(type);
    $('#projectLinkTarget').innerHTML = '<option value="">' + (targets.length ? '选择一条记录' : '此模块暂无记录') + '</option>' + targets.map(function (target) { return '<option value="' + escapeHtml(target.id) + '">' + escapeHtml(target.title) + '</option>'; }).join('');
    $('#projectLinkType').disabled = !project;
    $('#projectLinkTarget').disabled = !project || !targets.length;
    $('#projectLinkAdd').disabled = !project || !targets.length;
    $('#projectLinkList').innerHTML = project ? (projectLinksFor(project).map(function (link) {
      var target = projectLinkTargets(link.type).find(function (entry) { return entry.id === link.id; });
      return '<div class="project-link-row"><span>' + escapeHtml(projectLinkTypes[link.type]) + '</span>' +
        (target ? '<button type="button" data-project-link-open="' + escapeHtml(link.type) + '" data-link-id="' + escapeHtml(link.id) + '" title="打开关联记录">' + escapeHtml(target.title) + '</button>' : '<em>原记录已删除</em>') +
        (link.implicit ? '<small title="在文献与引用中更改关联研究项目">文献关联</small>' : '<button type="button" class="project-link-remove" data-project-link-remove="' + escapeHtml(link.type) + '" data-link-id="' + escapeHtml(link.id) + '" aria-label="移除关联">×</button>') + '</div>';
    }).join('') || '<p class="project-link-empty">还没有关联记录；选择类型与记录后点击“关联”。</p>') : '';
  }
  function openPipelinePaper(kind, key, revision) {
    switchPanel('research-hub');
    var frame = $('.research-hub-frame');
    if (!frame) return;
    var send = function () { frame.contentWindow.postMessage({ type: 'academic-research-hub-open-paper', kind: kind, key: key, revision: revision || null }, location.origin); };
    if (frame.contentDocument && frame.contentDocument.readyState === 'complete') send();
    else { frame.addEventListener('load', send, { once: true }); frame.loading = 'eager'; }
  }
  function openProjectLinkedRecord(type, id) {
    if (type === 'paper') {
      var paper = projectPaperTargets().find(function (entry) { return entry.id === id; });
      if (paper) openPipelinePaper(paper.kind, paper.id);
      else toast('论文已删除或尚未加载');
      return;
    }
    var target = projectLinkTargets(type).find(function (entry) { return entry.id === id; });
    if (!target) { toast('原记录已删除或尚未加载'); return; }
    var panels = { reference: 'references', variable: 'variable-library', knowledge: 'knowledge-base', note: 'note-studio' };
    openCmdkRecord(panels[type], target.item, type === 'reference' ? 'references' : type === 'variable' ? 'variables' : type === 'knowledge' ? 'knowledge' : 'notes');
  }
  function renderProjectBacklinks(type, id, host) {
    if (!host) return;
    var node = $('.project-backlinks', host);
    if (!node) { node = document.createElement('div'); node.className = 'project-backlinks'; host.appendChild(node); }
    var projects = ((state.researchProjects || {}).projects || []).filter(function (project) {
      return projectLinksFor(project).some(function (link) { return link.type === type && link.id === String(id); });
    });
    node.innerHTML = projects.length ? '<span>关联研究项目</span>' + projects.map(function (project) {
      return '<button type="button" data-linked-project="' + escapeHtml(project.id) + '">' + escapeHtml(project.title || '未命名项目') + ' ↗</button>';
    }).join('') : '';
    node.hidden = !projects.length;
  }
  function loadResearchProjects() {
    var optional = function (url) { return api(url).catch(function () { return { ok: false }; }); };
    return Promise.all([api('/api/research-projects'), optional('/api/references'), optional('/api/variable-library'), optional('/api/knowledge-base'), optional('/api/note-studio')]).then(function (results) {
      if (!results[0].ok) { toast(results[0].error || '请先登录后使用项目管理'); return; }
      state.researchProjects = Object.assign({ projects: [], trash: [] }, results[0].researchProjects || {});
      if (results[1].ok) state.referenceLibrary = results[1].referenceLibrary;
      if (results[2].ok) state.variableLibrary = results[2].variableLibrary;
      if (results[3].ok) state.knowledgeBase = results[3].knowledgeBase;
      if (results[4].ok) state.noteStudio = results[4].noteStudio;
      if (!state.projectId && state.researchProjects.projects[0]) state.projectId = state.researchProjects.projects[0].id;
      renderResearchProjects();
      publishPaperProjectLinks();
    });
  }
  function activeResearchProject() { return (state.researchProjects.projects || []).filter(function (project) { return Number(project.id) === Number(state.projectId); })[0] || null; }
  function projectFields() { return ['projectTitle', 'projectCategory', 'projectStatus', 'projectProgress', 'projectStart', 'projectEnd', 'projectGoal', 'projectMembers', 'projectMilestones', 'projectResources']; }
  function renderResearchProjects() {
    var collection = state.researchProjects || { projects: [], trash: [] }, projects = collection.projects || [], trash = collection.trash || [], list = $('#projectList');
    $('#projectTrash').textContent = state.projectTrashOpen ? '返回项目' : '回收站' + (trash.length ? ' (' + trash.length + ')' : '');
    if (state.projectTrashOpen) { list.innerHTML = recycleBinToolbar('project', '研究项目', trash.length) + (trash.length ? trash.map(function (entry) { return '<div class="project-trash-row"><div><b>' + escapeHtml((entry.item || {}).title || '未命名项目') + '</b><span>' + escapeHtml(entry.deletedAt || '') + '</span></div><div><button type="button" data-project-restore="' + entry.id + '">恢复</button><button type="button" data-project-purge="' + entry.id + '">彻底删除</button></div></div>'; }).join('') : '<div class="project-list-empty">回收站为空</div>'); projectFields().forEach(function (id) { $('#' + id).value = ''; $('#' + id).disabled = true; }); $('#projectDelete').hidden = true; $('#projectExport').disabled = true; $('#projectSummary').innerHTML = '<div class="project-summary-empty">可在左侧恢复误删项目。</div>'; renderProjectLinkControls(null); return; }
    var categories = Array.from(new Set(projects.map(function (project) { return (project.category || '通用').trim() || '通用'; }))).sort();
    var visible = state.projectCategoryFilter === 'all' ? projects : projects.filter(function (project) { return ((project.category || '通用').trim() || '通用') === state.projectCategoryFilter; });
    if (!visible.some(function (project) { return Number(project.id) === Number(state.projectId); })) state.projectId = visible[0] ? visible[0].id : null;
    var active = activeResearchProject();
    list.innerHTML = projects.length ? '<div class="project-category-list"><button type="button" class="project-category' + (state.projectCategoryFilter === 'all' ? ' is-active' : '') + '" data-project-category="all">全部 <span>' + projects.length + '</span></button>' + categories.map(function (category) { return '<button type="button" class="project-category' + (state.projectCategoryFilter === category ? ' is-active' : '') + '" data-project-category="' + escapeHtml(category) + '">' + escapeHtml(category) + '<span>' + projects.filter(function (project) { return ((project.category || '通用').trim() || '通用') === category; }).length + '</span></button>'; }).join('') + '</div><div class="project-list-label">我的项目 <span>' + visible.length + '</span></div>' + (visible.length ? visible.map(function (project) { return '<button type="button" class="project-list-item' + (Number(project.id) === Number(state.projectId) ? ' is-active' : '') + '" data-project-id="' + project.id + '"><b>' + escapeHtml(project.title || '未命名项目') + '</b><span>' + escapeHtml(project.category || '通用') + ' · ' + escapeHtml(project.status || '规划中') + ' · ' + Math.max(0, Math.min(100, Number(project.progress) || 0)) + '%</span></button>'; }).join('') : '<div class="project-list-empty">此分类暂无项目</div>') : '<div class="project-list-empty">还没有研究项目<br>点击右上角新建</div>';
    projectFields().forEach(function (id) { $('#' + id).disabled = !active; }); $('#projectDelete').hidden = !active; $('#projectExport').disabled = !active;
    $('#projectTitle').value = active ? active.title || '' : ''; $('#projectCategory').value = active ? active.category || '通用' : ''; $('#projectStatus').value = active ? active.status || '规划中' : '规划中'; $('#projectProgress').value = active ? Math.max(0, Math.min(100, Number(active.progress) || 0)) : 0; $('#projectStart').value = active ? active.start || '' : ''; $('#projectEnd').value = active ? active.end || '' : ''; $('#projectGoal').value = active ? active.goal || '' : ''; $('#projectMembers').value = active ? active.members || '' : ''; $('#projectMilestones').value = active ? active.milestones || '' : ''; $('#projectResources').value = active ? active.resources || '' : '';
    renderProjectLinkControls(active);
    renderProjectSummary();
  }
  function renderProjectSummary() {
    var summary = $('#projectSummary'), active = activeResearchProject();
    if (!summary || !active || state.projectTrashOpen) return;
    var progress = Math.max(0, Math.min(100, Number($('#projectProgress').value) || 0));
    var milestones = ($('#projectMilestones').value || '').split(/\r?\n/).filter(Boolean);
    var resources = ($('#projectResources').value || '').split(/\r?\n/).filter(Boolean);
    var links = projectLinksFor(active);
    summary.innerHTML = '<div class="project-summary-kicker">项目概览</div><h2>' + escapeHtml($('#projectTitle').value || '未命名项目') + '</h2><div class="project-status-pill is-' + escapeHtml($('#projectStatus').value) + '">' + escapeHtml($('#projectStatus').value) + '</div><div class="project-progress"><div><span>完成进度</span><b>' + progress + '%</b></div><i><em style="width:' + progress + '%"></em></i></div><dl><div><dt>分类</dt><dd>' + escapeHtml($('#projectCategory').value || '通用') + '</dd></div><div><dt>起止日期</dt><dd>' + escapeHtml($('#projectStart').value || '未设置') + ' — ' + escapeHtml($('#projectEnd').value || '未设置') + '</dd></div><div><dt>成员</dt><dd>' + escapeHtml($('#projectMembers').value || '未设置') + '</dd></div></dl><section><h3>关键里程碑</h3>' + (milestones.length ? '<ul>' + milestones.map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; }).join('') + '</ul>' : '<p>尚未设置</p>') + '</section><section><h3>工作台关联</h3>' + (links.length ? links.map(function (link) {
      var target = projectLinkTargets(link.type).find(function (entry) { return entry.id === link.id; });
      return target ? '<button class="project-summary-link" type="button" data-project-link-open="' + escapeHtml(link.type) + '" data-link-id="' + escapeHtml(link.id) + '"><small>' + escapeHtml(projectLinkTypes[link.type]) + '</small>' + escapeHtml(target.title) + ' ↗</button>' : '';
    }).join('') : '<p>暂无关联记录</p>') + '</section><section><h3>文字备注与外部链接</h3>' + (resources.length ? '<ul>' + resources.map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; }).join('') + '</ul>' : '<p>尚未设置</p>') + '</section>';
  }
  function projectExportText(value) {
    if (Array.isArray(value)) return value.map(projectExportText).filter(Boolean).join('、');
    if (value && typeof value === 'object') return JSON.stringify(value);
    return String(value == null ? '' : value).trim();
  }
  function appendProjectExportField(lines, label, value) {
    var text = projectExportText(value);
    if (text) lines.push('- **' + label + '：** ' + text);
  }
  function exportResearchProject() {
    var project = activeResearchProject();
    if (!project || state.projectTrashOpen) { toast('请先选择一个研究项目'); return; }
    var title = $('#projectTitle').value.trim() || project.title || '未命名项目';
    var progress = Math.max(0, Math.min(100, Number($('#projectProgress').value) || 0));
    var lines = ['# ' + title + '｜项目档案', '', '导出时间：' + new Date().toLocaleString('zh-CN'), '', '## 项目信息'];
    appendProjectExportField(lines, '分类', $('#projectCategory').value || project.category);
    appendProjectExportField(lines, '状态', $('#projectStatus').value || project.status);
    appendProjectExportField(lines, '完成进度', progress + '%');
    appendProjectExportField(lines, '起止日期', [$('#projectStart').value || project.start, $('#projectEnd').value || project.end].filter(Boolean).join(' 至 '));
    appendProjectExportField(lines, '成员与分工', $('#projectMembers').value || project.members);
    lines.push('', '## 研究目标', '', $('#projectGoal').value.trim() || project.goal || '（未填写）', '', '## 关键里程碑');
    var milestones = ($('#projectMilestones').value || project.milestones || '').split(/\r?\n/).map(function (item) { return item.trim(); }).filter(Boolean);
    lines.push.apply(lines, milestones.length ? milestones.map(function (item) { return '- ' + item; }) : ['（未填写）']);
    lines.push('', '## 关联工作台记录');
    var links = projectLinksFor(project);
    var groups = { paper: [], reference: [], variable: [], knowledge: [], note: [] };
    links.forEach(function (link) {
      var target = projectLinkTargets(link.type).find(function (entry) { return entry.id === link.id; });
      if (target && groups[link.type]) groups[link.type].push(target);
    });
    var papers = groups.paper;
    lines.push('', '### 论文管线');
    if (!papers.length) lines.push('（暂无关联论文）');
    papers.forEach(function (target) {
      var paper = target.item || {};
      lines.push('', '#### ' + (paper.title || paper.doi || '未命名论文'));
      appendProjectExportField(lines, '阶段', target.title.split(' · ')[0]);
      appendProjectExportField(lines, '作者', paper.authors);
      appendProjectExportField(lines, '期刊', paper.journal || paper.currentJournal || paper.targetJournal);
      appendProjectExportField(lines, '年份', paper.year);
      appendProjectExportField(lines, 'DOI', paper.doi);
      appendProjectExportField(lines, '摘要', paper.abstract);
      appendProjectExportField(lines, '关键词', paper.keywords);
    });
    lines.push('', '### 文献与引用');
    if (!groups.reference.length) lines.push('（暂无关联文献）');
    groups.reference.forEach(function (target) {
      var item = target.item || {};
      lines.push('', '- **' + (item.title || '未命名文献') + '**');
      appendProjectExportField(lines, '作者', item.authors);
      appendProjectExportField(lines, '年份', item.year);
      appendProjectExportField(lines, '来源', item.source);
      appendProjectExportField(lines, 'DOI', item.doi);
      appendProjectExportField(lines, '链接', item.url);
      appendProjectExportField(lines, '备注', item.notes);
    });
    lines.push('', '### 变量库');
    if (!groups.variable.length) lines.push('（暂无关联变量）');
    groups.variable.forEach(function (target) {
      var item = target.item || {};
      lines.push('', '- **' + (item.name || '未命名变量') + '**');
      appendProjectExportField(lines, '研究角色', item.role);
      appendProjectExportField(lines, '变量标识', item.symbol);
      appendProjectExportField(lines, '定义', item.definition);
      appendProjectExportField(lines, '数据来源', item.source);
      appendProjectExportField(lines, '衡量方式、工具变量与参考文献', normalizedVariableMeasureReferences(item).map(function (entry) { return '研究角色：' + displayVariableRoleText(entry.role) + '；数据来源：' + (entry.source || '未填写') + '；衡量方式：' + (entry.measures.filter(Boolean).join('；') || '未填写') + '；工具变量：' + (entry.instrumentVariables.filter(Boolean).join('；') || '未填写') + '；参考文献：' + (entry.papers.filter(Boolean).join('；') || '未填写'); }).join('\n'));
    });
    [['knowledge', '知识库文档'], ['note', '公众号笔记']].forEach(function (group) {
      lines.push('', '### ' + group[1]);
      if (!groups[group[0]].length) { lines.push('（暂无关联内容）'); return; }
      groups[group[0]].forEach(function (target) {
        var item = target.item || {};
        lines.push('', '#### ' + (item.title || '未命名记录'), '');
        appendProjectExportField(lines, '最近更新', item.updated);
        var content = group[0] === 'knowledge' ? item.content : item.markdown;
        if (content) lines.push('', String(content).trim());
      });
    });
    var resources = ($('#projectResources').value || project.resources || '').split(/\r?\n/).map(function (item) { return item.trim(); }).filter(Boolean);
    lines.push('', '## 文字备注与外部链接', '');
    lines.push.apply(lines, resources.length ? resources.map(function (item) { return '- ' + item; }) : ['（未填写）']);
    var safeTitle = title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').replace(/[. ]+$/g, '').slice(0, 80) || '研究项目';
    downloadTextFile('\ufeff' + lines.join('\n').replace(/\n{3,}/g, '\n\n') + '\n', safeTitle + '-项目档案-' + new Date().toISOString().slice(0, 10) + '.md');
    toast('项目档案已导出为 Markdown');
  }
  function reportYearFrom(value) {
    var match = String(value == null ? '' : value).match(/(?:19|20)\d{2}/);
    return match ? Number(match[0]) : null;
  }
  function projectIntersectsReportYear(project, year) {
    var startYear = reportYearFrom(project.start);
    var endYear = reportYearFrom(project.end);
    if (!startYear && !endYear) return reportYearFrom(project.updated) === year || (!project.updated && year === new Date().getFullYear());
    return (!startYear || startYear <= year) && (!endYear || endYear >= year);
  }
  function exportAnnualResearchReport() {
    var year = Number($('#projectReportYear').value);
    if (!Number.isInteger(year) || year < 1900 || year > 2100) { toast('请输入 1900 至 2100 之间的年份'); return; }
    var active = activeResearchProject();
    var projects = ((state.researchProjects || {}).projects || []).map(function (project) {
      if (!active || String(project.id) !== String(active.id) || state.projectTrashOpen) return project;
      return Object.assign({}, project, {
        title: $('#projectTitle').value, category: $('#projectCategory').value, status: $('#projectStatus').value,
        progress: $('#projectProgress').value, start: $('#projectStart').value, end: $('#projectEnd').value,
        goal: $('#projectGoal').value, members: $('#projectMembers').value, milestones: $('#projectMilestones').value,
        resources: $('#projectResources').value
      });
    });
    var yearlyProjects = projects.filter(function (project) { return projectIntersectsReportYear(project, year); });
    var papers = projectPaperTargets();
    var published = papers.filter(function (paper) { return paper.kind === 'published' && reportYearFrom(paper.item.year) === year; });
    var activePaperUpdates = papers.filter(function (paper) {
      if (paper.kind === 'published') return false;
      var item = paper.item || {};
      var activityYear = paper.kind === 'submitted' ? reportYearFrom(item.submissionDate || item.lastUpdate || item.updated) : reportYearFrom(item.lastUpdated || item.updated);
      return activityYear === year;
    });
    var records = (state.overview && state.overview.academic_records) || {};
    var yearlyRecords = {};
    ['funding', 'awards', 'conferences'].forEach(function (kind) {
      yearlyRecords[kind] = (Array.isArray(records[kind]) ? records[kind] : []).filter(function (item) {
        var details = item.details || {};
        return reportYearFrom(kind === 'conferences' && details.time ? details.time : item.date) === year;
      });
    });
    var lines = [
      '# ' + year + ' 年度科研进展报告', '',
      '生成时间：' + new Date().toLocaleString('zh-CN'), '',
      '## 年度概览', '',
      '- 纳入项目：' + yearlyProjects.length + ' 项',
      '- 本年发表论文：' + published.length + ' 篇',
      '- 本年在研／在投稿件动态：' + activePaperUpdates.length + ' 篇',
      '- 本年登记基金：' + yearlyRecords.funding.length + ' 项',
      '- 本年登记获奖：' + yearlyRecords.awards.length + ' 项',
      '- 本年会议记录：' + yearlyRecords.conferences.length + ' 场', '',
      '## 研究项目'
    ];
    if (!yearlyProjects.length) lines.push('', '（该年度没有符合日期范围的项目记录。）');
    yearlyProjects.forEach(function (project) {
      var progress = Math.max(0, Math.min(100, Number(project.progress) || 0));
      lines.push('', '### ' + (project.title || '未命名项目'));
      appendProjectExportField(lines, '分类', project.category);
      appendProjectExportField(lines, '状态', project.status);
      appendProjectExportField(lines, '进度', progress + '%');
      appendProjectExportField(lines, '项目周期', [project.start, project.end].filter(Boolean).join(' 至 ') || '未设置');
      appendProjectExportField(lines, '成员与分工', project.members);
      if (project.goal) lines.push('', '**研究目标**', '', String(project.goal).trim());
      var milestones = String(project.milestones || '').split(/\r?\n/).map(function (value) { return value.trim(); }).filter(Boolean);
      if (milestones.length) lines.push('', '**关键里程碑**', '', milestones.map(function (value) { return '- ' + value; }).join('\n'));
      var links = projectLinksFor(project);
      if (links.length) {
        var linkTitles = links.map(function (link) {
          var target = projectLinkTargets(link.type).find(function (entry) { return entry.id === link.id; });
          return target ? projectLinkTypes[link.type] + '：' + target.title : '';
        }).filter(Boolean);
        if (linkTitles.length) lines.push('', '**关联记录**', '', linkTitles.map(function (value) { return '- ' + value; }).join('\n'));
      }
    });
    lines.push('', '## 论文动态');
    if (!published.length && !activePaperUpdates.length) lines.push('', '（没有识别到本年度发表或更新的论文记录。）');
    published.concat(activePaperUpdates).forEach(function (paper) {
      var item = paper.item || {};
      lines.push('', '### ' + (item.title || '未命名论文'));
      appendProjectExportField(lines, '阶段', paper.kind === 'published' ? '已发表' : paper.kind === 'submitted' ? '在投' : '在研');
      appendProjectExportField(lines, '作者', item.authors);
      appendProjectExportField(lines, '期刊', item.journal || item.currentJournal || item.targetJournal);
      appendProjectExportField(lines, 'DOI', item.doi);
      if (paper.kind !== 'published') appendProjectExportField(lines, '下一步', item.nextAction);
    });
    [['funding', '基金项目'], ['awards', '学术获奖'], ['conferences', '学术会议']].forEach(function (group) {
      lines.push('', '## ' + group[1]);
      if (!yearlyRecords[group[0]].length) { lines.push('', '（无本年度记录。）'); return; }
      yearlyRecords[group[0]].forEach(function (item) {
        lines.push('', '### ' + (item.title || '未命名记录'));
        if (group[0] === 'conferences') {
          appendProjectExportField(lines, '会议时间', (item.details || {}).time);
          appendProjectExportField(lines, '会议地点', (item.details || {}).location);
          appendProjectExportField(lines, '报告论文', (item.details || {}).paper);
        } else appendProjectExportField(lines, '补充说明', item.meta);
      });
    });
    downloadTextFile('\ufeff' + lines.join('\n').replace(/\n{3,}/g, '\n\n') + '\n', year + '-年度科研进展报告.md');
    toast(year + ' 年度科研报告已导出');
  }
  function newResearchProject() { afterCurrentEditorSaved('research-projects', function () { return api('/api/research-projects', { method: 'POST', body: JSON.stringify({ action: 'create' }) }).then(function (res) { if (!res.ok) { toast(res.error || '新建失败'); return; } state.researchProjects = res.researchProjects; state.projectTrashOpen = false; state.projectCategoryFilter = 'all'; state.projectId = res.researchProjects.projects[0].id; renderResearchProjects(); $('#projectTitle').focus(); }); }); }
  function readResearchProjectPayload() { return { action: 'save', id: state.projectId, title: $('#projectTitle').value, category: $('#projectCategory').value, status: $('#projectStatus').value, progress: $('#projectProgress').value, start: $('#projectStart').value, end: $('#projectEnd').value, goal: $('#projectGoal').value, members: $('#projectMembers').value, milestones: $('#projectMilestones').value, resources: $('#projectResources').value, links: normalizedProjectLinks((activeResearchProject() || {}).links) }; }
  function addProjectLink() {
    var project = activeResearchProject(), type = $('#projectLinkType').value, id = $('#projectLinkTarget').value;
    if (!project || !projectLinkTypes[type] || !id || !projectLinkTargets(type).some(function (target) { return target.id === id; })) return;
    if (projectLinksFor(project).some(function (link) { return link.type === type && link.id === id; })) { toast('这条记录已关联'); return; }
    project.links = normalizedProjectLinks(project.links).concat({ type: type, id: id });
    renderProjectLinkControls(project);
    renderProjectSummary();
    saveResearchProject();
  }
  function removeProjectLink(type, id) {
    var project = activeResearchProject();
    if (!project) return;
    project.links = normalizedProjectLinks(project.links).filter(function (link) { return link.type !== type || link.id !== id; });
    renderProjectLinkControls(project);
    renderProjectSummary();
    saveResearchProject();
  }
  function openLinkedProject(id) {
    state.projectTrashOpen = false;
    state.projectCategoryFilter = 'all';
    state.projectId = id;
    switchPanel('research-projects');
  }
  function persistResearchProject(body, automatic) { return api('/api/research-projects', { method: 'POST', body: JSON.stringify(body) }).then(function (res) { if (!res.ok) throw new Error(res.error || '保存失败'); state.researchProjects = res.researchProjects; state.projectCategoryFilter = (body.category || '通用').trim() || '通用'; publishPaperProjectLinks(); if (!automatic) { renderResearchProjects(); toast('项目已同步保存'); } }); }
  function queueResearchProjectAutoSave() { if (!state.projectId || state.projectTrashOpen) return; var body = readResearchProjectPayload(); queueAutoSave('project:' + body.id, body, persistResearchProject); }
  function saveResearchProject() { if (!state.projectId) return; var body = readResearchProjectPayload(); return saveImmediately('project:' + body.id, body, persistResearchProject); }
  function trashResearchProject() { if (!state.projectId || !confirm('确定将此项目移入回收站吗？')) return; api('/api/research-projects', { method: 'POST', body: JSON.stringify({ action: 'trash', id: state.projectId }) }).then(function (res) { if (!res.ok) { toast(res.error || '移入回收站失败'); return; } state.researchProjects = res.researchProjects; state.projectId = null; renderResearchProjects(); publishPaperProjectLinks(); toast('项目已移入回收站'); }); }
  function restoreResearchProject(id) { api('/api/research-projects', { method: 'POST', body: JSON.stringify({ action: 'restore', id: id }) }).then(function (res) { if (!res.ok) { toast(res.error || '恢复失败'); return; } state.researchProjects = res.researchProjects; renderResearchProjects(); publishPaperProjectLinks(); toast('项目已恢复'); }); }
  function purgeResearchProject(id) { if (!confirm('确定彻底删除项目吗？此操作无法恢复。')) return; api('/api/research-projects', { method: 'POST', body: JSON.stringify({ action: 'purge', id: id }) }).then(function (res) { if (!res.ok) { toast(res.error || '彻底删除失败'); return; } state.researchProjects = res.researchProjects; renderResearchProjects(); publishPaperProjectLinks(); toast('已彻底删除'); }); }

  // ===== 在投论文返修提醒：与作为审稿人的任务分开 =====
  function submissionDeadlineReminders(now) {
    if (!account) return [];
    return projectPaperTargets().filter(function (entry) { return entry.kind === 'submitted'; }).map(function (entry) {
      return { id: entry.id, item: entry.item, deadline: SubmissionDeadlines.evaluate(entry.item.status, SubmissionDeadlines.dueAtForPaper(entry.item), now) };
    }).filter(function (entry) { return entry.deadline && entry.deadline.kind !== 'later'; }).sort(function (a, b) { return a.deadline.days - b.deadline.days; });
  }
  function submissionReminderHtml(reminders) {
    var html = '<div class="today-col today-revision-reminders"><div class="today-col-head">返修截止提醒<span class="today-count">' + reminders.length + '</span></div>';
    if (!account) return html + '<div class="today-empty">登录后查看返修截止提醒</div></div>';
    if (!reminders.length) html += '<div class="today-empty">没有逾期或未来 7 天内截止的返修论文</div>';
    html += reminders.slice(0, 6).map(function (entry) {
      return '<button type="button" class="today-review-task" data-submission-reminder-open="' + escapeAttribute(entry.id) + '"><span class="today-review-task-title">' + escapeHtml(entry.item.title || '未命名论文') + '</span><small>' + escapeHtml(entry.item.currentJournal || '尚未填写期刊') + ' · 截止 ' + escapeHtml(entry.deadline.dueAt) + '</small><span class="revision-deadline ' + entry.deadline.kind + '">' + escapeHtml(entry.deadline.label) + '</span></button>';
    }).join('');
    return html + '<button type="button" class="today-review-link" data-goto="research-hub">' + (reminders.length > 6 ? '另有 ' + (reminders.length - 6) + ' 项提醒 · ' : '') + '查看论文管线</button></div>';
  }
  function handleSubmissionReminderClick(event) {
    var open = event.target.closest('[data-submission-reminder-open]');
    if (!open) return false;
    var key = open.dataset.submissionReminderOpen;
    afterCurrentEditorSaved(state.panel, function () {
      if (!account || !projectPaperTargets().some(function (paper) { return paper.kind === 'submitted' && paper.id === key; })) { toast('论文已删除或尚未加载'); return; }
      openPipelinePaper('revision', key);
    });
    return true;
  }

  // ===== 我的审稿任务：独立于自己的在投论文 =====
  var peerReviewFieldMap = {
    title: 'peerReviewTitle', journal: 'peerReviewJournal', manuscriptCode: 'peerReviewCode', folderId: 'peerReviewFolder', round: 'peerReviewRound',
    status: 'peerReviewStatus', invitedAt: 'peerReviewInvited', dueAt: 'peerReviewDue', submittedAt: 'peerReviewSubmitted',
    recommendation: 'peerReviewRecommendation', manuscriptUrl: 'peerReviewUrl', summary: 'peerReviewSummary',
    majorComments: 'peerReviewMajor', minorComments: 'peerReviewMinor', editorComments: 'peerReviewConfidential', notes: 'peerReviewNotes'
  };
  var peerReviewLoadRequest = 0;
  var peerReviewReminderRequest = 0;
  var peerReviewReminderStatus = 'idle';
  var peerReviewFolderEditingId = '';
  function peerReviewDeadlineReminders(now) {
    return (state.peerReviews.items || []).map(function (item) { return { item: item, deadline: peerReviewDeadline(item, now) }; }).filter(function (entry) {
      return entry.deadline.kind === 'soon' || entry.deadline.kind === 'overdue';
    }).sort(function (a, b) { return a.item.dueAt.localeCompare(b.item.dueAt) || String(a.item.title || '').localeCompare(String(b.item.title || '')); });
  }
  function peerReviewReminderHtml(reminders) {
    var html = '<div class="today-col today-review-reminders"><div class="today-col-head">审稿截止提醒<span class="today-count">' + reminders.length + '</span></div>';
    if (!account) return html + '<div class="today-empty">登录后查看审稿截止提醒</div><button type="button" class="today-review-link" data-review-reminder-login>登录同步</button></div>';
    if (peerReviewReminderStatus === 'loading') html += '<div class="today-empty" role="status">正在载入审稿提醒…</div>';
    if (peerReviewReminderStatus === 'error') html += '<div class="today-empty">提醒载入失败，下方如有任务为上次载入的数据。</div><button type="button" class="today-review-link" data-review-reminder-retry>重试加载</button>';
    if (!reminders.length && peerReviewReminderStatus === 'ready') html += '<div class="today-empty">没有未来 7 天内截止或已逾期的审稿任务</div>';
    html += reminders.slice(0, 6).map(function (entry) {
      var item = entry.item;
      return '<button type="button" class="today-review-task" data-review-reminder-open="' + escapeAttribute(item.id) + '" title="' + escapeAttribute(item.title || '未命名审稿任务') + '"><span class="today-review-task-title">' + escapeHtml(item.title || '未命名审稿任务') + '</span><small>' + escapeHtml(item.journal || '尚未填写期刊') + ' · 第 ' + escapeHtml(item.round || 1) + ' 轮 · 截止 ' + escapeHtml(item.dueAt) + '</small><span class="peer-review-deadline ' + entry.deadline.kind + '">' + escapeHtml(entry.deadline.label) + '</span></button>';
    }).join('');
    html += '<button type="button" class="today-review-link" data-goto="peer-reviews">' + (reminders.length > 6 ? '另有 ' + (reminders.length - 6) + ' 项提醒 · ' : '') + '查看全部审稿</button></div>';
    return html;
  }
  function loadPeerReviewReminders() {
    var request = ++peerReviewReminderRequest, userId = account && account.id;
    if (!userId) { peerReviewReminderStatus = 'signed-out'; renderTodayBoard(); return Promise.resolve(); }
    peerReviewReminderStatus = 'loading'; renderTodayBoard();
    return api('/api/peer-reviews').then(function (result) {
      if (request !== peerReviewReminderRequest || !account || account.id !== userId) return;
      if (!result.ok) throw new Error(result.error || '提醒载入失败');
      applyPeerReviewData(result.peerReviews);
    }).catch(function () {
      if (request !== peerReviewReminderRequest || !account || account.id !== userId) return;
      peerReviewReminderStatus = 'error'; renderTodayBoard();
    });
  }
  function openPeerReviewReminder(id) {
    if (!account) { openAuth(); return Promise.resolve(false); }
    var target = (state.peerReviews.items || []).find(function (item) { return String(item.id) === String(id); });
    if (!target) { toast('审稿任务已不存在，请重新载入提醒'); return Promise.resolve(false); }
    return afterCurrentEditorSaved(state.panel, function () {
      state.peerReviewId = id; state.peerReviewTrashOpen = false; state.peerReviewFilter = 'all'; state.peerReviewFolderFilter = 'all'; state.peerReviewQuery = '';
      state.peerReviewFolderCollapsed = state.peerReviewFolderCollapsed || {}; state.peerReviewFolderCollapsed[target.folderId || ''] = false;
      return switchPanel('peer-reviews');
    });
  }
  function handlePeerReviewReminderClick(event) {
    var open = event.target.closest('[data-review-reminder-open]'), retry = event.target.closest('[data-review-reminder-retry]'), login = event.target.closest('[data-review-reminder-login]');
    if (open) { openPeerReviewReminder(open.dataset.reviewReminderOpen); return true; }
    if (retry) { loadPeerReviewReminders(); return true; }
    if (login) { openAuth(); return true; }
    return false;
  }
  function activePeerReview() {
    return (state.peerReviews.items || []).find(function (item) { return String(item.id) === String(state.peerReviewId); }) || null;
  }
  function applyPeerReviewData(collection) {
    state.peerReviews = Object.assign({ items: [], trash: [], folders: [] }, collection || {});
    state.peerReviews.items.forEach(function (item) {
      var draft = autoSaveSlots['peer-review:' + item.id];
      if (draft && draft.dirty && draft.payload && Number(draft.payload.round || 1) === Number(item.round || 1)) Object.keys(peerReviewFieldMap).forEach(function (field) {
        if (draft.payload[field] !== undefined) item[field] = draft.payload[field];
      });
      if (draft && draft.dirty && draft.payload && Number(draft.payload.round || 1) === Number(item.round || 1) && Array.isArray(draft.payload.checklist)) item.checklist = JSON.parse(JSON.stringify(draft.payload.checklist));
    });
    peerReviewReminderRequest++; peerReviewReminderStatus = 'ready'; renderTodayBoard();
  }
  function loadPeerReviews() {
    var request = ++peerReviewLoadRequest;
    peerReviewReminderRequest++;
    state.peerReviewLoading = true; renderPeerReviews();
    $('#peerReviewSaveStatus').textContent = '正在载入审稿任务…';
    return api('/api/peer-reviews').then(function (result) {
      if (request !== peerReviewLoadRequest) return;
      if (!result.ok) throw new Error(result.error || '审稿任务载入失败');
      applyPeerReviewData(result.peerReviews);
      if (!activePeerReview()) state.peerReviewId = state.peerReviews.items[0] ? state.peerReviews.items[0].id : null;
      state.peerReviewLoading = false;
      renderPeerReviews();
    }).catch(function (error) {
      if (request !== peerReviewLoadRequest) return;
      state.peerReviewLoading = false; renderPeerReviews();
      peerReviewReminderStatus = 'error'; renderTodayBoard();
      $('#peerReviewSaveStatus').textContent = (error && error.message) || '载入失败，请重新进入模块重试';
      toast((error && error.message) || '审稿任务载入失败');
    });
  }
  function peerReviewDeadline(item, now) {
    if (!item || item.status === '已提交' || item.status === '已拒绝' || !/^\d{4}-\d{2}-\d{2}$/.test(item.dueAt || '')) return { label: '', kind: '' };
    var due = new Date(item.dueAt + 'T00:00:00');
    var calendarDate = new Date(item.dueAt + 'T00:00:00Z');
    if (!Number.isFinite(due.getTime()) || !Number.isFinite(calendarDate.getTime()) || calendarDate.toISOString().slice(0, 10) !== item.dueAt) return { label: '', kind: '' };
    var today = now || new Date();
    var days = Math.round((Date.UTC(due.getFullYear(), due.getMonth(), due.getDate()) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000);
    return { label: days < 0 ? '逾期 ' + -days + ' 天' : days === 0 ? '今天截止' : days <= 7 ? days + ' 天后截止' : '截止 ' + item.dueAt,
      kind: days < 0 ? 'overdue' : days <= 7 ? 'soon' : '' };
  }
  function visiblePeerReviews() {
    var needle = String(state.peerReviewQuery || '').trim().toLowerCase();
    return (state.peerReviews.items || []).filter(function (item) {
      var due = peerReviewDeadline(item);
      var match = state.peerReviewFilter === 'all' || state.peerReviewFilter === item.status || state.peerReviewFilter === '即将截止' && due.kind === 'soon' || state.peerReviewFilter === '已逾期' && due.kind === 'overdue';
      var folderFilter = state.peerReviewFolderFilter === undefined ? 'all' : state.peerReviewFolderFilter;
      if (folderFilter !== 'all' && (item.folderId || '') !== folderFilter) match = false;
      return match && (!needle || [item.title, item.journal, item.manuscriptCode, item.summary, item.majorComments, item.minorComments, item.editorComments, item.notes].join(' ').toLowerCase().indexOf(needle) >= 0);
    }).slice().sort(function (a, b) {
      var aOpen = a.status !== '已提交' && a.status !== '已拒绝', bOpen = b.status !== '已提交' && b.status !== '已拒绝';
      if (aOpen !== bOpen) return aOpen ? -1 : 1;
      return (a.dueAt || '9999-12-31').localeCompare(b.dueAt || '9999-12-31');
    });
  }
  function renderPeerReviewList() {
    var collection = state.peerReviews, list = $('#peerReviewList');
    $('#peerReviewTrash').textContent = state.peerReviewTrashOpen ? '返回任务' : '回收站' + (collection.trash.length ? ' (' + collection.trash.length + ')' : '');
    $('#peerReviewSearch').value = state.peerReviewQuery;
    $('#peerReviewFilter').value = state.peerReviewFilter;
    var folders = Array.isArray(collection.folders) ? collection.folders : [];
    if (state.peerReviewFolderFilter && state.peerReviewFolderFilter !== 'all' && !folders.some(function (folder) { return folder.id === state.peerReviewFolderFilter; })) state.peerReviewFolderFilter = 'all';
    $('#peerReviewFolderFilter').innerHTML = '<option value="all">全部审稿</option><option value="">未分类</option>' + folders.map(function (folder) { return '<option value="' + escapeAttribute(folder.id) + '">' + escapeHtml(folder.name) + '</option>'; }).join('');
    $('#peerReviewFolderFilter').value = state.peerReviewFolderFilter === undefined ? 'all' : state.peerReviewFolderFilter;
    var open = collection.items.filter(function (item) { return item.status !== '已提交' && item.status !== '已拒绝'; });
    $('#peerReviewStats').textContent = '待处理 ' + open.length + ' · 7 天内截止 ' + open.filter(function (item) { return peerReviewDeadline(item).kind === 'soon'; }).length + ' · 已逾期 ' + open.filter(function (item) { return peerReviewDeadline(item).kind === 'overdue'; }).length;
    if (state.peerReviewTrashOpen) {
      list.innerHTML = collection.trash.length ? collection.trash.map(function (entry) {
        return '<div class="peer-review-trash-row"><b>' + escapeHtml((entry.item || {}).title || '未命名审稿任务') + '</b><small>' + escapeHtml(entry.deletedAt || '') + '</small><div><button type="button" data-review-restore="' + escapeHtml(entry.id) + '">恢复</button><button type="button" data-review-purge="' + escapeHtml(entry.id) + '">彻底删除</button></div></div>';
      }).join('') : '<div class="peer-review-empty">回收站为空</div>';
      return;
    }
    var items = visiblePeerReviews();
    function taskHtml(item) {
      var deadline = peerReviewDeadline(item);
      return '<button type="button" class="peer-review-task' + (String(item.id) === String(state.peerReviewId) ? ' is-active' : '') + '" data-review-open="' + escapeHtml(item.id) + '" title="' + escapeHtml(item.title || '未命名审稿任务') + '"><strong>' + escapeHtml(item.title || '未命名审稿任务') + '</strong><small>' + escapeHtml(item.journal || '尚未填写期刊') + ' · 第 ' + escapeHtml(item.round || 1) + ' 轮</small><span>' + escapeHtml(item.status || '待决定') + (deadline.label ? '<i class="peer-review-deadline ' + deadline.kind + '">' + escapeHtml(deadline.label) + '</i>' : '') + '</span></button>';
    }
    var groups = [{ id: '', name: '未分类' }].concat(folders), filter = state.peerReviewFolderFilter === undefined ? 'all' : state.peerReviewFolderFilter;
    state.peerReviewFolderCollapsed = state.peerReviewFolderCollapsed || {};
    list.innerHTML = groups.filter(function (folder) { return filter === 'all' || folder.id === filter; }).map(function (folder) {
      var grouped = items.filter(function (item) { return (item.folderId || '') === folder.id; });
      var open = state.peerReviewFolderCollapsed[folder.id] === undefined ? grouped.some(function (item) { return String(item.id) === String(state.peerReviewId); }) : !state.peerReviewFolderCollapsed[folder.id];
      return '<details class="peer-review-folder" data-review-folder="' + escapeAttribute(folder.id) + '"' + (open ? ' open' : '') + '><summary><span title="' + escapeAttribute(folder.name) + '">' + escapeHtml(folder.name) + ' (' + grouped.length + ')</span>' + (folder.id ? '<button type="button" data-review-folder-rename="' + escapeAttribute(folder.id) + '">重命名</button><button type="button" data-review-folder-delete="' + escapeAttribute(folder.id) + '">删除</button>' : '') + '</summary><div>' + (grouped.length ? grouped.map(taskHtml).join('') : '<p class="peer-review-folder-empty">此文件夹暂无匹配任务</p>') + '</div></details>';
    }).join('');
  }
  function renderPeerReviewSaveStatus() {
    var item = activePeerReview(), slot = item && autoSaveSlots['peer-review:' + item.id];
    $('#peerReviewSaveStatus').textContent = state.peerReviewTrashOpen ? '可在左侧恢复误删任务。' : !item ? '选择或新建审稿任务后填写内容。' : slot && slot.dirty ? '修改待保存 · 每 3 分钟自动保存，切换任务或模块时也会保存。' : '修改会自动保存' + (item.updated ? ' · 最近保存：' + item.updated : '');
  }
  function renderPeerReviews() {
    renderPeerReviewList();
    var item = state.peerReviewTrashOpen ? null : activePeerReview();
    $('#peerReviewFolder').innerHTML = '<option value="">未分类</option>' + (state.peerReviews.folders || []).map(function (folder) { return '<option value="' + escapeAttribute(folder.id) + '">' + escapeHtml(folder.name) + '</option>'; }).join('');
    Object.keys(peerReviewFieldMap).forEach(function (field) {
      var input = $('#' + peerReviewFieldMap[field]);
      input.value = item ? item[field] === undefined ? '' : item[field] : field === 'round' ? 1 : '';
      input.disabled = !item || state.peerReviewBusy || state.peerReviewLoading;
    });
    $('#peerReviewEditor').hidden = !item; $('#peerReviewEmpty').hidden = Boolean(item);
    $('#peerReviewSave').disabled = !item || state.peerReviewBusy || state.peerReviewLoading; $('#peerReviewDelete').disabled = !item || state.peerReviewBusy || state.peerReviewLoading;
    ['peerReviewExportAuthor', 'peerReviewExportEditor'].forEach(function (id) { $('#' + id).disabled = !item || state.peerReviewBusy || state.peerReviewLoading; });
    $('#peerReviewNextRound').disabled = !item || state.peerReviewBusy || state.peerReviewLoading;
    var nextRoundInput = $('#peerReviewNewRound');
    var roundContext = item ? String(item.id) + ':' + Number(item.round || 1) : '';
    if (nextRoundInput.dataset.roundContext !== roundContext) {
      nextRoundInput.value = item ? Number(item.round || 1) + 1 : '';
      nextRoundInput.dataset.roundContext = roundContext;
    }
    nextRoundInput.min = item ? Number(item.round || 1) + 1 : 2;
    nextRoundInput.disabled = !item || state.peerReviewBusy || state.peerReviewLoading;
    ['peerReviewNew', 'peerReviewTrash', 'peerReviewSearch', 'peerReviewFilter', 'peerReviewFolderFilter', 'peerReviewFolderNew', 'peerReviewFolderName', 'peerReviewFolderSubmit'].forEach(function (id) { $('#' + id).disabled = state.peerReviewBusy || state.peerReviewLoading; });
    $('#peerReviewFolderNew').disabled = state.peerReviewBusy || state.peerReviewLoading || state.peerReviewTrashOpen;
    if (state.peerReviewTrashOpen) $('#peerReviewFolderForm').hidden = true;
    renderPeerReviewSaveStatus();
    $('#peerReviewMaterials').innerHTML = peerReviewMaterialButtons();
    renderPeerReviewChecklist();
    renderPeerReviewHistory();
    loadPeerReviewMaterialStatus();
  }
  function readPeerReviewPayload() {
    var payload = { action: 'save', id: state.peerReviewId };
    Object.keys(peerReviewFieldMap).forEach(function (field) { payload[field] = $('#' + peerReviewFieldMap[field]).value; });
    var item = activePeerReview();
    payload.checklist = JSON.parse(JSON.stringify(item && Array.isArray(item.checklist) ? item.checklist : []));
    return payload;
  }
  function persistPeerReview(payload) {
    var reviewSaveAccount = account && account.id;
    if (String(payload.id) === String(state.peerReviewId) && state.panel === 'peer-reviews') $('#peerReviewSaveStatus').textContent = '正在保存…';
    return api('/api/peer-reviews', { method: 'POST', body: JSON.stringify(payload) }).then(function (result) {
      if ((account && account.id) !== reviewSaveAccount) throw new Error('账号已变化，原账号的保存响应不会覆盖当前内容');
      if (!result.ok) throw new Error(result.error || '审稿任务保存失败');
      applyPeerReviewData(result.peerReviews);
      if (state.panel === 'peer-reviews') {
        renderPeerReviewList();
        var slot = autoSaveSlots['peer-review:' + payload.id];
        if (String(payload.id) === String(state.peerReviewId)) $('#peerReviewSaveStatus').textContent = slot && JSON.stringify(slot.payload) !== JSON.stringify(payload) ? '最新修改待保存' : '已同步保存';
      }
    }).catch(function (error) {
      if (String(payload.id) === String(state.peerReviewId) && state.panel === 'peer-reviews') $('#peerReviewSaveStatus').textContent = '保存失败，修改已保留；请检查网络后重试。';
      throw error;
    });
  }
  function queuePeerReviewAutoSave() {
    var item = activePeerReview();
    if (!item || state.peerReviewTrashOpen || state.peerReviewBusy || state.peerReviewLoading) return;
    var payload = readPeerReviewPayload();
    Object.keys(peerReviewFieldMap).forEach(function (field) { item[field] = payload[field]; });
    queueAutoSave('peer-review:' + payload.id, payload, persistPeerReview);
    renderPeerReviewList(); renderPeerReviewSaveStatus();
  }
  function savePeerReview() {
    if (!activePeerReview() || state.peerReviewTrashOpen || state.peerReviewBusy || state.peerReviewLoading) return Promise.resolve();
    var payload = readPeerReviewPayload();
    state.peerReviewBusy = true; renderPeerReviews();
    return saveImmediately('peer-review:' + payload.id, payload, persistPeerReview).then(function () {
      var slot = autoSaveSlots['peer-review:' + payload.id];
      if (slot && slot.dirty) { toast('当前修改尚未同步，已保留，请检查网络或填写内容后重试'); return false; }
      toast('审稿任务已保存'); return true;
    }).catch(function (error) { toast(error.message || '保存失败'); return false; }).then(function (saved) {
      state.peerReviewBusy = false;
      if (saved) renderPeerReviews();
      else {
        renderPeerReviews();
        $('#peerReviewSaveStatus').textContent = '保存失败，修改已保留；请检查网络或填写内容后重试。';
      }
      return saved;
    });
  }
  function mutatePeerReview(action, id) {
    if (state.peerReviewBusy || state.peerReviewLoading) return Promise.resolve();
    if (action === 'trash' && !confirm('将此审稿任务移入回收站？')) return Promise.resolve();
    if (action === 'purge' && !confirm('彻底删除此审稿任务？此操作无法恢复。')) return Promise.resolve();
    var reviewMutationAccount = account && account.id;
    state.peerReviewBusy = true; renderPeerReviews();
    return afterCurrentEditorSaved('peer-reviews', function () {
      if ((account && account.id) !== reviewMutationAccount) throw new Error('账号已变化，请重新操作');
      return api('/api/peer-reviews', { method: 'POST', body: JSON.stringify({ action: action, id: id, folderId: action === 'create' && state.peerReviewFolderFilter && state.peerReviewFolderFilter !== 'all' ? state.peerReviewFolderFilter : undefined }) }).then(function (result) {
        if ((account && account.id) !== reviewMutationAccount) throw new Error('账号已变化，已忽略原账号的响应');
        if (!result.ok) throw new Error(result.error || '操作失败');
        applyPeerReviewData(result.peerReviews);
        if (action === 'create' || action === 'restore') {
          if (action === 'restore') state.peerReviewFolderFilter = 'all';
          state.peerReviewTrashOpen = false; state.peerReviewFilter = 'all'; state.peerReviewQuery = '';
          state.peerReviewId = result.createdId || (state.peerReviews.items[state.peerReviews.items.length - 1] || {}).id || null;
          var selectedReview = activePeerReview();
          if (selectedReview) state.peerReviewFolderCollapsed[selectedReview.folderId || ''] = false;
        } else if (action === 'trash') state.peerReviewId = (state.peerReviews.items[0] || {}).id || null;
        toast(action === 'create' ? '已新建审稿任务' : action === 'restore' ? '已恢复审稿任务' : action === 'trash' ? '已移入回收站' : '已彻底删除');
      });
    }).then(function () {
      state.peerReviewBusy = false; renderPeerReviews();
      if (action === 'create' && activePeerReview()) $('#peerReviewTitle').focus();
    });
  }
  function buildPeerReviewExport(item, audience) {
    if (audience !== 'author' && audience !== 'editor') throw new Error('未知的导出对象');
    // Explicit allowlists: never serialize the task wholesale or export personal notes.
    function inline(value) { return String(value == null ? '' : value).replace(/[\r\n\t]+/g, ' ').trim(); }
    function body(value) { return String(value == null ? '' : value); }
    var title = inline(item.title) || '未命名审稿任务';
    var round = Number(item.round);
    if (!Number.isSafeInteger(round) || round < 1) round = 1;
    var lines = ['# 审稿意见 · ' + (audience === 'author' ? '给作者' : '仅供编辑（保密）'), '', '稿件：' + title];
    if (inline(item.journal)) lines.push('期刊：' + inline(item.journal));
    if (inline(item.manuscriptCode)) lines.push('稿件编号：' + inline(item.manuscriptCode));
    lines.push('轮次：第 ' + round + ' 轮', '');
    var sections = audience === 'author' ? [['总体评价', 'summary'], ['主要意见', 'majorComments'], ['次要意见', 'minorComments']] : [['审稿建议', 'recommendation'], ['仅供编辑的保密意见', 'editorComments']];
    sections.forEach(function (section) { lines.push('## ' + section[0], '', body(item[section[1]]) || '（尚未填写）', ''); });
    var safeTitle = title.replace(/[<>:"/\\|?*\x00-\x1f\x7f]/g, '_').slice(0, 80).replace(/[. ]+$/g, '') || '未命名审稿任务';
    return { text: lines.join('\n'), filename: '审稿-' + safeTitle + '-第' + round + '轮-' + (audience === 'author' ? '作者版' : '编辑保密版') + '.md' };
  }
  function downloadPeerReviewExport(payload, audience) {
    if (['author', 'editor'].indexOf(audience) < 0) return false;
    var hasContent = audience === 'author' ? [payload.summary, payload.majorComments, payload.minorComments].some(function (value) { return String(value || '').trim(); }) : String(payload.editorComments || '').trim() || ['接收', '小修', '大修', '拒稿'].indexOf(payload.recommendation) >= 0;
    if (!hasContent) { toast(audience === 'author' ? '请先填写总体评价、主要意见或次要意见' : '请先填写编辑保密意见或选择审稿建议'); return false; }
    try {
      var exported = buildPeerReviewExport(payload, audience);
      downloadBlob(new Blob([exported.text], { type: 'text/markdown;charset=utf-8' }), exported.filename);
      toast((audience === 'author' ? '作者版' : '编辑保密版') + '已生成，正在下载；请核对内容后再提交');
      return true;
    } catch (error) { toast('导出失败：' + (error.message || '请重试')); return false; }
  }
  function exportPeerReview(audience) {
    if (!activePeerReview() || state.peerReviewTrashOpen || state.peerReviewBusy || state.peerReviewLoading) return false;
    // Read the current form, including edits not yet synced; export does not submit or change status.
    return downloadPeerReviewExport(readPeerReviewPayload(), audience);
  }
  var peerReviewMaterialTypes = { manuscript: '稿件', response: '作者回复信', supplement: '补充材料' };
  var peerReviewMaterialCounts = {};
  var peerReviewMaterialOwner = '';
  function peerReviewMaterialCache() {
    var owner = account ? account.id : '';
    if (peerReviewMaterialOwner !== owner) { peerReviewMaterialCounts = {}; peerReviewMaterialOwner = owner; }
    return peerReviewMaterialCounts;
  }
  function peerReviewMaterialStatus(entry) {
    if (!account) return { text: '登录后查看', state: 'idle' };
    if (!entry) return { text: '待检查', state: 'idle' };
    if (entry.pending) return { text: '读取中…', state: 'loading' };
    if (entry.error) return { text: '读取失败，请刷新重试', state: 'error' };
    return { text: entry.count ? '已上传 ' + entry.count + ' 个文件' : '未上传', state: entry.count ? 'present' : 'missing' };
  }
  function renderPeerReviewMaterialStatus(contextId) {
    if (state.panel !== 'peer-reviews' || state.peerReviewTrashOpen) return;
    var node = $('#peerReviewMaterialStatus_' + contextId);
    if (!node) return;
    var entry = peerReviewMaterialCache()[contextId], status = peerReviewMaterialStatus(entry);
    node.textContent = status.text;
    node.className = 'peer-review-material-status is-' + status.state;
    node.title = entry && entry.error || '';
  }
  function loadPeerReviewMaterialCount(contextId, force) {
    var cache = peerReviewMaterialCache(), owner = peerReviewMaterialOwner, entry = cache[contextId];
    if (!owner) return Promise.resolve();
    if (!force && entry && (entry.pending || Date.now() - entry.checkedAt < 60000)) return entry.promise;
    entry = { pending: true };
    cache[contextId] = entry;
    renderPeerReviewMaterialStatus(contextId);
    entry.promise = Promise.resolve().then(function () {
      if (!account || account.id !== owner || peerReviewMaterialCache()[contextId] !== entry) throw new Error('材料检查已过期');
      if (!window.__academicAttachments || !window.__academicAttachments.count) throw new Error('附件组件尚未就绪，请刷新材料状态重试');
      return window.__academicAttachments.count('paper', contextId);
    }).then(function (count) {
      if (!Number.isSafeInteger(count) || count < 0) throw new Error('附件数量暂时无法确认，请重试');
      entry.count = count;
    }).catch(function (error) { entry.error = String(error.message || '读取附件失败'); }).then(function () {
      entry.pending = false; entry.checkedAt = Date.now();
      if (account && account.id === owner && peerReviewMaterialCache()[contextId] === entry) renderPeerReviewMaterialStatus(contextId);
    });
    return entry.promise;
  }
  function loadPeerReviewMaterialStatus(historyId, force) {
    var item = activePeerReview();
    if (!item || !account || state.panel !== 'peer-reviews' || state.peerReviewTrashOpen || state.peerReviewLoading) return Promise.resolve();
    var snapshot = historyId ? (item.history || []).find(function (entry) { return String(entry.id) === String(historyId); }) : item;
    if (!snapshot) return Promise.resolve();
    try {
      return Promise.all(Object.keys(peerReviewMaterialTypes).map(function (kind) {
        return loadPeerReviewMaterialCount(peerReviewMaterialContext(item, Number(snapshot.round || 1), kind), force);
      }));
    } catch (error) { return Promise.resolve(); }
  }
  function peerReviewMaterialButtons(historyId) {
    var item = activePeerReview(), disabled = !item || state.peerReviewTrashOpen || state.peerReviewBusy || state.peerReviewLoading;
    var snapshot = item && historyId ? (item.history || []).find(function (entry) { return String(entry.id) === String(historyId); }) : item;
    var cache = peerReviewMaterialCache();
    return Object.keys(peerReviewMaterialTypes).map(function (kind) {
      var contextId = '', status = peerReviewMaterialStatus();
      if (snapshot) {
        try { contextId = peerReviewMaterialContext(item, Number(snapshot.round || 1), kind); status = peerReviewMaterialStatus(cache[contextId]); }
        catch (error) { status = { text: '轮次无效', state: 'error' }; }
      }
      return '<button type="button" class="peer-review-material-button" data-review-material="' + kind + '"' + (historyId ? ' data-review-material-history="' + escapeAttribute(historyId) + '"' : '') + (disabled ? ' disabled' : '') + '>' + peerReviewMaterialTypes[kind] + '<small' + (contextId ? ' id="peerReviewMaterialStatus_' + contextId + '"' : '') + ' class="peer-review-material-status is-' + status.state + '" role="status">' + status.text + '</small></button>';
    }).join('') + '<button type="button" data-review-material-refresh="' + escapeAttribute(historyId || '') + '"' + (disabled ? ' disabled' : '') + '>刷新材料状态</button>';
  }
  function peerReviewMaterialContext(item, round, kind) {
    if (!item || item.id === undefined || item.id === null || item.id === '' || !Object.prototype.hasOwnProperty.call(peerReviewMaterialTypes, kind) || !Number.isSafeInteger(round) || round < 1) throw new Error('审稿材料分类或轮次无效');
    var id = 'peer_review_' + String(item.id) + '_r' + round + '_' + kind;
    if (!/^[A-Za-z0-9_-]{1,120}$/.test(id)) throw new Error('审稿任务编号无效，请重新载入');
    return id;
  }
  async function openPeerReviewMaterials(kind, historyId) {
    var item = activePeerReview();
    if (!item || state.peerReviewTrashOpen || state.peerReviewBusy || state.peerReviewLoading) return false;
    if (!account || !window.__academicOpenAttachments) { toast('请登录云端网页版后使用审稿附件'); return false; }
    var reviewAccount = account.id, taskId = String(item.id), currentRound = Number(item.round || 1);
    var snapshot = historyId ? (item.history || []).find(function (entry) { return String(entry.id) === String(historyId); }) : item;
    if (!snapshot) { toast('此历史轮次已不存在，请重新载入'); return false; }
    var round = Number(snapshot.round || 1), contextId;
    try { contextId = peerReviewMaterialContext(item, round, kind); }
    catch (error) { toast(error.message); return false; }
    if (!await savePeerReview()) return false;
    item = activePeerReview();
    if (!account || account.id !== reviewAccount || state.panel !== 'peer-reviews' || state.peerReviewTrashOpen || !item || String(item.id) !== taskId || Number(item.round || 1) !== currentRound) return false;
    snapshot = historyId ? (item.history || []).find(function (entry) { return String(entry.id) === String(historyId); }) : item;
    if (!snapshot || Number(snapshot.round || 1) !== round) return false;
    return window.__academicOpenAttachments('paper', contextId, (snapshot.title || item.title || '审稿任务') + ' · 第 ' + round + ' 轮 · ' + peerReviewMaterialTypes[kind], '审稿材料按任务、轮次和类型分别保存。配置 R2 后支持大文件分片上传。');
  }
  function renderPeerReviewHistory() {
    var item = state.peerReviewTrashOpen ? null : activePeerReview();
    $('#peerReviewHistorySection').hidden = !item;
    var history = item && Array.isArray(item.history) ? item.history : [];
    $('#peerReviewHistory').innerHTML = history.length ? history.slice().reverse().map(function (snapshot) {
      var content = [['稿件名称', 'title'], ['期刊名称', 'journal'], ['稿件编号', 'manuscriptCode'], ['状态', 'status'], ['邀请日期', 'invitedAt'], ['截止日期', 'dueAt'], ['提交日期', 'submittedAt'], ['稿件或审稿系统链接', 'manuscriptUrl'], ['审稿建议', 'recommendation'], ['总体评价', 'summary'], ['主要意见', 'majorComments'], ['次要意见', 'minorComments'], ['仅供编辑的保密意见', 'editorComments'], ['个人备注', 'notes']].map(function (field) {
        return '<div class="peer-review-history-field"><strong>' + field[0] + '</strong><div>' + escapeHtml(snapshot[field[1]] || '（未填写）') + '</div></div>';
      }).join('');
      var checks = (Array.isArray(snapshot.checklist) ? snapshot.checklist : []).map(function (row, index) { return '<div class="peer-review-history-field"><strong>核对 ' + (index + 1) + ' · ' + escapeHtml(row.kind) + ' · ' + escapeHtml(row.status) + '</strong><div>问题：' + escapeHtml(row.issue) + '\n作者回应：' + escapeHtml(row.response) + '\n我的判断：' + escapeHtml(row.assessment) + '</div></div>'; }).join('');
      return '<details class="peer-review-history-round" data-review-material-round="' + escapeAttribute(snapshot.id) + '"><summary>第 ' + escapeHtml(snapshot.round || 1) + ' 轮 · ' + escapeHtml(snapshot.status || '待决定') + ' · 归档于 ' + escapeHtml(snapshot.archivedAt || '') + '</summary><div class="peer-review-actions">' + peerReviewMaterialButtons(snapshot.id) + '<button type="button" data-review-history-author="' + escapeHtml(snapshot.id) + '"' + (state.peerReviewBusy || state.peerReviewLoading ? ' disabled' : '') + '>导出本轮给作者</button><button type="button" data-review-history-editor="' + escapeHtml(snapshot.id) + '"' + (state.peerReviewBusy || state.peerReviewLoading ? ' disabled' : '') + '>导出本轮给编辑</button></div>' + content + checks + '</details>';
    }).join('') : '<p class="peer-review-history-empty">暂无历史轮次。点击“新建轮次”会先保存并归档当前轮次。</p>';
  }
  function exportPeerReviewHistory(id, audience) {
    var item = activePeerReview();
    if (!item || state.peerReviewTrashOpen || state.peerReviewBusy || state.peerReviewLoading) return false;
    var snapshot = (Array.isArray(item.history) ? item.history : []).find(function (entry) { return String(entry.id) === String(id); });
    if (!snapshot) { toast('此历史轮次已不存在，请重新载入'); return false; }
    return downloadPeerReviewExport(snapshot, audience);
  }
  function startNextPeerReviewRound() {
    var item = activePeerReview();
    if (!item || state.peerReviewTrashOpen || state.peerReviewBusy || state.peerReviewLoading) return Promise.resolve(false);
    var targetRound = Number($('#peerReviewNewRound').value);
    if (!Number.isSafeInteger(targetRound) || targetRound <= Number(item.round || 1)) { toast('请填写大于当前轮次的正整数'); return Promise.resolve(false); }
    if (!confirm('先保存并归档第 ' + (item.round || 1) + ' 轮，然后新建第 ' + targetRound + ' 轮审稿？本轮意见和核对清单会保留在历史中，新一轮意见、日期、核对清单和个人备注将清空。')) return Promise.resolve(false);
    // Queue the live form before locking it; never archive a stale server-only version.
    queuePeerReviewAutoSave();
    var id = item.id, expectedRound = Number(item.round || 1), started = false, reviewRoundAccount = account && account.id;
    state.peerReviewBusy = true; renderPeerReviews();
    return afterCurrentEditorSaved('peer-reviews', function () {
      if ((account && account.id) !== reviewRoundAccount) throw new Error('账号已变化，请重新操作');
      var slot = autoSaveSlots['peer-review:' + id];
      if (slot && slot.dirty) throw new Error('当前意见尚未保存，未开始下一轮，请重试');
      return api('/api/peer-reviews', { method: 'POST', body: JSON.stringify({ action: 'next-round', id: id, expectedRound: expectedRound, targetRound: targetRound }) }).then(function (result) {
        if ((account && account.id) !== reviewRoundAccount) throw new Error('账号已变化，已忽略原账号的响应');
        if (!result.ok) throw new Error(result.error || '开始下一轮失败');
        applyPeerReviewData(result.peerReviews); started = true;
        toast('上一轮已保存并归档，已开始第 ' + (activePeerReview() || {}).round + ' 轮');
      });
    }).then(function () { state.peerReviewBusy = false; renderPeerReviews(); return started; });
  }
  function peerReviewChecklistEditable() {
    return activePeerReview() && !state.peerReviewTrashOpen && !state.peerReviewBusy && !state.peerReviewLoading;
  }
  function peerReviewChecklistRows() {
    var item = activePeerReview();
    if (!item) return [];
    if (!Array.isArray(item.checklist)) item.checklist = [];
    return item.checklist;
  }
  function renderPeerReviewChecklistProgress() {
    var rows = peerReviewChecklistRows();
    $('#peerReviewChecklistProgress').textContent = '共 ' + rows.length + ' 条 · 已解决 ' + rows.filter(function (row) { return row.status === '已解决'; }).length + ' · 部分解决 ' + rows.filter(function (row) { return row.status === '部分解决'; }).length + ' · 未解决 ' + rows.filter(function (row) { return row.status === '未解决'; }).length + ' · 待核对 ' + rows.filter(function (row) { return row.status === '待核对'; }).length;
  }
  function renderPeerReviewChecklist() {
    var item = activePeerReview(), editable = peerReviewChecklistEditable(), rows = peerReviewChecklistRows();
    $('#peerReviewChecklistAdd').disabled = !editable || rows.length >= 100;
    $('#peerReviewChecklistImport').disabled = !editable || !(item && Array.isArray(item.history) && item.history.length) || rows.length >= 100;
    var disabled = editable ? '' : ' disabled';
    $('#peerReviewChecklist').innerHTML = rows.map(function (row, index) {
      function select(field, values) { return '<select data-review-check-field="' + field + '"' + disabled + '>' + values.map(function (value) { return '<option' + (row[field] === value ? ' selected' : '') + '>' + value + '</option>'; }).join('') + '</select>'; }
      function area(label, field) { return '<label>' + label + '<textarea maxlength="10000" data-review-check-field="' + field + '"' + disabled + '>' + escapeHtml(row[field] || '') + '</textarea></label>'; }
      return '<section class="peer-review-check-row" data-review-check-id="' + escapeHtml(row.id) + '"><div class="peer-review-check-head"><strong>问题 ' + (index + 1) + '</strong><small>' + (row.sourceRound ? '引用第 ' + escapeHtml(row.sourceRound) + ' 轮' : '手动添加') + '</small><button type="button" data-review-check-delete="' + escapeHtml(row.id) + '"' + disabled + '>删除</button></div><div class="peer-review-meta"><label>问题类型' + select('kind', ['主要意见', '次要意见', '补充问题']) + '</label><label>核对状态' + select('status', ['待核对', '已解决', '部分解决', '未解决']) + '</label>' + area('上一轮问题／待核对问题', 'issue') + area('作者回应', 'response') + '</div>' + area('我的判断（内部记录，不自动导出）', 'assessment') + '</section>';
    }).join('') || '<p class="peer-review-history-empty">点击“+ 新建问题”逐条填写，或引用上一轮的主要／次要意见。不会引用编辑保密意见及个人备注。</p>';
    renderPeerReviewChecklistProgress();
  }
  function addPeerReviewCheck() {
    if (!peerReviewChecklistEditable()) return false;
    var rows = peerReviewChecklistRows();
    if (rows.length >= 100) { toast('每轮最多支持 100 条核对问题'); return false; }
    var id = 'check-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
    rows.push({ id: id, kind: '补充问题', status: '待核对', issue: '', response: '', assessment: '', sourceHistoryId: '', sourceRound: '', sourceKey: '' });
    queuePeerReviewAutoSave(); renderPeerReviewChecklist();
    var input = $('#peerReviewChecklist [data-review-check-id="' + id + '"] [data-review-check-field="issue"]');
    if (input) input.focus();
    return true;
  }
  function splitPeerReviewIssues(text) {
    // Only split explicit numbered/bulleted lines; unnumbered paragraphs remain one editable issue.
    var lines = String(text || '').replace(/\r\n?/g, '\n').split('\n'), parts = [], current = [];
    lines.forEach(function (line) {
      if (/^\s*(?:(?:\d+[.)、．]|[（(]\d+[）)])\s*\S|[-*•]\s+\S)/.test(line) && current.join('\n').trim()) { parts.push(current.join('\n').trim()); current = []; }
      current.push(line);
    });
    if (current.join('\n').trim()) parts.push(current.join('\n').trim());
    return parts;
  }
  function importPreviousPeerReviewChecks() {
    if (!peerReviewChecklistEditable()) return false;
    var item = activePeerReview(), history = Array.isArray(item.history) ? item.history : [], snapshot = history[history.length - 1];
    if (!snapshot) { toast('暂无上一轮历史，请先开始下一轮'); return false; }
    var rows = peerReviewChecklistRows(), additions = [];
    [['majorComments', '主要意见'], ['minorComments', '次要意见']].forEach(function (group) {
      splitPeerReviewIssues(snapshot[group[0]]).forEach(function (issue, index) {
        var sourceKey = group[0] + ':' + index;
        if (rows.some(function (row) { return row.sourceHistoryId === snapshot.id && row.sourceKey === sourceKey; })) return;
        additions.push({ id: 'check-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10), kind: group[1], status: '待核对', issue: issue, response: '', assessment: '', sourceHistoryId: snapshot.id, sourceRound: snapshot.round, sourceKey: sourceKey });
      });
    });
    if (!additions.length) { toast('上一轮没有可引用的新问题，或已全部引用'); return false; }
    if (rows.length + additions.length > 100 || additions.some(function (row) { return row.issue.length > 10000; })) { toast('上一轮意见过多或单条过长，请手动拆分后逐条新建'); return false; }
    item.checklist = rows.concat(additions);
    queuePeerReviewAutoSave(); renderPeerReviewChecklist(); toast('已引用 ' + additions.length + ' 条问题，请核对分条结果'); return true;
  }
  function editPeerReviewFolder(id) {
    if (state.peerReviewBusy || state.peerReviewLoading || state.peerReviewTrashOpen) return;
    var folder = (state.peerReviews.folders || []).find(function (entry) { return entry.id === id; });
    peerReviewFolderEditingId = folder ? folder.id : '';
    $('#peerReviewFolderName').value = folder ? folder.name : '';
    $('#peerReviewFolderSubmit').textContent = folder ? '保存名称' : '创建文件夹';
    $('#peerReviewFolderForm').hidden = false; $('#peerReviewFolderName').focus();
  }
  function savePeerReviewFolder(action, folderId, name) {
    if (state.peerReviewBusy || state.peerReviewLoading || state.peerReviewTrashOpen) return Promise.resolve(false);
    if (action === 'delete-folder' && !confirm('删除文件夹？其中的审稿任务（含回收站）将移到未分类，不会删除任务或轮次历史。')) return Promise.resolve(false);
    var saved = false, reviewFolderAccount = account && account.id;
    state.peerReviewBusy = true; renderPeerReviews();
    return afterCurrentEditorSaved('peer-reviews', function () {
      if ((account && account.id) !== reviewFolderAccount) throw new Error('账号已变化，请重新操作');
      return api('/api/peer-reviews', { method: 'POST', body: JSON.stringify({ action: action, folderId: folderId, name: name }) }).then(function (result) {
        if ((account && account.id) !== reviewFolderAccount) throw new Error('账号已变化，已忽略原账号的响应');
        if (!result.ok) throw new Error(result.error || '文件夹操作失败');
        applyPeerReviewData(result.peerReviews); saved = true;
        if (result.createdFolderId) { state.peerReviewFolderFilter = result.createdFolderId; state.peerReviewFolderCollapsed[result.createdFolderId] = false; }
        $('#peerReviewFolderForm').hidden = true; toast(action === 'delete-folder' ? '文件夹已删除，任务已保留' : '文件夹已保存');
      });
    }).then(function () { state.peerReviewBusy = false; renderPeerReviews(); return saved; });
  }
  function bindPeerReviewEvents() {
    $('#peerReviewFolderNew').addEventListener('click', function () { editPeerReviewFolder(''); });
    $('#peerReviewFolderCancel').addEventListener('click', function () { $('#peerReviewFolderForm').hidden = true; });
    $('#peerReviewFolderForm').addEventListener('submit', function (event) { event.preventDefault(); savePeerReviewFolder(peerReviewFolderEditingId ? 'rename-folder' : 'create-folder', peerReviewFolderEditingId, $('#peerReviewFolderName').value); });
    $('#peerReviewFolderFilter').addEventListener('change', function () { state.peerReviewFolderFilter = this.value; renderPeerReviewList(); });
    $('#peerReviewList').addEventListener('toggle', function (event) { if (event.target.matches && event.target.matches('[data-review-folder]') && event.target.isConnected) state.peerReviewFolderCollapsed[event.target.dataset.reviewFolder] = !event.target.open; }, true);
    $('#peerReviewNew').addEventListener('click', function () { mutatePeerReview('create'); });
    $('#peerReviewSave').addEventListener('click', savePeerReview);
    $('#peerReviewExportAuthor').addEventListener('click', function () { exportPeerReview('author'); });
    $('#peerReviewExportEditor').addEventListener('click', function () { exportPeerReview('editor'); });
    $('#peerReviewNextRound').addEventListener('click', startNextPeerReviewRound);
    $('#peerReviewMaterials').addEventListener('click', function (event) {
      var refresh = event.target.closest('[data-review-material-refresh]');
      if (refresh) { loadPeerReviewMaterialStatus('', true); return; }
      var button = event.target.closest('[data-review-material]');
      if (button) openPeerReviewMaterials(button.dataset.reviewMaterial);
    });
    $('#peerReviewHistory').addEventListener('toggle', function (event) {
      if (event.target.matches && event.target.matches('[data-review-material-round]') && event.target.open && event.target.isConnected) loadPeerReviewMaterialStatus(event.target.dataset.reviewMaterialRound);
    }, true);
    window.addEventListener('academic-attachments-changed', function (event) {
      var detail = event.detail, item = activePeerReview();
      if (!item || !account || !detail || detail.kind !== 'paper') return;
      var rounds = [item].concat(item.history || []);
      var belongs = rounds.some(function (round) {
        return Object.keys(peerReviewMaterialTypes).some(function (kind) {
          try { return peerReviewMaterialContext(item, Number(round.round || 1), kind) === detail.contextId; }
          catch (error) { return false; }
        });
      });
      if (belongs) loadPeerReviewMaterialCount(detail.contextId, true);
    });
    $('#peerReviewChecklistAdd').addEventListener('click', addPeerReviewCheck);
    $('#peerReviewChecklistImport').addEventListener('click', importPreviousPeerReviewChecks);
    function editCheck(event) {
      if (!peerReviewChecklistEditable()) return;
      var input = event.target.closest('[data-review-check-field]'), container = event.target.closest('[data-review-check-id]');
      if (!input || !container || ['issue', 'response', 'assessment', 'kind', 'status'].indexOf(input.dataset.reviewCheckField) < 0) return;
      var row = peerReviewChecklistRows().find(function (entry) { return entry.id === container.dataset.reviewCheckId; });
      if (!row) return;
      row[input.dataset.reviewCheckField] = input.value;
      queuePeerReviewAutoSave(); renderPeerReviewChecklistProgress();
    }
    $('#peerReviewChecklist').addEventListener('input', editCheck);
    $('#peerReviewChecklist').addEventListener('change', editCheck);
    $('#peerReviewChecklist').addEventListener('click', function (event) {
      if (!peerReviewChecklistEditable()) return;
      var button = event.target.closest('[data-review-check-delete]');
      if (!button) return;
      var item = activePeerReview(), row = peerReviewChecklistRows().find(function (entry) { return entry.id === button.dataset.reviewCheckDelete; });
      if (!row || (row.issue || row.response || row.assessment) && !confirm('删除这一条核对问题？其他问题和历史轮次不受影响。')) return;
      item.checklist = item.checklist.filter(function (entry) { return entry.id !== row.id; });
      queuePeerReviewAutoSave(); renderPeerReviewChecklist();
    });
    $('#peerReviewHistory').addEventListener('click', function (event) {
      var refresh = event.target.closest('[data-review-material-refresh]');
      if (refresh) { loadPeerReviewMaterialStatus(refresh.dataset.reviewMaterialRefresh, true); return; }
      var material = event.target.closest('[data-review-material]');
      if (material) { openPeerReviewMaterials(material.dataset.reviewMaterial, material.dataset.reviewMaterialHistory); return; }
      var author = event.target.closest('[data-review-history-author]'), editor = event.target.closest('[data-review-history-editor]');
      if (author) exportPeerReviewHistory(author.dataset.reviewHistoryAuthor, 'author');
      if (editor) exportPeerReviewHistory(editor.dataset.reviewHistoryEditor, 'editor');
    });
    $('#peerReviewDelete').addEventListener('click', function () { mutatePeerReview('trash', state.peerReviewId); });
    $('#peerReviewTrash').addEventListener('click', function () {
      if (state.peerReviewBusy || state.peerReviewLoading) return;
      afterCurrentEditorSaved('peer-reviews', function () { state.peerReviewTrashOpen = !state.peerReviewTrashOpen; renderPeerReviews(); });
    });
    $('#peerReviewList').addEventListener('click', function (event) {
      if (state.peerReviewBusy || state.peerReviewLoading) return;
      var renameFolder = event.target.closest('[data-review-folder-rename]'), deleteFolder = event.target.closest('[data-review-folder-delete]');
      if (renameFolder || deleteFolder) { event.preventDefault(); if (renameFolder) editPeerReviewFolder(renameFolder.dataset.reviewFolderRename); else savePeerReviewFolder('delete-folder', deleteFolder.dataset.reviewFolderDelete); return; }
      var open = event.target.closest('[data-review-open]'), restore = event.target.closest('[data-review-restore]'), purge = event.target.closest('[data-review-purge]');
      if (open) afterCurrentEditorSaved('peer-reviews', function () { state.peerReviewId = open.dataset.reviewOpen; renderPeerReviews(); });
      if (restore) mutatePeerReview('restore', restore.dataset.reviewRestore);
      if (purge) mutatePeerReview('purge', purge.dataset.reviewPurge);
    });
    $('#peerReviewSearch').addEventListener('input', function () { state.peerReviewQuery = this.value; renderPeerReviewList(); });
    $('#peerReviewFilter').addEventListener('change', function () { state.peerReviewFilter = this.value; renderPeerReviewList(); });
    Object.keys(peerReviewFieldMap).forEach(function (field) {
      var input = $('#' + peerReviewFieldMap[field]);
      input.addEventListener('input', queuePeerReviewAutoSave); input.addEventListener('change', queuePeerReviewAutoSave);
    });
  }

  // ===== 变量库：按实证研究角色记录变量定义与测量口径 =====
  var variableRoles = ['被解释变量', '核心解释变量', '控制变量', '机制变量', '调节变量', '经济后果变量', '异质性分析变量', '其他'];
  var pendingVariableCsvImport = null;
  var variableCollapsedStorageKey = 'academic-workbench-variable-collapsed-v2';
  var variableCollapsedRoles = (function () { try { return JSON.parse(localStorage.getItem(variableCollapsedStorageKey) || '{}') || {}; } catch (_) { return {}; } }());
  function normalizeVariableRoles(role) {
    var roles = Array.isArray(role) ? role : [role];
    roles = roles.filter(function (value, index, all) { return variableRoles.indexOf(value) >= 0 && all.indexOf(value) === index; });
    return roles.length ? [roles[0]] : ['其他'];
  }
  function displayVariableRoleText(role) { return normalizeVariableRoles(role).join('、'); }
  function toggleVariableRole(role, button) {
    var searching = Boolean(normalizeVariableSearchText(state.variableQuery));
    var store = searching ? state.variableSearchCollapsedRoles || (state.variableSearchCollapsedRoles = {}) : variableCollapsedRoles;
    var wasCollapsed = Object.prototype.hasOwnProperty.call(store, role) ? !!store[role] : !searching;
    store[role] = !wasCollapsed;
    if (!searching) { try { localStorage.setItem(variableCollapsedStorageKey, JSON.stringify(variableCollapsedRoles)); } catch (_) {} }
    if (button) { var collapsed = store[role], group = button.closest('.variable-role-group'), items = group && group.querySelector('.variable-role-items'); button.classList.toggle('is-collapsed', collapsed); button.setAttribute('aria-expanded', String(!collapsed)); if (items) items.hidden = collapsed; }
  }
  function loadVariableLibrary() {
    return api('/api/variable-library').then(function (res) {
      if (!res.ok) { toast(res.error || '变量库加载失败'); return; }
      state.variableLibrary = Object.assign({ items: [], trash: [] }, res.variableLibrary || {});
      var items = state.variableLibrary.items || [];
      if (!items.some(function (item) { return String(item.id) === String(state.variableId); })) state.variableId = items[0] ? items[0].id : null;
      return Promise.all([api('/api/references'), api('/api/research-projects')]).then(function (results) {
        if (results[0].ok) state.referenceLibrary = Object.assign({ items: [], trash: [], folders: [] }, results[0].referenceLibrary || {});
        if (results[1].ok) state.researchProjects = Object.assign({ projects: [], trash: [] }, results[1].researchProjects || {});
        renderVariableLibrary();
      });
    });
  }
  function activeVariable() { return (state.variableLibrary.items || []).filter(function (item) { return String(item.id) === String(state.variableId); })[0] || null; }
  function reorderVariableItems(sourceId, targetId) {
    var previous = (state.variableLibrary.items || []).slice();
    var ordered = previous.slice();
    var from = ordered.findIndex(function (item) { return String(item.id) === String(sourceId); });
    var to = ordered.findIndex(function (item) { return String(item.id) === String(targetId); });
    if (from < 0 || to < 0 || from === to) return;
    var moved = ordered.splice(from, 1)[0];
    ordered.splice(to > from ? to - 1 : to, 0, moved);
    state.variableLibrary.items = ordered;
    renderVariableLibrary();
    api('/api/variable-library', { method: 'POST', body: JSON.stringify({ action: 'reorder', ids: ordered.map(function (item) { return String(item.id); }) }) }).then(function (res) {
      if (!res.ok) throw new Error(res.error || '变量顺序保存失败');
      state.variableLibrary = Object.assign({ items: [], trash: [] }, res.variableLibrary || {});
      renderVariableLibrary();
      toast('变量顺序已保存');
    }).catch(function (error) {
      state.variableLibrary.items = previous;
      renderVariableLibrary();
      toast((error && error.message) || '变量顺序保存失败');
    });
  }
  function variableFields() { return ['variableName', 'variableDefinition']; }
  function csvCell(value) { return '"' + String(value == null ? '' : value).replace(/"/g, '""') + '"'; }
  function exportVariableCsv() {
    var headers = ['变量ID', '变量名称', '研究角色', '概念定义', '衡量方式', '数据来源', '工具变量', '参考文献'];
    var rows = [headers];
    (state.variableLibrary.items || []).forEach(function (item) {
      normalizedVariableMeasureReferences(item).forEach(function (entry) {
        rows.push([item.id, item.name || '', displayVariableRoleText(entry.role), item.definition || '', entry.measures.filter(Boolean).join(' / '), entry.source || '', entry.instrumentVariables.filter(Boolean).join(' / '), entry.papers.filter(Boolean).join(' / ')]);
      });
    });
    var csv = '\uFEFF' + rows.map(function (row) { return row.map(csvCell).join(','); }).join('\r\n');
    var url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    var link = document.createElement('a');
    link.href = url;
    link.download = '变量库-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toast('变量库 CSV 已导出，可用 Excel 打开');
  }
  function downloadVariableCsvTemplate() {
    var rows = [
      ['变量ID', '变量名称', '研究角色', '概念定义', '衡量方式', '数据来源', '工具变量', '参考文献'],
      ['示例行-导入前请删除', '示例变量（请修改或删除）', '被解释变量', '请替换为变量的理论含义与研究语境', '请填写指标构造、计算公式或赋值规则', '请填写数据集名称、样本范围与口径', '请填写工具变量名称或构造方式', '请填写作者、年份或 DOI']
    ];
    var csv = '\uFEFF' + rows.map(function (row) { return row.map(csvCell).join(','); }).join('\r\n');
    var url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    var link = document.createElement('a');
    link.href = url;
    link.download = '变量库导入模板-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toast('模板已下载。请替换或删除示例行后再导入');
  }
  function parseVariableCsv(text) {
    var rows = [], row = [], cell = '', quoted = false;
    for (var i = 0; i < text.length; i += 1) {
      var character = text[i];
      if (quoted) {
        if (character === '"' && text[i + 1] === '"') { cell += '"'; i += 1; }
        else if (character === '"') quoted = false;
        else cell += character;
      } else if (character === '"' && !cell) quoted = true;
      else if (character === ',') { row.push(cell); cell = ''; }
      else if (character === '\n' || character === '\r') {
        if (character === '\r' && text[i + 1] === '\n') i += 1;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += character;
    }
    if (quoted) throw new Error('CSV 文件中的双引号没有正确闭合');
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  function importVariableCsvFile(event) {
    var file = event.target.files && event.target.files[0];
    if (!file) return;
    event.target.value = '';
    if (file.size > 5 * 1024 * 1024) { toast('CSV 文件不能超过 5 MB'); return; }
    file.text().then(function (text) {
      var rows = parseVariableCsv(text.replace(/^\uFEFF/, '')).filter(function (row) { return row.some(function (value) { return String(value || '').trim(); }); });
      if (rows.length < 2) throw new Error('CSV 中没有可导入的数据行');
      if (rows.length - 1 > 3000) throw new Error('CSV 最多支持导入 3,000 行');
      var headerLabels = rows.shift().map(function (value) { return String(value || '').trim().replace(/^\uFEFF/, ''); });
      var headers = headerLabels.map(function (value) { return value.toLowerCase(); });
      function column(names) { return headers.findIndex(function (header) { return names.indexOf(header) >= 0; }); }
      var fields = {
        id: { label: '变量 ID', aliases: ['变量id', '变量编号', 'id'], optional: true },
        name: { label: '变量名称（必填）', aliases: ['变量名称', '变量名', 'name', 'variable name'] },
        role: { label: '研究角色', aliases: ['研究角色', 'role'], optional: true },
        definition: { label: '概念定义', aliases: ['概念定义', '变量定义', 'definition'], optional: true },
        measure: { label: '衡量方式', aliases: ['衡量方式', '计量方式', 'measure'], optional: true },
        source: { label: '数据来源', aliases: ['数据来源', '数据来源与口径', 'source'], optional: true },
        instrument: { label: '工具变量', aliases: ['工具变量', 'instrument', 'instrument variable'], optional: true },
        paper: { label: '参考文献', aliases: ['参考文献', '文献依据', 'paper', 'reference'], optional: true }
      };
      var mapping = {};
      Object.keys(fields).forEach(function (key) { mapping[key] = column(fields[key].aliases); });
      pendingVariableCsvImport = {
        headers: headerLabels,
        rows: rows.map(function (cells, index) { return { cells: cells, record: index + 2 }; }),
        fields: fields,
        mapping: mapping,
        fileName: file.name || 'variable-import.csv',
        groups: [],
        issues: [],
        fatal: []
      };
      renderVariableImportMapping();
      $('#variableImportDuplicateToggle').checked = false;
      $('#variableImportUpdateToggle').checked = false;
      $('#variableImportModal').hidden = false;
      renderVariableImportPreview();
    }).catch(function (error) { toast((error && error.message) || 'CSV 导入失败'); });
  }
  function renderVariableImportMapping() {
    if (!pendingVariableCsvImport) return;
    var data = pendingVariableCsvImport;
    data.mappingMarkup = Object.keys(data.fields).map(function (key) {
      var field = data.fields[key];
      var options = '<option value="-1">' + (field.optional ? '不导入' : '请选择列') + '</option>' + data.headers.map(function (header, index) { return '<option value="' + index + '">' + escapeHtml(header || ('第 ' + (index + 1) + ' 列')) + '</option>'; }).join('');
      return '<label class="variable-import-map-field">' + escapeHtml(field.label) + '<select data-variable-import-field="' + key + '"' + (key === 'name' ? ' required' : '') + '>' + options + '</select></label>';
    }).join('');
    $('#variableImportMapping').innerHTML = data.mappingMarkup;
    Object.keys(data.mapping).forEach(function (key) {
      var select = $('#variableImportMapping').querySelector('[data-variable-import-field="' + key + '"]');
      if (select) select.value = String(data.mapping[key]);
    });
  }
  function getVariableImportChanges(group, current) {
    function short(value) {
      value = String(value == null || value === '' ? '（空）' : value).replace(/\s+/g, ' ');
      return value.length > 70 ? value.slice(0, 67) + '…' : value;
    }
    function referenceText(entries) {
      return (entries || []).map(function (entry) { return [Array.isArray(entry.measures) ? entry.measures.filter(Boolean).join(' / ') : entry.measure, entry.source, entry.instruments, entry.paper].filter(Boolean).join(' / '); }).filter(Boolean).join('；') || '（空）';
    }
    var changes = [];
    function compare(label, before, after) {
      if (before !== after) changes.push({ label: label, before: short(before), after: short(after) });
    }
    compare('变量名称', String(current.name || ''), group.name);
    compare('研究角色', normalizeVariableRoles(current.role)[0], group.role);
    compare('概念定义', String(current.definition || ''), group.definition);
    var oldEntries = normalizedVariableMeasureReferences(current).map(function (entry) { return { role: normalizeVariableRoles(entry.role)[0], source: entry.source, measure: entry.measures.filter(Boolean).join(' / '), instruments: entry.instrumentVariables.filter(Boolean).join(' / '), paper: entry.paper }; });
    var newEntries = group.entries.map(function (entry) { return { role: normalizeVariableRoles(entry.role)[0], source: entry.source, measure: entry.measure, instruments: entry.instrumentVariables.join(' / '), paper: entry.paper }; });
    if (JSON.stringify(oldEntries) !== JSON.stringify(newEntries)) compare('衡量方式/数据来源/工具变量/参考文献', referenceText(oldEntries), referenceText(newEntries));
    return changes;
  }
  function renderVariableImportPreview() {
    if (!pendingVariableCsvImport) return;
    var data = pendingVariableCsvImport;
    var groups = [], byKey = Object.create(null), issues = [], fatal = [];
    data.rows.forEach(function (record) {
      var row = record.cells;
      if (row.length !== data.headers.length) issues.push({ record: record.record, message: row.length < data.headers.length ? '列数少于表头' : '列数多于表头', cells: row });
      function value(key) { var index = data.mapping[key]; return index >= 0 ? String(row[index] || '').trim() : ''; }
      var name = value('name');
      if (!name) { issues.push({ record: record.record, message: '变量名称为空，已跳过该行', cells: row }); return; }
      var roleText = value('role').split(/[、;,，；]/)[0].trim();
      var role = variableRoles.indexOf(roleText) >= 0 ? roleText : '其他';
      if (roleText && role === '其他' && roleText !== '其他') issues.push({ record: record.record, message: '无法识别研究角色“' + roleText + '”，将按“其他”导入', cells: row });
      var definition = value('definition'), source = value('source'), measure = value('measure'), instrument = value('instrument'), paper = value('paper'), externalId = value('id');
      var key = externalId ? 'id:' + externalId : 'fallback:' + [name, role, definition].join('\u001f');
      var group = byKey[key];
      if (!group) { group = byKey[key] = { id: externalId, name: name.slice(0, 200), role: role, definition: definition.slice(0, 20000), entries: [], sourceRecords: [] }; groups.push(group); }
      group.sourceRecords.push(record.record);
      group.entries.push({ role: [group.role], source: source.slice(0, 20000), measure: measure.slice(0, 20000), instrumentVariables: [instrument.slice(0, 20000)], paper: paper.slice(0, 500) });
    });
    if (groups.length > 500) fatal.push('变量数量超过 500 个，请拆分文件后再导入。');
    if (groups.some(function (group) { return group.entries.length > 100; })) fatal.push('单个变量的衡量记录超过 100 条，请拆分文件后再导入。');
    if (!groups.length) fatal.push('没有识别到有效变量；请检查或调整“变量名称”列映射。');
    var existingKeys = Object.create(null), existingById = Object.create(null);
    (state.variableLibrary.items || []).forEach(function (item) {
      existingKeys[[String(item.name || '').trim().toLocaleLowerCase(), normalizeVariableRoles(item.role)[0]].join('\u001f')] = true;
      existingById[String(item.id)] = item;
    });
    var seenKeys = Object.create(null);
    groups.forEach(function (group) {
      var key = [group.name.trim().toLocaleLowerCase(), group.role].join('\u001f');
      group.updateTarget = group.id ? existingById[String(group.id)] || null : null;
      group.updateChanges = group.updateTarget ? getVariableImportChanges(group, group.updateTarget) : [];
      group.duplicate = !group.updateTarget && (!!existingKeys[key] || !!seenKeys[key]);
      seenKeys[key] = true;
    });
    data.groups = groups;
    data.issues = issues;
    data.fatal = fatal;
    var duplicates = groups.filter(function (group) { return group.duplicate; });
    var updates = groups.filter(function (group) { return group.updateTarget && group.updateChanges.length; });
    var unchanged = groups.filter(function (group) { return group.updateTarget && !group.updateChanges.length; });
    var includeDuplicates = $('#variableImportDuplicateToggle').checked;
    var includeUpdates = $('#variableImportUpdateToggle').checked;
    var importable = groups.filter(function (group) {
      if (group.updateTarget) return includeUpdates && group.updateChanges.length > 0;
      return includeDuplicates || !group.duplicate;
    });
    var newCount = importable.filter(function (group) { return !group.updateTarget; }).length;
    var updateCount = importable.filter(function (group) { return !!group.updateTarget; }).length;
    $('#variableImportSummary').textContent = '识别到 ' + groups.length + ' 个变量、' + groups.reduce(function (sum, group) { return sum + group.entries.length; }, 0) + ' 条衡量记录；新增 ' + groups.filter(function (group) { return !group.updateTarget && !group.duplicate; }).length + ' 个，ID 匹配更新 ' + updates.length + ' 个，重复 ' + duplicates.length + ' 个，需检查 ' + issues.length + ' 行。' + (unchanged.length ? '另有 ' + unchanged.length + ' 个 ID 匹配项内容未变化。' : '');
    var updateDetails = updates.slice(0, 8).map(function (group) {
      return '<div class="variable-import-update-item"><strong>' + escapeHtml(group.name) + '</strong><span>' + group.updateChanges.map(function (change) { return escapeHtml(change.label + '：' + change.before + ' → ' + change.after); }).join('；') + '</span></div>';
    }).join('');
    $('#variableImportUpdateSummary').innerHTML = updateDetails + (updates.length > 8 ? '<div class="variable-import-update-item">另有 ' + (updates.length - 8) + ' 个 ID 匹配项，勾选后也将更新。</div>' : '');
    $('#variableImportUpdateSummary').hidden = !updates.length;
    $('#variableImportIssuesSummary').textContent = fatal.concat(issues.slice(0, 5).map(function (issue) { return 'CSV 记录 ' + issue.record + '：' + issue.message; })).join('；') + (issues.length > 5 ? '；另有 ' + (issues.length - 5) + ' 行问题或警告' : '');
    $('#variableImportIssuesSummary').hidden = !fatal.length && !issues.length;
    $('#variableImportIssuesDownload').hidden = !issues.length;
    $('#variableImportUpdateOption').hidden = !updates.length;
    $('#variableImportDuplicateWarning').hidden = !duplicates.length;
    $('#variableImportDuplicateWarning').textContent = duplicates.length ? (includeDuplicates ? '已选择同时导入重复项；不会覆盖已有变量。' : '重复项默认跳过，不会覆盖已有变量。可勾选下方选项强制导入。') : '未发现与现有变量重名且角色相同的条目。';
    $('#variableImportConfirm').textContent = fatal.length ? '暂不可导入' : (importable.length ? '新增 ' + newCount + ' · 更新 ' + updateCount : '没有可导入项');
    $('#variableImportConfirm').disabled = fatal.length > 0 || importable.length === 0;
    var visible = groups.slice(0, 80);
    $('#variableImportRows').innerHTML = visible.map(function (group) {
      var label = group.updateTarget ? (group.updateChanges.length ? 'ID 匹配 · 更新' : 'ID 匹配 · 无变化') : (group.duplicate ? '重复' : '新增');
      var statusClass = group.updateTarget ? ' is-update' : (group.duplicate ? ' is-duplicate' : '');
      return '<tr><td>' + escapeHtml(group.name) + '</td><td>' + escapeHtml(group.role) + '</td><td>' + group.entries.length + '</td><td><span class="variable-import-status' + statusClass + '">' + label + '</span></td></tr>';
    }).join('');
    $('#variableImportMore').hidden = groups.length <= visible.length;
    $('#variableImportMore').textContent = groups.length > visible.length ? '仅预览前 ' + visible.length + ' 项；其余 ' + (groups.length - visible.length) + ' 项也会按相同规则处理。' : '';
  }
  function downloadVariableImportIssues() {
    if (!pendingVariableCsvImport || !pendingVariableCsvImport.issues.length) return;
    function csvCell(value) { return '"' + String(value == null ? '' : value).replace(/"/g, '""') + '"'; }
    var data = pendingVariableCsvImport;
    var output = [data.headers.concat(['导入问题/警告']).map(csvCell).join(',')];
    data.issues.forEach(function (issue) { output.push(issue.cells.concat(['CSV 记录 ' + issue.record + '：' + issue.message]).map(csvCell).join(',')); });
    var blob = new Blob(['\uFEFF' + output.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url;
    link.download = '变量导入问题-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(link); link.click(); link.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  function closeVariableImportPreview() {
    pendingVariableCsvImport = null;
    $('#variableImportModal').hidden = true;
  }
  function commitVariableCsvImport() {
    if (!pendingVariableCsvImport) return;
    var allGroups = pendingVariableCsvImport.groups;
    var includeDuplicates = $('#variableImportDuplicateToggle').checked;
    var includeUpdates = $('#variableImportUpdateToggle').checked;
    var groups = allGroups.filter(function (group) { return includeDuplicates || !group.duplicate; });
    groups = groups.filter(function (group) { return !group.updateTarget || (includeUpdates && group.updateChanges.length > 0); });
    if (!groups.length) return;
    var button = $('#variableImportConfirm');
    button.disabled = true;
    button.textContent = '正在导入…';
    var updateIds = groups.filter(function (group) { return !!group.updateTarget; }).map(function (group) { return String(group.id); });
    api('/api/variable-library', { method: 'POST', body: JSON.stringify({ action: 'import', updateExisting: includeUpdates, updateIds: updateIds, items: groups.map(function (group) { return { id: group.id || '', name: group.name, role: group.role, definition: group.definition, measureReferences: group.entries }; }) }) }).then(function (res) {
      if (!res.ok) throw new Error(res.error || 'CSV 导入失败');
      state.variableLibrary = Object.assign({ items: [], trash: [] }, res.variableLibrary || {});
      state.variableId = res.importedIds && res.importedIds[0] || null;
      state.variableTrashOpen = false;
      state.variableCategoryFilter = 'all';
      state.variableQuery = '';
      closeVariableImportPreview();
      renderVariableLibrary();
      var updatedCount = groups.filter(function (group) { return !!group.updateTarget; }).length;
      var addedCount = groups.length - updatedCount;
      toast('已新增 ' + addedCount + ' 个、更新 ' + updatedCount + ' 个变量' + (allGroups.length > groups.length ? '，跳过 ' + (allGroups.length - groups.length) + ' 项' : ''));
    }).catch(function (error) {
      button.disabled = false;
      renderVariableImportPreview();
      toast((error && error.message) || 'CSV 导入失败');
    });
  }
  function variableImportHistory() {
    var library = state.variableLibrary || {};
    if (Array.isArray(library.importHistory)) return library.importHistory;
    return library.importUndo ? [library.importUndo] : [];
  }
  function openVariableImportHistory() {
    state.variableImportUndoConflict = null;
    renderVariableImportHistory();
    $('#variableImportHistoryModal').hidden = false;
  }
  function closeVariableImportHistory() {
    $('#variableImportHistoryModal').hidden = true;
  }
  function renderVariableImportHistory() {
    var list = $('#variableImportHistoryList'), history = variableImportHistory();
    if (!list) return;
    var conflict = $('#variableImportHistoryConflict'), lastConflict = state.variableImportUndoConflict;
    if (conflict) {
      conflict.hidden = !lastConflict;
      conflict.innerHTML = lastConflict ? '<strong>' + escapeHtml(lastConflict.message || '此批次无法撤销') + '</strong><ul>' + lastConflict.items.map(function (item) { return '<li><b>' + escapeHtml(item.name || ('变量 ID ' + item.id)) + '</b>：' + escapeHtml(item.reason || '内容发生变化') + '</li>'; }).join('') + '</ul>' : '';
    }
    if (!history.length) {
      list.innerHTML = '<div class="variable-import-history-empty">暂无可撤销的 CSV 导入记录</div>';
      return;
    }
    function namesFor(entries) {
      return (Array.isArray(entries) ? entries : []).map(function (entry) {
        var current = (state.variableLibrary && state.variableLibrary.items || []).filter(function (item) { return String(item.id) === String(entry.id); })[0];
        var trashed = (state.variableLibrary && state.variableLibrary.trash || []).filter(function (item) { return String(item.item && item.item.id) === String(entry.id); })[0];
        return String(entry.name || current && current.name || trashed && trashed.item && trashed.item.name || ('变量 ID ' + entry.id));
      });
    }
    function listMarkup(label, entries) {
      var names = namesFor(entries);
      if (!names.length) return '';
      return '<details class="variable-import-history-details"><summary>' + label + '变量（' + names.length + '）</summary><ul>' + names.map(function (name) { return '<li>' + escapeHtml(name) + '</li>'; }).join('') + '</ul></details>';
    }
    list.innerHTML = history.map(function (entry, index) {
      var created = Array.isArray(entry.created) ? entry.created.length : 0;
      var updated = Array.isArray(entry.updated) ? entry.updated.length : 0;
      var disabled = Boolean(state.variableImportUndoPending);
      return '<article class="variable-import-history-row"><div class="variable-import-history-body"><div class="variable-import-history-meta"><strong>' + (index === 0 ? '最近一次导入' : '导入记录 ' + (index + 1)) + '</strong><time>' + escapeHtml(entry.createdAt || '时间未知') + '</time><span>新增 ' + created + ' · 更新 ' + updated + '</span></div>' + listMarkup('新增', entry.created) + listMarkup('更新', entry.updated) + '</div><button type="button" data-variable-import-undo="' + escapeHtml(entry.id || '') + '"' + (disabled ? ' disabled' : '') + '>撤销此批</button></article>';
    }).join('');
  }
  function undoVariableCsvImport(importId) {
    var history = variableImportHistory();
    var undo = history.filter(function (entry) { return !importId || String(entry.id || '') === String(importId); })[0];
    if (!undo || state.variableImportUndoPending) return;
    var createdCount = Array.isArray(undo.created) ? undo.created.length : 0;
    var updatedCount = Array.isArray(undo.updated) ? undo.updated.length : 0;
    if (!confirm('撤销 ' + (undo.createdAt || '所选') + ' 的 CSV 导入？\n新增的 ' + createdCount + ' 个变量将移入回收站；更新的 ' + updatedCount + ' 个变量将恢复导入前内容。若相关变量后来被修改，系统会为避免覆盖而停止撤销。')) return;
    state.variableImportUndoPending = true;
    state.variableImportUndoConflict = null;
    var panel = $('#panel-variable-library');
    var workspace = $('.variable-workspace', panel), actions = $('.variable-actions', panel);
    panel.setAttribute('aria-busy', 'true');
    if (workspace) workspace.inert = true;
    if (actions) actions.inert = true;
    renderVariableLibrary();
    renderVariableImportHistory();
    flushAllAutoSaves(true);
    autoSaveChain.catch(function () {}).then(function () {
      if (hasUnsavedChanges()) throw new Error('仍有变量修改未能保存，请解决同步问题后再撤销');
      return api('/api/variable-library', { method: 'POST', body: JSON.stringify({ action: 'undo-import', importId: undo.id || '' }) });
    }).then(function (res) {
      if (!res.ok) {
        var failure = new Error(res.error || '撤销导入失败');
        failure.conflicts = Array.isArray(res.conflicts) ? res.conflicts : [];
        throw failure;
      }
      state.variableLibrary = Object.assign({ items: [], trash: [] }, res.variableLibrary || {});
      state.variableImportUndoPending = false;
      panel.removeAttribute('aria-busy');
      if (workspace) workspace.inert = false;
      if (actions) actions.inert = false;
      renderVariableLibrary();
      renderVariableImportHistory();
      var undone = res.undone || {};
      toast('已撤销：' + (undone.createdMovedToTrash || 0) + ' 个新增变量移入回收站，' + (undone.updatedRestored || 0) + ' 个变量恢复到导入前内容');
    }).catch(function (error) {
      state.variableImportUndoPending = false;
      panel.removeAttribute('aria-busy');
      if (workspace) workspace.inert = false;
      if (actions) actions.inert = false;
      renderVariableLibrary();
      renderVariableImportHistory();
      state.variableImportUndoConflict = error.conflicts && error.conflicts.length ? { message: error.message, items: error.conflicts } : null;
      renderVariableImportHistory();
      toast((error && error.message) || '撤销导入失败');
    });
  }
  function normalizedVariableMeasureReferences(item) {
    if (!item) return [{ role: ['被解释变量'], source: '', measure: '', measures: [''], paper: '', papers: [''] }];
    var entries = Array.isArray(item.measureReferences) ? item.measureReferences : [];
    if (!entries.length) entries = [{ role: item.role, source: item.source || '', measure: item.measure || '', paper: item.paper || '' }];
    var fallbackRole = normalizeVariableRoles(item.role), fallbackSource = String(item.source || '');
    return entries.map(function (entry, index) { entry = entry || {}; var measures = Array.isArray(entry.measures) ? entry.measures.map(function (measure) { return String(measure || ''); }) : [String(entry.measure || '')]; if (!measures.length) measures = ['']; var instruments = Array.isArray(entry.instrumentVariables) ? entry.instrumentVariables.map(function (value) { return String(value || ''); }) : [String(entry.instrumentVariable || '')]; if (!instruments.length) instruments = ['']; var papers = Array.isArray(entry.papers) ? entry.papers.map(function (paper) { return String(paper || ''); }) : [String(entry.paper || '')]; if (!papers.length) papers = ['']; if (!papers[0] && entry.paper) papers[0] = String(entry.paper); var paperReferenceIds = Array.isArray(entry.paperReferenceIds) ? entry.paperReferenceIds.map(function (id) { return String(id || ''); }) : []; while (paperReferenceIds.length < papers.length) paperReferenceIds.push(''); paperReferenceIds = paperReferenceIds.slice(0, papers.length); return { role: normalizeVariableRoles(entry.role || fallbackRole), source: String(entry.source != null ? entry.source : (index === 0 ? fallbackSource : '')), measure: measures[0], measures: measures, instrumentVariable: instruments[0], instrumentVariables: instruments, paper: papers[0] || '', papers: papers, paperReferenceIds: paperReferenceIds }; });
  }
  function variableCitationKey(value) {
    return String(value || '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
  }
  function latestVariableReferences() {
    var library = state.variableLibrary || {}, candidates = [];
    (library.items || []).forEach(function (item, index) {
      var timestamp = Date.parse(String(item.updated || item.updatedAt || item.createdAt || ''));
      normalizedVariableMeasureReferences(item).forEach(function (entry) {
        entry.papers.forEach(function (paper) {
          var text = String(paper || '').trim();
          if (text) candidates.push({ key: variableCitationKey(text), text: text, timestamp: isNaN(timestamp) ? 0 : timestamp, index: index });
        });
      });
    });
    // Old records have only variable-level dates; new saves retain exact citation order.
    candidates.sort(function (left, right) { return right.timestamp - left.timestamp || left.index - right.index; });
    var activeKeys = new Set(candidates.map(function (entry) { return entry.key; }));
    var ordered = (Array.isArray(library.referenceRecents) ? library.referenceRecents : []).filter(function (entry) { return entry && activeKeys.has(variableCitationKey(entry.text)); }).map(function (entry) { return { key: variableCitationKey(entry.text), text: entry.text }; }).concat(candidates);
    var seen = new Set();
    return ordered.filter(function (entry) { if (seen.has(entry.key)) return false; seen.add(entry.key); return true; }).slice(0, 3);
  }
  function variableRecentReferenceOptions() {
    var references = latestVariableReferences();
    return '<span>变量库最近保存的参考文献（最多三条）</span>' + (references.length ? references.map(function (reference) { return '<button type="button" data-variable-reference-pick="' + escapeHtml(reference.key) + '">' + escapeHtml(reference.text) + '</button>'; }).join('') : '<em>变量库暂无已保存的参考文献，可直接手动填写。</em>');
  }
  function openVariableRecentReferences(input) {
    if (!input || input.disabled || state.variableTrashOpen) return;
    var row = input.closest('.variable-reference-paper-item');
    var menu = row && $('[data-variable-reference-recent]', row);
    if (!menu) return;
    $$('.variable-reference-paper-item.is-picker-open', $('#variableMeasureReferences')).forEach(function (item) {
      if (item !== row) { item.classList.remove('is-picker-open'); var otherMenu = $('[data-variable-reference-recent]', item); if (otherMenu) otherMenu.hidden = true; }
    });
    menu.innerHTML = variableRecentReferenceOptions();
    menu.hidden = false;
    row.classList.add('is-picker-open');
  }
  function resizeVariableMeasureTextarea(textarea) {
    if (!textarea || !textarea.isConnected) return;
    textarea.style.width = '100%';
    textarea.style.flex = '1 1 auto';
    textarea.style.height = 'auto';
    textarea.style.height = Math.max(32, textarea.scrollHeight) + 'px';
  }

  function renderVariableMeasureReferences(entries, disabled) {
    var container = $('#variableMeasureReferences');
    if (!container) return;
    entries = Array.isArray(entries) && entries.length ? entries : [{ role: ['被解释变量'], source: '', measure: '', paper: '' }];
    entries = entries.map(function (entry) { entry = entry || {}; var measures = Array.isArray(entry.measures) ? entry.measures.map(function (value) { return String(value || ''); }) : [String(entry.measure || '')]; if (!measures.length) measures = ['']; var instruments = Array.isArray(entry.instrumentVariables) ? entry.instrumentVariables.map(function (value) { return String(value || ''); }) : [String(entry.instrumentVariable || '')]; if (!instruments.length) instruments = ['']; var papers = Array.isArray(entry.papers) ? entry.papers.map(function (value) { return String(value || ''); }) : [String(entry.paper || '')]; if (!papers.length) papers = ['']; if (!papers[0] && entry.paper) papers[0] = String(entry.paper); var paperReferenceIds = Array.isArray(entry.paperReferenceIds) ? entry.paperReferenceIds.map(function (id) { return String(id || ''); }) : []; while (paperReferenceIds.length < papers.length) paperReferenceIds.push(''); paperReferenceIds = paperReferenceIds.slice(0, papers.length); return { role: entry.role, source: entry.source || '', measure: measures[0] || '', measures: measures, instrumentVariable: instruments[0] || '', instrumentVariables: instruments, paper: papers[0] || '', papers: papers, paperReferenceIds: paperReferenceIds }; });
    container.innerHTML = entries.map(function (entry, index) {
      var selectedRoles = normalizeVariableRoles(entry.role);
      var roles = '<div class="variable-entry-role"><span>研究角色</span><div class="variable-role-options">' + variableRoles.map(function (role) { return '<label class="variable-role-option"><input type="radio" name="variable-role-entry-' + index + '" data-variable-role="' + index + '" value="' + escapeHtml(role) + '"' + (selectedRoles.indexOf(role) >= 0 ? ' checked' : '') + (disabled ? ' disabled' : '') + '><span>' + escapeHtml(role) + '</span></label>'; }).join('') + '</div></div>';
      var measureInputs = entry.measures.map(function (value, measureIndex) { return '<div class="variable-inline-input-row"><textarea wrap="soft" data-variable-measure="' + index + '" data-variable-measure-index="' + measureIndex + '" placeholder="指标构造、计算公式、赋值规则或处理方式" title="双击新建同研究角色变量"' + (disabled ? ' disabled' : '') + '>' + escapeHtml(value) + '</textarea>' + (measureIndex > 0 ? '<button type="button" class="variable-inline-remove" data-variable-measure-remove="' + index + '" data-variable-measure-index="' + measureIndex + '" aria-label="删除此衡量方式" title="删除此衡量方式"' + (disabled ? ' disabled' : '') + '>×</button>' : '') + '</div>'; }).join('');
      var instrumentInputs = entry.instrumentVariables.map(function (value, instrumentIndex) { return '<div class="variable-inline-input-row"><textarea wrap="soft" data-variable-instrument="' + index + '" data-variable-instrument-index="' + instrumentIndex + '" placeholder="工具变量名称、构造方式或相关说明" title="双击新建同研究角色变量"' + (disabled ? ' disabled' : '') + '>' + escapeHtml(value) + '</textarea>' + (instrumentIndex > 0 ? '<button type="button" class="variable-inline-remove" data-variable-instrument-remove="' + index + '" data-variable-instrument-index="' + instrumentIndex + '" aria-label="删除此工具变量" title="删除此工具变量"' + (disabled ? ' disabled' : '') + '>×</button>' : '') + '</div>'; }).join('');
      var measure = '<div class="variable-field variable-measure-field"><div class="variable-measure-field-head"><span>衡量方式</span></div><div class="variable-measure-inputs">' + measureInputs + '<button type="button" data-variable-measure-new="' + index + '" title="在下方新建衡量方式文本框"' + (disabled ? ' disabled' : '') + '>新建</button></div></div>';
      var source = '<label class="variable-field">数据来源<textarea data-variable-source="' + index + '" placeholder="数据来源、样本范围、频率及口径说明" title="双击新建同研究角色变量"' + (disabled ? ' disabled' : '') + '>' + escapeHtml(entry.source) + '</textarea></label>';
      var instruments = '<div class="variable-field variable-measure-field"><div class="variable-measure-field-head"><span>工具变量</span></div><div class="variable-measure-inputs">' + instrumentInputs + '<button type="button" data-variable-instrument-new="' + index + '" title="在下方新建工具变量文本框"' + (disabled ? ' disabled' : '') + '>新建</button></div></div>';
      var paperInputs = entry.papers.map(function (value, paperIndex) {
        var linkedId = entry.paperReferenceIds[paperIndex] || '';
        var recentPicker = '<div class="variable-reference-recent" data-variable-reference-recent hidden>' + variableRecentReferenceOptions() + '</div>';
        return '<div class="variable-reference-paper-item"><div class="variable-inline-input-row"><input' + (paperIndex === 0 ? ' id="variablePaper' + index + '"' : '') + ' data-variable-paper="' + index + '" data-variable-paper-index="' + paperIndex + '"' + (linkedId ? ' data-variable-paper-reference-id="' + escapeHtml(linkedId) + '" data-variable-paper-linked-text="' + escapeHtml(value) + '"' : '') + ' placeholder="点击选择最近文献，或填写作者、年份、DOI、标题"' + (disabled ? ' disabled' : '') + ' value="' + escapeHtml(value) + '">' + '<button type="button" class="variable-reference-recent-show" data-variable-reference-recent-show' + (disabled ? ' disabled' : '') + '>最近参考文献</button>' + (paperIndex > 0 ? '<button type="button" class="variable-inline-remove" data-variable-reference-remove-paper="' + index + '" data-variable-reference-index="' + paperIndex + '" aria-label="删除此参考文献" title="删除此参考文献"' + (disabled ? ' disabled' : '') + '>×</button>' : '') + '</div>' + recentPicker + '</div>';
      }).join('');
      var groupTitleId = 'variableRecordGroup' + index;
      var groupHeader = '<div class="variable-measure-reference-entry-head"><h3 id="' + groupTitleId + '">记录组 ' + (index + 1) + '</h3>';
      if (entries.length > 1) groupHeader += '<button type="button" data-variable-reference-remove="' + index + '" aria-label="删除记录组 ' + (index + 1) + '" title="删除此组"' + (disabled ? ' disabled' : '') + '>×</button>';
      groupHeader += '</div>';
      return '<section class="variable-measure-reference-entry" aria-labelledby="' + groupTitleId + '">' + groupHeader + roles + measure + source + instruments + '<div class="variable-reference-field"><label>参考文献</label><div class="variable-reference-inputs">' + paperInputs + '<button type="button" class="variable-reference-add" data-variable-reference-new="' + index + '" title="在下方新增参考文献输入框"' + (disabled ? ' disabled' : '') + '>＋ 新建</button></div></div></section>';
    }).join('');
    $('#variableMeasureReferenceAdd').disabled = Boolean(disabled);
    $$('[data-variable-measure], [data-variable-instrument]', container).forEach(resizeVariableMeasureTextarea);
  }
  function normalizeVariableSearchText(value) {
    return String(value == null ? '' : value).normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
  }
  function variableSearchMatchRanges(value, query) {
    var text = String(value == null ? '' : value), words = normalizeVariableSearchText(query).split(' ').filter(Boolean);
    if (!words.length) return [];
    // Map normalized matches back to the original characters, including full-width letters and ligatures.
    var segments = typeof Intl !== 'undefined' && Intl.Segmenter ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text), function (part) { return part.segment; }) : Array.from(text);
    var normalized = '', offsets = [], originalIndex = 0;
    segments.forEach(function (segment) {
      Array.from(segment.normalize('NFKC')).forEach(function (character) {
        if (/\s/.test(character)) {
          if (normalized.endsWith(' ')) { offsets[offsets.length - 1].end = originalIndex + segment.length; return; }
          character = ' ';
        }
        normalized += character;
        for (var unit = 0; unit < character.toLowerCase().length; unit++) offsets.push({ start: originalIndex, end: originalIndex + segment.length });
      });
      originalIndex += segment.length;
    });
    normalized = normalized.toLowerCase();
    var ranges = [];
    Array.from(new Set(words)).forEach(function (word) {
      var at = normalized.indexOf(word);
      while (at >= 0) {
        ranges.push({ start: offsets[at].start, end: offsets[at + word.length - 1].end });
        at = normalized.indexOf(word, at + 1);
      }
    });
    ranges.sort(function (a, b) { return a.start - b.start || b.end - a.end; });
    return ranges.reduce(function (merged, range) {
      var last = merged[merged.length - 1];
      if (last && range.start <= last.end) last.end = Math.max(last.end, range.end);
      else merged.push(range);
      return merged;
    }, []);
  }
  function highlightVariableSearchText(value, query) {
    var text = String(value == null ? '' : value), position = 0, html = '';
    variableSearchMatchRanges(text, query).forEach(function (range) {
      html += escapeHtml(text.slice(position, range.start)) + '<mark class="variable-search-hit">' + escapeHtml(text.slice(range.start, range.end)) + '</mark>';
      position = range.end;
    });
    return html + escapeHtml(text.slice(position));
  }
  function variableNameMatches(item, query) {
    return [item.name, item.symbol].some(function (name) { return normalizeVariableSearchText(name) === query; });
  }
  function variableSearchFields(item) {
    var fields = [];
    function add(label, value, kind, group, index) {
      var text = String(value == null ? '' : value).normalize('NFKC').trim().replace(/\s+/g, ' ');
      if (text) fields.push({ label: label, text: text, raw: String(value), kind: kind, group: group, index: index, key: kind + (group == null ? '' : '-' + group) + (index == null ? '' : '-' + index) });
    }
    add('变量名称', item.name, 'name'); add('变量符号', item.symbol, 'symbol'); add('变量定义', item.definition, 'definition');
    normalizedVariableMeasureReferences(item).forEach(function (entry, group) {
      add('研究角色', displayVariableRoleText(entry.role), 'role', group);
      entry.measures.forEach(function (value, index) { add('衡量方式', value, 'measure', group, index); });
      add('数据来源', entry.source, 'source', group);
      entry.instrumentVariables.forEach(function (value, index) { add('工具变量', value, 'instrument', group, index); });
      entry.papers.forEach(function (value, index) { add('参考文献', value, 'paper', group, index); });
    });
    add('旧版工具变量', item.instrumentVariable, 'legacy-instrument');
    (Array.isArray(item.instrumentVariables) ? item.instrumentVariables : []).forEach(function (value, index) { add('旧版工具变量', value, 'legacy-instruments', null, index); });
    add('备注', item.notes, 'notes');
    return fields;
  }
  function variableSearchFieldLabel(field) {
    return (field.group == null ? '' : '记录组 ' + (field.group + 1) + ' · ') + field.label + (field.index > 0 ? ' ' + (field.index + 1) : '');
  }
  function variableSearchExcerpt(item, query, namesOnly) {
    var words = normalizeVariableSearchText(query).split(' ').filter(Boolean);
    if (!words.length) return '';
    return variableSearchFields(item).filter(function (field) {
      return field.label !== '变量名称' && (!namesOnly || field.label === '变量符号') && words.some(function (word) { return field.text.toLowerCase().includes(word); });
    }).slice(0, 2).map(function (field) {
      var match = variableSearchMatchRanges(field.text, query)[0];
      var start = Math.max(0, match.start - 16), end = Math.min(field.text.length, Math.max(start + 70, match.end));
      var label = variableSearchFieldLabel(field);
      var excerpt = escapeHtml(label + '：' + (start ? '…' : '')) + highlightVariableSearchText(field.text.slice(start, end), query) + (end < field.text.length ? '…' : '');
      return '<span class="variable-search-excerpt" data-variable-search-target="' + escapeHtml(field.key) + '" title="点击定位 · ' + escapeHtml(label + '：' + field.text) + '">' + excerpt + '</span>';
    }).join('');
  }
  function variableEditorSearchHits() {
    var item = activeVariable(), query = normalizeVariableSearchText(state.variableQuery);
    if (!item || !query || state.variableTrashOpen) return [];
    var fields = variableSearchFields(Object.assign({}, item, readVariablePayload()));
    return fields.reduce(function (hits, field) {
      if ((state.variableSearchMode || 'all') !== 'all' && field.kind !== 'name' && field.kind !== 'symbol') return hits;
      variableSearchMatchRanges(field.raw, query).forEach(function (range) {
        hits.push(Object.assign({}, field, range));
      });
      return hits;
    }, []);
  }
  function variableSearchHitTarget(hit) {
    var selectors = { name: '#variableName', definition: '#variableDefinition' };
    if (selectors[hit.kind]) return $(selectors[hit.kind]);
    if (hit.group == null) return null;
    var group = String(hit.group), index = String(hit.index || 0);
    if (hit.kind === 'role') return $('[data-variable-role="' + group + '"]:checked', $('#variableMeasureReferences'));
    if (hit.kind === 'source') return $('[data-variable-source="' + group + '"]', $('#variableMeasureReferences'));
    if (['measure', 'instrument', 'paper'].indexOf(hit.kind) < 0) return null;
    return $('[data-variable-' + hit.kind + '="' + group + '"][data-variable-' + hit.kind + '-index="' + index + '"]', $('#variableMeasureReferences'));
  }
  function variableSearchHitIndex(hits) {
    var location = state.variableSearchLocation;
    if (!location || location.variableId !== String(state.variableId) || location.query !== normalizeVariableSearchText(state.variableQuery)) return -1;
    return hits.findIndex(function (hit) { return hit.key === location.key && hit.start === location.start; });
  }
  function clearVariableSearchFocus() {
    $$('.variable-search-location-focus', $('#variableEditor')).forEach(function (node) { node.classList.remove('variable-search-location-focus'); });
  }
  function refreshVariableSearchLocation() {
    var bar = $('#variableSearchLocationBar');
    if (!bar) return;
    var query = normalizeVariableSearchText(state.variableQuery);
    bar.hidden = !query || state.variableTrashOpen || !activeVariable();
    var context = $('#variableSearchLegacyContext');
    if (bar.hidden) { state.variableSearchLocation = null; clearVariableSearchFocus(); context.hidden = true; context.innerHTML = ''; return; }
    var hits = variableEditorSearchHits(), index = variableSearchHitIndex(hits);
    $('#variableSearchPrevious').disabled = $('#variableSearchNext').disabled = !hits.length;
    $('#variableSearchLocationStatus').textContent = index >= 0 ? '第 ' + (index + 1) + ' / ' + hits.length + ' 处 · ' + variableSearchFieldLabel(hits[index]) : hits.length ? '共 ' + hits.length + ' 处命中 · 点击摘要或切换位置' : '当前变量无命中，请选择左侧检索结果';
    if (index < 0) { state.variableSearchLocation = null; clearVariableSearchFocus(); }
    context.hidden = true; context.innerHTML = '';
    if (index >= 0 && !variableSearchHitTarget(hits[index])) {
      var hit = hits[index], start = Math.max(0, hit.start - 40), end = Math.max(hit.end, Math.min(hit.raw.length, hit.start + 120));
      context.innerHTML = '旧版保存内容 · ' + escapeHtml(hit.label) + '：' + (start ? '…' : '') + highlightVariableSearchText(hit.raw.slice(start, end), query) + (end < hit.raw.length ? '…' : '');
      context.hidden = false;
    }
  }
  function focusVariableSearchHit(index) {
    var hits = variableEditorSearchHits();
    if (!hits.length) { refreshVariableSearchLocation(); return; }
    index = (index % hits.length + hits.length) % hits.length;
    var hit = hits[index];
    state.variableSearchLocation = { variableId: String(state.variableId), query: normalizeVariableSearchText(state.variableQuery), key: hit.key, start: hit.start };
    clearVariableSearchFocus(); refreshVariableSearchLocation();
    var target = variableSearchHitTarget(hit) || $('#variableSearchLegacyContext');
    state.variableSearchNavigating = true;
    try {
      if (target.focus) target.focus({ preventScroll: true });
      if (typeof target.setSelectionRange === 'function' && hit.kind !== 'role') target.setSelectionRange(hit.start, hit.end);
    } finally { state.variableSearchNavigating = false; }
    $$('#variableMeasureReferences [data-variable-reference-recent]').forEach(function (menu) { menu.hidden = true; });
    target.classList.add('variable-search-location-focus');
    target.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function moveVariableSearchHit(direction) {
    var hits = variableEditorSearchHits(), index = variableSearchHitIndex(hits);
    focusVariableSearchHit(index < 0 ? (direction > 0 ? 0 : hits.length - 1) : index + direction);
  }
  function openVariableSearchResult(id, key) {
    var query = normalizeVariableSearchText(state.variableQuery), owner = account && account.id, panel = state.panel;
    var request = state.variableSearchOpenRequest = (state.variableSearchOpenRequest || 0) + 1;
    function locate() {
      if (!query) return;
      var hits = variableEditorSearchHits(), index = key ? hits.findIndex(function (hit) { return hit.key === key; }) : 0;
      if (index < 0) { refreshVariableSearchLocation(); toast('该命中内容已变化，请重新检索'); return; }
      focusVariableSearchHit(index);
    }
    if (String(state.variableId) === id) { locate(); return Promise.resolve(); }
    return afterCurrentEditorSaved('variable-library', function () {
      if ((account && account.id) !== owner || request !== state.variableSearchOpenRequest || state.panel !== panel || state.variableTrashOpen || normalizeVariableSearchText(state.variableQuery) !== query) return;
      if (!(state.variableLibrary.items || []).some(function (item) { return String(item.id) === id; })) return;
      state.variableId = id; state.variableSearchLocation = null;
      renderVariableLibrary(); locate();
    });
  }
  function bindVariableSearchLocationEvents() {
    $('#variableSearchPrevious').addEventListener('click', function () { moveVariableSearchHit(-1); });
    $('#variableSearchNext').addEventListener('click', function () { moveVariableSearchHit(1); });
  }
  function searchVariableItems(items, query, mode) {
    query = normalizeVariableSearchText(query);
    mode = mode || 'all';
    var exact = query ? items.filter(function (item) { return variableNameMatches(item, query); }) : [];
    var exactIds = new Set(exact.map(function (item) { return String(item.id); }));
    var visible = items.filter(function (item) {
      if (!query) return state.variableCategoryFilter === 'all' || normalizedVariableMeasureReferences(item).some(function (entry) { return normalizeVariableRoles(entry.role).indexOf(state.variableCategoryFilter) >= 0; });
      if (mode === 'exact') return exactIds.has(String(item.id));
      if (mode !== 'all') return [item.name, item.symbol].some(function (name) { return normalizeVariableSearchText(name).includes(query); });
      var text = normalizeVariableSearchText(variableSearchFields(item).map(function (field) { return field.text; }).join(' '));
      return query.split(' ').every(function (word) { return text.includes(word); });
    });
    if (query) visible.sort(function (left, right) { return Number(exactIds.has(String(right.id))) - Number(exactIds.has(String(left.id))); });
    return { query: query, exact: exact, exactIds: exactIds, visible: visible };
  }
  function updateVariableSearch(query) {
    if (state.variableTrashOpen) return;
    state.variableQuery = query;
    state.variableSearchCollapsedRoles = {};
    state.variableSearchLocation = null; state.variableSearchOpenRequest = (state.variableSearchOpenRequest || 0) + 1;
    renderVariableNavigation();
    refreshVariableSearchLocation();
  }
  function renderVariableNavigation(chooseActive) {
    var library = state.variableLibrary || { items: [], trash: [] }, items = library.items || [];
    var result = searchVariableItems(items, state.variableQuery, state.variableSearchMode || 'all');
    var query = result.query, visible = result.visible;
    if (chooseActive && !items.some(function (item) { return String(item.id) === String(state.variableId); })) state.variableId = visible[0] ? visible[0].id : null;
    var list = $('#variableList'), categories = $('#variableCategories');
    var summary = $('#variableSearchSummary');
    var trashedExact = query ? (library.trash || []).filter(function (entry) { return entry.item && variableNameMatches(entry.item, query); }).length : 0;
    var fullContent = (state.variableSearchMode || 'all') === 'all';
    summary.textContent = query ? (fullContent ? '全部内容匹配 ' + visible.length + ' 个变量（所有研究角色）' + (result.exact.length ? '；其中 ' + result.exact.length + ' 个同名变量' : '') : (result.exact.length ? '已存在 ' + result.exact.length + ' 个同名变量' : '现有变量中未找到同名变量') + '；匹配 ' + visible.length + ' 个（所有研究角色）') + (trashedExact ? '。回收站另有 ' + trashedExact + ' 个同名变量。' : '。') : '可搜索变量名称、定义、衡量方式、数据来源、工具变量和参考文献；多个关键词用空格分隔。';
    summary.dataset.exact = String(result.exact.length > 0);
    $('#variableSearchClear').hidden = !query;
    categories.innerHTML = '<button type="button" class="variable-category is-active" data-variable-category="all">全部变量 <span>' + items.length + '</span></button>';
    list.innerHTML = visible.length || !query ? '<div class="variable-list-label">研究角色</div>' + variableRoles.map(function (role) {
      var group = visible.filter(function (item) { return normalizedVariableMeasureReferences(item).some(function (entry) { return normalizeVariableRoles(entry.role).indexOf(role) >= 0; }); });
      if (!group.length && query) return '';
      var collapsedStore = query ? state.variableSearchCollapsedRoles || {} : variableCollapsedRoles;
      var collapsed = Object.prototype.hasOwnProperty.call(collapsedStore, role) ? !!collapsedStore[role] : !query;
      return '<section class="variable-role-group"><div class="variable-role-heading-row"><button type="button" class="variable-role-title' + (collapsed ? ' is-collapsed' : '') + '" data-variable-collapse="' + escapeHtml(role) + '" title="单击折叠或展开" aria-expanded="' + (!collapsed) + '"><span>' + escapeHtml(role) + '</span><span class="variable-role-count">' + group.length + '</span><span class="variable-role-chevron" aria-hidden="true">⌄</span></button><button type="button" class="variable-role-add" data-variable-role-add="' + escapeHtml(role) + '" aria-label="在' + escapeHtml(role) + '下新建变量" title="新建此研究角色的变量">＋</button></div><div class="variable-role-items"' + (collapsed ? ' hidden' : '') + '>' + (group.length ? group.map(function (item) {
        var excerpt = query ? variableSearchExcerpt(item, query, !fullContent) : '';
        return '<button type="button" class="variable-list-item' + (query ? ' variable-search-result' : '') + (excerpt ? ' variable-content-result' : '') + (String(item.id) === String(state.variableId) ? ' is-active' : '') + '" draggable="true" data-variable-id="' + escapeHtml(item.id) + '" title="' + escapeHtml(item.name || '未命名变量') + '"><b>' + highlightVariableSearchText(item.name || '未命名变量', query) + '</b>' + (query && result.exactIds.has(String(item.id)) ? '<span class="variable-search-exact">同名</span>' : '') + excerpt + '<span class="variable-sort-handle" aria-hidden="true">⠿</span></button>';
      }).join('') : '<div class="variable-role-empty">暂无变量</div>') + '</div></section>';
    }).join('') : '<div class="variable-empty">' + (items.length ? '没有匹配的变量' : '还没有变量记录<br>点击“新建变量”开始整理') + '</div>';
    return visible;
  }
  function renderVariableLibrary() {
    var library = state.variableLibrary || { items: [], trash: [] }, items = library.items || [], trash = library.trash || [];
    var list = $('#variableList'), categories = $('#variableCategories');
    var importUndoButton = $('#variableImportUndo');
    if (importUndoButton) {
      var importHistory = variableImportHistory();
      importUndoButton.disabled = !importHistory.length || state.variableImportUndoPending;
      importUndoButton.title = importHistory.length ? '最近保留 ' + importHistory.length + ' 次 CSV 导入记录，最多保留 10 次' : '尚无可撤销的 CSV 导入记录';
      importUndoButton.textContent = 'CSV 导入历史' + (importHistory.length ? '（' + importHistory.length + '）' : '');
    }
    $('#variableTrash').textContent = state.variableTrashOpen ? '返回变量库' : '回收站' + (trash.length ? ' (' + trash.length + ')' : '');
    $('#variableSearch').value = state.variableQuery || '';
    $('#variableSearchMode').value = state.variableSearchMode || 'all';
    $('#variableSearch').disabled = $('#variableSearchMode').disabled = Boolean(state.variableTrashOpen);
    if (state.variableTrashOpen) { $('#variableSearchSummary').textContent = '返回变量库后可搜索所有研究角色的变量。'; $('#variableSearchClear').hidden = true; }
    if (state.variableTrashOpen) {
      categories.innerHTML = '';
      list.innerHTML = trash.length ? trash.map(function (entry) { var item = entry.item || {}; return '<div class="variable-trash-row"><div><b>' + escapeHtml(item.name || '未命名变量') + '</b><span>' + escapeHtml(displayVariableRoleText(item.role)) + ' · ' + escapeHtml(entry.deletedAt || '') + '</span></div><div><button type="button" data-variable-restore="' + escapeHtml(entry.id) + '">恢复</button><button type="button" data-variable-purge="' + escapeHtml(entry.id) + '">彻底删除</button></div></div>'; }).join('') : '<div class="variable-empty">回收站为空</div>';
      variableFields().forEach(function (id) { $('#' + id).value = ''; $('#' + id).disabled = true; $('#' + id).readOnly = true; });
      renderVariableMeasureReferences([], true);
      $('#variableDelete').hidden = true;
      $('#variableDuplicate').hidden = true;
      $('#variableSaveInline').disabled = true;
      $('#variableSaveStatus').textContent = '回收站中的变量可恢复或彻底删除。';
      renderProjectBacklinks('variable', null, $('#variableProjectLinks'));
      refreshVariableSearchLocation();
      return;
    }
    renderVariableNavigation(true);
    var active = activeVariable();
    variableFields().forEach(function (id) { $('#' + id).disabled = false; $('#' + id).readOnly = !active; });
    $('#variableDelete').hidden = !active;
    $('#variableDuplicate').hidden = !active;
    $('#variableSaveInline').disabled = !active;
    $('#variableName').value = active ? active.name || '' : '';
    $('#variableDefinition').value = active ? active.definition || '' : '';
    renderVariableMeasureReferences(normalizedVariableMeasureReferences(active), !active);
    $('#variableSaveStatus').textContent = active ? '修改会自动保存；双击右侧变量名称或内容字段可新建同角色变量。最近保存：' + (active.updated || '尚未保存') : '双击右侧变量名称或下方任一内容字段即可新建；左侧研究角色只用于分组和折叠。';
    renderProjectBacklinks('variable', active && active.id, $('#variableProjectLinks'));
    refreshVariableSearchLocation();
  }
  function newVariable(roleOverride) {
    if (state.variableCreating) return Promise.resolve();
    var requestedRoles = (Array.isArray(roleOverride) ? roleOverride : [roleOverride]).filter(function (role, index, all) { return variableRoles.indexOf(role) >= 0 && all.indexOf(role) === index; });
    if (!requestedRoles.length) requestedRoles = [variableRoles.indexOf(state.variableCategoryFilter) >= 0 ? state.variableCategoryFilter : '被解释变量'];
    var requestedRole = requestedRoles[0];
    state.variableCreating = true;
    return api('/api/variable-library', { method: 'POST', body: JSON.stringify({ action: 'create', role: requestedRoles }) }).then(function (res) {
      if (!res.ok) { toast(res.error || '新建变量失败'); return; }
      state.variableLibrary = res.variableLibrary; state.variableTrashOpen = false; state.variableCategoryFilter = 'all'; state.variableQuery = ''; state.variableId = res.variableLibrary.items[res.variableLibrary.items.length - 1].id;
      variableCollapsedRoles[requestedRole] = false;
      try { localStorage.setItem(variableCollapsedStorageKey, JSON.stringify(variableCollapsedRoles)); } catch (_) {}
      renderVariableLibrary(); $('#variableName').focus(); $('#variableName').select();
    }).catch(function (error) { toast((error && error.message) || '新建变量失败，请重试'); }).then(function () { state.variableCreating = false; });
  }
  function readVariableMeasureReferences() {
    return $$('.variable-measure-reference-entry', $('#variableMeasureReferences')).map(function (row, index) {
      var source = $('[data-variable-source="' + index + '"]', row);
      var measures = $$('[data-variable-measure="' + index + '"]', row).map(function (field) { return field.value; });
      if (!measures.length) measures = [''];
      var instruments = $$('[data-variable-instrument="' + index + '"]', row).map(function (field) { return field.value; });
      if (!instruments.length) instruments = [''];
      var papers = $$('[data-variable-paper="' + index + '"]', row).map(function (field) { return field.value; });
      if (!papers.length) papers = [''];
      // Preserve legacy metadata only while its original citation text is unchanged.
      var paperReferenceIds = $$('[data-variable-paper="' + index + '"]', row).map(function (field) { return field.dataset.variablePaperLinkedText === field.value ? field.dataset.variablePaperReferenceId || '' : ''; });
      return { role: $$('[data-variable-role="' + index + '"]:checked', row).map(function (input) { return input.value; }), source: source ? source.value : '', measure: measures[0], measures: measures, instrumentVariable: instruments[0], instrumentVariables: instruments, paper: papers[0], papers: papers, paperReferenceIds: paperReferenceIds };
    });
  }
  function addVariableMeasureReference() {
    if (!state.variableId || state.variableTrashOpen) return;
    var entries = readVariableMeasureReferences();
    entries.push({ role: entries.length ? entries[entries.length - 1].role : ['被解释变量'], source: '', measure: '', paper: '' });
    renderVariableMeasureReferences(entries, false);
    var next = $('[data-variable-measure="' + (entries.length - 1) + '"]', $('#variableMeasureReferences'));
    if (next) next.focus();
    queueVariableAutoSave();
  }
  function addVariableMeasureOnly(index) {
    if (!state.variableId || state.variableTrashOpen) return;
    var entries = readVariableMeasureReferences();
    var current = entries[index] || entries[0] || { role: ['被解释变量'], source: '' };
    current.measures = (current.measures || [current.measure || '']).concat('');
    current.measure = current.measures[0] || '';
    renderVariableMeasureReferences(entries, false);
    var next = $('[data-variable-measure="' + index + '"][data-variable-measure-index="' + (current.measures.length - 1) + '"]', $('#variableMeasureReferences'));
    if (next) next.focus();
    queueVariableAutoSave();
  }
  function removeVariableMeasureOnly(groupIndex, measureIndex) {
    if (!state.variableId || state.variableTrashOpen || measureIndex <= 0) return;
    var entries = readVariableMeasureReferences(), entry = entries[groupIndex];
    if (!entry || !entry.measures || measureIndex >= entry.measures.length) return;
    entry.measures.splice(measureIndex, 1);
    entry.measure = entry.measures[0] || '';
    renderVariableMeasureReferences(entries, false);
    queueVariableAutoSave();
  }
  function addVariableInstrumentOnly(index) {
    if (!state.variableId || state.variableTrashOpen) return;
    var entries = readVariableMeasureReferences();
    var current = entries[index] || entries[0];
    if (!current) return;
    current.instrumentVariables = (current.instrumentVariables || [current.instrumentVariable || '']).concat('');
    current.instrumentVariable = current.instrumentVariables[0] || '';
    renderVariableMeasureReferences(entries, false);
    var next = $('[data-variable-instrument="' + index + '"][data-variable-instrument-index="' + (current.instrumentVariables.length - 1) + '"]', $('#variableMeasureReferences'));
    if (next) next.focus();
    queueVariableAutoSave();
  }
  function removeVariableInstrumentOnly(groupIndex, instrumentIndex) {
    if (!state.variableId || state.variableTrashOpen || instrumentIndex <= 0) return;
    var entries = readVariableMeasureReferences(), entry = entries[groupIndex];
    if (!entry || !entry.instrumentVariables || instrumentIndex >= entry.instrumentVariables.length) return;
    entry.instrumentVariables.splice(instrumentIndex, 1);
    entry.instrumentVariable = entry.instrumentVariables[0] || '';
    renderVariableMeasureReferences(entries, false);
    queueVariableAutoSave();
  }
  function addVariableReferenceOnly(index) {
    if (!state.variableId || state.variableTrashOpen) return;
    var entries = readVariableMeasureReferences(), entry = entries[index];
    if (!entry) return;
    entry.papers = (entry.papers || [entry.paper || '']).concat('');
    renderVariableMeasureReferences(entries, false);
    var next = $('[data-variable-paper="' + index + '"][data-variable-paper-index="' + (entry.papers.length - 1) + '"]', $('#variableMeasureReferences'));
    if (next) next.focus();
    queueVariableAutoSave();
  }
  function removeVariableReferenceOnly(groupIndex, paperIndex) {
    if (!state.variableId || state.variableTrashOpen || paperIndex <= 0) return;
    var entries = readVariableMeasureReferences(), entry = entries[groupIndex];
    if (!entry || !entry.papers || paperIndex >= entry.papers.length) return;
    entry.papers.splice(paperIndex, 1);
    if (entry.paperReferenceIds) entry.paperReferenceIds.splice(paperIndex, 1);
    entry.paper = entry.papers[0] || '';
    renderVariableMeasureReferences(entries, false);
    queueVariableAutoSave();
  }
  function removeVariableMeasureReference(index) {
    if (!state.variableId || state.variableTrashOpen) return;
    var entries = readVariableMeasureReferences();
    if (entries.length <= 1) entries[0] = { role: ['被解释变量'], source: '', measure: '', paper: '' };
    else entries.splice(index, 1);
    renderVariableMeasureReferences(entries, false);
    queueVariableAutoSave();
  }
  function readVariablePayload() {
    var measureReferences = readVariableMeasureReferences();
    var active = activeVariable();
    var first = measureReferences[0] || { role: ['被解释变量'], source: '', measure: '', paper: '', papers: [''] };
    return { action: 'save', id: state.variableId, name: $('#variableName').value, role: first.role, paper: first.paper, definition: $('#variableDefinition').value, measure: first.measure, measureReferences: measureReferences, source: first.source, notes: active ? active.notes || '' : '' };
  }
  function duplicateVariable() {
    var active = activeVariable();
    if (!active || state.variableTrashOpen) return;
    var button = $('#variableDuplicate');
    button.disabled = true;
    button.textContent = '正在复制…';
    var currentVariable = readVariablePayload();
    api('/api/variable-library', { method: 'POST', body: JSON.stringify({ action: 'duplicate', id: active.id, currentVariable: currentVariable }) }).then(function (res) {
      if (!res.ok) throw new Error(res.error || '复制变量失败');
      state.variableLibrary = res.variableLibrary;
      state.variableId = res.duplicateId || (res.variableLibrary.items[0] && res.variableLibrary.items[0].id);
      state.variableTrashOpen = false;
      state.variableCategoryFilter = 'all';
      state.variableQuery = '';
      renderVariableLibrary();
      $('#variableName').focus();
      $('#variableName').select();
      toast('已在当前变量下新建副本，可继续修改名称和内容');
    }).catch(function (error) {
      toast((error && error.message) || '复制变量失败，请重试');
    }).then(function () {
      var currentButton = $('#variableDuplicate');
      if (currentButton) { currentButton.disabled = false; currentButton.textContent = '复制变量'; }
    });
  }
  function persistVariable(body, automatic) {
    return api('/api/variable-library', { method: 'POST', body: JSON.stringify(body) }).then(function (res) {
      if (!res.ok) throw new Error(res.error || '变量保存失败');
      state.variableLibrary = res.variableLibrary;
      if (automatic) $('#variableSaveStatus').textContent = '已自动保存并同步到云端。';
      else { renderVariableLibrary(); toast('变量已同步保存'); }
    }).catch(function (error) {
      $('#variableSaveStatus').textContent = '保存失败：' + ((error && error.message) || '请重试');
      if (!automatic) toast((error && error.message) || '变量保存失败');
      throw error;
    });
  }
  function queueVariableAutoSave() {
    if (!state.variableId || state.variableTrashOpen) return;
    var body = readVariablePayload();
    $('#variableSaveStatus').textContent = '正在保存…';
    queueAutoSave('variable:' + body.id, body, persistVariable);
    refreshVariableSearchLocation();
  }
  function saveVariable() {
    if (!state.variableId || state.variableTrashOpen) return;
    var body = readVariablePayload();
    $('#variableSaveStatus').textContent = '正在保存…';
    return saveImmediately('variable:' + body.id, body, persistVariable);
  }
  function trashVariable() {
    if (!state.variableId || !confirm('确定将此变量移入回收站吗？')) return;
    api('/api/variable-library', { method: 'POST', body: JSON.stringify({ action: 'trash', id: state.variableId }) }).then(function (res) {
      if (!res.ok) { toast(res.error || '移入回收站失败'); return; }
      state.variableLibrary = res.variableLibrary; state.variableId = null; renderVariableLibrary(); toast('变量已移入回收站');
    });
  }
  function restoreVariable(id) {
    api('/api/variable-library', { method: 'POST', body: JSON.stringify({ action: 'restore', id: id }) }).then(function (res) {
      if (!res.ok) { toast(res.error || '恢复变量失败'); return; }
      state.variableLibrary = res.variableLibrary; renderVariableLibrary(); toast('变量已恢复');
    });
  }
  function purgeVariable(id) {
    if (!confirm('确定彻底删除该变量记录吗？此操作无法恢复。')) return;
    api('/api/variable-library', { method: 'POST', body: JSON.stringify({ action: 'purge', id: id }) }).then(function (res) {
      if (!res.ok) { toast(res.error || '彻底删除失败'); return; }
      state.variableLibrary = res.variableLibrary; renderVariableLibrary(); toast('变量已彻底删除');
    });
  }

  function versionHistoryItem(type, id) {
    var source = type === 'variable' ? state.variableLibrary.items : type === 'note' ? state.noteStudio && state.noteStudio.notes : type === 'prompt' ? state.promptLibrary && state.promptLibrary.prompts : state.knowledgeBase && state.knowledgeBase.docs;
    return (source || []).filter(function (item) { return String(item.id) === String(id); })[0] || null;
  }

  function openVersionHistory(type) {
    var item = type === 'variable' ? (state.variableTrashOpen ? null : activeVariable()) : type === 'note' ? activeNoteStudio() : type === 'prompt' ? activePrompt() : ((state.knowledgeBase && state.knowledgeBase.docs) || []).filter(function (doc) { return String(doc.id) === String(state.kbDocId); })[0];
    if (!item) { toast('请先选择要查看的内容'); return; }
    if (!Array.isArray(item.versions) || !item.versions.length) { toast('此内容还没有旧版本；修改并自动保存后会开始记录'); return; }
    activeVersionHistory = { type: type, id: item.id, index: 0, versions: item.versions.slice(), compare: true };
    var title = type === 'variable' ? '变量版本记录' : type === 'note' ? '笔记版本记录' : type === 'prompt' ? '提示词版本记录' : '文档版本记录';
    $('#versionHistoryTitle').textContent = title + ' · ' + (item.title || item.name || '未命名');
    $('#versionHistoryList').innerHTML = item.versions.map(function (version, index) { return '<button type="button" class="version-history-entry' + (index === 0 ? ' is-active' : '') + '" data-version-index="' + index + '">版本 ' + (item.versions.length - index) + '<span>' + escapeHtml(formatVersionTimestamp(version.savedAt)) + '</span></button>'; }).join('');
    $('#versionHistoryModal').hidden = false;
    renderVersionHistory(0);
  }

  function formatVersionTimestamp(value) {
    if (!value) return '时间未知';
    var date = new Date(value);
    return isNaN(date.getTime()) ? String(value) : date.toLocaleString('zh-CN', { dateStyle: 'medium', timeStyle: 'short' });
  }

  function variableVersionPreview(version) {
    var lines = [version.definition || ''];
    normalizedVariableMeasureReferences(version).forEach(function (entry, i) {
      lines.push('', '第 ' + (i + 1) + ' 组 · ' + entry.role.join('、'));
      lines.push('衡量方式　' + entry.measures.join('\n　　　　　'));
      lines.push('数据来源　' + entry.source);
      lines.push('工具变量　' + entry.instrumentVariables.join('\n　　　　　'));
      lines.push('参考文献　' + entry.papers.join('\n　　　　　'));
    });
    return lines.join('\n').trim();
  }

  function showHistoryChanges(compare) {
    var history = activeVersionHistory;
    if (!history || history.busy) return;
    history.compare = compare;
    $('#historyCompare').setAttribute('aria-pressed', String(compare));
    $('#historyOriginal').setAttribute('aria-pressed', String(!compare));
    $('#historyChanges').hidden = !compare;
    $('#versionHistoryContent').hidden = compare;
    if (compare) {
      var slot = autoSaveSlots[history.type + ':' + history.id];
      var current = versionHistoryItem(history.type, history.id);
      if (slot && slot.dirty) current = Object.assign({}, current, slot.payload);
      var folders = state.knowledgeBase?.folders || [];
      if (!history.selection && window.historySelection) {
        history.selection = window.historySelection(history.type, current || {}, history.selected, normalizedVariableMeasureReferences, folders);
      }
      window.historyDiff.render($('#historyChanges'), history.type, current || {}, history.selected,
        normalizedVariableMeasureReferences, folders, history.selection, updateRestoreLabel);
    }
    updateRestoreLabel();
    $('#versionHistoryContent').scrollTop = 0;
    $('#versionHistoryTime').parentElement.scrollTop = 0;
  }

  function updateRestoreLabel() {
    var count = activeVersionHistory?.selection?.rows.filter(row => row.checked).length || 0;
    $('#versionHistoryRestore').textContent = count ? '仅恢复所选 ' + count + ' 项' : '恢复整个版本';
  }

  function renderVersionHistory(index) {
    if (!activeVersionHistory || activeVersionHistory.busy) return;
    var versions = activeVersionHistory.versions;
    var version = versions[index];
    if (!version) return;
    activeVersionHistory.index = index;
    if (activeVersionHistory.selected !== version) activeVersionHistory.selection = null;
    activeVersionHistory.selected = version;
    $$('[data-version-index]', $('#versionHistoryList')).forEach(function (entry) { entry.classList.toggle('is-active', Number(entry.dataset.versionIndex) === index); });
    $('#versionHistoryTime').textContent = formatVersionTimestamp(version.savedAt);
    $('#versionHistoryPreviewTitle').textContent = version.title || version.name || '未命名';
    $('#versionHistoryContent').textContent = activeVersionHistory.type === 'variable' ? variableVersionPreview(version) : activeVersionHistory.type === 'note' ? version.markdown || '' : activeVersionHistory.type === 'prompt' ? version.body || '' : version.content || '';
    showHistoryChanges(activeVersionHistory.compare);
    $('#versionHistoryRestore').disabled = false;
  }

  function closeVersionHistory() { $('#versionHistoryModal').hidden = true; activeVersionHistory = null; }

  function restoreSelectedVersion() {
    if (!activeVersionHistory) return;
    var item = versionHistoryItem(activeVersionHistory.type, activeVersionHistory.id);
    var history = activeVersionHistory, owner = account?.id;
    var version = item && history.selected;
    if (history.busy) return;
    if (!version) { toast('所选版本已不可用'); closeVersionHistory(); return; }
    var count = history.selection?.rows.filter(row => row.checked).length || 0;
    if (!confirm((count ? '仅恢复勾选的 ' + count + ' 项，保留其余内容？' : '恢复整个版本，覆盖当前内容？') + '当前内容会先自动存入版本记录。')) return;
    if (count) version = history.selection.merge();
    var type = activeVersionHistory.type;
    var endpoint = type === 'variable' ? '/api/variable-library' : type === 'note' ? '/api/note-studio' : type === 'prompt' ? '/api/prompt-library' : '/api/knowledge-base';
    var body = type === 'variable'
      ? Object.assign({}, version, { action:'save', id:item.id, measureReferences:normalizedVariableMeasureReferences(version) })
      : type === 'note'
      ? { action: 'save', id: item.id, title: version.title, markdown: version.markdown, style: version.style }
      : type === 'prompt'
        ? { action: 'save', id: item.id, title: version.title, category: version.category, tags: version.tags, body: version.body }
        : { action: 'save-doc', id: item.id, title: version.title, content: version.content, folderId: version.folderId };
    body.restoreVersion = true;
    history.busy = true;
    $('#versionHistoryRestore').disabled = true;
    flushAutoSaveKey(type + ':' + item.id).then(function () {
      if (history !== activeVersionHistory || owner !== account?.id) return;
      if (count && !history.selection.matches(versionHistoryItem(type,item.id))) {
        closeVersionHistory();
        toast('当前内容已变化，请重新打开版本记录核对差异');
        return;
      }
      return api(endpoint, { method: 'POST', body: JSON.stringify(body) });
    }).then(function (result) {
      if (!result || owner !== account?.id) return;
      if (!result.ok) { toast(result.error || '恢复版本失败'); return; }
      if (type === 'variable') { state.variableLibrary = result.variableLibrary; renderVariableLibrary(); }
      else if (type === 'note') { state.noteStudio = result.noteStudio; renderNoteStudio(); }
      else if (type === 'prompt') { state.promptLibrary = result.promptLibrary; renderPromptLibrary(); }
      else { state.knowledgeBase = result.knowledgeBase; state.kbDraft = null; renderKnowledgeBase(); }
      closeVersionHistory(); toast(count ? '已恢复所选 ' + count + ' 项' : '已恢复所选版本');
    }).catch(function () { toast('未能同步当前内容或恢复版本，请检查网络后重试'); }).finally(function () {
      history.busy = false;
      if (history === activeVersionHistory) $('#versionHistoryRestore').disabled = false;
    });
  }

  // ===== 提示词库：模板变量、复制与回收站 =====
  function loadPromptLibrary() { return api('/api/prompt-library').then(function (res) { if (!res.ok) { toast(res.error || '请先登录后使用提示词库'); return; } state.promptLibrary = Object.assign({ prompts: [], trash: [], categories: ['通用'] }, res.promptLibrary || {}); if (!state.promptId && state.promptLibrary.prompts[0]) state.promptId = state.promptLibrary.prompts[0].id; renderPromptLibrary(); }); }
  function activePrompt() { return (state.promptLibrary.prompts || []).filter(function (prompt) { return Number(prompt.id) === Number(state.promptId); })[0] || null; }
  function renderPromptFolderTree(categories, prompts) {
    var library = state.promptLibrary || { prompts: [], categories: ['通用'] };
    prompts = prompts || library.prompts || [];
    categories = categories || Array.from(new Set((library.categories || []).concat(prompts.map(function (prompt) { return (prompt.category || '通用').trim() || '通用'; }))));
    var list = $('#promptList'), query = String(state.promptQuery || '').trim().toLocaleLowerCase();
    var matches = function (prompt) {
      return [prompt.title, prompt.body, prompt.tags, prompt.category || '通用'].some(function (value) { return String(value || '').toLocaleLowerCase().indexOf(query) >= 0; });
    };
    var matchingPrompts = query ? prompts.filter(matches) : prompts;
    var visiblePrompts = matchingPrompts.length;
    var html = '<div class="prompt-category-heading"><span>文件夹</span><button type="button" data-prompt-category-create>＋ 新建分类</button></div>' +
      '<label class="prompt-library-search"><span aria-hidden="true">⌕</span><input id="promptSearch" type="search" placeholder="搜索标题、正文、标签或文件夹" aria-label="搜索提示词" value="' + escapeAttribute(state.promptQuery || '') + '"><kbd>Esc</kbd></label>' +
      (state.promptCategoryCreating ? '<form class="prompt-category-form" id="promptCategoryCreateForm"><input id="promptCategoryName" maxlength="40" placeholder="输入文件夹名称" aria-label="新分类名称" required><button type="submit">添加</button><button type="button" data-prompt-category-cancel>取消</button></form>' : '') +
      '<button type="button" class="prompt-folder-all' + (state.promptCategoryFilter === 'all' ? ' is-active' : '') + '" data-prompt-category="all"><span aria-hidden="true">▦</span><b>全部提示词</b><span class="prompt-folder-count">' + visiblePrompts + '</span></button>';
    var folderMarkup = categories.map(function (category, categoryIndex) {
      var categoryPrompts = prompts.filter(function (prompt) { return ((prompt.category || '通用').trim() || '通用') === category; });
      var categoryMatches = query && category.toLocaleLowerCase().indexOf(query) >= 0;
      var folderPrompts = query ? (categoryMatches ? categoryPrompts : categoryPrompts.filter(matches)) : categoryPrompts;
      if (query && !folderPrompts.length) return '';
      var collapsed = !query && state.promptCollapsedCategories[category] === true;
      var sortActions = query ? '' : '<span class="prompt-sort-actions"><button type="button" data-prompt-folder-move="' + escapeAttribute(category) + '" data-direction="-1" title="文件夹上移" aria-label="文件夹上移 ' + escapeAttribute(category) + '"' + (categoryIndex === 0 ? ' disabled' : '') + '>↑</button><button type="button" data-prompt-folder-move="' + escapeAttribute(category) + '" data-direction="1" title="文件夹下移" aria-label="文件夹下移 ' + escapeAttribute(category) + '"' + (categoryIndex === categories.length - 1 ? ' disabled' : '') + '>↓</button></span>';
      var management = '<span class="prompt-folder-management">' + (category === '通用' ? '' : '<button type="button" data-prompt-folder-rename="' + escapeAttribute(category) + '" title="重命名文件夹" aria-label="重命名文件夹 ' + escapeAttribute(category) + '">✎</button>') + '<button type="button" data-prompt-folder-delete="' + escapeAttribute(category) + '" title="删除文件夹" aria-label="删除文件夹 ' + escapeAttribute(category) + '">×</button></span>';
      var folderActions = '<span class="prompt-folder-actions">' + sortActions + management + '</span>';
      var folderHeader = state.promptCategoryRenaming === category ? '<form class="prompt-folder-rename-form" id="promptCategoryRenameForm"><input id="promptFolderRenameName" maxlength="40" value="' + escapeAttribute(category) + '" aria-label="文件夹新名称" required><button type="submit">保存</button><button type="button" data-prompt-folder-rename-cancel>取消</button></form>' : '<div class="prompt-folder-row"><button type="button"' + (query ? '' : ' draggable="true"') + ' title="' + (query ? '点击选择文件夹' : '拖动以调整文件夹顺序；点击展开或折叠') + '" class="prompt-folder-toggle' + (state.promptCategoryFilter === category ? ' is-selected' : '') + '" data-prompt-folder-toggle="' + escapeAttribute(category) + '" aria-expanded="' + (!collapsed) + '"><span class="prompt-folder-chevron" aria-hidden="true">' + (collapsed ? '▸' : '▾') + '</span><span class="prompt-folder-icon" aria-hidden="true">' + (collapsed ? '📁' : '📂') + '</span><b>' + escapeHtml(category) + '</b><span class="prompt-folder-count">' + (query ? folderPrompts.length : categoryPrompts.length) + '</span></button>' + folderActions + (query ? '' : '<button type="button" class="prompt-folder-add" data-prompt-folder-new="' + escapeAttribute(category) + '" title="在此文件夹中新建提示词" aria-label="在 ' + escapeAttribute(category) + ' 中新建提示词">＋</button>') + '</div>';
      var promptRows = folderPrompts.length ? folderPrompts.map(function (prompt, promptIndex) {
        var itemActions = query ? '' : '<span class="prompt-sort-actions"><button type="button" data-prompt-item-move="' + prompt.id + '" data-direction="-1" title="提示词上移" aria-label="提示词上移：' + escapeAttribute(prompt.title || '未命名提示词') + '"' + (promptIndex === 0 ? ' disabled' : '') + '>↑</button><button type="button" data-prompt-item-move="' + prompt.id + '" data-direction="1" title="提示词下移" aria-label="提示词下移：' + escapeAttribute(prompt.title || '未命名提示词') + '"' + (promptIndex === folderPrompts.length - 1 ? ' disabled' : '') + '>↓</button></span>';
        return '<div class="prompt-file-row"><button type="button"' + (query ? '' : ' draggable="true"') + ' title="' + escapeAttribute(prompt.title || '未命名提示词') + '" class="prompt-list-item' + (Number(prompt.id) === Number(state.promptId) ? ' is-active' : '') + '" data-prompt-id="' + prompt.id + '"><b>' + escapeHtml(prompt.title || '未命名提示词') + '</b><span>' + escapeHtml(prompt.updated || '') + '</span></button>' + itemActions + '</div>';
      }).join('') : '<button type="button" class="prompt-folder-empty" data-prompt-folder-new="' + escapeAttribute(category) + '">此文件夹为空，点击 ＋ 新建</button>';
      return '<section class="prompt-folder">' + folderHeader + '<div class="prompt-folder-contents"' + (collapsed ? ' hidden' : '') + '>' + promptRows + '</div></section>';
    }).join('');
    html += '<div class="prompt-folder-tree">' + (folderMarkup || (query ? '<div class="prompt-search-empty">没有找到匹配的提示词</div>' : '')) + '</div>';
    list.innerHTML = html;
  }
  function renderPromptLibrary() {
    var library = state.promptLibrary || { prompts: [], trash: [], categories: ['通用'] }, prompts = library.prompts || [], trash = library.trash || [], list = $('#promptList');
    var fields = ['promptTitle', 'promptCategory', 'promptTags', 'promptBody'];
    $('#promptTrash').textContent = state.promptTrashOpen ? '返回提示词库' : '回收站' + (trash.length ? ' (' + trash.length + ')' : '');
    if (state.promptTrashOpen) { list.innerHTML = recycleBinToolbar('prompt', '提示词', trash.length) + (trash.length ? trash.map(function (entry) { return '<div class="prompt-trash-row"><div><b>' + escapeHtml((entry.item || {}).title || '未命名提示词') + '</b><span>' + escapeHtml(entry.deletedAt || '') + '</span></div><div><button type="button" data-prompt-restore="' + entry.id + '">恢复</button><button type="button" data-prompt-purge="' + entry.id + '">彻底删除</button></div></div>'; }).join('') : '<div class="prompt-list-empty">回收站为空</div>'); fields.forEach(function (id) { $('#' + id).value = ''; $('#' + id).disabled = true; }); $('#promptDelete').hidden = true; $('#promptVariables').innerHTML = ''; $('#promptResult').textContent = '可在左侧恢复误删的提示词。'; return; }
    var categories = Array.from(new Set((library.categories || []).concat(prompts.map(function (prompt) { return (prompt.category || '通用').trim() || '通用'; }))));
    var visible = prompts;
    if (!visible.some(function (prompt) { return Number(prompt.id) === Number(state.promptId); })) state.promptId = visible[0] ? visible[0].id : null;
    var active = activePrompt();
    renderPromptFolderTree(categories, prompts);
    $('#promptCategory').innerHTML = categories.map(function (category) { return '<option value="' + escapeAttribute(category) + '">' + escapeHtml(category) + '</option>'; }).join('');
    fields.forEach(function (id) { $('#' + id).disabled = !active; }); $('#promptDelete').hidden = !active;
    $('#promptTitle').value = active ? active.title || '' : ''; $('#promptCategory').value = active ? active.category || '' : ''; $('#promptTags').value = active ? active.tags || '' : ''; $('#promptBody').value = active ? active.body || '' : '';
    renderPromptResult();
  }
  function promptVariables(text) { var seen = {}; return (String(text || '').match(/{{\s*([\w\u4e00-\u9fa5-]+)\s*}}/g) || []).map(function (item) { return item.replace(/{{\s*|\s*}}/g, ''); }).filter(function (name) { if (seen[name]) return false; seen[name] = true; return true; }); }
  function renderPromptResult() { var body = $('#promptBody').value || '', variables = promptVariables(body), container = $('#promptVariables'); var existing = {}; $$('[data-prompt-var]', container).forEach(function (input) { existing[input.dataset.promptVar] = input.value; }); container.innerHTML = variables.length ? variables.map(function (name) { return '<label>' + escapeHtml(name) + '<input data-prompt-var="' + escapeHtml(name) + '" placeholder="填写 ' + escapeHtml(name) + '" value="' + escapeHtml(existing[name] || '') + '"></label>'; }).join('') : '<div class="prompt-variable-empty">此提示词没有变量，可直接复制。</div>'; var values = {}; $$('[data-prompt-var]', container).forEach(function (input) { values[input.dataset.promptVar] = input.value; }); $('#promptResult').textContent = body.replace(/{{\s*([\w\u4e00-\u9fa5-]+)\s*}}/g, function (_, name) { return values[name] || '{{ ' + name + ' }}'; }); }
  function newPrompt(targetCategory) { afterCurrentEditorSaved('prompt-library', function () { var categories = state.promptLibrary.categories || []; var fallbackCategory = categories.indexOf('通用') >= 0 || !categories.length ? '通用' : categories[0]; var category = targetCategory || (state.promptCategoryFilter === 'all' ? fallbackCategory : state.promptCategoryFilter); state.promptCategoryFilter = category; state.promptQuery = ''; state.promptCollapsedCategories[category] = false; return api('/api/prompt-library', { method: 'POST', body: JSON.stringify({ action: 'create', category: category }) }).then(function (res) { if (!res.ok) { toast(res.error || '新建失败'); return; } state.promptLibrary = res.promptLibrary; state.promptTrashOpen = false; state.promptId = res.promptLibrary.prompts[0].id; renderPromptLibrary(); $('#promptTitle').focus(); }); }); }
  function createPromptCategory(value) {
    var name = String(value || '').trim().slice(0, 40);
    if (!name) { toast('请输入分类名称'); return; }
    var library = state.promptLibrary || { prompts: [], trash: [], categories: [] };
    var categories = Array.from(new Set((library.categories || []).concat((library.prompts || []).map(function (item) { return (item.category || '通用').trim(); }), ['通用']).filter(Boolean)));
    var existing = categories.filter(function (category) { return category.toLocaleLowerCase() === name.toLocaleLowerCase(); })[0];
    var category = existing || name;
    var selectedPromptId = state.promptId;
    var request = existing ? Promise.resolve({ ok: true, promptLibrary: library }) : api('/api/prompt-library', { method: 'POST', body: JSON.stringify({ action: 'add-category', category: name }) });
    request.then(function (res) {
      if (!res.ok) { toast(res.error || '创建分类失败'); return; }
      state.promptLibrary = res.promptLibrary;
      state.promptLibrary.categories = Array.from(new Set((state.promptLibrary.categories || []).concat(category)));
      state.promptCategoryFilter = category;
      state.promptQuery = '';
      state.promptCollapsedCategories[category] = false;
      state.promptCategoryCreating = false;
      state.promptId = selectedPromptId;
      var selectedPrompt = (state.promptLibrary.prompts || []).filter(function (item) { return String(item.id) === String(selectedPromptId); })[0];
      if (selectedPrompt) selectedPrompt.category = category;
      renderPromptLibrary();
      if (selectedPrompt) queuePromptAutoSave();
      toast(existing ? '已切换到已有分类' : '分类已创建');
    }).catch(function () { toast('创建分类失败，请检查网络'); });
  }
  function renamePromptCategory(oldName, value) {
    var name = String(value || '').trim().slice(0, 40);
    if (!oldName || !name) { toast('文件夹名称不能为空'); return; }
    if (name === oldName) { state.promptCategoryRenaming = null; renderPromptLibrary(); return; }
    api('/api/prompt-library', { method: 'POST', body: JSON.stringify({ action: 'rename-category', category: oldName, newCategory: name, currentPrompt: state.promptId ? readPromptPayload() : null }) }).then(function (res) {
      if (!res.ok) { toast(res.error || '重命名文件夹失败'); return; }
      state.promptLibrary = res.promptLibrary;
      if (state.promptCategoryFilter === oldName) state.promptCategoryFilter = name;
      state.promptQuery = '';
      if (state.promptCollapsedCategories[oldName] !== undefined) state.promptCollapsedCategories[name] = state.promptCollapsedCategories[oldName];
      delete state.promptCollapsedCategories[oldName];
      state.promptCategoryRenaming = null;
      renderPromptLibrary();
      toast('文件夹已重命名');
    }).catch(function () { toast('重命名文件夹失败，请检查网络'); });
  }
  function deletePromptCategory(category) {
    if (!category) return;
    var count = (state.promptLibrary.prompts || []).filter(function (prompt) { return ((prompt.category || '通用').trim() || '通用') === category; }).length;
    var allCategories = Array.from(new Set((state.promptLibrary.categories || []).concat((state.promptLibrary.prompts || []).map(function (prompt) { return (prompt.category || '通用').trim() || '通用'; }))));
    var destinations = allCategories.filter(function (item) { return item !== category; }).sort(function (left, right) { if (left === '通用') return -1; if (right === '通用') return 1; return left.localeCompare(right, 'zh-CN'); });
    var destination = category === '通用' ? (destinations[0] || '未分类') : '通用';
    if (!confirm('确定删除“' + category + '”文件夹吗？其中的 ' + count + ' 条提示词会移入“' + destination + '”，内容不会删除。')) return;
    api('/api/prompt-library', { method: 'POST', body: JSON.stringify({ action: 'delete-category', category: category, destinationCategory: destination, currentPrompt: state.promptId ? readPromptPayload() : null }) }).then(function (res) {
      if (!res.ok) { toast(res.error || '删除文件夹失败'); return; }
      state.promptLibrary = res.promptLibrary;
      if (state.promptCategoryFilter === category) state.promptCategoryFilter = destination;
      delete state.promptCollapsedCategories[category];
      renderPromptLibrary();
      toast('文件夹已删除，提示词已移入“' + destination + '”');
    }).catch(function () { toast('删除文件夹失败，请检查网络'); });
  }
  function promptFolderOrder() {
    var library = state.promptLibrary || {}, prompts = library.prompts || [];
    return Array.from(new Set((library.categories || []).concat(prompts.map(function (prompt) { return (prompt.category || '通用').trim() || '通用'; }))));
  }
  function persistPromptLibraryOrder(categories, prompts, movePromptId, movePromptCategory) {
    return api('/api/prompt-library', { method: 'POST', body: JSON.stringify({ action: 'reorder', categories: categories, promptIds: prompts.map(function (prompt) { return prompt.id; }), movePromptId: movePromptId || null, movePromptCategory: movePromptCategory || '', currentPrompt: state.promptId ? readPromptPayload() : null }) }).then(function (res) {
      if (!res.ok) { toast(res.error || '排序保存失败'); return; }
      state.promptLibrary = res.promptLibrary;
      renderPromptLibrary();
      toast('提示词顺序已保存');
    }).catch(function () { toast('排序保存失败，请检查网络'); });
  }
  function reorderPromptFolder(sourceCategory, targetCategory) {
    if (!sourceCategory || !targetCategory || sourceCategory === targetCategory) return;
    var categories = promptFolderOrder();
    var sourceIndex = categories.indexOf(sourceCategory), targetIndex = categories.indexOf(targetCategory);
    if (sourceIndex < 0 || targetIndex < 0) return;
    categories.splice(sourceIndex, 1);
    categories.splice(categories.indexOf(targetCategory), 0, sourceCategory);
    persistPromptLibraryOrder(categories, (state.promptLibrary.prompts || []).slice());
  }
  function shiftPromptFolder(category, direction) {
    var categories = promptFolderOrder();
    var sourceIndex = categories.indexOf(category), targetIndex = sourceIndex + direction;
    if (sourceIndex < 0 || targetIndex < 0 || targetIndex >= categories.length) return;
    categories.splice(sourceIndex, 1);
    categories.splice(targetIndex, 0, category);
    persistPromptLibraryOrder(categories, (state.promptLibrary.prompts || []).slice());
  }
  function reorderPromptItem(sourceId, targetId, afterTarget) {
    var prompts = (state.promptLibrary.prompts || []).slice();
    var sourceIndex = prompts.findIndex(function (item) { return String(item.id) === String(sourceId); });
    var targetIndex = prompts.findIndex(function (item) { return String(item.id) === String(targetId); });
    if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return;
    var source = prompts[sourceIndex], target = prompts[targetIndex];
    source.category = (target.category || '通用').trim() || '通用';
    prompts.splice(sourceIndex, 1);
    targetIndex = prompts.findIndex(function (item) { return String(item.id) === String(targetId); });
    prompts.splice(targetIndex + (afterTarget ? 1 : 0), 0, source);
    state.promptCategoryFilter = source.category;
    state.promptCollapsedCategories[source.category] = false;
    persistPromptLibraryOrder(promptFolderOrder(), prompts, sourceId, source.category);
  }
  function shiftPromptItem(promptId, direction) {
    var prompts = state.promptLibrary.prompts || [];
    var prompt = prompts.filter(function (item) { return String(item.id) === String(promptId); })[0];
    if (!prompt) return;
    var sameFolder = prompts.filter(function (item) { return (item.category || '通用').trim() === (prompt.category || '通用').trim(); });
    var sourceIndex = sameFolder.findIndex(function (item) { return String(item.id) === String(promptId); });
    var target = sameFolder[sourceIndex + direction];
    if (!target) return;
    reorderPromptItem(promptId, target.id, direction > 0);
  }
  function movePromptToFolder(promptId, category) {
    var prompts = (state.promptLibrary.prompts || []).slice();
    var sourceIndex = prompts.findIndex(function (item) { return String(item.id) === String(promptId); });
    if (sourceIndex < 0) return;
    var source = prompts[sourceIndex];
    if ((source.category || '通用').trim() === category) return;
    source.category = category;
    prompts.splice(sourceIndex, 1);
    var targetIndexes = [];
    prompts.forEach(function (item, index) { if ((item.category || '通用').trim() === category) targetIndexes.push(index); });
    prompts.splice(targetIndexes.length ? targetIndexes[targetIndexes.length - 1] + 1 : prompts.length, 0, source);
    state.promptCategoryFilter = category;
    state.promptCollapsedCategories[category] = false;
    persistPromptLibraryOrder(promptFolderOrder(), prompts, promptId, category);
  }
  function readPromptPayload() { return { action: 'save', id: state.promptId, title: $('#promptTitle').value, category: $('#promptCategory').value, tags: $('#promptTags').value, body: $('#promptBody').value }; }
  function persistPrompt(body, automatic) { return api('/api/prompt-library', { method: 'POST', body: JSON.stringify(body) }).then(function (res) { if (!res.ok) throw new Error(res.error || '保存失败'); state.promptLibrary = res.promptLibrary; if (!automatic) { renderPromptLibrary(); toast('提示词已同步保存'); } }); }
  function queuePromptAutoSave() { if (!state.promptId || state.promptTrashOpen) return; var body = readPromptPayload(); queueAutoSave('prompt:' + body.id, body, persistPrompt); }
  function savePrompt() { if (!state.promptId) return; var body = readPromptPayload(); return saveImmediately('prompt:' + body.id, body, persistPrompt); }
  function trashPrompt() { if (!state.promptId || !confirm('确定将这条提示词移入回收站吗？')) return; api('/api/prompt-library', { method: 'POST', body: JSON.stringify({ action: 'trash', id: state.promptId }) }).then(function (res) { if (!res.ok) { toast(res.error || '移入回收站失败'); return; } state.promptLibrary = res.promptLibrary; state.promptId = null; renderPromptLibrary(); toast('提示词已移入回收站'); }); }
  function restorePrompt(id) { api('/api/prompt-library', { method: 'POST', body: JSON.stringify({ action: 'restore', id: id }) }).then(function (res) { if (!res.ok) { toast(res.error || '恢复失败'); return; } state.promptLibrary = res.promptLibrary; renderPromptLibrary(); toast('提示词已恢复'); }); }
  function purgePrompt(id) { if (!confirm('确定彻底删除吗？此操作无法恢复。')) return; api('/api/prompt-library', { method: 'POST', body: JSON.stringify({ action: 'purge', id: id }) }).then(function (res) { if (!res.ok) { toast(res.error || '彻底删除失败'); return; } state.promptLibrary = res.promptLibrary; renderPromptLibrary(); toast('已彻底删除'); }); }
  function copyPromptResult() { var text = $('#promptResult').textContent.trim(); if (!text) { toast('请先填写提示词内容'); return; } if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast('已复制提示词'); }); else { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('已复制提示词'); } }

  // ===== 公众号笔记：Markdown 编辑、富文本复制与账号同步 =====
  function loadNoteStudio() {
    return Promise.all([api('/api/note-studio'), api('/api/research-projects')]).then(function (results) {
      if (!results[0].ok) { toast(results[0].error || '请先登录后使用笔记'); return; }
      state.noteStudio = Object.assign({ notes: [], trash: [] }, results[0].noteStudio || {});
      if (results[1].ok) state.researchProjects = Object.assign({ projects: [], trash: [] }, results[1].researchProjects || {});
      if (!state.noteId && state.noteStudio.notes[0]) state.noteId = state.noteStudio.notes[0].id;
      renderNoteStudio();
    });
  }

  function activeNoteStudio() { return (state.noteStudio.notes || []).filter(function (note) { return Number(note.id) === Number(state.noteId); })[0] || null; }

  function renderNoteStudio() {
    var studio = state.noteStudio || { notes: [], trash: [] }; var notes = studio.notes || []; var trash = studio.trash || [];
    var list = $('#noteList'); var editor = $('#noteEditor'); var title = $('#noteTitle'); var style = $('#noteStyle'); var remove = $('#noteDelete');
    $('#noteTrash').textContent = state.noteTrashOpen ? '返回笔记' : '回收站' + (trash.length ? ' (' + trash.length + ')' : '');
    if (state.noteTrashOpen) {
      list.innerHTML = recycleBinToolbar('note', '笔记', trash.length) + (trash.length ? trash.map(function (entry) { return '<div class="note-trash-row"><div><b>' + escapeHtml((entry.item || {}).title || '未命名笔记') + '</b><span>' + escapeHtml(entry.deletedAt || '') + '</span></div><div><button type="button" data-note-restore="' + entry.id + '">恢复</button><button type="button" data-note-purge="' + entry.id + '">彻底删除</button></div></div>'; }).join('') : '<div class="note-list-empty">回收站为空</div>');
      title.value = ''; title.disabled = true; editor.value = ''; editor.disabled = true; style.disabled = true; remove.hidden = true; $('#notePreview').innerHTML = '<div class="note-empty">可在左侧恢复误删笔记。</div>'; renderProjectBacklinks('note', null, $('.note-editor-card')); return;
    }
    if (!notes.some(function (note) { return Number(note.id) === Number(state.noteId); })) state.noteId = notes[0] ? notes[0].id : null;
    var active = activeNoteStudio();
    list.innerHTML = notes.length ? '<div class="note-list-label">我的笔记 <span>' + notes.length + '</span></div>' + notes.map(function (note) { return '<button type="button" class="note-list-item' + (Number(note.id) === Number(state.noteId) ? ' is-active' : '') + '" data-note-id="' + note.id + '"><b>' + escapeHtml(note.title || '未命名笔记') + '</b><span>' + escapeHtml(note.updated || '') + '</span></button>'; }).join('') : '<div class="note-list-empty">还没有笔记<br>点击右上角新建</div>';
    title.disabled = !active; editor.disabled = !active; style.disabled = !active; remove.hidden = !active;
    title.value = active ? active.title || '' : ''; editor.value = active ? active.markdown || '' : ''; style.value = active ? active.style || 'paper' : 'paper';
    renderNotePreview();
    renderProjectBacklinks('note', active && active.id, $('.note-editor-card'));
  }

  function renderNotePreview() {
    var preview = $('#notePreview'); if (!preview) return;
    var markdown = $('#noteEditor') ? $('#noteEditor').value : '';
    var title = $('#noteTitle') ? $('#noteTitle').value.trim() : '';
    preview.dataset.noteStyle = $('#noteStyle') ? $('#noteStyle').value : 'paper';
    preview.innerHTML = markdown.trim() ? (title && !/^#\s+/.test(markdown) ? '<h1>' + escapeHtml(title) + '</h1>' : '') + renderKnowledgeMarkdown(markdown) : '<div class="note-empty">从左侧开始写作，这里会生成公众号排版预览。</div>';
    renderKnowledgeFormulas(preview);
  }

  function readNotePayload() { return { action: 'save', id: state.noteId, title: $('#noteTitle').value, markdown: $('#noteEditor').value, style: $('#noteStyle').value }; }
  function persistNoteStudio(body, automatic) { return api('/api/note-studio', { method: 'POST', body: JSON.stringify(body) }).then(function (res) { if (!res.ok) throw new Error(res.error || '保存失败'); state.noteStudio = res.noteStudio; if (!automatic) { renderNoteStudio(); setManualSaveStatus($('#noteSave'), 'saved'); toast('笔记已同步保存'); } }).catch(function (error) { if (!automatic) setManualSaveStatus($('#noteSave'), 'error'); throw error; }); }
  function queueNoteAutoSave() { if (!state.noteId || state.noteTrashOpen) return; var body = readNotePayload(); queueAutoSave('note:' + body.id, body, persistNoteStudio); }
  function saveNoteStudio() { if (!state.noteId) return; var body = readNotePayload(); setManualSaveStatus($('#noteSave'), 'saving'); return saveImmediately('note:' + body.id, body, persistNoteStudio); }

  function newNoteStudio() { afterCurrentEditorSaved('note-studio', function () { return api('/api/note-studio', { method: 'POST', body: JSON.stringify({ action: 'create' }) }).then(function (res) { if (!res.ok) { toast(res.error || '新建失败'); return; } state.noteStudio = res.noteStudio; state.noteTrashOpen = false; state.noteId = res.noteStudio.notes[0].id; renderNoteStudio(); $('#noteTitle').focus(); }); }); }
  function trashNoteStudio() { if (!state.noteId || !confirm('确定将这篇笔记移入回收站吗？')) return; api('/api/note-studio', { method: 'POST', body: JSON.stringify({ action: 'trash', id: state.noteId }) }).then(function (res) { if (!res.ok) { toast(res.error || '移入回收站失败'); return; } state.noteStudio = res.noteStudio; state.noteId = null; renderNoteStudio(); toast('笔记已移入回收站'); }); }
  function restoreNoteStudio(id) { api('/api/note-studio', { method: 'POST', body: JSON.stringify({ action: 'restore', id: id }) }).then(function (res) { if (!res.ok) { toast(res.error || '恢复失败'); return; } state.noteStudio = res.noteStudio; renderNoteStudio(); toast('笔记已恢复'); }); }
  function purgeNoteStudio(id) { if (!confirm('确定彻底删除这篇笔记吗？此操作无法恢复。')) return; api('/api/note-studio', { method: 'POST', body: JSON.stringify({ action: 'purge', id: id }) }).then(function (res) { if (!res.ok) { toast(res.error || '彻底删除失败'); return; } state.noteStudio = res.noteStudio; renderNoteStudio(); toast('已彻底删除'); }); }

  function noteCopyHtml() {
    var preview = $('#notePreview');
    var article = preview.cloneNode(true);
    article.removeAttribute('id'); article.removeAttribute('data-note-style');
    article.style.cssText = 'max-width:677px;margin:0 auto;padding:20px 16px;color:#333;background:#fff;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;font-size:16px;line-height:1.85;letter-spacing:.05em;box-sizing:border-box;';
    var style = $('#noteStyle').value || 'paper';
    var accent = style === 'mint' ? '#0f766e' : style === 'ink' ? '#1f2937' : '#a16207';
    article.querySelectorAll('h1').forEach(function (el) { el.style.cssText = 'margin:28px 0 18px;padding-bottom:12px;border-bottom:2px solid ' + accent + ';color:#1f2937;font-size:26px;line-height:1.4;font-weight:700;'; });
    article.querySelectorAll('h2').forEach(function (el) { el.style.cssText = 'margin:26px 0 14px;padding-left:10px;border-left:4px solid ' + accent + ';color:#222;font-size:20px;line-height:1.5;font-weight:700;'; });
    article.querySelectorAll('h3').forEach(function (el) { el.style.cssText = 'margin:20px 0 10px;color:' + accent + ';font-size:17px;font-weight:700;'; });
    article.querySelectorAll('p').forEach(function (el) { el.style.cssText = 'margin:0 0 16px;'; });
    article.querySelectorAll('blockquote').forEach(function (el) { el.style.cssText = 'margin:18px 0;padding:12px 15px;border-left:4px solid ' + accent + ';background:#f7f7f5;color:#5b5b5b;'; });
    article.querySelectorAll('ul').forEach(function (el) { el.style.cssText = 'margin:0 0 16px;padding-left:24px;'; });
    article.querySelectorAll('li').forEach(function (el) { el.style.cssText = 'margin:6px 0;'; });
    article.querySelectorAll('pre').forEach(function (el) { el.style.cssText = 'overflow:auto;margin:18px 0;padding:14px;border-radius:6px;background:#282c34;color:#f3f4f6;font-family:monospace;font-size:13px;line-height:1.6;'; });
    article.querySelectorAll('code').forEach(function (el) { if (el.parentElement.tagName.toLowerCase() !== 'pre') el.style.cssText = 'padding:2px 5px;border-radius:3px;background:#f1f1ef;color:#c2410c;font-family:monospace;font-size:.9em;'; });
    article.querySelectorAll('a').forEach(function (el) { el.style.cssText = 'color:' + accent + ';text-decoration:underline;'; });
    return article.outerHTML;
  }

  function bindNoteTextColor() {
    var editor = $('#noteEditor');
    var picker = $('#noteTextColor');
    if (!editor || !picker) return;
    var savedSelection = { start: 0, end: 0 };
    function rememberSelection() { savedSelection = { start: editor.selectionStart, end: editor.selectionEnd }; }
    picker.addEventListener('pointerdown', rememberSelection);
    picker.addEventListener('focus', rememberSelection);
    picker.addEventListener('change', function () {
      var color = normalizeKnowledgeColor(picker.value);
      var start = savedSelection.start;
      var end = savedSelection.end;
      if (!color || start === end) { toast('请先在正文中选中文字，再选择颜色'); return; }
      var selectedText = editor.value.slice(start, end);
      if (!selectedText.trim()) { toast('请先在正文中选中文字，再选择颜色'); return; }
      var opening = '<span style="color:' + color + '">';
      editor.setRangeText(opening + selectedText + '</span>', start, end, 'select');
      editor.focus();
      editor.setSelectionRange(start + opening.length, start + opening.length + selectedText.length);
      editor.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  function copyNoteForWechat() {
    var markdown = ($('#noteEditor').value || '').trim();
    if (!markdown) { toast('请先写一点内容'); return; }
    var html = noteCopyHtml();
    if (navigator.clipboard && window.ClipboardItem) {
      var data = { 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([$('#notePreview').innerText], { type: 'text/plain' }) };
      navigator.clipboard.write([new ClipboardItem(data)]).then(function () { toast('已复制公众号格式，可直接粘贴到编辑器'); }).catch(function () { navigator.clipboard.writeText($('#notePreview').innerText).then(function () { toast('已复制文本，请在公众号编辑器中粘贴'); }); });
    } else {
      var ta = document.createElement('textarea'); ta.value = $('#notePreview').innerText; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('已复制文本');
    }
  }

  // ===== Markdown 文件交换与学术简历 =====
  var knowledgeImportJob = null;
  var knowledgeImportBusy = false;
  var academicCvItems = [];
  var academicCvOwner = '';
  function renderKnowledgeTransferControls() {
    var select = $('#kbImportFolder'), folders = (state.knowledgeBase || {}).folders || [];
    var selected = state.kbImportFolderId == null ? (state.kbFolderId === 'all' ? '' : state.kbFolderId || '') : state.kbImportFolderId;
    select.innerHTML = '<option value="">未分类</option>' + folders.map(function (folder) { return '<option value="' + escapeAttribute(folder.id) + '">' + escapeHtml(folder.title) + '</option>'; }).join('');
    select.value = folders.some(function (folder) { return String(folder.id) === String(selected); }) ? String(selected) : '';
    select.disabled = knowledgeImportBusy || state.kbTrashOpen;
    $('#kbImportMarkdown').disabled = knowledgeImportBusy || state.kbTrashOpen;
    $('#kbRetryImport').disabled = knowledgeImportBusy;
    $('#kbExportMarkdown').disabled = state.kbTrashOpen || !state.kbDocId;
    $('#kbExportFolder').disabled = state.kbTrashOpen;
  }
  async function prepareKnowledgeImport(files) {
    if (knowledgeImportBusy || !files.length) return;
    var owner = account && account.id, folderId = $('#kbImportFolder').value;
    if (!owner) { toast('请先登录后导入文档'); return; }
    knowledgeImportJob = null; $('#kbRetryImport').hidden = true;
    knowledgeImportBusy = true; renderKnowledgeTransferControls();
    $('#kbTransferStatus').textContent = '正在读取 Markdown 文件…';
    try {
      if (files.length > 200) throw new Error('每批最多导入200篇，请分批选择');
      var total = 0;
      files.forEach(function (file) {
        if (!/\.(md|markdown)$/i.test(file.name)) throw new Error('请选择 .md 或 .markdown 文件');
        if (file.size > 2000000) throw new Error(file.name + ' 超过单篇2 MB限制，请拆分后导入');
        total += file.size;
      });
      if (total > 10000000) throw new Error('单批文件总量不能超过10 MB，请分批导入');
      var documents = [];
      for (var file of files) documents.push({ title: file.name.replace(/\.(md|markdown)$/i, '').trim().slice(0, 300) || '未命名文档', content: await file.text() });
      if (!account || account.id !== owner) return;
      knowledgeImportJob = { owner: owner, body: { action: 'import-docs', batchId: crypto.randomUUID(), folderId: folderId, documents: documents } };
    } catch (error) {
      if (account && account.id === owner) $('#kbTransferStatus').textContent = error.message;
      return;
    } finally { knowledgeImportBusy = false; renderKnowledgeTransferControls(); }
    return submitKnowledgeImport();
  }
  async function submitKnowledgeImport() {
    var job = knowledgeImportJob;
    if (!job || knowledgeImportBusy || !account || account.id !== job.owner) return;
    knowledgeImportBusy = true; renderKnowledgeTransferControls();
    $('#kbTransferStatus').textContent = '正在保存本批文档…';
    try {
      var key = editorAutoSaveKey('knowledge-base');
      if (key) await flushAutoSaveKey(key);
      if (!account || account.id !== job.owner) return;
      var result = await api('/api/knowledge-base', { method: 'POST', body: JSON.stringify(job.body) });
      if (!account || account.id !== job.owner) return;
      if (!result.ok) throw new Error(result.error || '导入失败，请重试本批');
      var slot = autoSaveSlots['knowledge:' + state.kbDocId];
      var draft = state.panel === 'knowledge-base' && slot && slot.dirty ? readKnowledgeDraft() : null;
      state.knowledgeBase = result.knowledgeBase;
      if (state.panel === 'knowledge-base') {
        state.kbDraft = draft;
        if (!draft) { state.kbFolderId = job.body.folderId || 'all'; state.kbDocId = result.importedIds[0]; }
        renderKnowledgeBase();
      }
      knowledgeImportJob = null; $('#kbRetryImport').hidden = true;
      $('#kbTransferStatus').textContent = '已导入 ' + result.importedIds.length + ' 篇文档';
    } catch (error) {
      if (account && account.id === job.owner) { $('#kbTransferStatus').textContent = error.message; $('#kbRetryImport').hidden = false; }
    } finally { knowledgeImportBusy = false; renderKnowledgeTransferControls(); }
  }
  async function exportKnowledgeMarkdown(folder) {
    var owner = account && account.id;
    if (!owner || state.kbTrashOpen) { toast('请先登录并选择知识库文档'); return; }
    var folderId = state.kbFolderId || 'all', docId = state.kbDocId;
    try {
      var key = editorAutoSaveKey('knowledge-base');
      if (key) await flushAutoSaveKey(key);
      if (!account || account.id !== owner) return;
      var kb = JSON.parse(JSON.stringify(state.knowledgeBase)), tools = window.__academicResearchTools;
      if (!folder) {
        var doc = kb.docs.find(function (item) { return item.id === docId; });
        if (!doc) throw new Error('请先选择文档');
        downloadBlob(new Blob([doc.content || ''], { type: 'text/markdown;charset=utf-8' }), tools.safeName(doc.title, '未命名文档') + '.md');
        return;
      }
      var entries = tools.markdownPaths(kb, folderId);
      if (!entries.length) throw new Error('当前目录还没有可导出的文档');
      var Zip = await loadBackupZip(), zip = new Zip();
      entries.forEach(function (entry) { zip.file(entry.path, entry.content); });
      var blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      if (!account || account.id !== owner) return;
      var target = kb.folders.find(function (entry) { return String(entry.id) === String(folderId); });
      downloadBlob(blob, tools.safeName(target ? target.title : '知识库', '知识库') + '-Markdown.zip');
      $('#kbTransferStatus').textContent = '已导出 ' + entries.length + ' 篇文档';
    } catch (error) { if (account && account.id === owner) toast(error.message || '导出失败'); }
  }
  async function openAcademicCv() {
    var owner = account && account.id;
    if (!owner) { toast('请先登录后生成简历'); return; }
    academicCvItems = []; academicCvOwner = ''; $('#academicCvSelection').innerHTML = ''; $('#academicCvPreview').innerHTML = '';
    $('#academicCvPanel').hidden = false; $('#academicCvStatus').textContent = '正在读取学术履历…';
    $('#academicCvMarkdown').disabled = true; $('#academicCvHtml').disabled = true;
    try {
      await flushAllAutoSaves();
      await apiWriteChain;
      if (!account || account.id !== owner) return;
      if (hasUnsavedChanges()) throw new Error('部分修改尚未保存，请保存成功后生成简历');
      var result = await api('/api/backup');
      if (!account || account.id !== owner) return;
      if (!result.ok || !result.data) throw new Error(result.error || '无法读取履历');
      academicCvItems = window.__academicResearchTools.cvItems(result.data); academicCvOwner = owner;
      var years = Array.from(new Set(academicCvItems.map(function (item) { return item.year; }).filter(Boolean))).sort().reverse();
      $('#academicCvYear').innerHTML = '<option value="all">全部年份</option>' + years.map(function (year) { return '<option>' + year + '</option>'; }).join('') + '<option value="">未注明年份</option>';
      var groups = window.__academicResearchTools.cvGroups;
      $('#academicCvSelection').innerHTML = Object.keys(groups).map(function (kind) {
        var items = academicCvItems.filter(function (item) { return item.kind === kind; });
        return '<fieldset><legend><label><input type="checkbox" data-cv-group="' + kind + '" checked> ' + groups[kind] + '</label></legend>' + (items.length ? items.map(function (item) { return '<label class="academic-cv-item" data-cv-year="' + escapeAttribute(item.year) + '"><input type="checkbox" data-cv-item="' + item.id + '" data-cv-kind="' + kind + '" checked><span>' + escapeHtml(item.text) + (item.year ? '' : '（未注明年份）') + '</span></label>'; }).join('') : '<p>暂无记录</p>') + '</fieldset>';
      }).join('');
      updateAcademicCv();
    } catch (error) { if (account && account.id === owner) $('#academicCvStatus').textContent = error.message; }
  }
  function selectedAcademicCv() {
    var selected = new Set($$('#academicCvSelection [data-cv-item]:checked').map(function (input) { return input.dataset.cvItem; }));
    var year = $('#academicCvYear').value;
    return academicCvItems.filter(function (item) { return selected.has(item.id) && (year === 'all' || item.year === year); });
  }
  function updateAcademicCv() {
    if (!account || account.id !== academicCvOwner) return;
    var year = $('#academicCvYear').value;
    $$('#academicCvSelection [data-cv-year]').forEach(function (row) { row.hidden = year !== 'all' && row.dataset.cvYear !== year; });
    var items = selectedAcademicCv(), tools = window.__academicResearchTools;
    var text = tools.cvMarkdown(items, { name: $('#academicCvName').value.trim(), affiliation: $('#academicCvAffiliation').value.trim() });
    $('#academicCvPreview').innerHTML = tools.printableHtml(text).body;
    $('#academicCvStatus').textContent = '已选择 ' + items.length + ' 条记录';
    $('#academicCvMarkdown').disabled = !items.length; $('#academicCvHtml').disabled = !items.length;
  }
  function exportAcademicCv(format) {
    if (!account || account.id !== academicCvOwner) return;
    var items = selectedAcademicCv();
    if (!items.length) { toast('请先选择需要导出的内容'); return; }
    var tools = window.__academicResearchTools, name = $('#academicCvName').value.trim();
    var markdown = tools.cvMarkdown(items, { name: name, affiliation: $('#academicCvAffiliation').value.trim() });
    var content = format === 'html' ? tools.printableHtml(markdown).document : markdown;
    downloadBlob(new Blob([content], { type: format === 'html' ? 'text/html;charset=utf-8' : 'text/markdown;charset=utf-8' }), tools.safeName(name || '学术简历', '学术简历') + '.' + (format === 'html' ? 'html' : 'md'));
  }
  function bindResearchTransferEvents() {
    $('#kbImportFolder').addEventListener('change', function () { state.kbImportFolderId = this.value; });
    $('#kbImportMarkdown').addEventListener('click', function () { $('#kbMarkdownFiles').click(); });
    $('#kbMarkdownFiles').addEventListener('change', function () { var files = Array.from(this.files || []); this.value = ''; prepareKnowledgeImport(files); });
    $('#kbRetryImport').addEventListener('click', submitKnowledgeImport);
    $('#kbExportMarkdown').addEventListener('click', function () { exportKnowledgeMarkdown(false); });
    $('#kbExportFolder').addEventListener('click', function () { exportKnowledgeMarkdown(true); });
    $('#academicCvOpen').addEventListener('click', openAcademicCv);
    $('#academicCvClose').addEventListener('click', function () { $('#academicCvPanel').hidden = true; });
    $('#academicCvPanel').addEventListener('input', updateAcademicCv);
    $('#academicCvPanel').addEventListener('change', function (event) {
      var group = event.target.closest('[data-cv-group]');
      if (group) $$('#academicCvSelection [data-cv-kind="' + group.dataset.cvGroup + '"]').forEach(function (input) { input.checked = group.checked; });
      updateAcademicCv();
    });
    $('#academicCvMarkdown').addEventListener('click', function () { exportAcademicCv('markdown'); });
    $('#academicCvHtml').addEventListener('click', function () { exportAcademicCv('html'); });
  }

  // ===== 知识库：目录、文档与账号同步 =====
  var knowledgeImages = window.__academicKnowledgeImages ? window.__academicKnowledgeImages.create({
    context: function () { return { owner: account && account.id, id: state.kbDocId, active: state.panel === 'knowledge-base' && !state.kbTrashOpen }; },
    attachments: function () { return window.__academicAttachments; },
    changed: function () { queueKnowledgeAutoSave(); },
    report: function (text, error) { var node = $('#kbImageStatus'); if (node) { node.textContent = text; node.classList.toggle('is-error', Boolean(error)); } },
    idle: function () {
      var owner = account && account.id, id = state.kbDocId;
      flushAutoSaveKey('knowledge:' + id).then(function () { if (account && account.id === owner && state.kbDocId === id) { var node = $('#kbImageStatus'); if (node) { node.textContent = '图片和文档已同步保存'; node.classList.remove('is-error'); } } }).catch(function (error) { if (account && account.id === owner && state.kbDocId === id) { var node = $('#kbImageStatus'); if (node) { node.textContent = '图片已上传，文档同步失败，请点击立即保存重试：' + error.message; node.classList.add('is-error'); } } });
    }
  }) : null;
  function loadKnowledgeBase() {
    return Promise.all([api('/api/knowledge-base'), api('/api/research-projects')]).then(function (results) {
      if (!results[0].ok) { toast(results[0].error || '请先登录后使用知识库'); return; }
      state.knowledgeBase = results[0].knowledgeBase || { folders: [], docs: [] };
      if (results[1].ok) state.researchProjects = Object.assign({ projects: [], trash: [] }, results[1].researchProjects || {});
      renderKnowledgeBase();
    });
  }

  function extractKnowledgeHeadings(content) {
    return String(content || '').split(/\r?\n/).map(function (line) {
      // 兼容早期保存的“#标题”写法；重新保存后会统一为标准 Markdown 的“# 标题”。
      var matched = line.match(/^(#{1,4})\s*(\S.*?)\s*$/);
      return matched ? { level: matched[1].length, text: matched[2].trim() } : null;
    }).filter(Boolean).slice(0, 20);
  }

  function renderKnowledgeDocItem(doc) {
    var headings = extractKnowledgeHeadings(doc.content);
    var documentButton = '<div class="kb-doc-row"><button class="kb-doc' + (doc.id === state.kbDocId ? ' is-active' : '') + '" data-kb-doc="' + doc.id + '" draggable="true" title="拖动排序"><b>' + escapeHtml(doc.title || '未命名文档') + '</b><span>' + escapeHtml(doc.updated || '') + '</span></button><button type="button" class="kb-delete-button" data-kb-delete-doc="' + doc.id + '" title="删除文档" aria-label="删除文档">×</button></div>';
    var outline = headings.length ? '<div class="kb-doc-outline" aria-label="文档大纲">' + headings.map(function (heading) { return '<button type="button" class="kb-doc-heading" data-kb-heading="' + escapeHtml(heading.text) + '" data-kb-doc="' + doc.id + '" data-kb-level="' + heading.level + '">' + escapeHtml(heading.text) + '</button>'; }).join('') + '</div>' : '';
    return '<div class="kb-doc-group">' + documentButton + outline + '</div>';
  }

  function scrollToKnowledgeHeading() {
    var wanted = state.kbHeadingTarget;
    if (!wanted) return;
    var target = $$('#kbRichEditor h1, #kbRichEditor h2, #kbRichEditor h3, #kbRichEditor h4, .kb-markdown-preview h1, .kb-markdown-preview h2, .kb-markdown-preview h3, .kb-markdown-preview h4').filter(function (item) { return item.textContent.trim() === wanted; })[0];
    if (target) target.scrollIntoView({ block: 'center', behavior: 'smooth' });
    state.kbHeadingTarget = null;
  }

  function renderKnowledgeBase() {
    var kb = state.knowledgeBase || { folders: [], docs: [] };
    var folders = kb.folders || [];
    var docs = kb.docs || [];
    var trash = kb.trash || [];
    var trashToggle = $('#kbTrashToggle');
    if (trashToggle) trashToggle.textContent = state.kbTrashOpen ? '返回知识库' : '回收站' + (trash.length ? ' (' + trash.length + ')' : '');
    if (state.kbTrashOpen) {
      renderKnowledgeTransferControls();
      $('#kbFolders').innerHTML = '<div class="kb-trash-note">回收站中的内容不会自动删除。</div>';
      $('#kbDocs').innerHTML = recycleBinToolbar('knowledge', '知识库', trash.length) + (trash.length ? trash.map(function (entry) { var item = entry.item || {}; return '<div class="kb-trash-item"><div><b>' + escapeHtml(item.title || '未命名项目') + '</b><span>' + (entry.type === 'folder' ? '文件夹' : '文档') + ' · ' + escapeHtml(entry.deletedAt || '') + '</span></div><div><button type="button" data-kb-restore-trash="' + entry.id + '">恢复</button><button type="button" class="kb-purge-button" data-kb-purge-trash="' + entry.id + '">彻底删除</button></div></div>'; }).join('') : '<div class="kb-empty">回收站为空</div>');
      $('#kbEditor').innerHTML = '<div class="kb-editor-empty">可在此恢复误删内容，或选择彻底删除。</div>';
      return;
    }
    var folderId = state.kbFolderId || 'all';
    var visibleDocs = folderId === 'all' ? docs : docs.filter(function (doc) { return String(doc.folderId) === String(folderId); });
    if (!visibleDocs.some(function (doc) { return doc.id === state.kbDocId; })) state.kbDocId = visibleDocs[0] ? visibleDocs[0].id : null;
    renderKnowledgeTransferControls();
    var active = docs.filter(function (doc) { return doc.id === state.kbDocId; })[0] || null;
    var draft = state.kbDraft && active && state.kbDraft.id === active.id ? state.kbDraft : active;
    $('#kbFolders').innerHTML = '<button class="kb-folder' + (folderId === 'all' ? ' is-active' : '') + '" data-kb-folder="all">全部文档 <span>' + docs.length + '</span></button>' + folders.map(function (folder) { return '<div class="kb-folder-row"><button class="kb-folder' + (String(folder.id) === String(folderId) ? ' is-active' : '') + '" data-kb-folder="' + folder.id + '">' + escapeHtml(folder.title) + '<span>' + docs.filter(function (doc) { return String(doc.folderId) === String(folder.id); }).length + '</span></button><button type="button" class="kb-delete-button" data-kb-delete-folder="' + folder.id + '" title="删除文件夹" aria-label="删除文件夹">×</button></div>'; }).join('');
    $('#kbDocs').innerHTML = visibleDocs.length ? visibleDocs.map(renderKnowledgeDocItem).join('') : '<div class="kb-empty">此目录还没有文档</div>';
    var mode = state.kbEditorMode || 'edit';
    $('#kbEditor').innerHTML = active ? '<div class="kb-editor-tabs"><button type="button" class="' + (mode === 'edit' ? 'is-active' : '') + '" data-kb-mode="edit">编辑</button><button type="button" class="' + (mode === 'preview' ? 'is-active' : '') + '" data-kb-mode="preview">预览</button><span>Markdown</span></div><input id="kbDocTitle" class="kb-doc-title" value="' + escapeHtml(draft.title || '') + '" placeholder="文档标题"><select id="kbDocFolder"><option value="">未分类</option>' + folders.map(function (folder) { return '<option value="' + folder.id + '"' + (String(folder.id) === String(draft.folderId) ? ' selected' : '') + '>' + escapeHtml(folder.title) + '</option>'; }).join('') + '</select>' + (mode === 'preview' ? '<article class="kb-markdown-preview">' + renderKnowledgeMarkdown(draft.content || '') + '</article>' : '<textarea id="kbDocContent" class="kb-doc-content" placeholder="# 标题\n\n使用 Markdown 记录你的想法、文献笔记和研究材料…">' + escapeHtml(draft.content || '') + '</textarea>') + '<div class="kb-editor-foot"><span>Markdown · 最近更新：' + escapeHtml(active.updated || '尚未保存') + '</span><button id="kbSaveDoc" type="button">立即保存</button></div>' : '<div class="kb-editor-empty">' + (folderId === 'all' ? '选择左侧文档，或新建一篇文档开始记录。' : '此文件夹还没有文档，可在此文件夹中新建文档。') + '</div>';
    var editorFoot = $('.kb-editor-foot', $('#kbEditor'));
    if (editorFoot) { var historyButton = document.createElement('button'); historyButton.type = 'button'; historyButton.dataset.versionHistory = 'knowledge'; historyButton.textContent = '版本记录' + (active.versions && active.versions.length ? ' (' + active.versions.length + ')' : ''); editorFoot.insertBefore(historyButton, $('#kbSaveDoc')); }
    if (editorFoot && active) { var fileButton = document.createElement('button'); fileButton.type = 'button'; fileButton.dataset.fileContext = 'knowledge'; fileButton.textContent = '附件'; editorFoot.insertBefore(fileButton, $('#kbSaveDoc')); }
    var save = $('#kbSaveDoc'); if (save) save.addEventListener('click', saveKnowledgeDoc);
  }

  const renderKnowledgeBaseStandard = renderKnowledgeBase;
  renderKnowledgeBase = function () {
    state.kbEditorMode = 'rich';
    renderKnowledgeBaseStandard();
    var source = $('#kbDocContent');
    if (!source) return;
    var tabs = $('.kb-editor-tabs');
    if (tabs) tabs.innerHTML = '<button type="button" class="is-active" data-kb-mode="rich">Markdown</button>';
    var rich = document.createElement('div');
    rich.id = 'kbRichEditor'; rich.className = 'kb-rich-editor'; rich.contentEditable = 'true';
    rich.setAttribute('role', 'textbox'); rich.setAttribute('aria-label', '所见即所得文档编辑器');
    rich.innerHTML = renderKnowledgeMarkdown(source.value || '');
    rich.addEventListener('keydown', function (event) {
      if (event.key !== ' ' || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      if (autoFormatKnowledgeCurrentLine(rich, true) || autoFormatKnowledgeHeading(rich, true) || autoFormatKnowledgeFormula(rich, true)) event.preventDefault();
    });
    // 不依赖 inputType / data：部分浏览器和中文输入法不会在 input 事件中返回空格字符。
    // 只在当前段落已经符合 Markdown 触发语法时才会转换，因此每次输入检查也不会影响普通文本。
    rich.addEventListener('input', function (event) { moveKnowledgeGapAfterSplit(rich, event); if (!autoFormatKnowledgeCurrentLine(rich, false)) { autoFormatKnowledgeHeading(rich, false); autoFormatKnowledgeFormula(rich, false); } });
    source.replaceWith(rich);
    renderProjectBacklinks('knowledge', state.kbDocId, $('#kbEditor'));
    renderKnowledgeFormulas(rich);
    var toolbar = document.createElement('div');
    toolbar.className = 'kb-rich-toolbar';
    toolbar.innerHTML = '<button type="button" data-kb-command="h1" title="一级标题">H1</button><button type="button" data-kb-command="h2" title="二级标题">H2</button><button type="button" data-kb-command="h3" title="三级标题">H3</button><button type="button" data-kb-command="h4" title="四级标题">H4</button><span class="kb-toolbar-divider" aria-hidden="true"></span><button type="button" data-kb-command="bold" title="加粗"><b>B</b></button><button type="button" data-kb-command="italic" title="斜体"><i>I</i></button><button type="button" data-kb-command="strike" title="删除线"><s>S</s></button><button type="button" data-kb-command="inline-code" title="行内代码">&lt;/&gt;</button><span class="kb-toolbar-divider" aria-hidden="true"></span><button type="button" data-kb-command="list" title="无序列表">列表</button><button type="button" data-kb-command="ordered-list" title="有序列表">1.</button><button type="button" data-kb-command="quote">引用</button><button type="button" data-kb-command="code">代码块</button><button type="button" data-kb-command="divider" title="分隔线">—</button><button type="button" data-kb-command="link">链接</button><span class="kb-font-size-picker" title="先选中文字，再设置字号"><button type="button" data-kb-font-size-toggle aria-expanded="false">字号</button><span id="kbFontSizeMenu" class="kb-font-size-menu" hidden><button type="button" data-kb-font-size="12">12</button><button type="button" data-kb-font-size="14">14</button><button type="button" data-kb-font-size="16">16</button><button type="button" data-kb-font-size="18">18</button><button type="button" data-kb-font-size="20">20</button><button type="button" data-kb-font-size="24">24</button></span></span><label class="kb-color-picker" title="先选中文字，再设置字体颜色">文字颜色 <input id="kbTextColor" type="color" value="#c0392b" aria-label="设置选中文字颜色"></label>';
    rich.before(toolbar);
    toolbar.addEventListener('mousedown', function (event) { if (event.target.closest('button[data-kb-command], button[data-kb-font-size-toggle], button[data-kb-font-size]')) event.preventDefault(); });
    var colorPicker = $('#kbTextColor', toolbar);
    var fontSizeMenu = $('#kbFontSizeMenu', toolbar);
    var fontSizeToggle = $('[data-kb-font-size-toggle]', toolbar);
    var savedRange = null;
    function rememberRichSelection() {
      var selection = window.getSelection();
      if (selection && selection.rangeCount && editorContainsSelection(rich, selection)) savedRange = selection.getRangeAt(0).cloneRange();
    }
    colorPicker.addEventListener('pointerdown', rememberRichSelection);
    colorPicker.addEventListener('focus', rememberRichSelection);
    toolbar.addEventListener('pointerdown', function (event) { if (event.target.closest('[data-kb-font-size-toggle], [data-kb-font-size]')) rememberRichSelection(); });
    colorPicker.addEventListener('change', function () {
      var color = normalizeKnowledgeColor(colorPicker.value);
      var selection = window.getSelection();
      if (!color || !savedRange || !rich.contains(savedRange.commonAncestorContainer) || savedRange.collapsed) { toast('请先在正文中选中文字，再选择颜色'); return; }
      rich.focus();
      if (!selection) return;
      selection.removeAllRanges();
      selection.addRange(savedRange);
      var range = selection.getRangeAt(0);
      if (!range.toString().trim()) { toast('请先在正文中选中文字，再选择颜色'); return; }
      var colored = document.createElement('span');
      colored.style.color = color;
      colored.appendChild(range.extractContents());
      range.insertNode(colored);
      selection.removeAllRanges();
      range.selectNodeContents(colored);
      selection.addRange(range);
      savedRange = null;
      queueKnowledgeAutoSave();
    });
    toolbar.addEventListener('click', function (event) {
      if (event.target.closest('[data-kb-font-size-toggle]')) {
        var willOpen = fontSizeMenu.hidden;
        fontSizeMenu.hidden = !willOpen;
        fontSizeToggle.setAttribute('aria-expanded', String(willOpen));
        return;
      }
      var option = event.target.closest('[data-kb-font-size]');
      if (!option) return;
      var fontSize = normalizeKnowledgeFontSize(option.dataset.kbFontSize);
      fontSizeMenu.hidden = true;
      fontSizeToggle.setAttribute('aria-expanded', 'false');
      if (!fontSize || !savedRange || !rich.contains(savedRange.commonAncestorContainer) || savedRange.collapsed) { toast('请先在正文中选中文字，再选择字号'); return; }
      var selection = window.getSelection();
      rich.focus();
      if (!selection) return;
      selection.removeAllRanges();
      selection.addRange(savedRange);
      var range = selection.getRangeAt(0);
      if (!range.toString().trim()) { toast('请先在正文中选中文字，再选择字号'); return; }
      var sized = document.createElement('span');
      sized.style.fontSize = fontSize + 'px';
      sized.appendChild(range.extractContents());
      range.insertNode(sized);
      selection.removeAllRanges();
      range.selectNodeContents(sized);
      selection.addRange(range);
      savedRange = null;
      queueKnowledgeAutoSave();
    });
  };

  const renderKnowledgeBaseWithFormatting = renderKnowledgeBase;
  renderKnowledgeBase = function () {
    renderKnowledgeBaseWithFormatting();
    var editor = $('#kbRichEditor'), toolbar = $('.kb-rich-toolbar', $('#kbEditor'));
    if (editor && toolbar) bindKnowledgeImages(editor, toolbar);
  };

  function bindKnowledgeImages(editor, toolbar) {
    if (!knowledgeImages) return;
    var status = document.createElement('p'); status.id = 'kbImageStatus'; status.className = 'kb-image-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite'); toolbar.after(status);
    knowledgeImages.bind(editor, toolbar);
  }
  function editorContainsSelection(editor, selection) {
    return !!(selection.anchorNode && selection.focusNode && editor.contains(selection.anchorNode) && editor.contains(selection.focusNode));
  }

  function moveKnowledgeGapAfterSplit(editor, event) {
    if (!event || event.inputType !== 'insertParagraph') return;
    var selection = window.getSelection();
    var node = selection && selection.anchorNode;
    node = node && (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement);
    while (node && node.parentElement && node.parentElement !== editor) node = node.parentElement;
    if (!node || node.parentElement !== editor) return;
    var previous = node.previousElementSibling;
    if (!previous || !previous.hasAttribute('data-md-gap-after')) return;
    if (!node.hasAttribute('data-md-gap-after')) node.setAttribute('data-md-gap-after', previous.getAttribute('data-md-gap-after'));
    previous.removeAttribute('data-md-gap-after');
  }

  function runKnowledgeRichCommand(command) {
    var editor = $('#kbRichEditor');
    if (!editor) return;
    editor.focus();
    if (/^h[1-4]$/.test(command)) document.execCommand('formatBlock', false, command.toUpperCase());
    else if (command === 'list') document.execCommand('insertUnorderedList', false, null);
    else if (command === 'ordered-list') document.execCommand('insertOrderedList', false, null);
    else if (command === 'quote') document.execCommand('formatBlock', false, 'BLOCKQUOTE');
    else if (command === 'code') document.execCommand('formatBlock', false, 'PRE');
    else if (command === 'strike') document.execCommand('strikeThrough', false, null);
    else if (command === 'divider') document.execCommand('insertHorizontalRule', false, null);
    else if (command === 'inline-code') wrapKnowledgeSelection(editor, 'code');
    else if (command === 'link') { var url = prompt('链接地址（https://…）：'); if (url && /^https?:\/\//i.test(url.trim())) document.execCommand('createLink', false, url.trim()); }
    else document.execCommand(command, false, null);
  }

  function wrapKnowledgeSelection(editor, tagName) {
    var selection = window.getSelection();
    if (!selection || !selection.rangeCount || !editorContainsSelection(editor, selection)) return;
    var range = selection.getRangeAt(0);
    if (range.collapsed || !range.toString().trim()) { toast('请先在正文中选中文字'); return; }
    var wrapper = document.createElement(tagName);
    wrapper.appendChild(range.extractContents());
    range.insertNode(wrapper);
    selection.removeAllRanges();
    range.selectNodeContents(wrapper);
    selection.addRange(range);
    queueKnowledgeAutoSave();
  }

  function currentKnowledgeLine(editor) {
    var selection = window.getSelection();
    if (!selection || !selection.rangeCount || !selection.isCollapsed || !editorContainsSelection(editor, selection)) return null;
    var original = selection.getRangeAt(0).cloneRange();
    // Markdown 触发符只允许在当前块内识别。Selection.modify('lineboundary')
    // 在标题后刚按 Enter 的空段落中偶尔会跨回上一块，导致下一行的 * 被误判。
    var block = original.endContainer;
    block = block && (block.nodeType === Node.ELEMENT_NODE ? block : block.parentElement);
    while (block && block.parentElement !== editor) block = block.parentElement;
    if (!block || block === editor || !block.contains(original.endContainer)) return null;
    var lineRange = document.createRange();
    try {
      lineRange.selectNodeContents(block);
      lineRange.setEnd(original.endContainer, original.endOffset);
    } catch (error) { return null; }
    return { range: lineRange, text: lineRange.toString().replace(/\u00a0/g, ' ') };
  }

  function selectKnowledgeRange(range) {
    var selection = window.getSelection();
    if (!selection) return false;
    selection.removeAllRanges();
    selection.addRange(range);
    return true;
  }

  function clearKnowledgeLine(range) {
    range.deleteContents();
    range.collapse(true);
    return selectKnowledgeRange(range);
  }

  function autoFormatKnowledgeCurrentLine(editor, beforeSpace) {
    var line = currentKnowledgeLine(editor);
    if (!line) return false;
    var heading = line.text.match(beforeSpace ? /^(#{1,4})\s?([^#\s].*?)$/ : /^(#{1,4})\s?([^#\s].*?)\s+$/);
    if (heading) {
      if (!clearKnowledgeLine(line.range)) return false;
      document.execCommand('formatBlock', false, 'H' + heading[1].length);
      document.execCommand('insertText', false, heading[2]);
      return true;
    }
    var list = line.text.match(beforeSpace ? /^[-*]$/ : /^[-*]\s+$/);
    if (list) {
      if (!clearKnowledgeLine(line.range)) return false;
      document.execCommand('insertUnorderedList', false, null);
      return true;
    }
    var formulaText = beforeSpace ? line.text : line.text.replace(/\s+$/, '');
    var formulaMatch = formulaText.match(/^\$\$([\s\S]+)\$\$$/) || formulaText.match(/^\$([^$]+)\$$/);
    if (!formulaMatch || !clearKnowledgeLine(line.range)) return false;
    var selection = window.getSelection();
    if (!selection || !selection.rangeCount) return false;
    var isBlock = formulaText.indexOf('$$') === 0;
    var formula = document.createElement(isBlock ? 'div' : 'span');
    formula.className = isBlock ? 'kb-formula-block' : 'kb-inline-formula';
    formula.dataset.formula = formulaMatch[1]; formula.contentEditable = 'false';
    formula.setAttribute('aria-label', '公式：' + formulaMatch[1]);
    var insertAt = selection.getRangeAt(0); insertAt.insertNode(formula);
    renderKnowledgeFormula(formula);
    insertAt.setStartAfter(formula); insertAt.collapse(true);
    selection.removeAllRanges(); selection.addRange(insertAt);
    return true;
  }

  function autoFormatKnowledgeHeading(editor, beforeSpace) {
    var selection = window.getSelection();
    if (!selection || !selection.rangeCount) return false;
    var node = selection.anchorNode;
    var block = node && (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement);
    while (block && block.parentElement !== editor) block = block.parentElement;
    if (!block || block === editor) block = editor;
    var text = (block.textContent || '').replace(/\u00a0/g, ' ');
    var matched = text.match(beforeSpace ? /^(#{1,4})\s?([^#\s].*?)$/ : /^(#{1,4})\s?([^#\s].*?)\s+$/);
    if (!matched) return false;
    var heading = document.createElement('h' + matched[1].length);
    heading.textContent = matched[2];
    if (block === editor) { editor.textContent = ''; editor.appendChild(heading); }
    else block.replaceWith(heading);
    var range = document.createRange(); range.selectNodeContents(heading); range.collapse(false);
    selection.removeAllRanges(); selection.addRange(range);
    return true;
  }

  function autoFormatKnowledgeFormula(editor, beforeSpace) {
    var selection = window.getSelection();
    if (!selection || !selection.rangeCount) return false;
    var node = selection.anchorNode;
    var block = node && (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement);
    while (block && block.parentElement !== editor) block = block.parentElement;
    if (!block || block === editor) block = editor;
    var text = (block.textContent || '').replace(/\u00a0/g, ' ');
    var candidate = beforeSpace ? text : text.replace(/\s+$/, '');
    var matched = candidate.match(/^\$\$([\s\S]+)\$\$$/) || candidate.match(/^\$([^$]+)\$$/);
    if (!matched) return false;
    var isBlock = candidate.indexOf('$$') === 0;
    var formula = document.createElement(isBlock ? 'div' : 'span');
    formula.className = isBlock ? 'kb-formula-block' : 'kb-inline-formula';
    formula.dataset.formula = matched[1]; formula.contentEditable = 'false';
    formula.setAttribute('aria-label', '公式：' + matched[1]);
    if (block === editor) { editor.textContent = ''; editor.appendChild(formula); }
    else block.replaceWith(formula);
    renderKnowledgeFormula(formula);
    var range = document.createRange(); range.setStartAfter(formula); range.collapse(true);
    selection.removeAllRanges(); selection.addRange(range);
    return true;
  }

  function renderKnowledgeFormula(element) {
    var formula = element.dataset.formula || '';
    if (window.katex) { try { window.katex.render(formula, element, { displayMode: element.classList.contains('kb-formula-block'), throwOnError: false }); return; } catch (error) {} }
    element.textContent = formula;
  }

  function renderKnowledgeFormulas(root) {
    if (!root) return;
    $$('.kb-inline-formula, .kb-formula-block', root).forEach(renderKnowledgeFormula);
  }

  function richEditorToMarkdown(root) {
    function isBlock(node) {
      return node.nodeType === Node.ELEMENT_NODE && /^(h1|h2|h3|h4|p|div|blockquote|pre|ul|ol|li|hr)$/.test(node.tagName.toLowerCase());
    }
    function walkChildren(parent) {
      var output = '';
      var pendingBreaks = 0;
      var previousBlock = null;
      Array.from(parent.childNodes).forEach(function (child) {
        if (child.nodeType === Node.ELEMENT_NODE && child.tagName.toLowerCase() === 'br') { pendingBreaks += 1; return; }
        var block = isBlock(child);
        if (block) {
          if (previousBlock) {
            var preservedGap = parseInt(previousBlock.getAttribute('data-md-gap-after') || '', 10);
            output += '\n'.repeat(pendingBreaks ? pendingBreaks + 1 : (preservedGap > 0 ? preservedGap : 1));
          }
          else if (pendingBreaks) output += '\n'.repeat(pendingBreaks);
          else if (output) output += '\n';
          output += walk(child);
          previousBlock = child;
        } else {
          if (pendingBreaks) output += '\n'.repeat(pendingBreaks);
          output += walk(child);
          previousBlock = null;
        }
        pendingBreaks = 0;
      });
      if (pendingBreaks) output += '\n'.repeat(pendingBreaks);
      return output;
    }
    function walk(node) {
      if (node.nodeType === Node.TEXT_NODE) return (node.nodeValue || '').replace(/\u00a0/g, ' ');
      if (node.nodeType !== Node.ELEMENT_NODE) return '';
      var tag = node.tagName.toLowerCase();
      if (typeof window !== 'undefined' && window.__academicKnowledgeImages) { var imageMarkdown = window.__academicKnowledgeImages.serialize(node); if (imageMarkdown !== null) return imageMarkdown; }
      var inner = walkChildren(node);
      if (node.classList.contains('kb-inline-formula')) return '$' + (node.dataset.formula || '') + '$';
      if (node.classList.contains('kb-formula-block')) return '$$' + (node.dataset.formula || '') + '$$';
      var color = tag === 'font' ? normalizeKnowledgeColor(node.getAttribute('color')) : (tag === 'span' ? normalizeKnowledgeColor(node.style.color) : '');
      var fontSize = tag === 'span' ? normalizeKnowledgeFontSize(node.style.fontSize) : '';
      if (color || fontSize) return '<span style="' + (color ? 'color:' + color : '') + (color && fontSize ? ';' : '') + (fontSize ? 'font-size:' + fontSize + 'px' : '') + '">' + inner + '</span>';
      if (tag === 'h1') return '# ' + inner;
      if (tag === 'h2') return '## ' + inner;
      if (tag === 'h3') return '### ' + inner;
      if (tag === 'h4') return '#### ' + inner;
      if (tag === 'strong' || tag === 'b') return '**' + inner + '**';
      if (tag === 'em' || tag === 'i') return '*' + inner + '*';
      if (tag === 's' || tag === 'strike' || tag === 'del') return '~~' + inner + '~~';
      if (tag === 'code' && node.parentElement && node.parentElement.tagName.toLowerCase() !== 'pre') return '`' + inner + '`';
      if (tag === 'pre') return '```\n' + (node.textContent || '') + '\n```';
      if (tag === 'blockquote') return '> ' + inner.replace(/\n/g, '\n> ');
      if (tag === 'li') return '- ' + inner;
      if (tag === 'ul') return Array.from(node.children).map(function (item) { return walk(item); }).join('\n');
      if (tag === 'ol') return Array.from(node.children).map(function (item, index) { return (index + 1) + '. ' + walkChildren(item); }).join('\n');
      if (tag === 'hr') return '---';
      if (tag === 'a') return '[' + inner + '](' + (node.getAttribute('href') || '') + ')';
      if (tag === 'br') return '\n';
      return inner;
    }
    return walkChildren(root);
  }

  function newKnowledgeDoc() {
    var title = '未命名文档';
    afterCurrentEditorSaved('knowledge-base', function () { return api('/api/knowledge-base', { method: 'POST', body: JSON.stringify({ action: 'create-doc', title: title, folderId: state.kbFolderId === 'all' ? '' : state.kbFolderId }) }).then(function (res) { if (!res.ok) { toast(res.error || '请先登录后创建'); return; } state.knowledgeBase = res.knowledgeBase; state.kbDocId = res.knowledgeBase.docs[0].id; state.kbDraft = null; state.kbEditorMode = 'rich'; renderKnowledgeBase(); }); });
  }

  function reorderKnowledgeDoc(fromId, toId) {
    if (fromId === toId || !state.knowledgeBase) return;
    var docs = state.knowledgeBase.docs || [];
    var from = docs.findIndex(function (doc) { return doc.id === fromId; });
    var to = docs.findIndex(function (doc) { return doc.id === toId; });
    if (from < 0 || to < 0) return;
    var moved = docs.splice(from, 1)[0]; docs.splice(to, 0, moved);
    state.kbDraggingDocId = null; renderKnowledgeBase();
    api('/api/knowledge-base', { method: 'POST', body: JSON.stringify({ action: 'reorder-docs', ids: docs.map(function (doc) { return doc.id; }) }) }).then(function (res) { if (!res.ok) { toast(res.error || '排序保存失败'); return; } state.knowledgeBase = res.knowledgeBase; renderKnowledgeBase(); toast('文档顺序已同步'); });
  }

  function newKnowledgeFolder() {
    var title = prompt('文件夹名称：');
    if (!title || !title.trim()) return;
    api('/api/knowledge-base', { method: 'POST', body: JSON.stringify({ action: 'create-folder', title: title.trim() }) }).then(function (res) { if (!res.ok) { toast(res.error || '请先登录后创建'); return; } state.knowledgeBase = res.knowledgeBase; renderKnowledgeBase(); });
  }

  function deleteKnowledgeDoc(id) {
    if (!confirm('确定将这篇文档移入回收站吗？')) return;
    api('/api/knowledge-base', { method: 'POST', body: JSON.stringify({ action: 'trash-doc', id: id }) }).then(function (res) { if (!res.ok) { toast(res.error || '移入回收站失败'); return; } state.knowledgeBase = res.knowledgeBase; state.kbDocId = null; state.kbDraft = null; renderKnowledgeBase(); toast('文档已移入回收站'); });
  }

  function deleteKnowledgeFolder(id) {
    if (!confirm('确定将此文件夹移入回收站吗？其中的文档会保留，并移至“全部文档”。')) return;
    api('/api/knowledge-base', { method: 'POST', body: JSON.stringify({ action: 'trash-folder', id: id }) }).then(function (res) { if (!res.ok) { toast(res.error || '移入回收站失败'); return; } state.knowledgeBase = res.knowledgeBase; state.kbFolderId = 'all'; renderKnowledgeBase(); toast('文件夹已移入回收站，文档已保留'); });
  }

  function restoreKnowledgeTrash(id) {
    api('/api/knowledge-base', { method: 'POST', body: JSON.stringify({ action: 'restore-trash', id: id }) }).then(function (res) { if (!res.ok) { toast(res.error || '恢复失败'); return; } state.knowledgeBase = res.knowledgeBase; renderKnowledgeBase(); toast('已恢复到知识库'); });
  }

  function purgeKnowledgeTrash(id) {
    if (!confirm('确定彻底删除吗？此操作无法恢复。')) return;
    api('/api/knowledge-base', { method: 'POST', body: JSON.stringify({ action: 'purge-trash', id: id }) }).then(function (res) { if (!res.ok) { toast(res.error || '彻底删除失败'); return; } state.knowledgeBase = res.knowledgeBase; renderKnowledgeBase(); toast('已彻底删除'); });
  }

  function knowledgePayload() { var draft = readKnowledgeDraft(); return { action: 'save-doc', id: draft.id, title: draft.title, content: draft.content, folderId: draft.folderId }; }
  function persistKnowledgeDoc(body, automatic) { return api('/api/knowledge-base', { method: 'POST', body: JSON.stringify(body) }).then(function (res) { if (!res.ok) throw new Error(res.error || '保存失败'); state.knowledgeBase = res.knowledgeBase; if (!automatic) { state.kbDraft = null; var savedDoc = (res.knowledgeBase.docs || []).filter(function (doc) { return String(doc.id) === String(body.id); })[0]; var row = $('#kbDocs [data-kb-doc="' + body.id + '"]'); if (row && row.parentElement) row.parentElement.outerHTML = renderKnowledgeDocItem(savedDoc || body); var label = $('.kb-editor-foot > span', $('#kbEditor')); if (label && savedDoc) label.textContent = 'Markdown · 最近更新：' + (savedDoc.updated || '已保存'); setManualSaveStatus($('#kbSaveDoc'), 'saved'); toast('Markdown 文档已同步保存'); } }).catch(function (error) { if (!automatic) setManualSaveStatus($('#kbSaveDoc'), 'error'); throw error; }); }
  function queueKnowledgeAutoSave() { if (!state.kbDocId || state.kbTrashOpen) return; var body = knowledgePayload(); queueAutoSave('knowledge:' + body.id, body, persistKnowledgeDoc); }
  function saveKnowledgeDoc() { if (!state.kbDocId) return; if (knowledgeImages && knowledgeImages.hasPending()) return knowledgeImages.wait().then(saveKnowledgeDoc).catch(function (error) { setManualSaveStatus($('#kbSaveDoc'), 'error'); toast(error.message); return false; }); var body = knowledgePayload(); setManualSaveStatus($('#kbSaveDoc'), 'saving'); return saveImmediately('knowledge:' + body.id, body, persistKnowledgeDoc); }

  function readKnowledgeDraft() {
    var active = ((state.knowledgeBase && state.knowledgeBase.docs) || []).filter(function (doc) { return doc.id === state.kbDocId; })[0] || {};
    var rich = $('#kbRichEditor');
    return { id: state.kbDocId, title: $('#kbDocTitle') ? $('#kbDocTitle').value : active.title || '', content: $('#kbDocContent') ? $('#kbDocContent').value : (rich ? richEditorToMarkdown(rich) : (state.kbDraft ? state.kbDraft.content : active.content || '')), folderId: $('#kbDocFolder') ? $('#kbDocFolder').value : (state.kbDraft ? state.kbDraft.folderId : active.folderId || '') };
  }

  function renderKnowledgeMarkdown(source) {
    var codeBlocks = [];
    var colorSpans = [];
    var markdownSource = String(source || '').replace(/\r\n?/g, '\n');
    if (!markdownSource) return '';
    var raw = markdownSource.replace(/```([\s\S]*?)```/g, function (_, code) { var token = '@@KB_CODE_' + codeBlocks.length + '@@'; codeBlocks.push('<pre><code>' + escapeHtml(code.trim()) + '</code></pre>'); return token; });
    raw = extractKnowledgeColorTokens(raw, colorSpans);
    var lines = raw.split('\n');
    var html = []; var listType = ''; var listHtmlIndex = -1; var listLastLine = -1;
    var paragraphLines = []; var paragraphLastLine = -1; var quoteLines = []; var quoteLastLine = -1;
    function inline(value) { return markdownInline(escapeHtml(value)); }
    var firstContentLine = lines.findIndex(function (line) { return line !== ''; });
    var lastContentLine = -1;
    lines.forEach(function (line, index) { if (line !== '') lastContentLine = index; });
    if (firstContentLine < 0) return '<br>'.repeat(Math.max(0, lines.length - 1));
    function gapAfter(index) {
      var next = index + 1;
      while (next < lines.length && lines[next] === '') next += 1;
      return Math.max(1, next - index);
    }
    function gapAttribute(index) { return ' data-md-gap-after="' + gapAfter(index) + '"'; }
    function closeList() {
      if (!listType) return;
      html[listHtmlIndex] = '<' + listType + gapAttribute(listLastLine) + '>';
      html.push('</' + listType + '>');
      listType = ''; listHtmlIndex = -1; listLastLine = -1;
    }
    function openList(type, index) {
      if (listType === type) { listLastLine = index; return; }
      closeList(); listType = type; listLastLine = index; listHtmlIndex = html.length; html.push('<' + type + '>');
    }
    function flushParagraph() {
      if (!paragraphLines.length) return;
      closeList();
      html.push('<p' + gapAttribute(paragraphLastLine) + '>' + paragraphLines.map(inline).join('<br>') + '</p>');
      paragraphLines = []; paragraphLastLine = -1;
    }
    function flushQuote() {
      if (!quoteLines.length) return;
      closeList();
      html.push('<blockquote' + gapAttribute(quoteLastLine) + '>' + quoteLines.map(function (line) { return inline(line.replace(/^>\s?/, '')); }).join('<br>') + '</blockquote>');
      quoteLines = []; quoteLastLine = -1;
    }
    function flushTextBlocks() { flushParagraph(); flushQuote(); closeList(); }
    lines.forEach(function (line, index) {
      if (line === '') {
        flushTextBlocks();
        if (firstContentLine < 0) return;
        if (index < firstContentLine || index > lastContentLine) html.push('<br>');
        return;
      }
      if (/^@@KB_CODE_\d+@@$/.test(line)) {
        flushTextBlocks();
        var codeIndex = Number((line.match(/\d+/) || [])[0]);
        html.push((codeBlocks[codeIndex] || '').replace(/^<pre>/, '<pre' + gapAttribute(index) + '>'));
        return;
      }
      // 新旧文档都支持：# 标题 和 #标题 在编辑器中都会显示为标题。
      if (/^####\s*\S/.test(line)) { flushTextBlocks(); html.push('<h4' + gapAttribute(index) + '>' + inline(line.replace(/^####\s*/, '')) + '</h4>'); return; }
      if (/^###\s*\S/.test(line)) { flushTextBlocks(); html.push('<h3' + gapAttribute(index) + '>' + inline(line.replace(/^###\s*/, '')) + '</h3>'); return; }
      if (/^##\s*\S/.test(line)) { flushTextBlocks(); html.push('<h2' + gapAttribute(index) + '>' + inline(line.replace(/^##\s*/, '')) + '</h2>'); return; }
      if (/^#\s*\S/.test(line)) { flushTextBlocks(); html.push('<h1' + gapAttribute(index) + '>' + inline(line.replace(/^#\s*/, '')) + '</h1>'); return; }
      if (/^---+\s*$/.test(line)) { flushTextBlocks(); html.push('<hr' + gapAttribute(index) + '>'); return; }
      if (/^>\s?/.test(line)) { flushParagraph(); closeList(); quoteLines.push(line); quoteLastLine = index; return; }
      flushQuote();
      var orderedItem = line.match(/^\d+\.\s+/);
      var unorderedItem = line.match(/^[-*]\s+/);
      if (orderedItem || unorderedItem) {
        flushParagraph();
        openList(orderedItem ? 'ol' : 'ul', index);
        html.push('<li>' + inline(line.replace(orderedItem || unorderedItem, '')) + '</li>');
        return;
      }
      closeList(); paragraphLines.push(line); paragraphLastLine = index;
    });
    flushTextBlocks();
    return restoreKnowledgeColorTokens(html.join(''), colorSpans).replace(/@@KB_CODE_(\d+)@@/g, function (_, i) { return codeBlocks[Number(i)] || ''; });
  }

  function extractKnowledgeColorTokens(source, colorSpans) {
    var output = '';
    var index = 0;
    var opener = /<span\s+style\s*=\s*(["'])([^"']*)\1\s*>/i;
    while (index < source.length) {
      var opening = opener.exec(source.slice(index));
      if (!opening || opening.index !== 0) { output += source.charAt(index); index += 1; continue; }
      var contentStart = index + opening[0].length;
      var closing = findKnowledgeSpanEnd(source, contentStart);
      if (!closing) { output += opening[0]; index = contentStart; continue; }
      var color = normalizeKnowledgeColor((opening[2].match(/(?:^|;)\s*color\s*:\s*([^;]+)/i) || [])[1]);
      var fontSize = normalizeKnowledgeFontSize((opening[2].match(/(?:^|;)\s*font-size\s*:\s*([^;]+)/i) || [])[1]);
      if (!color && !fontSize) { output += opening[0]; index = contentStart; continue; }
      var colorIndex = colorSpans.length;
      var token = '@@KB_COLOR_' + colorIndex + '@@';
      var content = source.slice(contentStart, closing.start);
      colorSpans.push(null);
      colorSpans[colorIndex] = { color: color, fontSize: fontSize, content: extractKnowledgeColorTokens(content, colorSpans) };
      output += token;
      index = closing.end;
    }
    return output;
  }

  function findKnowledgeSpanEnd(source, start) {
    var tags = /<\/?span\b[^>]*>/gi;
    tags.lastIndex = start;
    var depth = 1;
    var tag;
    while ((tag = tags.exec(source))) {
      if (/^<\//.test(tag[0])) depth -= 1;
      else if (!/\/\s*>$/.test(tag[0])) depth += 1;
      if (depth === 0) return { start: tag.index, end: tags.lastIndex };
    }
    return null;
  }

  function restoreKnowledgeColorTokens(html, colorSpans) {
    return html.replace(/@@KB_COLOR_(\d+)@@/g, function (_, i) {
      var colorSpan = colorSpans[Number(i)];
      if (!colorSpan) return '';
      var styles = [];
      if (colorSpan.color) styles.push('color:' + colorSpan.color);
      if (colorSpan.fontSize) styles.push('font-size:' + colorSpan.fontSize + 'px');
      return '<span style="' + styles.join(';') + '">' + restoreKnowledgeColorTokens(markdownInline(escapeHtml(colorSpan.content)), colorSpans) + '</span>';
    });
  }

  function normalizeKnowledgeColor(value) {
    var color = String(value || '').trim().toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(color)) return color;
    if (/^#[0-9a-f]{3}$/.test(color)) return '#' + color.slice(1).split('').map(function (digit) { return digit + digit; }).join('');
    var rgb = color.match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/);
    if (!rgb || rgb.slice(1).some(function (part) { return Number(part) > 255; })) return '';
    return '#' + rgb.slice(1).map(function (part) { return Number(part).toString(16).padStart(2, '0'); }).join('');
  }

  function normalizeKnowledgeFontSize(value) {
    var matched = String(value || '').trim().match(/^(12|14|16|18|20|24)(?:px)?$/);
    return matched ? Number(matched[1]) : '';
  }

  function markdownInline(text) {
    var images = typeof window !== 'undefined' && window.__academicKnowledgeImages ? window.__academicKnowledgeImages.tokenize(text) : null;
    var html = (images ? images.text : text).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/~~([^~]+)~~/g, '<s>$1</s>').replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>').replace(/\$([^$]+)\$/g, '<span class="kb-inline-formula" data-formula="$1">$1</span>');
    return images ? images.restore(html) : html;
  }

  // ===== 操作：文件夹 =====
  function openFolder(folder) {
    api('/api/open', { method: 'POST', body: JSON.stringify({ path: folder }) })
      .then(function (res) {
        if (res.ok) toast('已在 Finder 中打开');
        else toast('打开失败');
      });
  }

  // ===== 操作：刷新资讯 =====
  function refreshNews() {
    var btn = $('#refreshBtn');
    btn.classList.add('loading');
    btn.querySelector('span').textContent = '更新中…';
    api('/api/refresh', { method: 'POST' })
      .then(function (data) {
        state.news = data;
        renderNews();
        renderWeather();
        renderOverview();
        toast('资讯已更新');
      })
      .catch(function () { toast('更新失败，请检查网络'); })
      .finally(function () {
        btn.classList.remove('loading');
        btn.querySelector('span').textContent = '更新资讯';
      });
  }

  // ============================================================
  // V3 · 交互层
  //   滑动导航胶囊 · ⌘K 命令面板 · URL 深链 · 吸顶顶栏 · 滚动记忆
  // ============================================================

  var scrollMemory = {};

  function rememberScroll() { scrollMemory[state.panel] = window.scrollY || 0; }

  function restoreScroll(panel) {
    var y = scrollMemory[panel] || 0;
    requestAnimationFrame(function () { window.scrollTo(0, y); });
  }

  /* ---------- 滑动导航胶囊 ---------- */
  var navInk = null;

  function ensureNavInk() {
    var nav = $('.sidebar-nav');
    if (!nav) return;
    if (!navInk) {
      navInk = document.createElement('span');
      navInk.className = 'nav-ink';
      nav.insertBefore(navInk, nav.firstChild);
      // 字体换入会改变行高；侧栏尺寸变化也会。两者都要重算，
      // 否则胶囊会停在按旧行高算出的位置（初次加载时最明显）。
      window.addEventListener('resize', function () { positionNavInk(false); });
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { positionNavInk(false); });
      }
      if (window.ResizeObserver) {
        try { new ResizeObserver(function () { positionNavInk(false); }).observe(nav); } catch (e) {}
      }
    }
  }

  /* 定位算法：必须用 rect 差值，不能用 active.offsetTop。
     offsetTop 相对「最近的定位祖先」，而 .nav-group 上有 position: relative，
     于是从第三组起 offsetTop 只等于「在该组内的高度」——点「前沿日报」
     （组内第一个）胶囊会落回导航顶部压住「概览」，误差正好是前两组的高度。
     rect 差值不依赖任何祖先的定位方式，同时按 scrollTop/clientTop 校正，
     导航自身滚动时也不会错位。 */
  function positionNavInk(animate) {
    if (!navInk) return;
    var nav = $('.sidebar-nav');
    var active = $('.nav-item.active');
    if (!nav || !active) { navInk.classList.remove('ready'); return; }
    var ir = active.getBoundingClientRect();
    var nr = nav.getBoundingClientRect();
    var y = (ir.top - nr.top) - nav.clientTop + nav.scrollTop;
    var x = (ir.left - nr.left) - nav.clientLeft + nav.scrollLeft;
    if (!animate) navInk.style.transition = 'none';
    navInk.style.height = ir.height + 'px';
    navInk.style.width = ir.width + 'px';
    navInk.style.left = x + 'px';
    navInk.style.transform = 'translateY(' + (Math.round(y * 100) / 100) + 'px)';
    navInk.classList.add('ready');
    if (!animate) {
      void navInk.offsetHeight;
      navInk.style.transition = '';
    }
  }

  /* ---------- 顶栏吸顶态 ---------- */
  function initTopbarStuck() {
    var bar = $('.topbar');
    if (!bar) return;
    var onScroll = function () {
      // 本站滚动容器是 body（body{overflow-y:auto}）：window.scrollY 恒为 0，
      // 原实现只读 window/documentElement → 吸顶态永不生效、顶栏保持透明，
      // 内容滚上来就与「面板标题 + 日期」叠影。必须补 body.scrollTop 这一支。
      // （不能用 bar.getBoundingClientRect().top 判断：topbar 是页面首个元素，未滚动时 top 也是 0）
      var y = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
      bar.classList.toggle('is-stuck', y > 6);
    };
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- URL 深链：#panel / #hotspots/<文件> ---------- */
  function syncHash(panel) {
    var h = '#' + panel;
    try { if (parent !== window && !parent.location.hash.includes('=')) parent.history.replaceState(null,'',h); } catch (err) {}
    if (location.hash !== h) {
      try { history.replaceState(null, '', h); } catch (err) { location.hash = panel; }
    }
  }

  function getLastVisitedPanel() {
    var savedPanel = '';
    try { savedPanel = parent.location.hash.slice(1) || ''; } catch (err) {}
    return $$('.nav-item').some(function (button) { return button.dataset.panel === savedPanel; }) ? savedPanel : 'dashboard';
  }

  function applyHash() {
    var raw = (location.hash || '').replace(/^#/, '');
    if (!raw) return false;
    var parts = raw.split('/');
    var panel = parts[0];
    if (RETIRED_PANELS.indexOf(panel) >= 0) { switchPanel('dashboard'); return true; }
    if (!$('.nav-item[data-panel="' + panel + '"]')) return false;
    switchPanel(panel);
    if (parts.length > 1) {
      var file = decodeURIComponent(parts.slice(1).join('/'));
      if (panel === 'hotspots') setTimeout(function () { openHotspot(file); }, 60);
      if (panel === 'frontier') setTimeout(function () { openFrontier(file); }, 60);
    }
    return true;
  }

  function pushReportHash(panel, file) {
    try { history.replaceState(null, '', '#' + panel + '/' + encodeURIComponent(file)); } catch (err) {}
  }

  /* ---------- ⌘K 命令面板 ---------- */
  var CM_ICONS = {
    theme: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>',
    folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>'
  };

  var cmdkItems = [];
  var cmdkIndex = 0;
  var cmdkFiltered = [];
  var cmdkSearchData = {};
  var cmdkSearchLoading = false;
  var cmdkSearchRequest = 0;

  function refreshCmdkSearchData() {
    var request = ++cmdkSearchRequest;
    var sources = [
      ['knowledge', '/api/knowledge-base', 'knowledgeBase'],
      ['notes', '/api/note-studio', 'noteStudio'],
      ['references', '/api/references', 'referenceLibrary'],
      ['variables', '/api/variable-library', 'variableLibrary'],
      ['projects', '/api/research-projects', 'researchProjects'],
      ['reviews', '/api/peer-reviews', 'peerReviews'],
      ['replications', '/api/replications', 'replications'],
      ['prompts', '/api/prompt-library', 'promptLibrary']
    ];
    cmdkSearchData = {
      knowledge: state.knowledgeBase,
      notes: state.noteStudio,
      references: state.referenceLibrary,
      variables: state.variableLibrary,
      projects: state.researchProjects,
      reviews: state.peerReviews,
      replications: state.replications,
      prompts: state.promptLibrary
    };
    cmdkSearchLoading = true;
    Promise.all(sources.map(function (source) {
      return api(source[1]).then(function (result) {
        if (request === cmdkSearchRequest && result && result.ok) cmdkSearchData[source[0]] = result[source[2]];
      }).catch(function () {});
    })).then(function () {
      if (request !== cmdkSearchRequest) return;
      cmdkSearchLoading = false;
      if ($('#cmdkOverlay').classList.contains('open')) renderCmdk($('#cmdkInput').value);
    });
  }

  function cmdkExcerpt(value, needle) {
    var text = String(value || '').replace(/[#*_`\[\]<>\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
    var at = text.toLowerCase().indexOf(needle);
    if (at < 0) return '';
    return (at > 18 ? '…' : '') + text.slice(Math.max(0, at - 18), at + Math.max(needle.length + 28, 55)) + (at + 55 < text.length ? '…' : '');
  }

  function cmdkSearchGroup(items, group, title, fields, needle, open) {
    return (items || []).map(function (item) {
      var label = String(item[title] || '未命名');
      var body = fields.map(function (field) { return item[field] || ''; }).join(' ');
      var titleHit = label.toLowerCase().indexOf(needle) >= 0;
      if (!titleHit && body.toLowerCase().indexOf(needle) < 0) return null;
      return { group: group, label: label, keys: label + ' ' + body,
        icon: CM_ICONS.book, sub: titleHit ? '' : cmdkExcerpt(body, needle),
        rank: titleHit ? 0 : 1, run: function () { open(item); } };
    }).filter(Boolean).sort(function (a, b) { return a.rank - b.rank; }).slice(0, 6);
  }

  function openCmdkRecord(panel, item, kind) {
    if (kind === 'knowledge') { state.kbTrashOpen = false; state.kbFolderId = 'all'; state.kbDocId = item.id; state.kbDraft = null; }
    if (kind === 'notes') { state.noteTrashOpen = false; state.noteId = item.id; }
    if (kind === 'references') { state.referenceTrashOpen = false; state.referenceQuery = ''; state.referenceTypeFilter = 'all'; state.referenceId = item.id; }
    if (kind === 'variables') {
      state.variableTrashOpen = false; state.variableQuery = ''; state.variableCategoryFilter = 'all'; state.variableId = item.id;
      normalizeVariableRoles(item.role).forEach(function (role) { variableCollapsedRoles[role] = false; });
    }
    if (kind === 'projects') { state.projectTrashOpen = false; state.projectCategoryFilter = 'all'; state.projectId = item.id; }
    if (kind === 'reviews') { state.peerReviewTrashOpen = false; state.peerReviewQuery = ''; state.peerReviewFilter = 'all'; state.peerReviewFolderFilter = 'all'; state.peerReviewId = item.id; }
    if (kind === 'replications') { state.replicationTrashOpen = false; state.replicationQuery = ''; state.replicationId = item.id; }
    if (kind === 'prompts') { state.promptTrashOpen = false; state.promptCategoryFilter = 'all'; state.promptId = item.id; }
    switchPanel(panel);
  }

  function cmdkPaperItems(needle) {
    var cards, fields;
    try {
      cards = JSON.parse(localStorage.getItem('research-hub-cards-v1') || '{}');
      fields = JSON.parse(localStorage.getItem('research-hub-fields-v1') || '{}');
    } catch (_) { return []; }
    var result = [];
    [['research', '在研论文'], ['submitted', '在投论文'], ['published', '已发表论文']].forEach(function (kind) {
      var collection = cards[kind[0]] || {};
      var papers = Object.keys(collection.added || {}).map(function (key) {
        return { key: key, paper: Object.assign({}, collection.added[key], fields[key] || {}) };
      });
      result = result.concat(cmdkSearchGroup(papers.map(function (entry) {
        return Object.assign({ searchKey: entry.key }, entry.paper);
      }), kind[1], 'title', ['authors', 'abstract', 'keywords', 'doi', 'journal', 'currentJournal', 'targetJournal', 'notes'], needle, function (paper) {
        switchPanel('research-hub');
        var frame = $('.research-hub-frame');
        if (!frame) return;
        var send = function () { frame.contentWindow.postMessage({ type: 'academic-research-hub-open-paper', kind: kind[0], key: paper.searchKey }, location.origin); };
        if (frame.contentDocument && frame.contentDocument.readyState === 'complete') send();
        else { frame.addEventListener('load', send, { once: true }); frame.loading = 'eager'; }
      }));
    });
    return result;
  }

  function buildCmdkItems() {
    var items = [];
    $$('.nav-item').forEach(function (btn) {
      if (btn.closest('[hidden]')) return;
      var svg = btn.querySelector('svg');
      var key = btn.dataset.panel;
      items.push({
        group: '前往面板',
        label: PANEL_TITLES[key] || (btn.textContent || '').trim(),
        keys: key,
        icon: svg ? svg.outerHTML : '',
        run: function () { switchPanel(key); }
      });
    });
    items.push({
      group: '动作',
      label: state.theme === 'dark' ? '切换到明亮模式' : '切换到暗夜模式',
      keys: 'theme dark light 主题 明暗',
      icon: CM_ICONS.theme,
      sub: '隐藏玩法：点主题按钮有惊喜',
      run: function () { toggleTheme(); }
    });
    return items;
  }

  // 全局内容搜索：只展示当前账号的有效记录，不检索回收站。
  function buildCmdkContentItems(q) {
    var needle = (q || '').trim().toLowerCase();
    if (!needle) return [];
    var items = [];
    state.todos.filter(function (t) { return !t.done && (t.text || '').toLowerCase().indexOf(needle) >= 0; })
      .slice(0, 4).forEach(function (t) {
        items.push({
          group: '待办事项', label: t.text, keys: t.text,
          icon: CM_ICONS.check || '', sub: '待办',
          run: function () {
            switchPanel('todos');
            var card = $$('.todo-card').filter(function (entry) { return entry.dataset.id === String(t.id); })[0];
            if (card) card.scrollIntoView({ block: 'center', behavior: 'smooth' });
          }
        });
      });
    var data = cmdkSearchData;
    items = items.concat(cmdkSearchGroup((data.knowledge || {}).docs, '知识库', 'title', ['content'], needle, function (item) { openCmdkRecord('knowledge-base', item, 'knowledge'); }));
    items = items.concat(cmdkSearchGroup((data.notes || {}).notes, '笔记', 'title', ['markdown'], needle, function (item) { openCmdkRecord('note-studio', item, 'notes'); }));
    items = items.concat(cmdkSearchGroup((data.references || {}).items, '文献与引用', 'title', ['authors', 'year', 'source', 'doi', 'tags', 'notes'], needle, function (item) { openCmdkRecord('references', item, 'references'); }));
    var searchableVariables = ((data.variables || {}).items || []).map(function (item) { var copied = Object.assign({}, item); copied.measureReferenceText = (Array.isArray(item.measureReferences) ? item.measureReferences : []).map(function (entry) { return [entry.role, entry.source, Array.isArray(entry.measures) ? entry.measures.join(' ') : entry.measure, Array.isArray(entry.instrumentVariables) ? entry.instrumentVariables.join(' ') : entry.instrumentVariable, entry.paper].join(' '); }).join(' '); return copied; });
    items = items.concat(cmdkSearchGroup(searchableVariables, '变量库', 'name', ['symbol', 'role', 'definition', 'measure', 'source', 'paper', 'measureReferenceText', 'notes'], needle, function (item) { openCmdkRecord('variable-library', item, 'variables'); }));
    items = items.concat(cmdkSearchGroup((data.projects || {}).projects, '研究项目', 'title', ['category', 'goal', 'milestones', 'resources', 'members'], needle, function (item) { openCmdkRecord('research-projects', item, 'projects'); }));
    items = items.concat(cmdkSearchGroup((data.reviews || {}).items, '审稿任务', 'title', ['journal', 'manuscriptCode', 'summary', 'majorComments', 'minorComments', 'editorComments', 'notes'], needle, function (item) { openCmdkRecord('peer-reviews', item, 'reviews'); }));
    items = items.concat(cmdkSearchGroup((data.replications || {}).items, '论文复现', 'title', ['authors', 'doi', 'citation', 'environment', 'runOrder', 'results', 'notes'], needle, function (item) { openCmdkRecord('replications', item, 'replications'); }));
    items = items.concat(cmdkSearchGroup((data.prompts || {}).prompts, '提示词', 'title', ['category', 'tags', 'body'], needle, function (item) { openCmdkRecord('prompt-library', item, 'prompts'); }));
    items = items.concat(cmdkPaperItems(needle));
    return items;
  }

  function renderCmdk(query) {
    var list = $('#cmdkList');
    if (!list) return;
    var q = (query || '').trim().toLowerCase();
    var pool = q ? buildCmdkContentItems(q).concat(cmdkItems) : cmdkItems;
    cmdkFiltered = pool.filter(function (it) {
      if (!q) return true;
      return (it.label + ' ' + it.keys).toLowerCase().indexOf(q) >= 0;
    });
    if (cmdkIndex >= cmdkFiltered.length) cmdkIndex = cmdkFiltered.length - 1;
    if (cmdkIndex < 0) cmdkIndex = 0;

    if (!cmdkFiltered.length) {
      list.innerHTML = '<div class="cmdk-empty">' + (cmdkSearchLoading ? '正在检索各模块…' : '没有匹配的项') + '</div>';
      return;
    }
    var html = [];
    var lastGroup = '';
    cmdkFiltered.forEach(function (it, i) {
      if (it.group !== lastGroup) {
        html.push('<div class="cmdk-group-label">' + escapeHtml(it.group) + '</div>');
        lastGroup = it.group;
      }
      html.push(
        '<button class="cmdk-item' + (i === cmdkIndex ? ' active' : '') + '" data-i="' + i + '">' +
          it.icon +
          '<span class="cmdk-item-label">' + escapeHtml(it.label) + '</span>' +
          (it.sub ? '<span class="cmdk-item-sub">' + escapeHtml(it.sub) + '</span>' : '') +
        '</button>'
      );
    });
    list.innerHTML = html.join('');
  }

  function moveCmdk(delta) {
    if (!cmdkFiltered.length) return;
    cmdkIndex = (cmdkIndex + delta + cmdkFiltered.length) % cmdkFiltered.length;
    var items = $$('.cmdk-item');
    items.forEach(function (el, i) { el.classList.toggle('active', i === cmdkIndex); });
    if (items[cmdkIndex] && items[cmdkIndex].scrollIntoView) {
      items[cmdkIndex].scrollIntoView({ block: 'nearest' });
    }
  }

  function openCmdk() {
    var ov = $('#cmdkOverlay');
    if (!ov) return;
    cmdkItems = buildCmdkItems();
    cmdkIndex = 0;
    $('#cmdkInput').value = '';
    renderCmdk('');
    ov.classList.add('open');
    document.body.classList.add('cmdk-open');
    refreshCmdkSearchData();
    setTimeout(function () { $('#cmdkInput').focus(); }, 30);
  }

  function closeCmdk() {
    var ov = $('#cmdkOverlay');
    if (!ov) return;
    ov.classList.remove('open');
    document.body.classList.remove('cmdk-open');
  }

  function runCmdk() {
    var it = cmdkFiltered[cmdkIndex];
    if (!it) return;
    closeCmdk();
    setTimeout(function () { it.run(); }, 40);
  }

  function initCmdk() {
    var ov = $('#cmdkOverlay');
    if (!ov) return;

    var opener = $('#cmdkOpen');
    if (opener) opener.addEventListener('click', openCmdk);
    ov.addEventListener('click', function (e) { if (e.target === ov) closeCmdk(); });

    $('#cmdkInput').addEventListener('input', function (e) {
      cmdkIndex = 0;
      renderCmdk(e.target.value);
    });
    $('#cmdkList').addEventListener('click', function (e) {
      var btn = e.target.closest('.cmdk-item');
      if (!btn) return;
      cmdkIndex = parseInt(btn.dataset.i, 10) || 0;
      runCmdk();
    });

    document.addEventListener('keydown', function (e) {
      var open = ov.classList.contains('open');
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        if (open) closeCmdk(); else openCmdk();
        return;
      }
      if (!open) return;
      if (e.key === 'Escape') { e.preventDefault(); closeCmdk(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); moveCmdk(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveCmdk(-1); }
      else if (e.key === 'Enter') { e.preventDefault(); runCmdk(); }
    });
  }

  function initV3() {
    paintWxIcons();
    ensureNavInk();
    positionNavInk(false);
    initTopbarStuck();
    $('#projectReportYear').value = String(new Date().getFullYear());
    initCmdk();
    $('#syncRetry').addEventListener('click', retryCloudSync);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pageshow', function () { pendingExitFlush = false; exitFlushStarted = false; });
    window.addEventListener('hashchange', applyHash);
    window.addEventListener('offline', function () {
      setGlobalSaveState('离线 · 修改仅在当前页面，联网保存前请勿关闭或刷新', 'offline');
    });
    window.addEventListener('online', function () {
      if(titleSync && !$('#trackerSyncRetry').hidden)$('#trackerSyncRetry').click();
      if (activeWorkspaceConflict) return;
      setGlobalSaveState('网络已恢复 · 正在重试同步…', 'saving');
      Object.keys(autoSaveSlots).forEach(function (key) {
        var slot = autoSaveSlots[key];
        if (!slot.dirty || !slot.persist || slot.inFlight) return;
        if (slot.timer) clearTimeout(slot.timer);
        slot.timer = null;
        slot.retryScheduled = false;
        runAutoSave(key, slot.revision, slot.payload, slot.persist, true);
      });
      if (account) syncAndPullCloudData();
      else if (!hasPendingAutoSave() && !hasUnsavedChanges()) setGlobalSaveState('未登录 · 请先登录以保存内容', 'idle');
    });
    if (navigator.onLine === false) setGlobalSaveState('离线 · 修改仅在当前页面，联网保存前请勿关闭或刷新', 'offline');
  }

  // ===== 初始化 =====
  function init() {
    if (window.initLecture && document.getElementById("lectureForm")) resetLecture = window.initLecture(downloadBlob);
    // 彻底移除已下线功能的侧栏节点，避免旧版样式或扩展插件将其重新显示。
    $$('.retired-content').forEach(function (node) { node.remove(); });
    $$('.dashboard-retired').forEach(function (node) { node.remove(); });
    initTheme();
    focusRegisterNotificationWorker();
    $('#panelDate').textContent = formatDate(new Date());
    initV3();
    bindEvents();
    // Only the date card changes at midnight; no network request or page reload.
    setInterval(refreshStudyProgressForToday, 60000);
    initPdfSelectionToolbar();
    initPdfImageLightbox();
    // 恢复未跑完的一轮专注（刷新/关标签都能接着跑），并先渲染一次面板
    focusRenderAll();
    // 侧栏徽标预取：归档型面板计数启动即加载，不必等用户点进面板（本地轻接口）
    loadFrontier().catch(function () {});
    loadHotspots().catch(function () {});
    loadWeekly().catch(function () {});
    // 切回标签页时立即续跑翻译（看门狗1秒兜底，这里更即时）
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        // visibilitychange normally fires before pagehide; flush while the page can
        // still complete ordinary fetch requests instead of relying only on unload.
        if (hasUnsavedChanges() && !activeWorkspaceConflict) flushAllAutoSaves();
        return;
      }
      if (!document.hidden && pdfTransState.running && !pdfTransState.cancelled) {
        pumpPdfTransWorkers();
      }
      // 专注计时用的是时间戳，回前台立刻校准一次（后台标签页会被降频，
      // 也可能在后台期间已经到点）
      if (!document.hidden && focusIsActive()) { focusTick(); focusRenderAll(); }
      refreshStudyProgressForToday();
      if (!document.hidden && state.panel === 'dashboard') renderTodayBoard();
      if (!document.hidden && account) syncAndPullCloudData();
    });
    // The static browser edition restores Supabase's persisted session first.
    // A noncritical data-loading error must never make the header look logged out.
    Promise.resolve(window.__academicAuthReady).catch(function () {}).then(function () {
      return loadAll().catch(function () {});
    }).then(function () {
      return checkAccount();
    }).then(function () {
      focusRenderAll();   // 待办加载完，「关联任务」下拉才有内容
      if (!applyHash()) switchPanel(getLastVisitedPanel());
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
