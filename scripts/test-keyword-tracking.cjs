const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const { stripTypeScriptTypes } = require('node:module');
const root = path.join(__dirname, '..');
const edge = stripTypeScriptTypes(fs.readFileSync(path.join(root, 'supabase/functions/journal-tracker/index.ts'), 'utf8'));
const app = fs.readFileSync(path.join(root, 'web/app.js'), 'utf8');
const sub = { id: 'keyword-sub', user_id: 'owner', issn: 'KEYWORD-0123456789abcdef0123', journal_title: 'green innovation', category: 'Economics', enabled: true };
function harness(fetcher = async () => Response.json({ data: [] })) {
  let handler;
  const writes = [], requests = [];
  const c = vm.createContext({ URL, Response, Request, AbortSignal, TextDecoder, TextEncoder, crypto, console, Error,
    Deno: { env: { get: key => ({ SUPABASE_URL: 'https://test.invalid', SUPABASE_SERVICE_ROLE_KEY: 'fixture', SUPABASE_ANON_KEY: 'fixture' }[key] || '') }, serve(fn) { handler = fn; } },
    fetch: async (url, init) => { requests.push({ url: new URL(url), init }); return fetcher(new URL(url), init); },
    mockRest: async (url, init = {}) => {
      const body = init.body && JSON.parse(init.body); if (body) writes.push({ url, body });
      if (url === 'rpc/ingest_journal_articles') return { processed: body.p_articles.length, added: body.p_articles.length, enriched: 0, duplicates: 0, read_blocked: 0 };
      return [];
    }
  });
  vm.runInContext(edge, c);
  vm.runInContext(`rest=mockRest; semanticScholarByDois=async()=>new Map(); openAlexWorksByDoi=async()=>new Map(); crossrefWorksByDoi=async()=>new Map(); fetchArticlePageMetadata=async()=>({abstract:'',keywords:[]});`, c);
  return { c, writes, requests, request: body => handler(new Request('https://test.invalid', { method: 'POST', body: JSON.stringify(body) })) };
}
const paper = (extra = {}) => ({ title: 'Green innovation in firms', authors: [{ name: 'A. Scholar' }], abstract: 'An original abstract.', publicationDate: '2026-11-28', venue: 'Economics Letters', externalIds: { DOI: '10.1234/green' }, url: 'https://example.org/paper', ...extra });

test('queries normalize IDs but preserve strict English word and Chinese matching', async () => {
  const { c } = harness();
  assert.equal(await c.keywordSubscriptionId('Green innovation'), await c.keywordSubscriptionId(' innovation  GREEN '));
  assert.equal(c.matchesKeywordQuery('green innovation', 'Innovation in firms', 'green investment'), true);
  assert.equal(c.matchesKeywordQuery('green innovation', 'Greenhouse innovation', ''), false);
  assert.equal(c.matchesKeywordQuery('绿色创新', '企业绿色创新的影响', ''), true);
  for (const query of ['', '* +', 'x', 'a b c d e f g h i', 'green\ninnovation']) assert.throws(() => c.validateKeywordQuery(query));
});

test('discovery filters dates and all terms, retaining real journal and original abstract without invented keywords', async () => {
  const h = harness(async () => Response.json({ data: [paper(), paper({ title: 'Greenhouse innovation' }), paper({ publicationDate: '2020-01-01' }), paper({ publicationDate: '2027-01-01' })] }));
  const result = await h.c.discoverKeywordArticles('green innovation', '2026-11-01', '2026-11-29');
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].journal_title, 'Economics Letters');
  assert.equal(result.items[0].abstract, 'An original abstract.');
  assert.equal(result.items[0].authors[0], 'A. Scholar');
  assert.equal(result.items[0].keywords.length, 0);
  assert.equal(h.requests[0].url.searchParams.get('query'), '"green" + "innovation"');
  assert.equal(h.requests[0].url.searchParams.get('sort'), 'publicationDate:desc');
  assert.equal(h.requests[0].url.searchParams.get('publicationDateOrYear'), '2026-11-01:2026-11-29');
  assert.ok(h.requests[0].init.signal);
});

