import assert from 'node:assert/strict';
import * as M from './docs/model.mjs';
import * as V from './docs/meeting.mjs';
import * as R from './docs/public-data.mjs';
const s=V.upgrade(await M.prepare(M.initialState())),oldJobs=JSON.stringify(s.jobs),oldMetrics=JSON.stringify(s.metrics),oldProjects=JSON.stringify(s.projects);
assert.equal(R.install(s),true);assert.equal(R.install(s),false);assert.equal(s.benchmarks.filter(x=>x.dataKind==='public').length,18);assert.equal(s.benchmarks.filter(x=>x.dataKind==='public'&&x.likes!=null).length,12);assert.equal(s.publicData.trends.length,6);
assert.equal(JSON.stringify(s.jobs),oldJobs);assert.equal(JSON.stringify(s.metrics),oldMetrics);assert.equal(JSON.stringify(s.projects),oldProjects);
for(const b of s.benchmarks.filter(x=>x.dataKind==='public')){assert(b.url.startsWith('https://'));assert.equal(b.views,null);assert.equal(b.window,'未知');assert.equal(b.traffic,'unknown');if(b.dataTier==='official_historical'){assert(b.pageEditedAt.startsWith('2023'));assert.equal(b.metricAsOf,null);assert(Number.isInteger(b.likes));}}
const t=s.publicData.trends[0],q=R.summarize(t.series);assert.equal(q.previous,67619);assert.equal(q.current,62862);assert.equal(q.change,-7);assert.equal(q.start,'2026-11-17');assert.equal(q.end,'2026-11-30');
assert.throws(()=>R.summarize(t.series.slice(1)),/14/);assert.throws(()=>R.summarize([...t.series.slice(0,13),t.series[0]]),/缺失或重复/);assert.equal(R.summarize(t.series.map(x=>({...x,value:0}))).change,null);
const now=new Date('2026-12-02T10:00:00Z'),items=t.series.map(x=>({article:t.page,project:'en.wikipedia',agent:'user',access:'all-access',granularity:'daily',timestamp:x.date.replaceAll('-','')+'00',views:x.value}));
let requested='';const fetched=await R.fetchTrend(t,{now,fetcher:async url=>{requested=url;return {ok:true,json:async()=>({items})}}});assert(requested.endsWith('/20261117/20261130'));assert.equal(fetched.series.length,14);
await assert.rejects(()=>R.fetchTrend(t,{now,fetcher:async()=>({ok:true,json:async()=>({items:items.map(x=>({...x,agent:'all-agents'}))})})}),/口径/);
await assert.rejects(()=>R.fetchTrend(t,{now,fetcher:async()=>({ok:false,status:429})}),/429/);
const before=JSON.stringify(s.publicData.trends);R.applyTrendResults(s,[{id:t.id,error:'source unavailable'}]);assert.equal(JSON.stringify(s.publicData.trends),before);assert.equal(s.publicData.lastRefreshErrors.length,1);
assert.equal(M.compare(s,s.projects[4],s.benchmarks.find(x=>x.dataKind==='public')).comparable,false);
console.log('PASS public data: 18 source-backed references, 12 historical metric records, 84 daily points, truthful missing values, source/time separation, migration idempotency, isolated own-account metrics, exact 7-day comparison and refresh failure preservation');
