// 글 속 그림을 데이터로만 그린다. 바깥에서 온 글자는 esc()를 거친 뒤에만 SVG에 들어간다.
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s!=null)e.textContent=s;return e};
const num=v=>Number.isFinite(+v)?+v:0;
const fmt=v=>num(v).toLocaleString('ko-KR',{maximumFractionDigits:2});

// 80x80 칸 안에 그린 그림들. 바닥은 y=80.
const face='<circle cx="40" cy="24" r="17" fill="#fff"/><path fill="#222" stroke="none" d="M33 21h3v4h-3zM44 21h3v4h-3z"/>';
const man=(c,m)=>`<path fill="${c}" d="M14 80q0-37 26-37t26 37z"/>${face}<path fill="none" stroke-width="2" d="${m}"/>`;
const ICON={
man:man('#8fb4e8','M33 31q7 5 14 0'),
sad:man('#b9bec8','M33 34q7-6 14 0'),
shock:man('#f2b705','M37 32a3 3 0 1 0 6 0a3 3 0 1 0-6 0'),
boss:man('#444b5c','M34 32h12')+'<path fill="#c92a2a" stroke-width="2" d="M37 45h6l2 20-5 7-5-7z"/>',
worker:man('#e8893a','M33 31q7 5 14 0')+'<path fill="#f2b705" d="M20 18q20-32 40 0zM16 18h48"/>',
soldier:man('#7a8450','M34 32h12')+'<path fill="#5d6638" d="M22 16q18-26 36 0zM17 16h46"/>',
crowd:'<g transform="translate(-6 16) scale(.8)">'+man('#d98f8f','M34 32h12')+'</g><g transform="translate(24 16) scale(.8)">'+man('#8fb4e8','M33 31q7 5 14 0')+'</g>',
house:'<path fill="#f3e3c3" d="M14 42h52v38H14z"/><path fill="#c9503c" d="M6 44 40 12l34 32z"/><path fill="#7b4a2d" d="M34 56h13v24H34z"/>',
apt:'<path fill="#d5dae3" d="M16 4h48v76H16z"/><path fill="#6f87b8" stroke-width="1.5" d="M23 11h9v9h-9zM36 11h9v9h-9zM49 11h9v9h-9zM23 26h9v9h-9zM36 26h9v9h-9zM49 26h9v9h-9zM23 41h9v9h-9zM36 41h9v9h-9zM49 41h9v9h-9zM23 56h9v9h-9zM49 56h9v9h-9z"/><path fill="#7b4a2d" d="M35 60h11v20H35z"/>',
oldapt:'<path fill="#c9b99a" d="M8 26h64v54H8z"/><path fill="#8b8f86" stroke-width="1.5" d="M15 33h10v8H15zM30 33h10v8H30zM45 33h10v8H45zM15 48h10v8H15zM30 48h10v8H30zM45 48h10v8H45zM15 63h10v8H15zM45 63h10v8H45z"/><path fill="none" stroke-width="2" d="m62 26-4 12 6 8-5 12 5 9"/>',
bank:'<path fill="#e8e3d8" d="M8 30 40 8l32 22zM12 72h56v8H12z"/><path fill="#fff" d="M17 34h9v36h-9zM36 34h9v36h-9zM55 34h9v36h-9z"/>',
factory:'<path fill="#b9a58c" d="M6 80V46l18-12v12l18-12v12h32v34z"/><path fill="#8a6f5a" d="M56 46V14h11v32z"/><path fill="#ddd" stroke-width="2" d="M60 9q-8-6 2-8 8-2 12 5-2 6-14 3z"/>',
tank:'<path fill="#8a5a34" d="M10 14h60v66H10z"/><ellipse cx="40" cy="14" rx="30" ry="8" fill="#a9713f"/><path fill="none" stroke-width="2" d="M10 36h60M10 58h60M28 22v14M52 36v22M30 58v22"/>',
wave:'<path fill="#7a4a1e" d="M2 80V52Q16 8 48 18 70 28 62 44 52 34 44 44q6 24 34 22v14z"/>',
water:'<path fill="#5da3dd" d="M2 80V52Q16 8 48 18 70 28 62 44 52 34 44 44q6 24 34 22v14z"/>',
mountain:'<path fill="#8895a7" d="M2 80 34 14l18 34 9-14 17 46z"/><path fill="#fff" d="m34 14 10 20-8-3-5 6-7-3z"/>',
tent:'<path fill="#5f8a55" d="M4 78 40 22l36 56z"/><path fill="#2f3a2c" d="M31 78 40 44l10 34z"/>',
tree:'<path fill="#7b4a2d" d="M35 50h10v30H35z"/><path fill="#6da35a" d="M40 4q28 6 24 28 0 22-24 22T16 32Q12 10 40 4z"/>',
snow:'<g fill="none" stroke="#4d86b8" stroke-width="5"><path d="M40 12v60M14 27l52 30M66 27 14 57M32 17l8 8 8-8M32 67l8-8 8 8"/></g>',
sun:'<circle cx="40" cy="42" r="19" fill="#f2b705"/><path d="M40 6v10M40 68v10M4 42h10M66 42h10M15 17l7 7M58 60l7 7M65 17l-7 7M22 60l-7 7"/>',
fire:'<path fill="#e8572a" d="M40 4q4 16 16 28 14 22-2 40-14 10-28 0-16-18 0-40 2 8 8 8 8-14 6-36z"/><path fill="#f7c52b" stroke-width="2" d="M40 44q16 18 0 32-16-12 0-32z"/>',
plane:'<path fill="#e9edf3" d="M4 44q30-14 62-10 12 2 10 8-3 6-24 6H16z"/><path fill="#5a7bc0" d="M10 44 4 24h9l12 16zM36 44 22 68h10l22-22z"/>',
car:'<path fill="#c9503c" d="M4 66V48h10l12-18h28l10 18h12v18z"/><path fill="#d3e6f5" stroke-width="2" d="M22 48l9-13h8v13zM44 35h8l8 13H44z"/><circle cx="21" cy="68" r="9" fill="#444"/><circle cx="60" cy="68" r="9" fill="#444"/>',
truck:'<path fill="#e8c547" d="M2 24h46v42H2z"/><path fill="#5a7bc0" d="M48 38h16l12 14v14H48z"/><circle cx="18" cy="69" r="9" fill="#444"/><circle cx="60" cy="69" r="9" fill="#444"/>',
ship:'<path fill="#7b4a2d" d="M6 52h68L62 76H18z"/><path fill="#fff" d="M40 6v42h26zM36 14v34H16z"/>',
rocket:'<path fill="#e9edf3" d="M40 2q18 20 14 54H26Q22 22 40 2z"/><path fill="#c9503c" d="M26 40 12 62l14-4zM54 40l14 22-14-4z"/><circle cx="40" cy="28" r="7" fill="#7fb3de"/><path fill="#f7c52b" d="M32 58h16l-8 20z"/>',
satellite:'<path fill="#5a7bc0" d="M2 30h24v18H2zM54 30h24v18H54z"/><path fill="#dfe3ea" d="M28 22h24v34H28z"/><path d="M10 30v18M18 30v18M62 30v18M70 30v18"/><path fill="none" d="M30 68q10 8 20 0M40 56v12"/>',
earth:'<circle cx="40" cy="44" r="33" fill="#5da3dd"/><path fill="#6da35a" d="M22 18q14-8 22 2-2 10-12 12-4 10-14 6-6-10 4-20zM48 42q16-6 22 4-4 18-18 24-10-12-4-28z"/>',
phone:'<rect x="20" y="4" width="40" height="74" rx="6" fill="#333"/><path fill="#bfe0f5" d="M25 13h30v52H25z"/>',
pc:'<path fill="#444b5c" d="M6 12h68v46H6z"/><path fill="#bfe0f5" d="M12 18h56v34H12z"/><path fill="#999" d="M32 58h16l6 18H26z"/>',
robot:'<path fill="#b8c4d6" d="M16 24h48v36H16z"/><circle cx="30" cy="40" r="5" fill="#5dd0f0"/><circle cx="50" cy="40" r="5" fill="#5dd0f0"/><path d="M40 24V10M30 52h20M26 60v18M54 60v18"/><circle cx="40" cy="8" r="4" fill="#c92a2a"/>',
gamepad:'<path fill="#666f85" d="M16 28h48q14 6 14 34-8 12-20-4H22Q10 74 2 62q0-28 14-34z"/><path stroke="#fff" stroke-width="5" d="M24 36v14M17 43h14"/><circle cx="54" cy="38" r="4" fill="#c92a2a"/><circle cx="62" cy="47" r="4" fill="#f2b705"/>',
money:'<g fill="#9cc79a"><path d="M8 50h56v24H8zM12 38h56v24H12zM16 26h56v24H16z"/></g><circle cx="44" cy="38" r="8" fill="#dff0dd"/>',
coin:'<ellipse cx="40" cy="68" rx="28" ry="9" fill="#d99a14"/><ellipse cx="40" cy="56" rx="28" ry="9" fill="#e8aa1f"/><circle cx="40" cy="30" r="24" fill="#f2b705"/><circle cx="40" cy="30" r="16" fill="none" stroke-width="2"/>',
chart:'<path fill="#fff" d="M8 8h64v66H8z"/><path fill="none" stroke="#2f6fc9" stroke-width="5" d="m16 28 14 12 12-8 22 32"/>',
rise:'<path fill="#fff" d="M8 8h64v66H8z"/><path fill="none" stroke="#c92a2a" stroke-width="5" d="m16 62 14-14 12 6 22-34"/>',
card:'<path fill="#c9503c" d="m10 18 32-9 14 54-32 9z"/><path fill="#fff" d="M36 16h32v54H36z"/><circle cx="52" cy="34" r="9" fill="#c92a2a"/><path fill="#6da35a" d="M40 64q12-18 24 0z"/>',
can:'<path fill="#2f6fc9" d="M24 28h32v50H24z"/><path fill="#f2d21b" d="M24 40h32v20H24z"/><path fill="#c92a2a" d="M30 12h20v16H30z"/><path stroke-width="2" d="M54 16h16M54 20l14 7M54 13l14-7"/>',
cup:'<path fill="#e9f2f7" d="M22 10h36l-5 68H27z"/><path fill="#d9482b" d="M24 28h32l-3 47H27z"/>',
bowl:'<path fill="#f2d88f" d="M8 40q8-12 16-6 8-10 16 0 8-10 16 0 8-6 16 6z"/><path fill="#c9503c" d="M4 40h72q-4 36-24 36H28Q8 76 4 40z"/>',
meal:'<path fill="#dfe3ea" d="M4 30h72v44H4z"/><path fill="#fff" d="M10 36h34v32H10z"/><path fill="#c98a4b" d="M16 50q10-12 22 0-6 12-22 0z"/><path fill="#8fbf6a" d="M50 36h20v14H50z"/><path fill="#f2b705" d="M50 54h20v14H50z"/>',
pizza:'<path fill="#e8aa55" d="M6 22Q40 0 74 22L40 80z"/><path fill="#f7d873" d="M14 28q26-14 52 0L40 72z"/><g fill="#c92a2a" stroke-width="2"><circle cx="30" cy="34" r="5"/><circle cx="50" cy="34" r="5"/><circle cx="40" cy="52" r="5"/></g>',
apple:'<path fill="#8a9a3a" d="M40 24q22-12 30 10 2 30-18 44-12-4-12 0 0-4-12 0Q8 64 10 34q8-22 30-10z"/><path fill="none" d="M40 24q0-12 8-18"/><circle cx="26" cy="46" r="5" fill="#6b4a26" stroke="none"/><circle cx="50" cy="58" r="4" fill="#6b4a26" stroke="none"/>',
bird:'<path fill="#6b5137" d="M12 40q12-22 40-10 14 8 4 22-22 18-42 2z"/><path fill="none" stroke-width="7" d="M50 32 60 10"/><path fill="#8a6a49" d="M54 4h14l10 5-12 5H54z"/><path fill="none" d="M28 58v20h8M42 56v22h8"/><path fill="#fff" stroke="none" d="M61 6h3v3h-3z"/>',
cat:'<path fill="#e0a65a" d="M12 74q-4-30 8-42l-2-20 14 10h16l14-10-2 20q12 12 8 42z"/><path fill="#222" stroke="none" d="M28 40h4v6h-4zM48 40h4v6h-4z"/><path fill="none" stroke-width="2" d="m36 50 4 4 4-4M33 58q4 3 7-4 3 7 7 4M8 48l14 3M8 58l14-2M72 48l-14 3M72 58l-14-2"/>',
gun:'<path fill="#6b7278" d="M4 34h52v10H4zM54 28h18v22H54zM60 50h10l6 22H66z"/><path fill="none" d="M20 44 8 76M20 44l14 32"/>',
note:'<path fill="none" stroke-width="6" d="M28 64V18l34-8v46"/><ellipse cx="20" cy="66" rx="11" ry="8" fill="#5a7bc0"/><ellipse cx="54" cy="58" rx="11" ry="8" fill="#5a7bc0"/>',
speaker:'<path fill="#8f97a5" d="M8 30h18l24-18v58L26 52H8z"/><path fill="none" d="M58 28q10 12 0 26M66 20q18 20 0 42"/>',
clock:'<circle cx="40" cy="42" r="32" fill="#fff"/><path fill="none" stroke-width="4" d="M40 20v22l15 9"/>',
doc:'<path fill="#fff" d="M16 4h36l14 14v60H16z"/><path fill="none" stroke-width="2" d="M24 28h32M24 38h32M24 48h32M24 58h20"/>',
law:'<path fill="#8a5a34" d="m22 14 14-10 22 28-14 10zM46 34l26 30-8 7-26-30z"/><path fill="#6b4426" d="M4 68h38v11H4z"/>',
lock:'<path fill="none" stroke-width="7" d="M24 38V24q0-16 16-16t16 16v14"/><path fill="#f2b705" d="M14 38h52v40H14z"/><circle cx="40" cy="56" r="6" fill="#222"/>',
medal:'<path fill="#c92a2a" d="M22 2h14l8 28H32zM44 2h14L48 30H36z"/><circle cx="40" cy="52" r="24" fill="#f2b705"/><circle cx="40" cy="52" r="15" fill="none" stroke-width="2"/>',
bottle:'<path fill="#6aa7a0" d="M32 4h16v18q14 8 14 22v34H18V44q0-14 14-22z"/><path fill="#fff" d="M18 46h44v18H18z"/>',
brain:'<path fill="#f0a9b4" d="M40 14q-10-10-20 0-14 2-12 16-8 12 4 22 2 16 18 14 6 6 10 0 4 6 10 0 16 2 18-14 12-10 4-22 2-14-12-16-10-10-20 0z"/><path fill="none" stroke-width="2" d="M40 14v52M24 28q8 0 8 8M56 28q-8 0-8 8M22 50q8-6 12 2M58 50q-8-6-12 2"/>',
box:'<path fill="#d3a56b" d="M8 28h64v50H8z"/><path fill="#e6c08c" d="M8 28 18 12h44l10 16z"/><path d="M40 12v16"/>',
question:'<circle cx="40" cy="42" r="34" fill="#f2b705"/><path fill="none" stroke-width="7" d="M28 32q0-14 12-14t12 12q0 8-12 14v6"/><circle cx="40" cy="62" r="4" fill="#222"/>',
bang:'<path fill="#f7c52b" d="m40 2 9 18 20-9-6 21 16 10-18 8 6 21-20-7-7 15-9-15-20 8 7-21L2 42l16-10-7-21 21 9z"/><path stroke-width="7" d="M40 26v18"/><circle cx="40" cy="55" r="3" fill="#222"/>',
stop:'<path fill="#c92a2a" d="M26 6h28l20 20v28L54 74H26L6 54V26z"/><path stroke="#fff" stroke-width="9" d="M20 40h40"/>'
};
const BG={day:['#cfe8f7','#a9c98f'],night:['#26315a','#1a2140'],dusk:['#f6cfa4','#b98d66'],room:['#ffe9a8','#e0bd6c'],snow:['#c9d8e6','#f4f8fb'],pink:['#ffdbe0','#eeb0ba']};
const uw=s=>[...s].reduce((a,c)=>a+(c.charCodeAt(0)>255?1:.58),0);
// 칸 너비에 맞춰 줄을 나눈다. 넘치면 줄이지 않고 글자를 줄임표로 끝낸다.
function wrap(s,max,lines){
  const out=[];let cur='';
  for(let w of String(s).split(/\s+/)){
    while(uw(w)>max){if(cur){out.push(cur);cur=''}let k='';for(const c of w){if(uw(k+c)>max)break;k+=c}out.push(k);w=w.slice(k.length)}
    if(!w)continue;
    if(cur&&uw(cur+' '+w)>max){out.push(cur);cur=w}else cur=cur?cur+' '+w:w;
  }
  if(cur)out.push(cur);
  if(out.length>lines){out.length=lines;out[lines-1]=out[lines-1].slice(0,-1)+'…'}
  return out;
}
function scene(b){
  const it=b.items||[],n=it.length||1,[sky,gr]=BG[b.bg]||BG.day,W=400/n,dark=b.bg==='night',max=Math.min(12,W/15.5);
  const says=it.map(o=>o.say?wrap(o.say,max-1,3):[]),labs=it.map(o=>o.l?wrap(o.l,max,2):[]);
  const sayH=Math.max(0,...says.map(a=>a.length))*18+(says.some(a=>a.length)?24:10),H=sayH+124+34;
  let g=`<path fill="${sky}" d="M0 0h400v${H}H0z"/><path fill="${gr}" d="M0 ${sayH+88}h400v${H-sayH-88}H0z"/>`;
  it.forEach((o,i)=>{const cx=W*i+W/2,k=n>3?.95:1.15,top=sayH+104-80*k;
    g+=`<g transform="translate(${cx-40*k} ${top}) scale(${k})" stroke="#222" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${ICON[Object.hasOwn(ICON,o.s)?o.s:'question']}</g>`;
    if(says[i].length){const w=Math.min(W-6,Math.max(...says[i].map(uw))*14+18),h=says[i].length*18+10;
      g+=`<path fill="#fff" stroke="#222" stroke-width="2" d="M${cx-w/2} 6h${w}v${h}h-${w/2-7}l-7 9-2-9h-${w/2-2}z"/>`+says[i].map((t,j)=>`<text x="${cx}" y="${25+j*18}" text-anchor="middle" font-size="14" font-weight="700" fill="#222">${esc(t)}</text>`).join('')}
    g+=labs[i].map((t,j)=>`<text x="${cx}" y="${sayH+124+j*18}" text-anchor="middle" font-size="15" font-weight="700" fill="${dark?'#fff':'#222'}">${esc(t)}</text>`).join('');
    if(b.arrow&&i<n-1){const x=W*(i+1),y=sayH+72;g+=`<path fill="#c92a2a" stroke="#fff" stroke-width="1.5" d="M${x-11} ${y-4}h10v-6l12 10-12 10v-6h-10z"/>`}
  });
  return `<svg viewBox="0 0 400 ${H}" role="img" aria-label="${esc(b.cap||it.map(o=>o.l||'').join(', '))}">${g}</svg>`;
}
function lineChart(b){
  const P=b.pts,vs=P.map(p=>num(p.y)),hi=Math.max(...vs),lo=Math.min(0,...vs),span=hi-lo||1;
  const step=10**Math.floor(Math.log10(span)),tick=[1,2,5,10].map(m=>m*step/2).find(t=>span/t<=5)||step*5,top=Math.ceil(hi/tick)*tick||1;
  const ticks=[];for(let v=Math.ceil(lo/tick)*tick;v<=top+1e-9;v+=tick)ticks.push(+v.toFixed(6));
  const L=20+Math.max(...ticks.map(t=>uw(fmt(t))))*12,D=b.time?P.map(p=>Date.parse(p.x)):P.map((p,i)=>i),t0=D[0],t1=Math.max(D[D.length-1],b.time&&b.end?Date.parse(b.end):0),XT=t=>L+(t-t0)/((t1-t0)||1)*(384-L),X=i=>XT(D[i]),Y=v=>206-(v-lo)/(top-lo)*176;
  const every=Math.ceil(P.length/5);let d='';
  P.forEach((p,i)=>d+=b.step&&i?`H${X(i)}V${Y(vs[i])}`:`${i?'L':'M'}${X(i)} ${Y(vs[i])}`);
  if(b.time&&b.end)d+=`H${XT(t1)}`;
  const tx='fill="var(--mut)" font-size="13"',last=P.length-1,mx=vs.indexOf(hi);
  const box=el('div','drag');
  box.innerHTML=`<svg viewBox="0 0 400 236" role="img" aria-label="${esc(b.cap||'그래프')}">`+ticks.map(v=>`<path stroke="var(--line)" d="M${L} ${Y(v)}H384"/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end" ${tx}>${fmt(v)}</text>`).join('')
  +(b.band?`<path fill="var(--line)" opacity=".6" d="M${XT(Date.parse(b.band[0]))} 30H${XT(Date.parse(b.band[1]))}V206H${XT(Date.parse(b.band[0]))}z"/>`:'')
  +(b.time?[...Array(12)].map((_,k)=>new Date(t0).getFullYear()+1+k).filter(y=>Date.parse(y+'-01-01')<t1).map(y=>`<text x="${XT(Date.parse(y+'-01-01'))}" y="228" text-anchor="middle" ${tx}>${y}</text>`):P).map((p,i)=>typeof p==='string'?p:i%every===0&&(i===0||last-i>=every*.6||i===last)?`<text x="${X(i)}" y="228" text-anchor="${i===last?'end':i?'middle':'start'}" ${tx}>${esc(p.x)}</text>`:'').join('')
  +`<path d="${d}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round"/><text x="${X(mx)}" y="${Y(hi)-8}" text-anchor="${mx>last*.7?'end':mx<last*.2?'start':'middle'}" font-size="15" font-weight="700" fill="var(--ink)">${esc(fmt(hi)+(b.unit||''))}</text><path class="cx" stroke="var(--mut)" stroke-dasharray="3 3"/><circle class="dt" r="5" fill="var(--acc)" stroke="var(--bg)" stroke-width="2" visibility="hidden"/></svg>`;
  const s=box.firstChild,tip=el('div','tip','그래프를 누르면 값이 나옴'),hit=e=>{const r=s.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*400;let i=0;P.forEach((p,j)=>{if(b.step?X(j)<=x+3:Math.abs(X(j)-x)<Math.abs(X(i)-x))i=j});
    s.querySelector('.cx').setAttribute('d',`M${X(i)} 26V206`);const c=s.querySelector('.dt');c.setAttribute('cx',X(i));c.setAttribute('cy',Y(vs[i]));c.setAttribute('visibility','visible');tip.textContent=String(P[i].x).replaceAll('-','.')+(b.step?'부터 ':': ')+fmt(vs[i])+(b.unit||'')};
  s.addEventListener('pointermove',hit);s.addEventListener('pointerdown',hit);box.append(tip);return box;
}
const IMGS={};
const safeUrl=u=>{try{const x=new URL(String(u));return x.protocol==='https:'||x.protocol==='http:'?x.href:''}catch{return''}};
function link(u,t){const h=safeUrl(u);if(!h)return document.createTextNode(t||'');const a=el('a','',t||new URL(h).hostname);a.href=h;a.rel='noopener noreferrer';a.target='_blank';return a}
// 글 조각 하나를 화면 요소로 바꾼다. 모르는 종류는 버린다.
function block(b){
  if(!b||typeof b!=='object')return null;
  if(b.k==='p'||b.k==='big')return el('p',b.k==='big'?'big':'',b.t);
  if(b.k==='note')return el('p','note',b.t);
  if(b.k==='sum'){const d=el('div','sum');d.append(el('b','','3줄요약'));const o=el('ol');for(const t of b.items||[])o.append(el('li','',t));d.append(o);return d}
  if(b.k==='see'){if(!safeUrl(b.u))return null;const d=link(b.u,' ');d.className='see';d.replaceChildren(el('b','',/(^|\.)(youtube\.com|youtu\.be)$/.test(new URL(b.u).hostname)?'유튜브로 보기':b.b==='원본 글 보기'?b.b:'실제 장면 보기'),el('span','',b.t));if(b.by)d.append(el('small','',b.by));return d}
  const f=el('figure');
  if(b.k==='scene'){if(!b.items?.length)return null;f.innerHTML=scene(b)}
  else if(b.k==='art'){const i=el('img');i.alt=b.alt||b.cap||'';simsim.img('art:'+b.id).then(u=>i.src=u);f.append(i)}
  else if(b.k==='img'){if(!Object.hasOwn(IMGS,b.src))return null;const i=el('img');[i.width,i.height]=IMGS[b.src];i.alt=b.alt||b.cap||'';simsim.img(b.src).then(u=>i.src=u);f.append(i)}
  else if(b.k==='line'){if(!(b.pts?.length>1))return null;f.append(lineChart(b))}
  else if(b.k==='bar'){if(!b.items?.length)return null;const g=el('div','bars'),m=Math.max(...b.items.map(o=>num(o.v)))||1;for(const o of b.items){const r=el('div'),s=el('span'),i=el('i');s.append(el('span','',o.l),el('b','',o.d||fmt(o.v)+(b.unit||'')));i.style.width=Math.max(0,num(o.v)/m*100)+'%';r.append(s,i);g.append(r)}f.append(g)}
  else if(b.k==='tl'){if(!b.items?.length)return null;const g=el('ul','tl');for(const o of b.items){const l=el('li');l.append(el('b','',o.d),el('span','',o.t));g.append(l)}f.append(g)}
  else if(b.k==='vs'){if(!b.a||!b.b)return null;const g=el('div','vs');for(const s of[b.a,b.b]){const d=el('div');d.append(el('b','',s.h));for(const t of s.lines||[])d.append(el('span','',t));g.append(d)}f.append(g)}
  else return null;
  if(b.cap||b.credit){const c=el('figcaption','',b.cap||'');if(b.credit){c.append(' (사진: ',link(b.credit.u,b.credit.t),')')}f.append(c)}
  return f;
}
if(typeof module!=='undefined')module.exports={ICON,BG,IMGS,wrap,uw,safeUrl};
