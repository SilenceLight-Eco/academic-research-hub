const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const fs = require('node:fs');
const {stripTypeScriptTypes} = require('node:module');
const edge = stripTypeScriptTypes(fs.readFileSync(require.resolve('../supabase/functions/journal-tracker/index.ts'), 'utf8'));
const sub = { id: 's', user_id: 'u', issn: 'NBER-WP', feed_url: 'https://back.nber.org/rss/new.xml' };
const report = { DOI: '10.3386/w36032', type: 'report', title: ['Research paper'], author: [{given: 'Sam', family: 'Example'}],
  created: {'date-parts': [[2026,11,17]]}, issued: {'date-parts': [[2026,11]]} };
const rss = '<rss><channel><item><link>https://www.nber.org/papers/w36032.rev2.pdf</link><title>Research paper -- by Sam Example</title></item></channel></rss>';
function harness(feeds, works) {
  const calls = [], writes = [];
  const context = vm.createContext({
    URL, Response, TextDecoder, TextEncoder, Error, crypto, console,
    AbortSignal: { timeout: ms => ({ms}) },
    Deno: { env: { get: () => '' }, serve() {} },
    fetch: async (url, init) => {
      calls.push([url, init.signal.ms]);
      if (url.hostname === 'api.crossref.org') {
        assert.equal(url.pathname, '/prefixes/10.3386/works');
        assert.equal(url.searchParams.get('sort'), 'created');
        if (!works) return new Response('', {status:429});
        return Response.json({ message: { items: works } });
      }
      const xml = feeds[url.hostname];
      if (!xml) throw new Error('Signal timed out.');
      return new Response(xml);
    },
    db: async (url, init) => {
      const body = JSON.parse(init.body);
      writes.push(body);
      if (url.startsWith('rpc/')) {
        return {processed: body.p_articles.length, added: body.p_articles.length, enriched: 0, duplicates: 0, read_blocked: 0};
      }
    }
  });
  vm.runInContext(edge,context);
  vm.runInContext('rest=db;semanticScholarByDois=async()=>new Map();openAlexWorksByDoi=async()=>new Map();crossrefWorksByDoi=async()=>new Map();',context);
  return {calls,writes, run: (overrides = {}) => context.refreshSubscription({...sub,...overrides})};
}

test('NBER RSS and secondary host normalize PDF revisions to one paper identity', async () => {
  for (const host of ['back.nber.org','www.nber.org']) {
    const h = harness({[host]:rss});
    const result = await h.run();
    assert.equal(result.details.discovery_source,'rss');
    assert.equal(h.calls.length,host === 'back.nber.org' ? 1 : 2);
    const row = h.writes[0].p_articles[0];
    assert.equal(row.article_key, report.DOI);
    assert.equal(row.url,'https://www.nber.org/papers/w36032');
    assert.equal(row.authors[0],'Sam Example');
  }
});

test('NBER timeout and HTML maintenance response use only W-series reports, deduplicated', async () => {
  const h = harness({'www.nber.org':'<html>maintenance</html>'}, [report,{...report,DOI:'10.3386/W36032'},
    {...report,type:'book-chapter'}, ...['10.3386/c1234','10.3386/t1234','10.1234/w9999','10.3386/w123a'].map(DOI => ({...report,DOI}))]);
  const result = await h.run();
  assert.equal(result.ok,true);
  assert.deepEqual(h.calls.map(([,ms])=>ms), [8000,5000,15000]);
  assert.equal(result.processed,1);
  assert.equal(result.details.status,'fallback');
  assert.equal(result.details.discovery_source,'crossref');
  assert.match(result.warning,/2026-11-17/);
  assert.equal(h.writes[1].last_error,null);
  const row = h.writes[0].p_articles[0];
  assert.equal(row.doi,report.DOI);
  assert.equal(row.url,'https://www.nber.org/papers/w36032');
  assert.equal(row.authors[0],'Sam Example');
  assert.equal(row.metadata_sources.join(','),'Crossref');
  assert.equal(row.keywords.length,0);
  assert.equal(row.is_read,undefined);
});

test('NBER fallback includes delayed registrations and respects first subscription limit', async () => {
  const reports = Array.from({length:55},(_,i)=>({...report,DOI:'10.3386/w'+(36032-i)}));
  reports.push({...report,DOI:'10.3386/w33111',created:{'date-parts':[[2025,1,1]]}});
  assert.equal((await harness({},reports).run()).processed,40);
  assert.equal((await harness({},reports).run({ last_success_at:'2026-12-15', last_checked_at:'2026-12-16' })).processed,55);
});

test('NBER never treats missing Crossref evidence or a rate limit as success', async () => {
  for (const works of [null,[],[{...report,DOI:'10.3386/c1234'}]]) {
    const h=harness({},works);
    const result=await h.run();
    assert.equal(result.ok,false);
    assert.match(result.error,/连接超时.*Crossref 后备失败/);
    assert.equal(h.writes.length,1);
    assert.equal(h.writes[0].last_success_at,undefined);
    assert.equal(h.writes[0].last_sync_details.status,'error');
  }
});
