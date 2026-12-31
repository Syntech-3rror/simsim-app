{
const $=i=>document.getElementById(i),now=()=>Date.now();
const S={idx:new Map,rec:{},cm:new Map,taste:{hint:{},allow:{},wants:[]},skip:{},ready:{},posts:new Map};
let db=null,sample=null,web=false,T=tasteOf([],{},{}),tab='전체',query='',limit=40,cur=null,order=[],toId=null;
let gen='',genErr='',jobs=new Map,revealTimer=0,scrollY0=0,opened=0,atEnd=false,readTimer=0,cmVisible=false,toComments=false,made=0;
const posts=()=>[...S.idx.values()];
const tab0=(()=>{try{return sessionStorage.tab0||=crypto.randomUUID()}catch{return crypto.randomUUID()}})();
const draft={get:p=>{try{return localStorage.getItem('draft:'+p)||''}catch{return''}},set:(p,v)=>{try{v?localStorage.setItem('draft:'+p,v):localStorage.removeItem('draft:'+p)}catch{}}};
let toastT;const toast=t=>{$('toast').textContent=t;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,3500)};

// ---- 저장: 문서마다 한 번에 하나씩 차례로 쓴다
const chain={},pend={};
function save(path,make){
  pend[path]=(pend[path]||0)+1;
  const run=async()=>{try{await db.doc(path).set(make())}catch(e){if(e?.code!=='unavailable')throw e;await new Promise(r=>setTimeout(r,800+Math.random()*800));await db.doc(path).set(make())}};
  const p=(chain[path]||Promise.resolve()).catch(()=>{}).then(run).finally(()=>{pend[path]--});
  chain[path]=p;return p;
}
const clone=o=>JSON.parse(JSON.stringify(o));
function setRec(id,ch){Object.assign(S.rec[id]??={},ch);return save('rec/'+id,()=>clone(S.rec[id])).catch(()=>toast('저장이 안 됐어. 연결 확인하고 다시 눌러줘'))}
const saveTaste=()=>save('meta/taste',()=>clone(S.taste)).catch(()=>toast('취향 저장이 안 됐어'));

// ---- 설정: 테마. 이 폰에는 바로 뜨게, db에는 다른 기기에서도 남게 저장한다
let theme=document.documentElement.dataset.pick||'';
function setTheme(t){
  theme=t==='light'||t==='dark'?t:'';if(theme)document.documentElement.dataset.pick=theme;else delete document.documentElement.dataset.pick;
  try{theme?localStorage.setItem('theme',theme):localStorage.removeItem('theme')}catch{}
  document.querySelector('meta[name=theme-color]').content=(theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'))==='dark'?'#161413':'#ffffff';
  for(const b of $('th').children)b.setAttribute('aria-pressed',b.dataset.t===theme);
}
// 테마와 분류 순서는 한 문서(meta/ui)에 같이 둔다. 순서를 바꾼 적이 없으면 cats를 적지 않는다
let my=[];
const saveUi=why=>{if(!db)return toast('연결이 안 돼서 저장 못 했어');save('meta/ui',()=>({theme,...(my.length?{cats:[...my]}:{})})).catch(()=>toast(why+' 저장이 안 됐어. 다시 해줘'))};
for(const b of $('th').children)b.onclick=()=>{setTheme(b.dataset.t);saveUi('테마')};
setTheme(theme);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>setTheme(theme));

