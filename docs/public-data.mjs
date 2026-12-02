import snapshot from './data/public-snapshot.mjs';
export {snapshot};
export function summarize(series){
 if(!Array.isArray(series)||series.length!==14)throw Error('需要连续 14 天的数据，暂不计算变化');
 const xs=[...series].sort((a,b)=>a.date.localeCompare(b.date));
 xs.forEach((x,i)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(x.date)||!Number.isInteger(x.value)||x.value<0)throw Error('日期或阅读量无效');if(i&&Date.parse(x.date)-Date.parse(xs[i-1].date)!==86400000)throw Error('日期有缺失或重复，不计算变化');});
 const previous=xs.slice(0,7).reduce((n,x)=>n+x.value,0),current=xs.slice(7).reduce((n,x)=>n+x.value,0);
 return {previous,current,change:previous>0?Math.round((current-previous)/previous*1000)/10:null,start:xs[0].date,mid:xs[6].date,next:xs[7].date,end:xs[13].date,series:xs};
}
export function trendTopic(t){const q=summarize(t.series);return {id:t.id,title:t.label+' · 站外关注度',channel:'站外参考',category:'出境业务相关',pillar:'目的地攻略',form:'目的地阅读趋势',dataKind:'public',dataTier:'official_timeseries',source:t.source,sourceURL:t.sourceURL,url:t.sourceURL,watch:false,trend:t,heat:{metric:t.unit,previous:q.previous,current:q.current,previousAt:q.start+' 至 '+q.mid,currentAt:q.next+' 至 '+q.end},evidence:`英文维基百科 ${t.page} 条目的近 7 日阅读量 ${q.current.toLocaleString()}，前 7 日 ${q.previous.toLocaleString()}。按 UTC 日统计。`,angle:'用作目的地内容研究的补充信号，需要结合社媒讨论与业务需求判断。',next:'核对平台内问题和最新业务信息，再决定是否安排选题。',why:'只有站外阅读数据，没有平台内传播、购买意向或原因证据。',risk:'不等于抖音/小红书热度，也不是旅游需求或爆款概率。',trigger:'补齐平台同口径数据后再检验判断',confidence:'不做概率预测',window:q.start+' 至 '+q.end};}
export function install(s,data=snapshot){if(s.publicData?.version===data.version)return false;
 const trends=data.trends.map(t=>{const saved=s.publicData?.trends?.find(x=>x.id===t.id);return saved&&Date.parse(saved.retrievedAt)>Date.parse(t.retrievedAt)?structuredClone(saved):structuredClone(t);});
 for(const row of data.records){const i=s.benchmarks.findIndex(x=>x.id===row.id);if(i<0)s.benchmarks.push(structuredClone(row));else s.benchmarks[i]={...s.benchmarks[i],...structuredClone(row)};}
 for(const t of trends){summarize(t.series);const row=trendTopic(t),i=s.topics.findIndex(x=>x.id===t.id);if(i<0)s.topics.push(row);else s.topics[i]={...s.topics[i],...row,watch:s.topics[i].watch};}
 s.publicData={version:data.version,collectedAt:data.collectedAt,trends,sources:structuredClone(data.sources),coverage:structuredClone(data.coverage),referencePeriod:structuredClone(data.referencePeriod||null),weeklyCoverage:structuredClone(data.weeklyCoverage||[]),lastRefreshErrors:s.publicData?.lastRefreshErrors||[]};return true;
}
export function inReferencePeriod(row,period=snapshot.referencePeriod){
 if(!period||!/^\d{4}-\d{2}-\d{2}$/.test(row.publishedDate||''))return false;
 return row.publishedDate>=period.start&&row.publishedDate<=period.end;
}
export function selectReferencePeriod(row,kind,period=snapshot.referencePeriod){return kind==='all'||(kind==='recent'?inReferencePeriod(row,period):!inReferencePeriod(row,period));}
export function selectKind(row,kind){return kind==='all'||(kind==='public'?row.dataKind==='public':row.dataKind!=='public');}
export function dateLabel(iso){return iso?new Date(iso).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}):'来源未提供';}
export async function fetchTrend(old,{fetcher=fetch,now=new Date()}={}){
 const end=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()-2)),start=new Date(end.getTime()-13*86400000),compact=d=>d.toISOString().slice(0,10).replaceAll('-','');
 const url=`https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia.org/all-access/user/${encodeURIComponent(old.page)}/daily/${compact(start)}/${compact(end)}`;
 const res=await fetcher(url,{signal:AbortSignal.timeout(15000)});if(!res.ok)throw Error('来源返回 HTTP '+res.status);
 const body=await res.json();if(!Array.isArray(body.items)||body.items.some(x=>x.article!==old.page||!['en.wikipedia','en.wikipedia.org'].includes(x.project)||x.agent!=='user'||x.access!=='all-access'||x.granularity!=='daily'))throw Error('来源指标口径不一致');
 const series=body.items.map(x=>({date:x.timestamp.slice(0,4)+'-'+x.timestamp.slice(4,6)+'-'+x.timestamp.slice(6,8),value:x.views}));const q=summarize(series);if(q.start!==start.toISOString().slice(0,10)||q.end!==end.toISOString().slice(0,10))throw Error('来源日期未覆盖请求区间');
 return {...old,sourceURL:url,series:q.series,retrievedAt:now.toISOString()};
}
export function applyTrendResults(s,results){const errors=[];for(const result of results){if(result.error){errors.push({id:result.id,error:result.error});continue;}summarize(result.trend.series);const i=s.publicData.trends.findIndex(x=>x.id===result.trend.id);if(i>=0)s.publicData.trends[i]=result.trend;const t=s.topics.find(x=>x.id===result.trend.id);if(t)Object.assign(t,trendTopic(result.trend),{watch:t.watch});}s.publicData.lastRefreshErrors=errors;return errors;}