test('a valid empty result never invokes fallback and broad results disclose the 40 article cap', async () => {
  const empty = harness();
  assert.equal((await empty.c.discoverKeywordArticles('green innovation', '2026-11-01', '2026-11-29')).items.length, 0);
  assert.equal(empty.requests.length, 1);
  const broad = harness(async () => Response.json({ data: Array.from({ length: 45 }, (_, i) => paper({ title: `Green innovation ${i}` })), token: 'next' }));
  const result = await broad.c.discoverKeywordArticles('green innovation', '2026-11-01', '2026-11-29');
  assert.equal(result.items.length, 40); assert.match(result.warning, /40/);
});

test('rate limiting falls back to Crossref with honest provenance and strict matching', async () => {
  const h = harness(async url => url.hostname.includes('semanticscholar') ? new Response('', { status: 429 }) : Response.json({ message: { items: [
    { type: 'journal-article', title: ['Green innovation'], DOI: '10.1234/example', published: { 'date-parts': [[2026, 11, 28]] }, subject: ['Economics'], 'container-title': ['Real Journal'] },
    { type: 'journal-article', title: ['Unrelated'], published: { 'date-parts': [[2026, 11, 28]] } }
  ] } }));
  const result = await h.c.discoverKeywordArticles('green innovation', '2026-11-01', '2026-11-29');
  assert.equal(result.source, 'crossref'); assert.match(result.warning, /429/);
  assert.equal(result.items.length, 1); assert.equal(result.items[0].keywords.length, 0);
});

test('keyword refresh uses the existing read-preserving ingestion RPC and stores actual journal provenance', async () => {
  const h = harness(async () => Response.json({ data: [paper()] }));
  const result = await h.c.refreshSubscription(sub);
  assert.equal(result.ok, true); assert.equal(result.details.discovery_source, 'semantic_scholar');
  const ingest = h.writes.find(x => x.url === 'rpc/ingest_journal_articles').body;
  assert.equal(ingest.p_user_id, 'owner'); assert.equal(ingest.p_subscription_id, 'keyword-sub');
  assert.equal(ingest.p_articles[0].abstract_source, 'Semantic Scholar');
  assert.ok(ingest.p_articles[0].metadata_sources.includes('来源期刊：Economics Letters'));
  assert.equal(ingest.p_articles[0].keywords.length, 0);
  assert.equal(Object.hasOwn(ingest.p_articles[0], 'is_read'), false);
});

test('complete discovery failure never ingests or advances last success', async () => {
  const h = harness(async () => new Response('', { status: 503 }));
  const result = await h.c.refreshSubscription({ ...sub, last_success_at: '2026-11-01T00:00:00Z' });
  assert.equal(result.ok, false); assert.match(result.error, /Semantic Scholar.*Crossref/);
  assert.equal(h.writes.some(x => x.url === 'rpc/ingest_journal_articles'), false);
  assert.equal(Object.hasOwn(h.writes[0].body, 'last_success_at'), false);
});

test('add-keyword derives owner from authentication and duplicate additions never refresh or overwrite', async () => {
  const h = harness();
  vm.runInContext(`authenticate=async()=> 'authenticated-owner'; listSubscriptions=async()=>[]; listForUser=async()=>({subscriptions:[],articles:[],keywordTrackingVersion:1}); refreshSubscription=async()=>({ok:true}); recordRefreshLogs=async()=>{}; rest=async(url,init)=>{ if(init?.method==='POST') { mockRest(url,init); return [JSON.parse(init.body)]; } return []; };`, h.c);
  const response = await h.request({ action: 'add-keyword', query: 'green innovation', category: 'Economics', user_id: 'attacker' });
  assert.equal(response.status, 200); assert.equal((await response.json()).keywordTrackingVersion, 1);
  assert.equal(h.writes[0].body.user_id, 'authenticated-owner'); assert.equal(h.writes[0].body.category, 'Economics');
  vm.runInContext(`listSubscriptions=async()=>[{issn:await keywordSubscriptionId('green innovation')}]; refreshSubscription=async()=>{throw Error('must not refresh duplicate')};`, h.c);
  const duplicate = await (await h.request({ action: 'add-keyword', query: 'innovation GREEN' })).json();
  assert.equal(duplicate.existing, true); assert.equal(h.writes.length, 1);
  assert.equal((await h.request({ action: 'add-keyword', query: '**' })).status, 400);
});