// ---- 분류 순서. 내가 정한 순서대로 두고, 그 뒤에 새로 생긴 분류는 기본 순서에서 바로 앞에 있던 분류 뒤에 끼운다
function catOrder(){
  const o=my.filter((c,i)=>CATS.includes(c)&&my.indexOf(c)===i);
  if(o.length)CATS.forEach((c,i)=>{if(!o.includes(c))o.splice(i?o.indexOf(CATS[i-1])+1:0,0,c)});
  return o.length?o:[...CATS];
}
let held=null;
function drawOrder(){
  if(held)return;const cs=catOrder(),had=document.activeElement?.closest?.('#ol li')?.dataset.c;
  $('ol').replaceChildren(...cs.map((c,i)=>{const li=el('li'),h=el('button','hnd');li.dataset.c=c;h.setAttribute('aria-label',c+', '+(i+1)+'번째. 끌거나 위아래 화살표 키로 옮기기');h.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9l5-5 5 5M7 15l5 5 5-5"/></svg>';li.append(el('span','',c),h);return li}));
  if(had)[...$('ol').children].find(l=>l.dataset.c===had)?.lastChild.focus();
  $('or').hidden=!my.length;
}
function keepOrder(o){my=o;drawTabs();drawOrder();saveUi('분류 순서')}
{ // 손잡이를 누르면 그 줄이 떠서 손가락을 따라오고, 지나친 줄은 비켜 준다
  const ol=$('ol'),items=()=>[...ol.children];let y=0,sy=0,from=0,to=0,hs=0,pid=0,raf=0,cy=0;
  const move=()=>{
    const d=cy-y+scrollY-sy,ls=items(),top=held.offsetTop,min=ls[0].offsetTop-top,max=ls.at(-1).offsetTop-top,v=Math.max(min,Math.min(max,d));
    held.style.transform=`translateY(${v}px)`;to=Math.max(0,Math.min(ls.length-1,from+Math.round(v/hs)));
    ls.forEach((l,i)=>{if(l!==held)l.style.transform=i>from&&i<=to?`translateY(${-hs}px)`:i<from&&i>=to?`translateY(${hs}px)`:''})};
  const roll=()=>{if(!held)return;const s=cy<90?-8:cy>innerHeight-90?8:0;if(s){scrollBy(0,s);move()}raf=requestAnimationFrame(roll)};
  const drop=ok=>{
    if(!held)return;cancelAnimationFrame(raf);const h=held,ls=items(),o=ls.map(l=>l.dataset.c);held=null;h.classList.remove('up');ol.classList.remove('on');for(const l of ls)l.style.transform='';
    if(ok&&to!==from){o.splice(to,0,...o.splice(from,1));keepOrder(o)}else drawOrder()};
  ol.addEventListener('pointerdown',e=>{
    const b=e.target.closest('.hnd');if(!b||held||e.button)return;e.preventDefault();
    held=b.parentNode;pid=e.pointerId;b.setPointerCapture(pid);from=to=items().indexOf(held);hs=held.offsetHeight;y=cy=e.clientY;sy=scrollY;
    held.classList.add('up');ol.classList.add('on');navigator.vibrate?.(15);raf=requestAnimationFrame(roll)});
  ol.addEventListener('pointermove',e=>{if(held&&e.pointerId===pid){cy=e.clientY;move()}});
  ol.addEventListener('pointerup',e=>{if(e.pointerId===pid)drop(true)});
  ol.addEventListener('pointercancel',e=>{if(e.pointerId===pid)drop(false)});
  ol.addEventListener('contextmenu',e=>e.preventDefault());
  ol.addEventListener('keydown',e=>{
    const k=e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0,li=e.target.closest('li');if(!k||!li||held)return;e.preventDefault();
    const o=catOrder(),i=o.indexOf(li.dataset.c);if(!o[i+k])return;o.splice(i+k,0,...o.splice(i,1));keepOrder(o)});
  $('goOrd').onclick=()=>location.hash='order';
  $('or').onclick=()=>{keepOrder([]);toast('기본 순서로 되돌림')};
}

// ---- 목록
const hhmm=d=>String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
const when=t=>{const d=new Date(t),n=new Date;return d.toDateString()===n.toDateString()?hhmm(d):(d.getFullYear()===n.getFullYear()?'':d.getFullYear()+'.')+String(d.getMonth()+1).padStart(2,'0')+'.'+String(d.getDate()).padStart(2,'0')};
const shown=()=>[...S.cm.values()].filter(c=>c.at<=now());
const isRead=p=>!!S.rec[p.id]?.read;
function visible(){
  const q=norm(query);
  return posts().filter(p=>{
    if(!isRead(p)&&hiddenBy(p,T)&&!S.rec[p.id]?.bm)return false;
    if(tab==='북마크'?!S.rec[p.id]?.bm:tab==='탐색'?!p.ex:tab!=='전체'&&p.cat!==tab)return false;
    return !q||norm(p.title).includes(q)}).sort((a,b)=>isRead(a)-isRead(b)||b.at-a.at||(a.id<b.id?-1:1));
}
// 시간 옆 점수: 추천은 +1, 비추천은 -1
const score=p=>{const v=S.rec[p.id]?.vote,m=v==='up'?1:v==='down'?-1:0;return p.up==null&&!m?null:(p.up||0)-(p.down||0)+m};
function counts(){const m={};for(const c of shown())m[c.p]=(m[c.p]||0)+1;return m}
function drawTabs(){
  const has=new Set(posts().map(p=>p.cat)),names=['전체',...catOrder(),'탐색','북마크',...[...has].filter(c=>!CATS.includes(c)&&posts().some(p=>p.cat===c&&!p.ex))];
  const key=names.join()+tab;if($('tabs').dataset.k===key)return;$('tabs').dataset.k=key;
  $('tabs').replaceChildren(...names.map(n=>{const b=el('button','',n);b.setAttribute('aria-pressed',n===tab);b.onclick=()=>{tab=n;limit=40;drawList()};return b}));
}
function drawStat(){
  const s=$('stat');if(!S.ready.idx){return}
  const n=needOf(posts(),S.rec,T);s.replaceChildren();
  const a=el('span');a.append('안 읽은 글 ',el('b','',n.unread+'개'));s.append(a);
  if(gen)s.append(el('span','',gen));
  if(simsim.state==='key'){const b=el('button','retry','연결이 풀림, 다시 연결');b.onclick=()=>location.hash='set';s.append(b)}
  else if(simsim.phase)s.append(el('span','',simsim.phase==='get'?'바뀐 글 받는 중…':'바뀐 글 확인 중…'));
  else if(simsim.state==='off')s.append(el('span','','오프라인, 저장된 글 보는 중'));
  else if(n.need)s.append(el('span','','다음 보충 '+simsim.next()));
}
function drawList(){
  drawTabs();drawStat();if(!S.ready.idx)return;
  const v=visible(),c=counts();
  $('rows').replaceChildren(...v.slice(0,limit).map(p=>{
    const a=el('a','row'+(isRead(p)?' read':''));a.href='#p-'+p.id;a.dataset.id=p.id;
    const b=el('b');if(p.ex)b.append(el('span','ex','탐색'));b.append(p.title);
    const s=el('small');s.append(el('span','',p.cat),el('span','',when(p.at)));const v=score(p);if(v!==null)s.append(el('span','sc'+(v>0?'':' lo'),(v>0?'+':'')+fmt(v)));if(S.rec[p.id]?.bm)s.append(el('span','','★'));if(p.edited)s.append(el('span','','수정됨'));
    const n=(p.nc||0)+(c[p.id]||0),k=el('span','nc',n);k.setAttribute('aria-label','댓글 '+n+'개');a.append(b,s,k);return a}));
  if(!v.length)$('rows').append(el('div','empty',query?'그런 제목은 없음':tab==='북마크'?'북마크한 글이 아직 없음. 글 끝에 있는 별을 눌러줘':S.idx.size?'여긴 아직 글이 없음':'아직 글이 없음. 곧 채워짐'));
  $('more').hidden=v.length<=limit;$('more').textContent=v.length>limit?'더 불러오는 중…':'';
}
function drawBadge(){let n=0;for(const c of shown())if(!c.me&&c.at>(S.rec[c.p]?.seen||0))n++;$('nb').hidden=!n;$('nb').textContent=n}

// ---- 글 보기
async function loadPost(id){
  const h=S.idx.get(id),c=S.posts.get(id);if(c&&c.v===(h?.edited||0))return c;
  const s=await db.doc('post/'+id).get();if(!s.exists)return c||null;
  const p={cm:[],src:[],...clone(s.data()),v:h?.edited||0};S.posts.set(id,p);return p;
}
async function openPost(id){
  const h=S.idx.get(id);if(!h)return;
  const same=cur===id;cur=id;
  if(!same){order=visible().map(p=>p.id);if(!order.includes(id))order.unshift(id);toId=null;opened=now();atEnd=false;clearTimeout(readTimer);readTimer=0;cmVisible=false;
    $('c').value=draft.get(id);grow();$('body').replaceChildren(el('p','p','불러오는 중…'));$('list').replaceChildren();$('src').replaceChildren()}
  drawHead();drawNav();drawTo();
  let p;try{p=await loadPost(id)}catch{}
  if(cur!==id)return;
  if(!p){const b=el('button','retry','글을 못 불러옴, 다시 시도');b.onclick=()=>openPost(id);$('body').replaceChildren(b);return}
  $('body').replaceChildren(...p.body.map(block).filter(Boolean));
  const s=$('src');s.replaceChildren();if(p.src.length){s.append('출처: ');p.src.forEach((x,i)=>{if(i)s.append(', ');s.append(x.u?link(x.u,x.t):x.t)})}
  drawHead();drawComments();endSeen.unobserve($('mk'));endSeen.observe($('mk'));
  if(goalY){scrollTo(0,goalY);goalY=0}
  if(toComments){toComments=false;$('ch').scrollIntoView()}
}
function drawHead(){
  const h=S.idx.get(cur),p=S.posts.get(cur);if(!h)return;const r=S.rec[cur]||{};
  $('ti').replaceChildren(...(h.ex?[el('span','ex','탐색')]:[]),h.title);document.title='심심이 게시판';
  const u=(h.up??p?.up??0)+(r.vote==='up'),d=(h.down??p?.down??0)+(r.vote==='down'),m=$('me'),t=new Date(h.at);m.replaceChildren(el('b','',p?.nick||'글쓴이'),el('span','',h.cat),el('span','',t.getFullYear()+'.'+String(t.getMonth()+1).padStart(2,'0')+'.'+String(t.getDate()).padStart(2,'0')+' '+hhmm(t)),el('span','','조회 '+fmt(p?.views||0)));
  if(h.edited)m.append(el('em','','수정됨 '+when(h.edited)));
  for(const[i,n,l]of[['up',u,'추천'],['down',d,'비추천']]){$(i).replaceChildren(el('span','',n),l);$(i).setAttribute('aria-pressed',r.vote===i)}
  $('bm').setAttribute('aria-pressed',!!r.bm);$('bm').textContent=r.bm?'★ 북마크함':'☆ 북마크';
}
function drawNav(){
  const i=order.indexOf(cur),n=$('nav');n.replaceChildren();
  for(const[l,id]of[['이전 글',order[i-1]],['다음 글',order[i+1]]]){const p=S.idx.get(id);if(!p)continue;const a=el('a');a.href='#p-'+id;a.append(el('span','',l),el('b','',p.title));n.append(a)}
  const a=el('a');a.href='#list';a.append(el('span','','목록'),el('b','','글 목록으로'));n.append(a);
}
function markRead(id){if(S.rec[id]?.read)return;setRec(id,{read:now()});retaste();pump()}
// 본문 마지막 줄까지 내리면 바로 읽은 것으로 친다. 안 내려도 끝이 보이는 짧은 글이나 사진이 덜 뜬 글은 연 지 5초가 지나야 한다.
const scrolled=()=>scrollY>0&&[...$('body').querySelectorAll('img')].every(i=>i.naturalWidth);
function checkRead(){const id=cur;if(!atEnd||!id)return;const left=scrolled()?0:opened+5000-now();if(left>0&&readTimer)return;clearTimeout(readTimer);readTimer=0;if(left<=0)markRead(id);else readTimer=setTimeout(()=>{readTimer=0;if(cur===id)markRead(id)},left)}
const endSeen=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)&&cur&&S.posts.has(cur)){atEnd=true;checkRead()}},{rootMargin:'0px 0px 48px 0px'});
// 사진이 늦게 떠서 끝이 아래로 밀리면, 안 내린 글을 끝까지 본 것으로 치지 않는다
$('body').addEventListener('load',()=>{if(atEnd&&!S.rec[cur]?.read&&$('mk').getBoundingClientRect().top>innerHeight+48){atEnd=false;clearTimeout(readTimer);readTimer=0}else checkRead()},true);
addEventListener('scroll',()=>{if(atEnd&&cur&&!S.rec[cur]?.read)checkRead()},{passive:true});
const cmSeen=new IntersectionObserver(es=>{cmVisible=es[es.length-1].isIntersecting;markSeen()});cmSeen.observe($('typing'));cmSeen.observe($('ch'));
function markSeen(){if(!cur||!cmVisible||$('vPost').hidden||document.hidden)return;const seen=S.rec[cur]?.seen||0;if(shown().some(c=>c.p===cur&&!c.me&&c.at>seen)){setRec(cur,{seen:now()});drawBadge()}}
for(const v of['up','down'])$(v).onclick=()=>{
  const id=cur,r=S.rec[id]||{},on=r.vote!==v,before=[...T.exTags,...T.exCats];
  setRec(id,{vote:on?v:null,read:r.read||now()});retaste();drawHead();
  const ex=[...T.exTags,...T.exCats].filter(t=>!before.includes(t));if(ex.length)toast(`'${ex.join(', ')}' 주제는 이제 안 나옴. 내 취향에서 풀 수 있음`);
  pump()};
