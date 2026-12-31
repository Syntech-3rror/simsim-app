// 저장소: 이 기기(IndexedDB)에 먼저 저장하고, 내 구글 드라이브 통로와 맞춘다.
// 통로 주소와 열쇠, 게시판 내용은 이 파일에 없다. 연결할 때 이 기기에만 저장된다.
const simsim=(()=>{
  const CONN='simsim-conn',ls={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
  const okUrl=u=>/^https:\/\/script\.google\.com\/macros\/(u\/\d+\/)?s\/[\w-]{20,200}\/exec$/.test(u)||/^http:\/\/localhost:\d+\/exec$/.test(u)&&location.hostname==='localhost';
  // 연결 주소는 #u=통로&k=열쇠 꼴이다. # 뒤는 서버로 가지 않는다.
  function take(s){const h=String(s).split('#')[1]||'',p=new URLSearchParams(h),u=p.get('u'),k=p.get('k');if(!u||!okUrl(u)||!/^\w{32,128}$/.test(k||''))return false;ls.set(CONN,JSON.stringify({u,k}));return true}
  let conn=null;
  const load=()=>{try{conn=JSON.parse(ls.get(CONN))}catch{}return conn};
  const linked=()=>/^#(.*&)?u=/.test(location.hash);
  if(linked()){take(location.href);history.replaceState(null,'',location.pathname)}
  addEventListener('hashchange',e=>{if(linked()){e.stopImmediatePropagation();take(location.href);history.replaceState(null,'',location.pathname);location.reload()}});
  load();

  // 기기 안 저장
  const req=r=>new Promise((y,n)=>{r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
  let idb=null;
  const open=()=>idb??=new Promise((y,n)=>{const r=indexedDB.open('simsim',1);r.onupgradeneeded=()=>{for(const s of['docs','kv','img'])r.result.createObjectStore(s)};r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
  const get=async(s,k)=>req((await open()).transaction(s).objectStore(s).get(k));
  const write=async(s,list)=>{const t=(await open()).transaction(s,'readwrite'),o=t.objectStore(s);for(const[k,v]of list)o.put(v,k);return new Promise((y,n)=>{t.oncomplete=()=>y();t.onerror=t.onabort=()=>n(t.error||Error('저장 안 됨'))})};
  const mem=new Map,subs=new Set; // 글 본문(post/)을 뺀 문서는 메모리에도 둔다
  const clone=o=>JSON.parse(JSON.stringify(o));
  const readDoc=async p=>p.startsWith('post/')?get('docs',p):mem.get(p);
  async function put(list){await write('docs',list);for(const[p,v]of list)if(!p.startsWith('post/'))mem.set(p,v)}

  // 통로와 맞추기
  let last=0,busy=null,again=false,timer=0,state='wait',wake='',watchEnd=0,watchFrom=0,watchTimer=0,lastFull=0,phase='',busyAt=0,cfg={imgs:{},cats:[]};
  async function call(body,ms=60000){
    const c=new AbortController,t=setTimeout(()=>c.abort(),ms);
    try{const r=await fetch(conn.u,{method:'POST',body:JSON.stringify({k:conn.k,...body}),redirect:'follow',credentials:'omit',signal:c.signal});
      const j=JSON.parse(await r.text());if(!j.ok||body.a==='sync'&&!Array.isArray(j.packs))throw Object.assign(Error(j.why||j.code||j.error||'답 모양이 다름'),{code:j.code||'old'});return j}finally{clearTimeout(t)}}
  // 받은 변경을 합친다. d는 문서 전체(나중 것이 남음), patch는 바뀐 칸만.
  async function apply(ops){
    const next=new Map;
    for(const o of ops){
      const old=next.get(o.p)??await readDoc(o.p);
      if(o.patch){const late=old&&old.t>o.t;next.set(o.p,{t:late?Date.now():o.t,d:{...(old?.d||{}),...clone(o.patch)},...(old?.q||late&&!/^(idx|post)\//.test(o.p)?{q:1}:{})})}
      else if(!old||o.t>old.t)next.set(o.p,{t:o.t,d:clone(o.d)})}
    if(next.size){await put([...next]);emit([...next.keys()])}
    return next.size;
  }
  function emit(paths){for(const s of subs){const hit=paths.filter(s.match);if(hit.length)s.fire(hit)}}
  function setCfg(c){cfg={...cfg,...c,imgs:{...cfg.imgs,...c.imgs}};Object.assign(IMGS,cfg.imgs);if(cfg.cats?.length)CATS.splice(0,CATS.length,...cfg.cats)}
  const toBlob=(b,type)=>{const s=atob(b),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return new Blob([a],{type})};
  const say=p=>{if(phase!==p){phase=p;simsim.onstate?.()}}; // 화면에 '확인 중', '받는 중'을 보여 준다
  async function once(){
    if(Date.now()-last>6e4)say('check');
    const kv=await get('kv','sync')||{since:0,rev:-1,have:[]};
    const out={};for(const[p,v]of mem)if(v.q)out[p]={t:v.t,d:v.d};
    // 댓글을 보낼 때는 묶음 찾기를 미뤄 답글 작업을 먼저 깨우고, 자주 확인할 때는 최근 묶음만 찾는다. 전부 찾기는 1분에 한 번이면 된다.
    const ask=Object.values(out).some(v=>v.d.me&&v.d.st==='wait'),full=!ask&&Date.now()-lastFull>6e4;
    const r=await call({a:'sync',since:ask?Date.now()+6e4:full?Math.max(0,kv.since-2*864e5):Date.now()-6e5,rev:kv.rev,changes:out});
    if(full)lastFull=Date.now();if(ask)soon(300);
    const sent=[];for(const p in out){const v=mem.get(p);if(v.t===out[p].t)sent.push([p,{t:v.t,d:v.d}])}
    if(sent.length)await put(sent);
    if(r.wake)wake=r.wake;else if(sent.some(([p,v])=>v.d.me&&v.d.st==='wait'))wake='none';
    if(r.mine)await apply(Object.entries(r.mine).map(([p,v])=>({p,t:v.t,d:v.d})));
    kv.rev=r.rev;last=Date.now();
    const have=new Set(kv.have),fresh=r.packs.filter(p=>!have.has(p.id)).sort((a,b)=>a.at-b.at);let n=0;
    if(fresh.length)say('get');
    // 묶음은 네 개씩 함께 받고, 합치는 것은 순서대로 한다
    const got=[];let next=0;const pull=async()=>{const i=next++;try{return(await call({a:'pack',id:fresh[i].id},120000)).pack}finally{if(next<fresh.length)start()}};
    const start=()=>{const i=next;got[i]=pull();got[i].catch(()=>{})};
    for(let i=0;i<Math.min(4,fresh.length);i++)start();
    for(const[i,f]of fresh.entries()){
      let pack;try{pack=await got[i]}catch(e){if(e.code==='error'||e.code==='pack')continue;throw e} // 깨진 묶음 하나 때문에 나머지가 막히지 않게 한다
      if(pack.cfg){setCfg(pack.cfg);await write('kv',[['cfg',cfg]])}
      if(pack.img){const ks=Object.entries(pack.img);await write('img',ks.map(([k,v])=>[k,toBlob(v.b,v.type)]));for(const[k]of ks)waiting.get(k)?.()}
      if(pack.ops){n+=await apply(pack.ops)}
      have.add(f.id);kv.have=[...have];kv.since=Math.max(kv.since,f.at);await write('kv',[['sync',kv]])}
    await write('kv',[['sync',kv]]);
    if([...mem.values()].some(v=>v.q))soon(1500);
    return n;
  }
  function sync(){
    // 폰이 앱을 재워서 멈춘 채 남은 확인은 버리고 새로 한다
    if(busy&&Date.now()-busyAt<18e4){again=true;return busy}
    busyAt=Date.now();const run=once().then(n=>{state='ok';return n},e=>{state=e.code==='key'||e.code==='old'?e.code:'off';throw e}).finally(()=>{if(busy!==run)return;busy=null;phase='';simsim.onstate?.();if(again){again=false;soon(200)}});
    return busy=run;
  }
  const soon=ms=>{clearTimeout(timer);timer=setTimeout(()=>sync().catch(()=>{}),ms)};

  // 답글을 기다리는 동안만 자주 확인한다. 화면을 끄면 쉬고, 다시 켜면 이어서 본다.
  function watch(until){if(until&&Date.now()>watchEnd)watchFrom=Date.now();watchEnd=Math.max(watchEnd,until);clearTimeout(watchTimer);
    if(Date.now()>watchEnd||document.hidden)return;
    watchTimer=setTimeout(()=>sync().catch(()=>{}).finally(()=>watch(0)),Date.now()-watchFrom<12e4?1500:5000)}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()<watchEnd)sync().catch(()=>{}).finally(()=>watch(0))});

  // 화면 코드가 쓰는 db 모양
  const gone=v=>!!v?.d?.gone; // 게시판에서 지운 글
  const snap=(p,v)=>({id:p.split('/')[1],exists:!!v&&!gone(v),data:()=>v&&v.d});
  const colDocs=n=>[...mem].filter(([p,v])=>p.startsWith(n+'/')&&!gone(v)).map(([p,v])=>snap(p,v));
  function listen(match,make,cb){const s={match,fire:ps=>cb(make(ps))};subs.add(s);queueMicrotask(()=>cb(make(null)));return()=>subs.delete(s)}
  const db={
    doc:p=>({
      get:async()=>{let v=await readDoc(p);if(!v&&busy){await busy.catch(()=>{});v=await readDoc(p)}return snap(p,v)},
      set:async d=>{const old=mem.get(p);await put([[p,{t:Math.max(Date.now(),(old?.t||0)+1),d:clone(d),q:1}]]);soon(1500)},
      onSnapshot:cb=>listen(q=>q===p,()=>({...snap(p,mem.get(p)),metadata:{fromCache:false}}),cb)}),
    collection:n=>({
      get:async()=>{const t=busy;if(t)await t.catch(()=>{});lastFull=0;await sync();return{docs:colDocs(n),metadata:{fromCache:false}}},
      onSnapshot:cb=>listen(q=>q.startsWith(n+'/'),ps=>({docChanges:()=>(ps?ps.map(p=>snap(p,mem.get(p))):colDocs(n)).map(doc=>({type:doc.exists?'modified':'removed',doc})),metadata:{fromCache:false}}),cb)})};

  // 이미지: 기기에 있으면 바로, 아직 안 왔으면 올 때까지 기다린다
  const waiting=new Map,urls=new Map;
  async function img(k){
    if(urls.has(k))return urls.get(k);
    let b=await get('img',k);
    if(!b){await new Promise(y=>{const f=waiting.get(k);waiting.set(k,()=>{f?.();y()})});b=await get('img',k)}
    if(!urls.has(k))urls.set(k,URL.createObjectURL(b));return urls.get(k);
  }
  const TIMES=[[7,41],[12,41],[18,41],[23,0]];
  return{take,img,sync,watch,unwatch(){watchEnd=0;clearTimeout(watchTimer)},get wake(){return wake},pending:p=>!!mem.get(p)?.q,get conn(){return conn},get state(){return state},get phase(){return phase},get last(){return last},
    // 한국 시간으로 다음 보충 시각
    next(){const k=new Date(Date.now()+9*36e5),m=k.getUTCHours()*60+k.getUTCMinutes(),t=TIMES.find(([h,n])=>h*60+n>m)||TIMES[0];return(t[0]<12?'아침 ':t[0]<17?'낮 ':t[0]<21?'저녁 ':'밤 ')+(t[0]%12||12)+'시'+(t[1]?' '+t[1]+'분':'')},
    old(){const id=ls.get('simsimi-board');return id&&/^\w{22}$/.test(id)?'https://claude.ai/artifact/'+id:''},
    async start(){
      if(!load())return null;
      const s=(await open()).transaction('docs').objectStore('docs');
      const[ks,vs]=await Promise.all([req(s.getAllKeys()),req(s.getAll())]);ks.forEach((p,i)=>{if(!p.startsWith('post/'))mem.set(p,vs[i])});
      const c=await get('kv','cfg');if(c)setCfg(c);
      navigator.storage?.persist?.().catch(()=>{});
      const first=sync();first.catch(()=>{});
      if(!c)await first; // 처음 한 번은 글이 와야 보여 줄 게 있다
      addEventListener('online',()=>soon(300));
      document.addEventListener('visibilitychange',()=>{if(document.hidden){if([...mem.values()].some(v=>v.q))sync().catch(()=>{})}else if(Date.now()-last>5*6e4)soon(100)});
      return db;
    }};
})();
