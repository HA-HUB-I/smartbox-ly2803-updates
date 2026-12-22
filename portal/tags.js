function tagParts(t){
 const m=/^v(\d+\.\d+\.\d+)(?:-rc\.([1-9]\d{0,3}))?$/.exec(t);
 return m&&semver.test(m[1])?[m[1],Number(m[2]||10000)]:null
}
function tagOrder(a,b){
 const x=tagParts(a),y=tagParts(b);return compareBG(x[0],y[0])||x[1]-y[1]
}
async function checkTags(){
 const link=el('privateRelease'),button=el('tagCheck');
 if(button.disabled)return;
 button.disabled=true;link.hidden=true;link.removeAttribute('href');
 try{
 const list=await gitRead('/tags?per_page=100');
 const tags=list.map(t=>t.name).filter(t=>typeof t==='string'&&tagParts(t)).sort((a,b)=>tagOrder(b,a));
 if(!tags.length)throw Error();
 const tag=tags[0],newer=tagOrder(tag,'v0.6.0-rc.2')>0;
 set('tagStatus',tag+' · '+(newer?'Има по-нов таг. Провери описанието преди инсталиране.':'Няма по-нов таг.'));
 if(newer){
 link.href='https://github.com/HA-HUB-I/smartbox-ly2803-lab/releases/tag/'+tag;
 link.hidden=false
 }
 }catch{set('tagStatus','Проверката на таговете не успя. Провери мобилните данни или отвори изданията.')}
 finally{button.disabled=false}
}
el('tagCheck').onclick=checkTags;checkTags();setInterval(checkTags,3600000);