$('bm').onclick=()=>{setRec(cur,{bm:!S.rec[cur]?.bm});drawHead()};

// ---- 댓글
function threads(){
  const p=S.posts.get(cur);if(!p)return[];const out=[],by={};
  p.cm.forEach((c,i)=>{const o={id:'s'+i,n:c.n,t:c.t,up:c.up,src:[]};if(c.re&&out.length)out[out.length-1].kids.push(o);else out.push({...o,kids:[]})});
  for(const t of out){by[t.id]=t;for(const k of t.kids)by[k.id]=t}
  const mine=shown().filter(c=>c.p===cur).sort((a,b)=>a.at-b.at||(a.id<b.id?-1:1));
  for(const c of mine)if(!c.root){const t={...c,kids:[]};out.push(t);by[c.id]=t}
  for(const c of mine)if(c.root&&by[c.root])by[c.root].kids.push(c);
  return out;
}
const findC=id=>{for(const t of threads()){if(t.id===id)return{c:t,root:t.id,t};const k=t.kids.find(k=>k.id===id);if(k)return{c:k,root:t.id,t}}return null};
const drawn=new Set;
function drawComments(){
  if(!cur||!S.posts.has(cur))return;const ts=threads();let n=0;
  const row=(c,re)=>{n++;const l=el('li',(re?'re ':'')+(c.me?'me ':'')+(c.n==='글쓴이'?'op ':'')+(c.fresh&&!drawn.has(c.id)?'new':''));drawn.add(c.id);
    const h=el('b','',(re?'ㄴ ':'')+(c.me?'나':c.n));if(c.up>0)h.append(el('i','','추천 '+fmt(c.up)));l.append(h,el('p','',c.t));
    const s=el('small');for(const x of c.src||[])s.append(link(x.u,'출처: '+x.t));if(c.at)s.append(el('span','',when(c.at)));
    if(!c.me||re){const b=el('button','','답글');b.onclick=()=>{toId=c.id;drawTo();$('c').focus()};if(!c.me)s.append(b)}
    if(c.me&&c.st!=='ok'&&!jobs.has(c.id)&&!hasReply(c.id)&&(failed.has(c.id)||now()-c.at>3000)){if(simsim.wake==='none')s.append(el('span','','답글 '+simsim.next()+' 보충 때'));else{const b=el('button','retry','답글 다시 받기');b.onclick=()=>answer(c.id);s.append(b)}}
    l.append(s);return l};
  const rows=[];for(const t of ts){rows.push(row(t,false));for(const k of t.kids)rows.push(row(k,true))}
  $('list').replaceChildren(...rows);$('ch').textContent='댓글 '+n;
  const wait=[...jobs.values()].some(p=>p===cur)||[...S.cm.values()].some(c=>c.p===cur&&c.at>now());
  $('typing').textContent=wait?'누가 답글 쓰는 중…':'';markSeen();
}
function drawTo(){const f=toId&&findC(toId);$('to').hidden=!f;if(f){const b=el('button','','취소');b.onclick=()=>{toId=null;drawTo()};$('to').replaceChildren((f.c.me?'내 댓글':f.c.n)+'에게 답글',b)}}
const grow=()=>{const c=$('c');c.style.height='44px';if(c.value)c.style.height=Math.min(140,c.scrollHeight+2)+'px'};
$('c').oninput=()=>{draft.set(cur,$('c').value);grow()};
$('f').onsubmit=async e=>{
  e.preventDefault();const t=$('c').value.trim(),p=cur;if(!t||!db||!p)return;
  const f=toId&&findC(toId),id='c'+now().toString(36)+Math.random().toString(36).slice(2,6);
  const c={id,p,me:true,t,at:now(),to:f?f.c.id:null,root:f?f.root:null,st:'wait'};
  $('c').value='';draft.set(p,'');grow();toId=null;drawTo();
  S.cm.set(id,c);jobs.set(id,p);refresh();
  try{await putC(c)}catch{S.cm.delete(id);jobs.delete(id);draft.set(p,t);if(cur===p){$('c').value=t;grow()}toast('댓글 저장이 안 됐어. 다시 등록해줘');refresh();return}
  answer(id)};
