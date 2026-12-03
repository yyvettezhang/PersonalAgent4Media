import * as M from './model.mjs';
import * as V from './meeting.mjs';

export const MAX_FILE_BYTES=200*1024*1024;
export const taskStages=['待确认选题','待脚本','脚本待审','脚本修改','待成片交付','成片待审','成片修改','待回填链接','已发布'];
export const workspaces=[['抖音','抖音 · 短视频'],['小红书','小红书'],['海外','海外 · Instagram / Reddit']];
export const channelIn=(channel,workspace)=>workspace==='海外'?['Instagram','Reddit'].includes(channel):channel===workspace;
export function scoped(s,workspace){
 const accounts=s.accounts.filter(a=>channelIn(a.channel,workspace)),ids=new Set(accounts.map(a=>a.id));
 return {...s,accounts,projects:s.projects.filter(p=>ids.has(p.accountId)),jobs:s.jobs.filter(j=>ids.has(j.accountId)),metrics:s.metrics.filter(m=>ids.has(m.accountId)),benchmarks:s.benchmarks.filter(b=>channelIn(b.channel,workspace)),topics:s.topics.filter(t=>channelIn(t.channel,workspace)),todos:s.todos.filter(t=>ids.has(t.accountId)),meeting:{...s.meeting,inspirations:s.meeting.inspirations.filter(x=>channelIn(x.platform,workspace)),events:s.meeting.events.filter(x=>x.platform==='通用'||channelIn(x.platform,workspace))},workflow:{...s.workflow,submissions:(s.workflow?.submissions||[]).filter(x=>channelIn(x.platform,workspace))}};
}
export function upgrade(s){
 if(s.workflow?.version===4)return false;
 s.workflow={version:4,submissions:[],...s.workflow};
 for(const p of s.projects){p.production.scriptText||='';p.production.scriptHistory||=[];p.publisher=p.owner;}
 for(const event of s.meeting.events)event.platform||='通用';
 // Backfill dates for existing demo tasks only; do not invent user schedules.
 for(const p of s.projects)if(!p.publishDate&&/^CNT-00[1-8]$/.test(p.id)&&p.source==='内部旅行需求样例')p.publishDate=p.due;
 return true;
}
export const linkedProjects=(s,inspiration)=>s.projects.filter(p=>p.inspirationId===inspiration.id);
export function taskStatus(s,p){if(M.currentJob(s,p)?.status==='published')return'已发布';if(p.review?.status==='approved')return'待回填链接';if(p.review?.status==='pending')return'成片待审';if(p.review?.status==='rejected')return'成片修改';if(!p.briefConfirmed)return'待确认选题';if(!p.production?.legacy&&!p.production?.review?.pass)return p.production?.review?.pass===false?'脚本修改':(p.production?.scriptText||p.production?.scriptURL)?'脚本待审':'待脚本';return'待成片交付';}
export function nextStep(s,p){
 const status=taskStatus(s,p),a=(step,tab,label,who,description)=>({step,tab,label,who,description});
 if(status==='已发布')return a(3,'publication','查看发布记录','编导','链接已回填，本次制作已完成；后续效果可进入数据复盘。');
 if(status==='待回填链接')return a(2,'publication','回填发布链接','编导','自己到平台发布，把作品链接填回任务，即完成本次制作。');
 if(status==='成片待审')return a(2,'review','审核成片','审核人','查看视频、封面与文案，可参考建议后人工通过或退回。');
 if(status==='成片修改')return a(1,'delivery','修改成片交付','编导','按退回意见更新视频或发布文案，再提交审核。');
 if(status==='待确认选题')return a(0,'brief','补充选题要求','编导','确认人群、目标、账号、负责人和日期。');
 if(status==='待脚本')return a(1,'workflow','粘贴脚本','编导','直接粘贴脚本文字，也可保留外部文档链接。');
 if(status==='脚本修改')return a(1,'workflow','修改脚本并重新提交','编导','按意见修改文字，保存新版本后重新审核。');
 if(status==='脚本待审')return a(1,'workflow','审核脚本','审核人','在页面内阅读脚本，对照参考结构后人工判断。');
 try{M.validateDelivery(s,p);return a(2,'review','提交成片审核','编导','视频、封面与文案已准备好，交给审核人。');}catch{return a(1,'delivery','上传成片与封面','编导','上传视频和封面，填写发布标题、文案与 Tag。');}
}
export function platformOf(url){try{const h=new URL(url).hostname.toLowerCase();if(h==='douyin.com'||h.endsWith('.douyin.com'))return'抖音';if(['xhslink.com','xiaohongshu.com'].some(x=>h===x||h.endsWith('.'+x)))return'小红书';if(h==='instagram.com'||h.endsWith('.instagram.com'))return'Instagram';if(['reddit.com','redd.it'].some(x=>h===x||h.endsWith('.'+x)))return'Reddit';}catch{}return null;}
export function validURL(url){try{const u=new URL(url);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password;}catch{return false;}}
export function breakdown({title='',text='',reference=null}){
 const lines=text.split(/\n+/).map(x=>x.trim()).filter(Boolean),pieces=lines.length>1?lines:text.split(/[。！？!?]+/).map(x=>x.trim()).filter(Boolean);
 if(!reference&&!text.trim())throw Error('尚未读取链接正文。请补充文案或字幕，才能做有依据的拆解。');
 const observed=(key,fallback)=>reference?.[key]||fallback||'材料未提供';
 const hook=observed('hook',pieces[0]),structure=reference?.structure||pieces.slice(0,6).map((line,i)=>`${i+1}. ${line}`).join('\n');
 const elements=[
  {name:'开头钩子',evidence:hook,idea:'先给具体人群、矛盾或结果，让观众知道为什么继续看。'},
  {name:'价值承诺',evidence:observed('promise',title||pieces[0]),idea:'把看完能解决的一个问题说清楚。'},
  {name:'展开结构',evidence:structure,idea:'按问题、比较、证据、结论、行动排序；这里是结构建议，不代表原片镜头。'},
  {name:'信任证据',evidence:observed('proof',pieces.filter(x=>/数据|来源|实测|对比|截图|\d/.test(x)).join('\n')),idea:'价格、时长和政策说明应带来源与适用条件。'},
  {name:'情绪与人群',evidence:reference?.pillar||title||pieces[0],idea:'检查切口是否对应账号受众，不把情绪等同于购买意愿。'},
  {name:'行动引导',evidence:observed('cta',pieces.find(x=>/收藏|评论|关注|私信|告诉|留言|save|comment/i.test(x))),idea:'只留下一个与用户需求相关的下一步。'}
 ];
 return {id:'AN-'+crypto.randomUUID(),engine:'local-rules',modelConnected:false,label:'结构拆解 · 规则演示',at:M.stamp(),scope:reference?.analysisScope||'仅分析粘贴文字；未读取原视频画面与声音',elements,structure,limitations:'这些是可借鉴的元素，不证明它们造成了高互动；完整镜头、节奏与传播原因待核验。'};
}
export function saveSubmission(s,d,user){
 M.allow(user,'edit');if(!d.title?.trim()||!validURL(d.url)||!M.channels.includes(d.platform))throw Error('请填写标题、有效原始链接和平台。');
 const detected=platformOf(d.url);if(detected&&detected!==d.platform)throw Error('链接平台与当前分区不一致，请切换到对应媒体。');
 const old=s.workflow.submissions.find(x=>x.id===d.id);if(old?.inspirationId)throw Error('这条提报已进入选题参考，请在选题库查看。');
 const changed=old&&(old.text!==d.text||old.url!==d.url||old.title!==d.title);
 const row={...old,...d,id:old?.id||'SUB-'+crypto.randomUUID(),by:old?.by||user,at:M.stamp(),status:changed?'待拆解':old?.status||'待拆解',analysis:changed?null:old?.analysis||null};
 if(old)Object.assign(old,row);else s.workflow.submissions.unshift(row);M.log(s,user,'保存个人提报：'+row.title);return row;
}
export function analyzeSubmission(s,id,user){M.allow(user,'edit');const x=s.workflow.submissions.find(x=>x.id===id);if(!x)throw Error('找不到提报');const ref=s.benchmarks.find(b=>b.url&&b.url.replace(/\/$/,'')===x.url.replace(/\/$/,''));x.analysis=breakdown({title:x.title,text:x.text||'',reference:ref});x.status='待补选题原因';M.log(s,user,'生成提报结构拆解（规则演示）：'+x.title);return x;}
export function promoteSubmission(s,id,d,user){
 const x=s.workflow.submissions.find(x=>x.id===id);if(!x?.analysis)throw Error('先完成拆解，再填写选题原因。');if(x.inspirationId)return s.meeting.inspirations.find(i=>i.id===x.inspirationId);
 const idea=V.saveInspiration(s,{title:x.title,platform:x.platform,pillar:d.pillar,category:'平台话题 / 模板',mode:d.mode||'结构借鉴',source:'个人提报 · '+x.by,url:x.url,evidence:x.analysis.elements.map(e=>e.name+'：'+e.evidence).join('\n'),fit:'适用',reason:d.reason,ref:x.id,analysis:M.clone(x.analysis),sourceType:'个人提报'},user);x.inspirationId=idea.id;x.status='已进入选题参考';return idea;
}
export function referenceFor(s,p){const idea=s.meeting.inspirations.find(x=>x.id===p.inspirationId);if(p.referenceSnapshot)return p.referenceSnapshot;if(idea?.analysis)return idea.analysis;const ref=s.benchmarks.find(b=>b.id===idea?.ref);return ref?breakdown({reference:ref}):null;}
export function attachInspiration(s,p,opts){
 p.publisher=p.owner;p.production.scriptText='';p.production.scriptHistory=[];p.aiSuggestions={};p.referenceSnapshot=null;p.completedAt=null;p.sourceFiles=[];p.tags='';p.brief=Object.fromEntries(M.fields.map(k=>[k,k==='主题'?p.title:'']));
 if(opts.inspirationId){const idea=s.meeting.inspirations.find(x=>x.id===opts.inspirationId);if(!idea)throw Error('选题参考已不存在');if(s.projects.some(x=>x.id!==p.id&&x.inspirationId===idea.id))throw Error('该选题已经推进，请打开已关联任务。');p.referenceSnapshot=idea.analysis?M.clone(idea.analysis):referenceFor(s,p);p.eventId=idea.eventId||p.eventId;}
}
export function saveScript(s,p,d,user){
 M.allow(user,'edit');const text=d.scriptText?.trim()||'',url=d.scriptURL?.trim()||'';if(!text&&!url)throw Error('请粘贴脚本文字，或填写外部脚本链接。');if(url&&!validURL(url))throw Error('脚本文档链接格式不正确');
 const changed=text!==(p.production.scriptText||'')||url!==p.production.scriptURL||d.scriptRevised==='on';
 if(changed){const pr=M.clone(p.production);pr.scriptHistory||=[];if(pr.scriptVersion)pr.scriptHistory.unshift({version:pr.scriptVersion,text:pr.scriptText||'',url:pr.scriptURL,review:pr.review,at:M.stamp()});pr.scriptText=text;pr.scriptURL=url;pr.scriptVersion++;pr.review=null;pr.legacy=false;pr.stage='脚本待审';M.editProject(s,p,{production:pr},user);}
 if(d.publishDate!==undefined)p.publishDate=d.publishDate;M.log(s,user,p.id+' 保存脚本 V'+p.production.scriptVersion);
}
export function reviewScript(s,p,user,pass,reason){
 M.allow(user,'review');if(!p.briefConfirmed)throw Error('请先确认选题要求。');if(!p.production.scriptText&&!p.production.scriptURL)throw Error('请先保存脚本。');if(!pass&&!reason?.trim())throw Error('退回请填写修改意见。');
 p.production.review={pass,reason:reason||'',by:user,version:p.production.scriptVersion,at:M.stamp()};p.production.stage=pass?'视频制作':'脚本修改';M.log(s,user,p.id+(pass?' 脚本通过':' 脚本退回：'+reason));
}
export function validateFile(file,kind){if(file.size>MAX_FILE_BYTES)throw Error('单文件上限为 200 MB，请压缩后重试。');if(!file.size)throw Error('不能上传空文件。');if(kind==='video'&&!file.type.startsWith('video/'))throw Error('成片请选择视频文件。');if(kind==='cover'&&!file.type.startsWith('image/'))throw Error('封面请选择图片文件。');}
export function attachAsset(s,p,a,kind,user){M.allow(user,'edit');s.assets.push(a);const oldIds=p.assets.filter(id=>kind==='cover'?id!==p.cover:s.assets.find(x=>x.id===id)?.kind!=='video');M.editProject(s,p,{assets:[...oldIds,a.id],...(kind==='cover'?{cover:a.id}:{externalURL:''})},user);}
export async function suggestion(s,p,kind){
 const ref=referenceFor(s,p),text=kind==='script'?(p.production.scriptText||''):[p.title,p.caption,p.tags].join('\n'),lines=text.split(/\n+/).filter(Boolean);
 if(kind==='script'&&!text.trim())throw Error('请先粘贴并保存脚本文字。仅有外部链接时，Demo 无法读取正文。');
 const items=[{label:'开头与参考对照',reference:ref?.elements?.find(x=>x.name==='开头钩子')?.evidence||'尚未关联参考结构',observed:lines[0]||'未填写',advice:'人工确认第一句话是否直达用户问题，保留自己的业务事实。'},
 {label:'信息展开',reference:ref?.structure||'建议顺序：问题 → 比较 / 证据 → 结论 → 行动',observed:`当前文字 ${text.length} 字、${lines.length} 个段落`,advice:lines.length<3?'可以分成开头、证据和行动三段，减少一个段落堆放全部信息。':'检查各段是否对应一个明确问题，避免重复铺垫。'},
 {label:'事实与条件',reference:'价格、政策、效果承诺需要依据',observed:/\d|元|免费|最低|必/.test(text)?'检测到数字、价格或承诺相关表达':'未检测到明显的数字或强承诺词',advice:'逐项核验来源、日期、限制条件；规则不能判断事实真伪。'},
 {label:'行动引导',reference:ref?.elements?.find(x=>x.name==='行动引导')?.evidence||'一个清楚的下一步',observed:lines.find(x=>/评论|收藏|留言|私信|关注|告诉|save|comment/i.test(x))||'文字中未识别到明确行动引导',advice:'结合人群设置一个自然的行动，不必同时索要关注、收藏和咨询。'}];
 if(kind==='delivery'){const video=p.assets.map(id=>s.assets.find(a=>a.id===id)).find(a=>a?.kind==='video');items.unshift({label:'视频与封面材料',reference:'已审核脚本与本次交付',observed:video?`${video.name} · ${(video.size/1024/1024).toFixed(1)} MB${video.duration?' · '+Math.round(video.duration)+' 秒':''}${video.width?' · '+video.width+'×'+video.height:''}`:'尚无本地视频文件',advice:'需人工播放核对画面、声音、字幕与剪辑；当前规则未观看视频。'});}
 return {id:'AI-'+crypto.randomUUID(),kind,engine:'local-rules',modelConnected:false,at:M.stamp(),scriptVersion:p.production.scriptVersion,bundleHash:await M.hashBundle(s,p),items,scope:kind==='script'?'脚本文字与参考结构对照':'文件信息、标题文案与参考结构对照；不含视频画面 / 音频理解',note:'AI 建议区当前使用规则演示，未调用模型。仅供人工参考，不设发布分数门槛。'};
}
export async function backfillPublication(s,p,user,d){
 if(user!==p.owner&&user!=='马瑞')throw Error('请由本任务负责人回填发布链接。');
 const hash=await M.hashBundle(s,p);if(p.review?.status!=='approved'||p.review.hash!==hash)throw Error('当前成片版本尚未通过审核。');
 const url=d.postURL?.trim();if(!validURL(url))throw Error('请填写有效作品链接。');const channel=M.account(s,p.accountId).channel;if(platformOf(url)!==channel)throw Error('作品链接必须属于任务对应的平台。');
 const parsed=new URL(url),path=parsed.pathname,host=parsed.hostname.toLowerCase();const isPost=channel==='抖音'?(/^\/(video|note)\/\d+/.test(path)||(host==='v.douyin.com'&&path!=='/')):channel==='小红书'?(/^\/(explore|discovery\/item)\/[a-zA-Z0-9]+/.test(path)||(host.endsWith('xhslink.com')&&path!=='/')):channel==='Instagram'?/^\/(p|reel)\/[a-zA-Z0-9_-]+/.test(path):(/\/comments\/[a-zA-Z0-9]+/.test(path)||(host==='redd.it'&&path!=='/'));if(!isPost)throw Error('请填写具体作品链接，不是账号主页或平台首页。');
 if(!d.publishedAt||!Number.isFinite(Date.parse(d.publishedAt)))throw Error('请选择实际发布时间。');if(Date.parse(d.publishedAt)>Date.now()+60000)throw Error('实际发布时间不能晚于当前时间。');
 if(s.jobs.some(j=>j.status==='published'&&j.postURL===url&&j.projectId!==p.id))throw Error('这条作品链接已关联其他任务。');
 const existing=M.currentJob(s,p);if(existing?.status==='published'){if(existing.postURL!==url)throw Error('该版本已经完成回填；已发布记录不直接覆盖。');return existing;}
 const u=new URL(url),id=d.postId?.trim()||u.pathname.split('/').filter(Boolean).at(-1)||'LINK-'+(await M.sha(url)).slice(0,12);
 if(s.jobs.some(j=>j!==existing&&j.accountId===p.accountId&&j.postId===id))throw Error('该账号的作品标识已经登记。');
 const job={id:existing?.id||'PUB-'+crypto.randomUUID(),projectId:p.id,accountId:p.accountId,bundle:M.clone(p),bundleHash:hash,mode:'self',status:'published',postId:id,postURL:url,publishedAt:d.publishedAt.replace('T',' '),recordedBy:user,confirmation:'owner_link',createdAt:M.stamp(),evidence:'编导自行发布后回填链接；未通过平台接口核验'};
 if(existing)Object.assign(existing,job);else s.jobs.unshift(job);p.completedAt=M.stamp();M.log(s,user,p.id+' 回填作品链接，制作任务已发布完成');return job;
}
