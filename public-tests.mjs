import assert from 'node:assert/strict';
import * as M from './docs/model.mjs';
import * as V from './docs/meeting.mjs';
import * as R from './docs/public-data.mjs';
const s=V.upgrade(await M.prepare(M.initialState())),oldJobs=JSON.stringify(s.jobs),oldMetrics=JSON.stringify(s.metrics),oldProjects=JSON.stringify(s.projects);
assert.equal(R.install(s),true);assert.equal(R.install(s),false);assert.equal(s.benchmarks.filter(x=>x.dataKind==='public').length,30);assert.equal(s.benchmarks.filter(x=>x.dataKind==='public'&&x.likes!=null).length,16);assert.equal(s.publicData.trends.length,6);
assert.equal(JSON.stringify(s.jobs),oldJobs);assert.equal(JSON.stringify(s.metrics),oldMetrics);assert.equal(JSON.stringify(s.projects),oldProjects);
for(const b of s.benchmarks.filter(x=>x.dataKind==='public')){assert(b.url.startsWith('https://'));if(b.dataTier!=='third_party_recent')assert.equal(b.views,null);assert.equal(b.window,'未知');assert.equal(b.traffic,'unknown');if(b.dataTier==='official_historical'){assert(b.pageEditedAt.startsWith('2023'));assert.equal(b.metricAsOf,null);assert(Number.isInteger(b.likes));}}
const t=s.publicData.trends[0],q=R.summarize(t.series);assert.equal(q.previous,67619);assert.equal(q.current,62862);assert.equal(q.change,-7);assert.equal(q.start,'2026-11-17');assert.equal(q.end,'2026-11-30');
assert.throws(()=>R.summarize(t.series.slice(1)),/14/);assert.throws(()=>R.summarize([...t.series.slice(0,13),t.series[0]]),/缺失或重复/);assert.equal(R.summarize(t.series.map(x=>({...x,value:0}))).change,null);
const now=new Date('2026-12-02T10:00:00Z'),items=t.series.map(x=>({article:t.page,project:'en.wikipedia',agent:'user',access:'all-access',granularity:'daily',timestamp:x.date.replaceAll('-','')+'00',views:x.value}));
let requested='';const fetched=await R.fetchTrend(t,{now,fetcher:async url=>{requested=url;return {ok:true,json:async()=>({items})}}});assert(requested.endsWith('/20261117/20261130'));assert.equal(fetched.series.length,14);
await assert.rejects(()=>R.fetchTrend(t,{now,fetcher:async()=>({ok:true,json:async()=>({items:items.map(x=>({...x,agent:'all-agents'}))})})}),/口径/);
await assert.rejects(()=>R.fetchTrend(t,{now,fetcher:async()=>({ok:false,status:429})}),/429/);
const before=JSON.stringify(s.publicData.trends);R.applyTrendResults(s,[{id:t.id,error:'source unavailable'}]);assert.equal(JSON.stringify(s.publicData.trends),before);assert.equal(s.publicData.lastRefreshErrors.length,1);
assert.equal(M.compare(s,s.projects[4],s.benchmarks.find(x=>x.dataKind==='public')).comparable,false);
console.log('PASS public data: 30 source-backed references, 12 recent and 12 historical metric records, 84 daily points, truthful missing values, source/time separation, migration idempotency, isolated own-account metrics, exact 7-day comparison and refresh failure preservation');

// Date selection must use publication dates, never collection/edit dates.
assert.deepEqual(s.publicData.referencePeriod.start,'2026-11-26');
const recent=s.benchmarks.filter(x=>R.inReferencePeriod(x,s.publicData.referencePeriod));
assert.equal(recent.length,12);assert.equal(recent.filter(x=>x.channel==='抖音').length,8);assert.equal(recent.filter(x=>x.channel==='Instagram').length,4);
assert.equal(recent.filter(x=>x.channel==='小红书').length,0);
assert.equal(R.inReferencePeriod({publishedDate:'2026-11-26'}),true);assert.equal(R.inReferencePeriod({publishedDate:'2026-12-02'}),true);
for(const row of [{publishedDate:'2026-11-25'},{publishedDate:'2026-12-03'},{retrievedAt:'2026-12-02T10:00:00Z',pageEditedAt:'2026-12-02'},{publishedDate:'bad-date'}])assert.equal(R.inReferencePeriod(row),false);
for(const row of recent.filter(x=>x.channel==='抖音'))for(const key of ['views','likes','comments','saves'])assert.equal(row[key],null,'do not substitute account totals');
for(const row of recent.filter(x=>x.channel==='Instagram')){assert.equal(row.dataTier,'third_party_recent');assert(row.metricAsOf>=row.publishedDate);assert.equal(row.window,'未知');}
// Existing browser data upgrades once without losing user work or old reference links.
const migrated=structuredClone(s);migrated.publicData.version='public-2026-12-02-v1';migrated.benchmarks=migrated.benchmarks.filter(x=>!x.id.startsWith('PUBLIC-WEEK-'));migrated.meeting.inspirations.push({id:'user-keep',ref:'PUBLIC-XHS-64d4667f000000001700eaae',title:'用户已收藏'});
const saved=JSON.stringify({projects:migrated.projects,jobs:migrated.jobs,metrics:migrated.metrics,ideas:migrated.meeting.inspirations});
assert.equal(R.install(migrated),true);assert.equal(R.install(migrated),false);assert.equal(migrated.benchmarks.filter(x=>x.id.startsWith('PUBLIC-WEEK-')).length,12);assert.equal(new Set(migrated.benchmarks.map(x=>x.id)).size,migrated.benchmarks.length);
assert.equal(JSON.stringify({projects:migrated.projects,jobs:migrated.jobs,metrics:migrated.metrics,ideas:migrated.meeting.inspirations}),saved);
console.log('PASS weekly data: exact publication window, no old/index-only dates, no author-total substitution, third-party metrics labelled, existing-work migration');