const putC=c=>{const{id,fresh,...d}=c;return save('cmt/'+id,()=>clone(d))};
let line=Promise.resolve();
// 답글: 댓글을 바로 보내면 통로가 답글 작업을 깨운다. 답글이 올 때까지 자주 확인한다.
const WAITMS=8*6e4,failed=new Set,hasReply=id=>[...S.cm.values()].some(x=>x.to===id&&!x.me);
async function answer(id){
  const c=S.cm.get(id),first=c.st==='wait'&&now()-c.at<20000&&!failed.has(id);
  jobs.set(id,c.p);failed.delete(id);refresh();
  try{
    if(!first){c.st='wait';await putC(c)} // 다시 보내면 통로가 한 번 더 깨운다
    await simsim.sync();
    // 보내는 중에 다른 확인이 먼저 돌고 있었으면 한 번 더 보낸다
    if(simsim.pending('cmt/'+id))await simsim.sync();
  }catch{jobs.delete(id);refresh();toast('댓글은 저장됨. 인터넷이 되면 보낼게');return}
  if(simsim.wake!=='ok'){jobs.delete(id);failed.add(id);refresh();toast(simsim.wake==='none'?'댓글 남김. 답글은 다음 보충 때 달림: '+simsim.next():'답글 부르기 실패. 답글 다시 받기를 눌러줘');return}
  simsim.watch(now()+WAITMS);
  setTimeout(()=>{if(jobs.delete(id))refresh()},WAITMS);
}
// 답글이 다 도착한 댓글은 기다림을 끝낸다. 먼저 온 짧은 답글 뒤에 찾아보고 쓴 답글이 더 올 수 있다
function settle(){for(const id of [...jobs.keys()])if(S.cm.get(id)?.st==='ok')jobs.delete(id);if(!jobs.size)simsim.unwatch()}
// 앱을 다시 열었거나 뒤늦게 보내진 댓글도 이어서 기다린다
function track(){if(simsim.wake!=='ok'&&simsim.wake)return;let n=0;
  for(const c of S.cm.values()){const left=c.at+WAITMS-now();if(c.me&&c.st==='wait'&&left>0&&!jobs.has(c.id)&&!failed.has(c.id)&&!simsim.pending('cmt/'+c.id)){jobs.set(c.id,c.p);n++;simsim.watch(c.at+WAITMS);setTimeout(()=>{if(jobs.delete(c.id))refresh()},left)}}
  if(n)refresh()}
