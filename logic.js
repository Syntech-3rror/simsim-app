// 취향과 남은 글 수 계산. 분류 이름은 내 드라이브에서 온다.
const CATS=[];
const GOAL=50,EXGOAL=10,CATMIN=5,SKIPMS=12*36e5;
const norm=s=>String(s??'').toLowerCase().replace(/[\s·.,!?~'"“”‘’()[\]…:;-]/g,'');

// 추천 +1, 비추천 -1, 댓글에서 드러난 관심은 0.5씩만.
function tasteOf(idx,recs,ts){
  const tag={},cat={},seenEx=[],get=(o,k)=>o[k]??={up:0,down:0,hint:0};
  for(const p of idx){const v=recs[p.id]?.vote;if(!v)continue;
    for(const t of new Set(p.tags))get(tag,t)[v]++;
    get(cat,p.cat)[v]++;
    if(p.ex&&v==='down')seenEx.push(...p.tags,p.cat)}
  // 'c:분류' 꼴은 큰 분류에 대한 관심이다.
  for(const[t,h]of Object.entries(ts.hint||{}))if(t.startsWith('c:'))get(cat,t.slice(2)).hint=h;else get(tag,t).hint=h;
  const allow=ts.allow||{};
  // 직접 푼 주제는 그 뒤로 비추천이 다시 쌓여야 제외된다.
  const exTags=Object.keys(tag).filter(t=>tag[t].down-(allow['t:'+t]||0)>=2);
  const exCats=Object.keys(cat).filter(c=>{const d=cat[c].down-(allow['c:'+c]||0);return d>=5&&d>=2*cat[c].up+1});
  const score=o=>o.up-o.down+o.hint;
  const sorted=Object.keys(tag).filter(t=>!exTags.includes(t)).sort((a,b)=>score(tag[b])-score(tag[a]));
  return{tag,cat,exTags,exCats,score,avoid:[...new Set(seenEx)],
    like:sorted.filter(t=>score(tag[t])>0),less:sorted.filter(t=>score(tag[t])<0).reverse()};
}
const hiddenBy=(p,T)=>T.exCats.includes(p.cat)||p.tags.some(t=>T.exTags.includes(t));
const unreadOf=(idx,recs,T)=>idx.filter(p=>!recs[p.id]?.read&&!hiddenBy(p,T));
const skipped=(skip,c,at=Date.now())=>at-(skip?.[c]?.at||0)<SKIPMS;
function needOf(idx,recs,T,skip,at){
  const u=unreadOf(idx,recs,T).filter(p=>!p.extra),ex=u.filter(p=>p.ex).length,exNeed=Math.max(0,EXGOAL-ex);
  const low=CATS.filter(c=>!T.exCats.includes(c)&&!skipped(skip,c,at)).map(c=>({c,n:CATMIN-u.filter(p=>p.cat===c).length})).filter(o=>o.n>0).sort((a,b)=>b.n-a.n);
  return{need:Math.max(0,GOAL-u.length,exNeed+low.reduce((a,o)=>a+o.n,0)),unread:u.length,ex,exNeed,low};
}
