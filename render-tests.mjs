// Runs the real app's render/event wiring with an in-memory DOM adapter.
// This checks integration and persistence; it is not visual browser verification.
import assert from 'node:assert/strict';
const nodes=new Map(),events={},storage=new Map();
const get=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',style:{},open:false,showModal(){this.open=true},close(){this.open=false}});return nodes.get(id);};
globalThis.document={querySelector:get,querySelectorAll:()=>[],addEventListener:(k,fn)=>events[k]=fn};
globalThis.window={addEventListener(){},scrollTo(){}};
globalThis.localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
globalThis.FormData=class extends Map{constructor(f){super(Object.entries(f.values||{}));}};
await import('./docs/app.mjs');
const app=()=>get('#app').innerHTML;
const click=async(act,id)=>{get('#toast').textContent='';const el={dataset:{act,id}};await events.click({target:{closest:()=>el}});assert(!/错误|没有.*权限|undefined|Cannot|not a function/.test(get('#toast').textContent),get('#toast').textContent);};
const form=async(id,values={},dataset={},submitter={})=>{get('#toast').textContent='';await events.submit({preventDefault(){},target:{id,values,dataset},submitter});assert(!/错误|没有.*权限|undefined|Cannot|not a function/.test(get('#toast').textContent),get('#toast').textContent);};
const state=()=>JSON.parse(storage.get('pa-team-workbench-v2'));
assert.equal((app().match(/<nav class="nav">([\s\S]*?)<\/nav>/)[1].match(/data-act="go"/g)||[]).length,5);assert(!app().includes('旁路'));assert.match(app(),/社媒增长工作台/);assert.match(app(),/先定内容结构/);assert.match(app(),/最近一周已补充 8 条内容参考/);
for(const page of ['planner','radar','benchmarks','inspiration','submissions','events','tasks','calendar','publish','scoring','analysis','accounts','business','team','settings']){await click('go',page);assert.match(app(),/<h1>/);assert(!app().includes('undefined'),page+' contains undefined');}
await click('go','planner');await click('v3Plan');assert.match(get('#modal').innerHTML,/设置周期/);
await form('v3Plan',{name:'集成验证计划',start:'2026-12-01',end:'2026-12-07',target0:'3',target1:'4',target2:'5',target3:'6'});assert.deepEqual(state().meeting.plan.targets,[3,4,5,6]);
await click('go','benchmarks');assert.match(app(),/匹配 8 条/);assert(!app().includes('历史展示点赞'));assert.match(app(),/2026-11-26 至 2026-12-02/);await click('publicReferencePeriod','archive');assert(!app().includes('历史展示点赞'));await form('v3Search',{query:'机票',pillar:'低价转化',channel:'抖音',mode:''});assert.match(app(),/便宜机票/);
await click('go','radar');await click('addTopic');assert.match(get('#modal').innerHTML,/<option value="抖音" selected>/);assert(!get('#modal').innerHTML.includes('value="小红书"'));await click('close');assert.match(app(),/站外参考/);assert.match(app(),/67,619/);assert(!app().includes('暂无可核验的同口径热度序列'));await click('publicTrend','PUBLIC-WIKI-Japan');assert.match(get('#modal').innerHTML,/2026-11-30/);await click('close');await click('publicSources');assert.match(get('#modal').innerHTML,/2023/);await click('close');await click('workspace','小红书');await click('go','benchmarks');await click('publicReference','PUBLIC-XHS-64d4667f000000001700eaae');assert.match(get('#modal').innerHTML,/7,220/);assert.match(get('#modal').innerHTML,/历史/);await click('close');
await click('v3CollectTopic','PUBLIC-WIKI-Japan');assert.match(get('#modal').innerHTML,/<option value="小红书" selected>/);assert.match(get('#modal').innerHTML,/62862|62,862/);await click('close');
await click('v3CollectBenchmark','PUBLIC-XHS-64d4667f000000001700eaae');assert.match(get('#modal').innerHTML,/数据来源：https:\/\/fe.xiaohongshu.com/);assert.match(get('#modal').innerHTML,/历史/);await click('close');
await click('workspace','抖音');await click('v3CollectTopic','HOT-FORM');assert.match(get('#modal').innerHTML,/模板迁移/);
await form('v3Inspiration',{title:'测试灵感',pillar:'低价转化',category:'平台话题 / 模板',mode:'模板迁移',platform:'抖音',source:'流程验证',url:'https://example.com/ref',evidence:'具体形式',fit:'小范围尝试',reason:'验证业务衔接'},{id:'',ref:'HOT-FORM'});
assert.match(app(),/测试灵感/);const ins=state().meeting.inspirations[0];await click('v3InspirationTask',ins.id);assert.match(get('#modal').innerHTML,/内容方向/);
await form('newForm',{title:'测试选题',pillar:'低价转化',creationMode:'模板迁移',planId:state().meeting.plan.id,publishDate:'2026-12-05',accountId:'dy1',owner:'高晗昱',due:'2026-12-04'},{context:JSON.stringify({inspirationId:ins.id,sourceURL:ins.url})});assert.match(app(),/测试选题/);let p=state().projects.at(-1);p=state().projects.find(p=>p.title==='测试选题');assert.equal(p.inspirationId,ins.id);
const fields=(await import('./docs/model.mjs')).fields;const briefData={title:p.title,accountId:p.accountId,format:p.format,owner:p.owner,due:p.due,source:'流程测试',sourceURL:'https://example.com/ref'};fields.forEach(k=>briefData['b_'+k]='验收要求 '+k);await form('briefForm',briefData);assert.match(app(),/id="v4Script"/);
await click('detailTab','workflow');assert.match(app(),/同一链接内容已修改/);
await form('v4Script',{scriptText:'开头提出用户问题。\n给出具体对比证据。\n留言出发地。',publishDate:p.publishDate,scriptURL:''},{id:p.id});assert.match(app(),/脚本待审/);
get('#v4Script').values={scriptText:state().projects.find(x=>x.id===p.id).production.scriptText,scriptURL:''};
await form('v4ScriptReview',{reason:'证据完整'},{id:p.id},{value:'yes'});assert.equal(state().projects.find(x=>x.id===p.id).production.review.pass,true);assert.match(app(),/id="v4Delivery"/);
await click('go','calendar');assert.match(app(),/测试选题/);
await click('workspace','小红书');await click('project','CNT-001');for(const tab of ['brief','workflow','delivery','review','publication','score','history']){await click('detailTab',tab);assert(!app().includes('undefined'),tab);}
await click('detailTab','score');const d={note:'流程验证'};for(let i=0;i<6;i++){d['rating'+i]='0';d['evidence'+i]='测试证据';}await form('v3Score',d,{id:'CNT-001'});assert.match(app(),/发布前记录/);
await click('go','scoring');assert.match(app(),/CNT-001/);assert.match(app(),/待同组合公开/);
await click('v3Rubric');assert.match(get('#modal').innerHTML,/共建评分标准/);
await click('workspace','抖音');await click('go','analysis');
await form('decisionForm',{title:'复盘后的下一条',owner:'高晗昱',due:'2026-12-09',observation:'同平台数据尚不足',hypothesis:'开头需要验证',action:'先测试一个变量',variable:'开头'});
const follow=state().projects.find(x=>x.title==='复盘后的下一条');assert.equal(state().accounts.find(a=>a.id===follow.accountId).channel,'抖音');assert.equal(follow.publisher,follow.owner);assert.equal(follow.production.scriptText,'');assert(follow.referenceSnapshot?.elements?.length===6);assert(state().benchmarks.find(b=>b.id===state().decisions[0].evidence.benchmark.id).channel==='抖音');
console.log('PASS render integration: 5 daily entries and all secondary pages, quota edit, typed search, inspiration-to-task, metadata persistence, script approval, calendar scheduling, all content tabs and nonblocking score record');