function uiHarness() {
  const nodes = { '#trackerKeywordSubmit': {}, '#trackerKeywordAvailability': {}, '#trackerKeywordQuery': { value: 'green innovation' } };
  const messages = [], payloads = [];
  const c = vm.createContext({ account: { id: 'user' }, state: { journalTracker: { keywordTrackingVersion: 1 }, trackerAddCategory: 'Economics' }, $: key => nodes[key],
    trackerRefreshIsBusy: () => false, toast: text => messages.push(text), setTrackerStatus: text => messages.push(text), applyJournalTrackerData: () => {},
    journalTrackerRequest: async body => { payloads.push(body); return { keywordTrackingVersion: 1 }; }
  });
  vm.runInContext(app.slice(app.indexOf('  var trackerKeywordPendingOwner'), app.indexOf('  function hideTrackerJournalSearchResults')), c);
  return { c, nodes, messages, payloads };
}
test('frontend capability gating prevents an old backend from falsely accepting keywords', async () => {
  const h = uiHarness(); h.c.state.journalTracker.keywordTrackingVersion = 0;
  h.c.account = null; h.c.renderTrackerKeywordAvailability();
  assert.equal(h.nodes['#trackerKeywordSubmit'].textContent, '登录后追踪');
  h.c.account = { id: 'user' };
  h.c.renderTrackerKeywordAvailability(); assert.equal(h.nodes['#trackerKeywordSubmit'].disabled, true);
  await h.c.addTrackerKeyword({ preventDefault() {} }); assert.equal(h.payloads.length, 0);
  h.c.state.journalTracker.keywordTrackingVersion = 1; h.c.renderTrackerKeywordAvailability();
  assert.equal(h.nodes['#trackerKeywordSubmit'].disabled, false);
  await h.c.addTrackerKeyword({ preventDefault() {} });
  assert.equal(h.payloads[0].category, 'Economics'); assert.equal(h.nodes['#trackerKeywordQuery'].value, '');
});
test('failed and stale-account responses keep the query and cannot apply another account data', async () => {
  const h = uiHarness(); h.c.journalTrackerRequest = async () => ({ ok: true });
  await h.c.addTrackerKeyword({ preventDefault() {} });
  assert.equal(h.nodes['#trackerKeywordQuery'].value, 'green innovation'); assert.ok(h.messages.some(x => x.includes('尚未更新')));
  let applied = false;
  h.c.applyJournalTrackerData = () => { applied = true; };
  h.c.journalTrackerRequest = async () => { h.c.account = { id: 'different' }; return { keywordTrackingVersion: 1 }; };
  await h.c.addTrackerKeyword({ preventDefault() {} }); assert.equal(applied, false);
});
test('article export context uses the actual journal rather than the subscription query', () => {
  const c = vm.createContext({});
  vm.runInContext(app.slice(app.indexOf('  function trackerIsKeyword'), app.indexOf('  function trackerRefreshIsBusy')), c);
  assert.equal(c.trackerArticleJournal({ metadata_sources: ['Semantic Scholar', '来源期刊：Real Journal'] }, sub).journal_title, 'Real Journal');
  assert.equal(c.trackerArticleJournal({ metadata_sources: [] }, sub).journal_title, '');
});