// 시간이 된 답글을 하나씩 보여준다.
function reveal(){clearTimeout(revealTimer);const n=now(),f=[...S.cm.values()].map(c=>c.at).filter(t=>t>n);if(f.length)revealTimer=setTimeout(refresh,Math.min(...f)-n+20)}

// ---- 새 글은 정해진 시각에 드라이브로 들어온다
function pump(){drawStat()}

// ---- 내 취향, 내 댓글
function drawTaste(){
  const b=$('tb'),sec=(h,note,items)=>{b.append(el('h2','',h));if(!items.length)b.append(el('p','p',note));else{const c=el('div','chips');c.append(...items);b.append(c)}};
  b.replaceChildren();const v=Object.values(S.rec),f=k=>v.filter(r=>r.vote===k).length;
  b.append(el('p','p',`읽은 글 ${v.filter(r=>r.read).length}개, 추천 ${f('up')}개, 비추천 ${f('down')}개`));
  const chip=t=>{const o=T.tag[t],s=el('span','',t+' ');s.append(el('b','',(T.score(o)>0?'+':'')+fmt(T.score(o))));return s};
  sec('좋아하는 주제','아직 없음. 재밌는 글에 추천을 누르면 여기 쌓임',T.like.map(chip));
  sec('덜 나오는 주제','없음',T.less.map(chip));
  const un=(k,t,n)=>{const x=el('button','',t+' 제외 풀기');x.onclick=()=>{S.taste.allow={...S.taste.allow,[k+':'+t]:n};saveTaste();retaste();refresh();toast(`'${t}' 다시 나옴`);pump()};return x};
  sec('제외된 주제','없음. 같은 주제에 비추천이 2번 쌓이면 제외됨',[...T.exCats.map(c=>un('c',c,T.cat[c].down)),...T.exTags.map(t=>un('t',t,T.tag[t].down))]);
  const w=S.taste.wants.filter(w=>!w.done);if(w.length)sec('더 써 달라고 한 주제','',w.map(w=>el('span','',w.t)));
  if(S.taste.note){b.append(el('h2','','밤마다 정리한 메모'),el('p','p',S.taste.note))}
}
function drawMine(){
  const g={};for(const c of shown())(g[c.p]??=[]).push(c);
  const L=Object.entries(g).filter(([p,l])=>S.idx.has(p)&&l.some(c=>c.me)).map(([p,l])=>({p,l:l.sort((a,b)=>a.at-b.at)})).sort((a,b)=>b.l[b.l.length-1].at-a.l[a.l.length-1].at);
  $('mb').replaceChildren(...L.slice(0,100).map(({p,l})=>{const nw=l.filter(c=>!c.me&&c.at>(S.rec[p]?.seen||0)),last=l.filter(c=>!c.me).pop(),me=l.filter(c=>c.me).pop();
    const a=el('a','row');a.href='#p-'+p;a.onclick=()=>{toComments=true};const b=el('b','',S.idx.get(p).title+' ');if(nw.length)b.append(el('span','badge','새 답글 '+nw.length));
    a.append(b,el('div','','나: '+me.t.slice(0,80)));if(last)a.append(el('div','p',last.n+': '+last.t.slice(0,100)));const s=el('small');s.append(el('span','',when(l[l.length-1].at)));a.append(s);return a}));
  if(!L.length)$('mb').append(el('div','empty','아직 단 댓글이 없음. 글 읽다가 한마디 남겨봐'));
}

