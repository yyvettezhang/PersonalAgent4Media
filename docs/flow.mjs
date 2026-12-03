import * as M from './model.mjs';
export const mainNav=[['home','工作总览'],['inspiration','选题库'],['tasks','内容任务'],['calendar','排期日历'],['analysis','数据复盘']];
export function section(page){if(['radar','benchmarks','inspiration','submissions','events'].includes(page))return'inspiration';if(['tasks','project','publish'].includes(page))return'tasks';if(['accounts','team','scoring','business','settings'].includes(page))return'settings';if(page==='planner')return'home';return page;}
export function nextStep(s,p){
 const j=M.currentJob(s,p),answer=(step,tab,label,who,description)=>({step,tab,label,who,description});
 if(j?.status==='published')return answer(3,'results',M.stage(s,p)==='待回收'?'录入作品数据':'复盘这条内容','数据运营','核验公开后回收数据，比较表现，再创建下一条内容任务。');
 if(j)return answer(2,'review',j.status==='manual'?(j.postId?'核验作品已公开':'登记发布结果'):'查询发布状态','发布人','在平台发布后填写作品链接，再核验公开状态；工作台不会自动发帖。');
 if(p.review?.status==='approved')return answer(2,'review','登记发布','发布人','审核已通过。下载交付包，在平台人工发布，再登记和核验。');
 if(p.review?.status==='pending')return answer(2,'review','审核成片','审核人','核对成片、封面、文案和承接入口，通过后交给发布人。');
 if(!p.briefConfirmed)return answer(0,'brief','补充选题要求','内容负责人','明确人群、目标、内容要求、账号与截止日期，确认后进入外部制作。');
 if(p.production&&!p.production.legacy&&!p.production.review?.pass)return answer(1,'workflow',!p.production.scriptURL?'关联外部脚本':p.production.review?.pass===false?'修改脚本并重新提交':'审核脚本',p.production.scriptURL&&!p.production.review?'审核人':'内容负责人',p.production.review?.pass===false?'先在外部修改脚本，再勾选“脚本已修改”登记新版本，交给审核人。':'脚本在外部文档完成，工作台记录版本并完成审核。');
 if(p.review?.status==='rejected')return answer(1,'delivery','修改成片交付','内容负责人','按退回意见更新成片或文案，保存新版本后重新送审。');
 try{M.validateDelivery(s,p);return answer(2,'review','提交成片审核','内容负责人','交付信息已齐全，提交给审核人；参考评分可以稍后补充。');}catch{return answer(1,'delivery','补齐成片交付','内容负责人','上传或关联外部成片，补全封面、文案和权属后提交审核。');}
}