// ---- 새로고침: 글 목록을 서버에서 다시 받는다. 읽음, 추천, 테마는 건드리지 않는다.
let loading=false,lost=false,listen=()=>{},known=null;
const PULL=56;
function pullTo(y,text,on){const v=$('vList');v.style.transform=y?`translateY(${y}px)`:'';$('pr').hidden=!y;$('pr').className=on?'on':'';$('pr').lastElementChild.textContent=text;$('pr').firstElementChild.style.opacity=Math.min(1,y/PULL)}
async function reload(){
  if(loading)return;if(!db||!S.ready.idx){pullTo(0,'');return toast('아직 글을 불러오는 중. 잠깐 뒤에 다시 해줘')}
  loading=true;$('vList').classList.add('back');pullTo(PULL,'새 글 불러오는 중…',true);$('pr').classList.add('spin');$('re').classList.add('spin');$('re').disabled=true;
  let msg,timer;
  try{
    const[s]=await Promise.all([Promise.race([db.collection('idx').get(),new Promise((_,j)=>{timer=setTimeout(()=>j(Error('timeout')),12000)})]),new Promise(r=>setTimeout(r,600))]);
    if(s.metadata.fromCache)throw Error('offline');
    for(const d of s.docs)if(!pend['idx/'+d.id])S.idx.set(d.id,{tags:[],...d.data(),id:d.id});
    if(lost){lost=false;listen()}
    const n=posts().filter(p=>!known.has(p.id)).length;known=new Set(S.idx.keys());
    msg=n?`새 글 ${n}개 올라옴`:'새로 올라온 글은 아직 없음';
    limit=40;
  }catch(e){console.warn('reload',e?.code,e?.message);msg='새로고침 못 함. 연결 확인하고 다시 해줘'}
  clearTimeout(timer);loading=false;$('re').classList.remove('spin');$('re').disabled=false;pullTo(0,'');
  retaste();if(!$('vList').hidden){drawList();scrollTo(0,0)}toast(msg);pump();
}
$('re').onclick=reload;

// ---- 화면 전환과 갱신
function retaste(){T=tasteOf(posts(),S.rec,S.taste)}
let raf=0;function refresh(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;retaste();drawBadge();reveal();
  if(!$('vList').hidden)drawList();else if(!$('vTaste').hidden)drawTaste();else if(!$('vMine').hidden)drawMine();else if(cur){drawHead();drawComments()}})}
// 방문 기록: 칸마다 번호를 붙여 게시판 안에서만 앞뒤로 오가고, 보던 위치를 기억한다.
let at=0,top=0,goalY=0;const posY=[];
try{history.scrollRestoration='manual'}catch{}
const keepY=()=>{posY[at]=scrollY};
function visit(){
  const i=history.state?.i;goalY=0;
  if(i==null){if(visit.on){at++;top=at;posY.length=at}visit.on=true;history.replaceState({i:at},'')}
  else{at=i;top=Math.max(top,at);visit.on=true;goalY=posY[at]||0}
}
addEventListener('click',keepY,true);
addEventListener('popstate',()=>{if(history.state?.i!=null)keepY()});
let pulling=false;
{ // 맨 위에서 아래로 당기기. 화면이 먼저 움직이지 않게 막아야 해서 passive를 끈다.
  let t0=null,d=0;
  const end=go=>{const was=pulling;t0=null;pulling=false;if(!was)return;$('vList').classList.add('back');if(go&&d>=PULL)reload();else pullTo(0,'');d=0};
  addEventListener('touchstart',e=>{
    end(false);if(e.touches.length>1||loading||$('vList').hidden||scrollY>0||(visualViewport?.scale||1)>1.01||e.target.closest?.('input'))return;
    t0={x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true});
  addEventListener('touchmove',e=>{
    if(!t0)return;if(e.touches.length>1)return end(false);
    const x=e.touches[0].clientX-t0.x,y=e.touches[0].clientY-t0.y;
    if(!pulling){
      if(y<0||Math.abs(x)>=12&&Math.abs(x)>y||!$('sw').hidden){t0=null;return}
      if(y<=Math.abs(x)*1.2)return;
      if(e.cancelable)e.preventDefault();
      if(y<12)return;pulling=true;$('vList').classList.remove('back')}
    if(e.cancelable)e.preventDefault();
    d=Math.max(0,Math.min(90,(y-12)*.5));pullTo(d,d>=PULL?'놓으면 새로고침':'당겨서 새로고침',d>=PULL)},{passive:false});
  addEventListener('touchend',()=>end(true),{passive:true});
  addEventListener('touchcancel',()=>end(false),{passive:true});
}
{ // 옆으로 밀기. 방향은 가로나 세로가 확실해질 때까지 기다렸다 정한다. 안드로이드가 끝에서 가져간 손동작은 touchcancel로 끝나서 두 번 가지 않는다.
  const sw=$('sw'),NEED=60,sel=()=>String(getSelection());let t0=null,dir=0,d=0;
  const back=()=>{ // 앞 기록이 없거나 기록 이동이 안 먹히면 목록으로 간다
    if(at<1){location.hash='list';return}
    let moved=false;const f=()=>{moved=true};addEventListener('popstate',f,{once:true});history.go(-1);
    setTimeout(()=>{removeEventListener('popstate',f);if(!moved&&$('vList').hidden)location.hash='list'},500)};
  const stop=()=>{t0=null;dir=0;d=0;sw.hidden=true};
  addEventListener('touchstart',e=>{
    stop();const t=e.touches[0];
    if(e.touches.length>1||t.clientX>innerWidth-24||(visualViewport?.scale||1)>1.01||e.target.closest?.('#tabs,input,textarea,.drag,.hnd'))return;
    t0={x:t.clientX,y:t.clientY,s:sel()}},{passive:true});
  addEventListener('touchmove',e=>{
    if(!t0)return;if(e.touches.length>1||pulling)return stop();
    const x=e.touches[0].clientX-t0.x,y=e.touches[0].clientY-t0.y;
    if(!dir){
      const ax=Math.abs(x),ay=Math.abs(y);if(Math.max(ax,ay)<12)return;
      if(ay>ax*1.2&&ay>16||sel()!==t0.s)return stop();
      if(ax<ay*1.5)return;
      if(x>0?at<1&&!$('vList').hidden:at>=top)return stop();
      dir=x>0?1:-1;sw.className=dir<0?'fw':'';sw.hidden=false}
    d=Math.abs(x)<Math.abs(y)*1.5?0:Math.max(0,x*dir);sw.style.transform=`translateX(${dir*(Math.min(d,130)*.6-48)}px)`;sw.classList.toggle('on',d>=NEED)},{passive:true});
  addEventListener('touchend',()=>{const go=dir&&d>=NEED?-dir:0;stop();if(go){keepY();go<0?back():history.go(go)}},{passive:true});
  addEventListener('touchcancel',stop,{passive:true});
}
function route(){
  const h=location.hash.slice(1),v=h.startsWith('p-')?'vPost':h==='taste'?'vTaste':h==='mine'?'vMine':h==='set'?'vSet':h==='order'?'vOrd':'vList';
  if(!$('vList').hidden&&v!=='vList')scrollY0=scrollY;
  for(const i of['vList','vPost','vTaste','vMine','vSet','vOrd'])$(i).hidden=i!==v;
  $('re').hidden=v!=='vList';
  if(v==='vPost'){const id=h.slice(2);if(!S.ready.idx)return;if(!S.idx.has(id)){location.hash='list';return}if(cur!==id)scrollTo(0,0);openPost(id)}
  else{cur=null;clearTimeout(readTimer);readTimer=0;retaste();if(v==='vList'){drawList();scrollTo(0,scrollY0)}else{if(v==='vTaste')drawTaste();else if(v==='vMine')drawMine();else if(v==='vOrd')drawOrder();scrollTo(0,goalY)}}
}
addEventListener('hashchange',()=>{visit();route()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
$('home').onclick=()=>{if(!$('vList').hidden)scrollTo(0,0);location.hash='list'};$('goMine').onclick=()=>location.hash='mine';$('goTaste').onclick=()=>location.hash='taste';$('goSet').onclick=()=>location.hash='set';
$('q').oninput=()=>{query=$('q').value;limit=40;drawList()};
$('rnd').onclick=()=>{const u=unreadOf(posts(),S.rec,T);if(!u.length)return toast('안 읽은 글이 없음');location.hash='p-'+u[Math.floor(Math.random()*u.length)].id};
const moreSeen=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)&&!$('more').hidden){limit+=40;drawList()}},{rootMargin:'600px'});moreSeen.observe($('more'));

async function start(){
  drawConn();simsim.onstate=()=>{drawConn();drawStat();track()};
  if(window.top!==window){framed();return}
  if(!simsim.conn)return setup();
  visit();route();
  try{db=await simsim.start()}catch(e){console.warn('start',e?.code,e?.message);$('stat').replaceChildren(el('span','',simsim.state==='key'?'연결 열쇠가 맞지 않음. 연결 화면을 다시 열어줘':simsim.state==='old'?'구글 통로 코드가 이 앱과 다름. 받은 통로 코드로 바꿔 다시 배포해줘':'글을 불러오지 못함. 연결 확인하고 다시 해줘'));const b=el('button','retry','다시 시도');b.onclick=()=>location.reload();$('stat').append(b);return}
  const late=setTimeout(()=>{if(!S.ready.idx)$('stat').textContent='글을 불러오는 데 오래 걸림. 연결을 확인해줘'},10000);
  const dead=()=>{lost=true;$('stat').textContent='게시판 연결이 끊겼음. 새로고침을 눌러줘'};
  const ok=(k,s)=>{if(!s.metadata.fromCache&&!S.ready[k]){S.ready[k]=true;if(k==='idx'){clearTimeout(late);known??=new Set(S.idx.keys());route()}pump()}};
  let off=[];listen=()=>{for(const f of off)try{f()}catch{}off=[
  db.collection('idx').onSnapshot(s=>{for(const d of s.docChanges()){if(d.type==='removed')S.idx.delete(d.doc.id);else if(!pend['idx/'+d.doc.id])S.idx.set(d.doc.id,{tags:[],...d.doc.data(),id:d.doc.id})}ok('idx',s);refresh()},dead),
  db.collection('rec').onSnapshot(s=>{for(const d of s.docChanges()){if(pend['rec/'+d.doc.id])continue;if(d.type==='removed')delete S.rec[d.doc.id];else S.rec[d.doc.id]=clone(d.doc.data())}retaste();ok('rec',s);refresh()},dead),
  db.collection('cmt').onSnapshot(s=>{for(const d of s.docChanges()){if(pend['cmt/'+d.doc.id])continue;if(d.type==='removed')S.cm.delete(d.doc.id);else S.cm.set(d.doc.id,{...clone(d.doc.data()),id:d.doc.id,fresh:S.cm.get(d.doc.id)?.fresh??d.doc.data().at>now()-6e4})}settle();refresh()},dead),
  db.doc('meta/taste').onSnapshot(s=>{if(!pend['meta/taste']&&s.exists)S.taste={hint:{},allow:{},wants:[],...clone(s.data())};retaste();ok('taste',s);refresh()},dead),
  db.doc('meta/skip').onSnapshot(s=>{if(!pend['meta/skip'])S.skip=s.exists?clone(s.data()):{};ok('skip',s)},dead),
  db.doc('meta/ui').onSnapshot(s=>{if(!pend['meta/ui']&&s.exists){const u=s.data();setTheme(u.theme);my=Array.isArray(u.cats)?u.cats.filter(c=>typeof c==='string'):[];drawTabs();drawOrder()}},()=>{})]};listen();
  S.ready.ai=true;
}
// ---- 연결: 통로 주소와 열쇠는 이 기기에만 저장한다
function drawConn(){
  const b=$('cb');b.replaceChildren(el('p','p',!simsim.conn?'아직 연결 안 됨':simsim.state==='key'?'연결이 풀렸음. 연결 주소를 다시 넣어줘':simsim.last?'내 구글 드라이브와 연결됨. 마지막으로 맞춘 시각 '+hhmm(new Date(simsim.last)):'연결 확인 중'));
  if(simsim.conn&&simsim.state!=='key'){b.append(el('p','p','답글은 댓글을 달면 만들기 시작하고, 새 글은 하루 네 번 들어옴. 다음은 '+simsim.next()))}
  const o=simsim.old();if(o){const a=el('a','','원래 게시판 열기');a.href=o;a.target='_blank';a.rel='noopener noreferrer';const p=el('p','p','답글을 바로 받고 싶을 때는 ');p.append(a);b.append(p)}
}
// 다른 페이지 안에 갇혀 열리면 기록이 따로 저장되니, 창 전체로 다시 열게 한다
function framed(){
  document.body.dataset.setup='';$('setup').hidden=false;$('cf2').hidden=true;const c=simsim.conn,a=el('a','go','창 전체로 열기');
  a.href=location.pathname+(c?'#u='+encodeURIComponent(c.u)+'&k='+c.k:'');a.target='_top';a.style.cssText='display:inline-block;padding:12px 24px;text-decoration:none';$('setup').append(a);
}
function setup(){
  document.body.dataset.setup='';const o=simsim.old();
  // 아직 연결 전이면, 전에 넣어 둔 게시판 링크로 계속 열리게 한다
  if(o&&matchMedia('(display-mode: standalone)').matches&&!location.hash){location.replace(o);return}
  $('setup').hidden=false;
}
for(const f of[$('cf'),$('cf2')])f.onsubmit=e=>{e.preventDefault();if(!simsim.take(f.elements[0].value.trim()))return toast('연결 주소가 아님. 연결 화면의 심심이 앱 열기 단추 주소를 넣어줘');location.hash='';location.reload()};
let ask=null;const inst=()=>{$('inst').hidden=!ask};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;inst()});
$('inst').onclick=()=>{ask?.prompt();ask=null;inst()};
addEventListener('appinstalled',()=>toast('설치됨. 앱 목록에서 심심이를 열어줘'));
// 새 화면이 나오면 읽는 중이 아닐 때 스스로 바꿔 끼운다
const sw=navigator.serviceWorker,born=now();let newer=false;
const renew=()=>{if(newer&&!jobs.size&&!$('c').value&&(document.hidden||now()-born<8000||!$('vList').hidden&&scrollY<200)){newer=false;location.reload()}};
if(sw?.controller)sw.addEventListener('controllerchange',()=>{newer=true;renew()});
sw?.register('sw.js').then(r=>document.addEventListener('visibilitychange',()=>{if(document.hidden)renew();else r.update().catch(()=>{})})).catch(()=>{});
addEventListener('hashchange',()=>setTimeout(renew,50));
start();
}
