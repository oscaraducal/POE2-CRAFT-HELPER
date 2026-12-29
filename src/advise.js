/* ---------- reading a pasted item, rating it, pricing it and planning the next steps ---------- */
const FLATG={PhysicalDamage:20,FireDamage:33,ColdDamage:27,LightningDamage:32};
/* Middle price of the 10 cheapest instant-buy listings, in chaos, from the official trade site on Dec 29, 2026. */
const STEPS={};
/* the cheapest listings are often the ones nobody bought, so a sale counts as 70% of the listing price */
const SALE=.7;
/* how strong the market is for a kind of item, fitted to those listings */
const MK=/*MK*/{w:{},c:{any:[[0,.03],[.5,.5],[.75,5],[1,60]]}};
function Advisor(X,B,ctx){ // ctx: {item(it)->checker item, wear(it)->{score,cant,fix,d,t}, stats(it)->itemStats when finished}
  const M=X.mods,N0=M.length,grp=m=>M[m.i][1],tpl=s=>s.replace(/\(-?[\d.]+--?[\d.]+\)/g,'#').replace(/\d[\d.]*/g,'#').toLowerCase();
  const rng=s=>[...s.matchAll(/\((-?[\d.]+)-(-?[\d.]+)\)|(\d[\d.]*)/g)].map(m=>m[3]!=null?[+m[3],+m[3]]:[+m[1],+m[2]]), nums=s=>[...s.matchAll(/\d[\d.]*/g)].map(m=>+m[0]);
  const special=(t,text)=>{const k=M.findIndex((m,i)=>i>=N0&&m[4]==text&&m[0]==t);if(k>=0)return k;M.push([t,'x'+text,1,'',text]);return M.length-1};
  const extras=()=>M.slice(N0), restore=l=>{M.length=N0;for(const m of l||[])M.push(m)};
  /* text from the game -> bench item, or {err} */
  function read(text,o){
    if(!o)return{err:'Paste an item first.'};
    if(o.unid)return{err:'This item is unidentified. Identify it first.'};
    if(o.rarity=='unique')return{err:'Uniques can’t be crafted with these orbs.'};
    const type=Object.keys(X.cls).find(k=>X.cls[k]==o.cls);if(!type)return{err:o.cls?`${o.cls} are not covered yet. This bench does weapons, off-hands, armour, jewellery and jewels.`:'I can’t tell what item this is. Paste the full Ctrl+C text, starting with “Item Class”.'};
    const bn=o.base.replace(/^Superior /,'').replace(/^Rune(forged|mastered) /,'');const imp=o.mods.filter(m=>m.kind=='i').map(m=>m.text);
    let c=X.bases.map((b,i)=>[b,i]).filter(([b])=>b.t==type&&b.n==bn);if(!c.length)c=X.bases.map((b,i)=>[b,i]).filter(([b])=>b.t==type&&o.base.includes(b.n)).sort((a,b)=>b[0].n.length-a[0].n.length).slice(0,1);
    if(c.length>1){const f=c.filter(([b])=>imp.some(x=>b.imp.split('\n').some(l=>tpl(l)==tpl(x))));if(f.length)c=f}
    if(!c.length)return{err:`I don’t know the base “${o.base||'?'}”. Check that you copied the whole item.`};
    const b=c[0][1],it={b,il:o.ilvl||82,r:o.rarity=='normal'?0:o.rarity=='magic'?1:2,m:[],iv:imp.length?imp.join('\n'):X.bases[b].imp&&!/\(/.test(X.bases[b].imp)?X.bases[b].imp:''};
    if(o.corrupted)it.cor=1;
    const P=X.pools[X.bases[b].p],ids=[...P.m,...P.v,...X.ess.map(e=>e.m[X.bases[b].p]).filter(i=>i!=null)];
    for(const m of o.mods)if(m.kind=='x'&&/^Grants Skill:/.test(m.text)&&!m.key){m.kind='i';it.iv+=(it.iv?'\n':'')+m.text}
    if(o.isA&&(o.disp.ES||o.disp.EV||o.disp.AR))it.bs={ES:Math.round(o.b.ES),EV:Math.round(o.b.EV),AR:Math.round(o.b.AR),WD:o.disp.WD||0};
    if(o.isW&&(/^Rune/.test(o.base)||o.baseX)&&o.b.f)it.bw={f:o.b.f,aps:o.b.aps,crit:o.b.crit};
    if(o.isA||o.isW){it.q=o.q;it.so=o.sockets;it.ru=o.mods.filter(m=>m.kind=='r').map(m=>m.text)}
    const L=o.mods.filter(m=>m.kind=='x').map(m=>({t:tpl(m.text),v:nums(m.text),raw:m.text,fl:m.fl,ps:m.ps,aff:m.aff,key:m.key}));
    // same stat twice (fractured + normal) stays as two lines
    const cand=[];for(const id of new Set(ids)){const ls=M[id][4].split('\n').map(l=>({t:tpl(l),r:rng(l)}));if(ls.every(l=>L.some(x=>x.t==l.t)))cand.push({id,ls})}
    let best=null,nodes=0;const lim=it.r==1?[1,1]:B.lim({b,r:2});
    const fits=(s,done)=>L.every((l,k)=>{if(s[k].un)return true;const n=s[k].r;if(!n)return!done;return l.v.every((v,j)=>n[j]&&v<=n[j][1]+.051&&(!done||v>=n[j][0]-.051))});
    (function go(sel,s){if(++nodes>20000)return;const k=s.findIndex((x,i)=>!x.un&&(!x.r||L[i].v.some((v,j)=>v>x.r[j][1]+.051||v<x.r[j][0]-.051)&&L[i].v.some((v,j)=>v>x.r[j][1]+.051)));
      const un=s.filter(x=>x.un).length,cost=sel.length+un*4;if(best&&cost>=best.cost)return;
      if(k<0){if(fits(s,true))best={cost,sel:sel.slice(),s:s.slice()};return}
      const l=L[k];const list=cand.filter(c=>c.ls.some(x=>x.t==l.t)&&!sel.some(q=>M[q.id][1]==M[c.id][1])&&sel.filter(q=>M[q.id][0]==M[c.id][0]).length<lim[M[c.id][0]]&&(!l.ps||(l.ps=='P')==(M[c.id][0]==0))&&(!l.aff||!M[c.id][3]||M[c.id][3]==l.aff||l.fl=='c'));
      list.sort((a,b)=>M[b.id][2]-M[a.id][2]);
      for(const c of list){const ns=s.map(x=>({...x}));let ok=true;const used=new Set();for(const x of c.ls){let i=L.findIndex((y,i)=>y.t==x.t&&!used.has(i)&&(i==k||!ns[i].un)&&(x.t!=l.t||i==k));if(i<0){ok=false;break}used.add(i);ns[i].r=ns[i].r?ns[i].r.map((q,j)=>[q[0]+x.r[j][0],q[1]+x.r[j][1]]):x.r;if(L[i].v.some((v,j)=>v<ns[i].r[j][0]-.051)){ok=false;break}ns[i].c=[...(ns[i].c||[]),c.id]}
        if(ok)go([...sel,c],ns)}
      const ns=s.map(x=>({...x}));ns[k]={un:1};go(sel,ns)})([],L.map(()=>({})));
    if(!best)best={sel:[],s:L.map(()=>({un:1}))};
    for(const c of best.sel){const line=c.ls[0],i=best.s.findIndex((x,i)=>x.c&&x.c.includes(c.id)&&L[i].t==line.t),fl=c.ls.map(x=>L.find((y,i)=>y.t==x.t&&best.s[i].c?.includes(c.id))?.fl).find(Boolean);
      const v=[];M[c.id][4].split('\n').forEach(l=>{const k=L.findIndex((y,i)=>y.t==tpl(l)&&best.s[i].c?.includes(c.id)),tot=best.s[k]?.r;let j=0;for(const m of l.matchAll(/\((-?[\d.]+)-(-?[\d.]+)\)|(\d[\d.]*)/g)){if(m[3]==null){const lo=+m[1],hi=+m[2];if(!tot||!tot[j]){v.push(Math.round((lo+hi)/2));j++;continue}const [a,z]=tot[j],f=z>a?Math.max(0,Math.min(1,(L[k].v[j]-a)/(z-a))):0,d=/\./.test(m[1]+m[2])?10:1;v.push(best.s[k].c.length>1?Math.round((lo+(hi-lo)*f)*d)/d:L[k].v[j])}j++}});
      it.m.push({i:c.id,v,...(fl?{[fl]:1}:{})})}
    const cnt=t=>it.m.filter(m=>M[m.i][0]==t).length;
    best.s.forEach((x,k)=>{if(x.un){const t=L[k].ps?L[k].ps=='P'?0:1:cnt(1)<lim[1]?1:0;it.m.push({i:special(t,L[k].raw),v:[],...(L[k].fl?{[L[k].fl]:1}:{})})}});
    if(it.r==1&&it.m.length>2)it.r=2;
    return{it,type,guess:best.s.some(x=>x.un)}}

  /* ---- how good is each mod for a goal ---- */
  const tiers={};const rank=(it,m)=>{const p=X.bases[it.b].p,k=p+'|'+M[m.i][0]+grp(m);const l=tiers[k]??=[...new Set(X.pools[p].m.filter(i=>M[i][0]==M[m.i][0]&&M[i][1]==grp(m)).map(i=>M[i][2]))].sort((a,b)=>b-a),r=l.indexOf(M[m.i][2]);return r<0?null:[r+1,l.length]};
  const TF=[1,.9,.78,.62,.45,.3,.2],TL=[1,.62,.35,.2,.1],TM=[1,.88,.4,.15];
  const tf=(it,m)=>{const r=rank(it,m);if(!r)return .85;const g=grp(m),t=/SkillGemLevel/.test(g)?TL:g=='MovementVelocity'?TM:TF;return t[Math.min(t.length,r[0])-1]};
  const pf={};const poolFam=b=>{const p=X.bases[b].p;return pf[p]??=(()=>{const o={};for(const i of X.pools[p].m)(o[M[i][1]]??=[new Set(),[]],o[M[i][1]][0].add(M[i][0]),o[M[i][1]][1].push(i));return o})()};
  const gc={};const goals=b=>gc[b]??=goalsFor(X.bases[b],f=>f in poolFam(b));
  /* role of every mod: must, nice, ok (leave to luck) or skip */
  function roles(it,g){const R=new Map(),left=g.must.map(x=>x[2]),L=it.m.filter(m=>!m.h).sort((a,b)=>tf(it,b)-tf(it,a));
    for(const m of L){const f=grp(m);if(m.i>=N0||f[0]=='x'){R.set(m,'special');continue}let k=g.must.findIndex((x,i)=>left[i]>0&&x[1].includes(f));if(k>=0){left[k]--;R.set(m,'must');continue}
      if(g.nice.some(x=>x[1].includes(f))||g.must.some(x=>x[1].includes(f)))R.set(m,'nice');else R.set(m,g.roll.includes(f)?'ok':/^Local|AlloyA|Essence/.test(f)&&m.c?'ok':'skip')}
    return R}
  const W={must:1,nice:.6,ok:.2,special:.5,skip:0};
  const ideal=(b,g)=>{const k=b+g.id;return ideal.c[k]??=(()=>{const l=B.lim({b,r:2});let s=0;const F=poolFam(b);const side=[l[0],l[1]];const take=(fs,n,w)=>{for(const f of fs){if(!n)return;if(!F[f])continue;const t=[...F[f][0]].find(t=>side[t]>0);if(t==null||take.u.has(f))continue;take.u.add(f);side[t]--;n--;s+=w}};take.u=new Set();for(const x of g.must)take(x[1],x[2],1);for(const x of g.nice)take(x[1],x[1].length>1&&/resist/i.test(x[0])?2:1,.6);s+=(side[0]+side[1])*.2;return s})()};ideal.c={};
  const score=(it,g)=>{const R=roles(it,g);let s=0;for(const [m,r] of R)s+=W[r]*tf(it,m);return s/ideal(it.b,g)};
  /* for the price, a missing must-have hurts far more than a missing extra */
  const pscore=(it,g)=>{const R=roles(it,g);let a=0,n=0;for(const x of g.must)n+=x[2];for(const [m,r] of R)if(r=='must')a+=Math.min(1,tf(it,m)+.1);return score(it,g)*Math.min(1,a/n)};
  /* 0 to 10. An open slot counts a little, because it can still become something. */
  function rate(it,g){const l=B.lim({b:it.b,r:2}),o=it.cor?0:Math.max(0,l[0]+l[1]-it.m.length);return Math.max(.3,Math.min(10,(score(it,g)+o*.28/ideal(it.b,g)*(it.r==2?1:.6))*10))}
  const li=(pts,x)=>{if(x<=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++)if(x<=pts[i][0]||i==pts.length-1){const [a,p]=pts[i-1],[b,q]=pts[i];return Math.exp(Math.log(p)+(Math.log(q)-Math.log(p))*(x-a)/(b-a))}};
  /* weapon damage per second, with 20% quality and one Greater Iron Rune, against the best physical roll of that class */
  const caps={};const cap=t=>caps[t]??=Math.max(...X.bases.filter(b=>b.t==t&&!b.x&&b.w[2]>0).map(b=>{const F=poolFam(X.bases.indexOf(b)),top=f=>{const l=F[f]?.[1];if(!l)return 0;const i=l.reduce((a,c)=>M[c][2]>M[a][2]?c:a),n=rng(M[i][4].split('\n')[0]);return n.length>1?(n[0][0]+n[0][1]+n[1][0]+n[1][1])/4:(n[0][0]+n[0][1])/2};
    return(b.w[0][0]+top('LocalPhysicalDamage'))*(1+(top('LocalPhysicalDamagePercent')+top('LocalIncreasedPhysicalDamagePercentAndAccuracyRating')+18)/100)*1.2*b.w[1]*(1+top('LocalIncreasedAttackSpeed')/100)}));
  const dpsOf=s=>s.w?s.w.f.reduce((a,x)=>a+x,0)*s.w.aps:0;
  const maxLv=t=>/Bow|Staff|staff|Two|Talis|Cross|Trap/.test(t)?5:4;
  /* rough asking price in chaos */
  const lifeOf=it=>it.m.reduce((a,m)=>a+(!m.h&&grp(m)=='IncreasedLife'?nums(B.text(m))[0]:0),0);
  function price1(it,g){
    const b=X.bases[it.b],t=b.t,s=ctx.stats(it),R=Math.max(0,s.FR)+Math.max(0,s.CR)+Math.max(0,s.LR),sub=(b.p.split('/')[1]||'').split('#')[0];let p=.03;
    if(it.r==0)return .03;
    if(MARTIAL.includes(t)){const x=dpsOf(s)/cap(t)+it.m.reduce((a,m)=>a+(!m.h&&MELV.includes(grp(m))?nums(B.text(m))[0]:0),0)/maxLv(t)*.21;p=li(MK.w[t],x)*(b.w[2]?1:.25)}
    else if(g.id=='attack'&&(t=='Ring'||t=='Gloves')){let q=0,n=0;for(const m of it.m){if(m.h)continue;const th=FLATG[grp(m)];if(!th)continue;const v=nums(B.text(m)),a=(v[0]+v[1])/2/th;n++;q+=Math.max(0,Math.min(1,(a-.6)/.4))}
      p=t=='Ring'?li([[0,.04],[1,.14],[2,3],[3,555]],q):li([[0,.04],[1,.1],[2,1],[3,390]],q);if(n==3)p=Math.max(p,t=='Ring'?2:.8);
      p*=q<2.5?Math.exp(Math.min(R,90)*(q>1?.034:.012)-(t=='Gloves'?.4:0)):Math.exp(Math.min(R,90)*.006);if(t=='Gloves')for(const k of ['IncreasedAttackSpeed','CriticalStrikeMultiplier','GlobalIncreaseMeleeSkillGemLevel'])if(it.m.some(m=>!m.h&&grp(m)==k&&tf(it,m)>=.78))p*=1.5}
    else if(t=='Amulet'){const lv=it.m.filter(m=>!m.h&&g.must[0][1].includes(grp(m))).reduce((a,m)=>a+nums(B.text(m))[0],0),v=k=>it.m.some(m=>!m.h&&k.includes(grp(m))&&tf(it,m)>=.75),K={melee:1,spell:.2,proj:.2,minion:.06}[g.id]??.2;p=lv>=3?85*K:lv>=2?Math.max(.3,5*K):lv?.1:.05;if(lv>=2){if(v(['CriticalStrikeChance']))p*=g.id=='minion'?1:3.3;if(v(['CriticalStrikeMultiplier','SpellDamage','IncreasedCastSpeed']))p*=g.id=='minion'?1:2.5;if(v(['BaseSpirit','GlobalEnergyShieldPercent','GlobalEvasionRatingPercent','MaximumLifeIncreasePercent']))p*=g.id=='minion'?3:1.4}}
    else if(g.id=='def'&&['Helmet','Body Armour','Boots'].includes(t)&&sub=='es'){const es=s.ES;
      if(t=='Body Armour')p=li([[300,.05],[600,2],[850,68],[1050,500]],es)*Math.exp((Math.min(R,120)-70)*.012);
      if(t=='Helmet')p=li([[150,.05],[350,5],[480,45]],es)*Math.exp((Math.min(R,110)-60)*.015);
      if(t=='Boots')p=li([[80,.3],[200,5],[250,18],[330,60]],es)*Math.exp((Math.min(R,120)-70)*.03)*(s.ms>=35?4.8:s.ms>=30?1:s.ms>=25?.3:.05)}
    else if(t=='Belt'){p=li([[0,.04],[70,.2],[100,3],[140,20],[180,120]],R+Math.max(0,s.XR)*.6+lifeOf(it)*.22)}
    else{const c=MK.c[t+(sub&&t!='Jewel'?'/'+sub:'')+':'+g.id]||MK.c[t+':'+g.id]||MK.c.any;p=li(c,pscore(it,g));if(t=='Boots')p*=s.ms>=35?3:s.ms>=30?1:.1}
    return Math.max(.03,Math.min(9000,p*(it.r==1?.7:1)))}
  const price=(it,g)=>{let best=0;for(const x of goals(it.b))best=Math.max(best,price1(it,x));return g?Math.max(price1(it,g),best):best};
  /* the goal this item fits best */
  const bestGoal=it=>goals(it.b).map(g=>[g,score(it,g)*10+Math.log(price1(it,g))*.4]).reduce((a,b)=>b[1]>a[1]+.01?b:a)[0];
  /* ---- what is still missing ---- */
  function missing(it,g){const has=it.m.filter(m=>!m.h).map(grp),F=poolFam(it.b);const free=f=>f in F&&!has.includes(f);
    const must=g.must.map(x=>{const n=has.filter(f=>x[1].includes(f)).length;return{l:x[0],f:x[1].filter(free),n:Math.max(0,x[2]-n),need:x[2]}}).filter(x=>x.n&&x.f.length);
    const nice=[...g.nice.map(x=>({l:x[0],f:x[1].filter(free)})),...g.must.map(x=>({l:x[0],f:x[1].filter(free)}))].filter(x=>x.f.length);return{must,nice}}
  const onSide=(b,fs,t)=>fs.filter(f=>poolFam(b)[f]?.[0].has(t));
  const sumO=(o,t,fs)=>fs.reduce((a,f)=>a+(o[t+f]||0),0);
  const greater=it=>X.ess.filter(e=>e.k==0&&e.m[X.bases[it.b].p]!=null);
  function pickEss(it,g){let best=null;const ms=missing(it,g),op=B.open({...it,r:2});for(const e of greater(it)){const id=e.m[X.bases[it.b].p],f=M[id][1];if(M[id][2]>it.il&&M[id][2]>1||!op.includes(M[id][0]))continue;const k=ms.must.find(x=>x.f.includes(f)),n=ms.nice.find(x=>x.f.includes(f));if(!k&&!n)continue;const v=(k?3-k.f.length*.2:1)-Math.log1p(e.p)*.3;if(!best||v>best.v)best={v,e,f,id}}return best}
  /* mods worth rolling for on a white base, once the essence covers its own family */
  function firstWant(it,g,ess){const skip=ess&&ess.f,ms=missing({...it,m:[]},g);let f=[];for(const x of ms.must){const l=x.f.filter(y=>y!=skip);if(x.f.includes(skip)&&x.n<=1)continue;f.push(...l)}
    if(!f.length)f=ms.nice.flatMap(x=>x.f).filter(y=>y!=skip);return[...new Set(f)]}
  const fam1=(it,f)=>it.m.some(m=>!m.h&&f.includes(grp(m)));
  const rollFirst=(b,il,want,avoid)=>{let it=B.use(B.fresh(b,il),'trans',1).it,c=PRICE.trans[1]+RATE.ex;if(!fam1(it,want)&&!fam1(it,[avoid])){it=B.use(it,'aug',1).it;c+=PRICE.aug[1];return{it,c,aug:1,ok:fam1(it,want)&&!fam1(it,[avoid])}}return{it,c,ok:fam1(it,want)&&!fam1(it,[avoid])}};
  const boneKey=b=>['Ring','Amulet','Belt'].includes(X.bases[b].t)?'bJew':X.bases[b].t=='Jewel'?'bGem':MARTIAL.includes(X.bases[b].t)||['Wand','Staff','Sceptre','Quiver'].includes(X.bases[b].t)?'bWep':'bArm', bone=b=>PRICE[boneKey(b)][0];
  const obj=(it,g,mode)=>{if(mode!='wear')return Math.log(price(it,g))*6+score(it,g)*4;const w=ctx.wear(it);return w.score-(w.cant?4:0)-(w.fix?2:0)-(w.sp?12:0)};
  function settle(it,g,mode){if(!it.hid)return it;let b=null,bv=-1e9;it.hid.o.forEach((o,k)=>{const q=B.reveal(it,k).it,v=obj(q,g,mode);if(v>bv){bv=v;b=q}});return b||it}
  /* which side to fill next, and what we want there */
  function nextSide(it,g){const o=B.open(it);if(!o.length)return null;const ms=missing(it,g);let best=null;for(const t of o){const must=[...new Set(ms.must.flatMap(x=>onSide(it.b,x.f,t)))],nice=[...new Set(ms.nice.flatMap(x=>onSide(it.b,x.f,t)))],n=ms.must.filter(x=>onSide(it.b,x.f,t).length).length,v=n*10+(must.length?5:0)+(nice.length?1:0)-t*.5;if(!best||v>best.v)best={v,t,must,nice,n,om:o.length>1}}return best}
  /* one full practice craft, start to finish, counting what it used */
  function finish(it0,g,mode){let it=it0,c=0,n=0;const u={},pay=(k,i=0)=>{u[k+'|'+i]=(u[k+'|'+i]||0)+1;c+=PRICE[k][i]},payE=e=>{u['ess|'+e.id]=(u['ess|'+e.id]||0)+1;c+=e.p};
    if(it.r<2){const e0=pickEss({...it,m:[]},g),w=firstWant(it,g,e0);if(it.r==0||(it.m.length>1&&!it.m.some(m=>['must','nice'].includes(roles(it,g).get(m)))))for(let k=0;k<60;k++){const y=rollFirst(it.b,it.il,w,e0&&e0.f);u.base=(u.base||0)+1;c+=RATE.ex;pay('trans',1);if(y.aug)pay('aug',1);it=y.it;if(y.ok)break}
      const e=pickEss(it,g)||e0;if(e&&!B.whyEss(it,e.e,new Set())){it=B.use(it,'ess',0,new Set(),e.e).it;payE(e.e)}else{it=B.use(it,'regal',1).it;pay('regal',1)}}
    let bn=it.m.some(m=>m.d);while(n++<7){const s=nextSide(it,g);if(!s)break;const same=B.lim(it)[s.t]-it.m.filter(m=>B.ty(m)==s.t).length;
      if(!bn&&!s.om&&same==1&&X.pools[X.bases[it.b].p].v.length&&!B.why(it,'bone',0,new Set())){bn=true;it=settle(B.use(it,'bone',0,new Set()).it,g,mode);pay(boneKey(it.b));continue}
      const o=s.om&&s.n?[s.t?'oDexEx':'oSinEx']:[];if(B.why(it,'exalt',1,new Set(o)))break;it=B.use(it,'exalt',1,new Set(o)).it;pay('exalt',1);o.forEach(x=>pay(x))}
    return{it,c,u}}
  const q=(a,p)=>a.length?a.slice().sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*p))]:0;
  /* ---- the plan: ordered steps, each with cost, odds and what to do on a miss ---- */
  const cl=x=>JSON.parse(JSON.stringify(x));
  const half=i=>({i,v:rng(M[i][4]).map(([x,y])=>{const v=(x+y)/2;return x%1||y%1?Math.round(v*10)/10:Math.round(v)})});
  const mid=(it,fs,t)=>{const F=poolFam(it.b);for(const f of fs){if(!F[f])continue;const l=F[f][1].filter(i=>M[i][2]<=it.il&&(t==null||M[i][0]==t)).sort((a,b)=>M[b][2]-M[a][2]);if(l.length)return half(l[Math.min(1,l.length-1)])}return null};
  const boneStep=(v,s)=>{const w=s.must.length?s.must:s.nice,o=B.odds(v,[s.t],1),x=1-Math.pow(1-sumO(o,s.t,w),3),y=1-Math.pow(1-sumO(o,s.t,[...new Set([...s.must,...s.nice])]),3);return{k:'bone',t:s.t,want:w,p:x,pa:y,c:bone(v.b),act:{op:'bone',om:[]}}};
  function plan(it0,g,mode,best){
    const S=[],v=cl(it0);if(v.hid)return S;v.m=v.m.filter(m=>!m.h);const R=roles(it0,g),bad=it0.m.filter(m=>!m.h&&!m.f&&R.get(m)=='skip'),put=(fs,t,x)=>{const m=mid(v,fs,t);if(m)v.m.push({...m,...x})};
    if(it0.r==1&&it0.m.length&&!it0.m.some(m=>['must','nice'].includes(R.get(m)))&&(it0.m.length>1)){S.push({k:'over',c:0,act:{op:'fresh'}});v.r=0;v.m=[]}
    if(v.r==0){const e=pickEss({...v,m:[]},g),w=firstWant(v,g,e);let ok=0,c=0;const N=400;for(let k=0;k<N;k++){const r=rollFirst(v.b,v.il,w,e&&e.f);c+=r.c;ok+=r.ok}const p=Math.max(ok/N,.002);S.push({k:'first',want:w,avoid:e&&e.f,p,n:1/p,c:c/N/p,each:c/N,act:{op:'roll',want:w,avoid:e&&e.f}});v.r=1;put(w)}
    else if(v.r==1&&v.m.length<2){const t=B.open(v)[0],ms=missing(v,g),e=pickEss(v,g),w=[...new Set([...ms.must,...ms.nice].flatMap(x=>onSide(v.b,x.f,t)))].filter(f=>!e||f!=e.f),p=sumO(B.odds(v,[t],MINL.aug[1]),t,w),has=v.m.some(m=>['must','nice'].includes(R.get(m)));if(!has||p>=.35){S.push({k:'aug',t,want:w,p,c:PRICE.aug[1],act:{op:'aug',g:1},has});put(w,t)}}
    if(v.r==1){const e=pickEss(v,g);if(e){S.push({k:'ess',ess:e.e,id:e.id,p:1,c:e.e.p,act:{op:'ess',ess:e.e}});v.m.push({i:e.id,v:rng(M[e.id][4]).map(x=>x[0]),c:1})}
      else{const ms=missing(v,g),w=[...new Set([...ms.must,...ms.nice].flatMap(x=>x.f))],o=B.odds(v,B.open(v),MINL.regal[1]);S.push({k:'regal',want:w,p:sumO(o,0,w)+sumO(o,1,w),c:PRICE.regal[1],act:{op:'regal',g:1}});put(w)}v.r=2}
    /* fill the open slots, must-haves first */
    let bn=v.m.some(m=>m.d),n=0;while(n++<6){const s=nextSide(v,g);if(!s||!s.n)break;const w=s.must,rest=[...new Set([...s.must,...s.nice])],same=B.lim(v)[s.t]-v.m.filter(m=>B.ty(m)==s.t).length,po=sumO(B.odds(v,[s.t],MINL.exalt[1]),s.t,w),pa=sumO(B.odds(v,[s.t],MINL.exalt[1]),s.t,rest);
      if(!bn&&!s.om&&same==1&&X.pools[X.bases[v.b].p].v.length){bn=true;S.push(boneStep(v,s));put(w,s.t,{d:1});continue}
      const om=s.om?[s.t?'oDexEx':'oSinEx']:[];S.push({k:'exalt',t:s.t,om,want:w,p:po,pa,c:PRICE.exalt[1]+om.reduce((a,x)=>a+PRICE[x][0],0),act:{op:'exalt',g:1,om}});const m0=v.m.length;put(w,s.t);if(v.m.length==m0)break}
    const lm=B.lim(v),op=lm[0]+lm[1]-v.m.length;if(op>0&&v.r==2){const last=!bn&&X.pools[X.bases[v.b].p].v.length>0,k=last?op-1:op;
      if(k>0){const ms=missing(v,g),w=[...new Set(ms.nice.flatMap(x=>x.f))],o=B.odds(v,B.open(v),MINL.exalt[1]);S.push({k:'fill',n:k,sides:B.open(v),want:w,p:sumO(o,0,w)+sumO(o,1,w),c:k*PRICE.exalt[1],act:{op:'exalt',g:1}});for(let j=0;j<k;j++){const y=nextSide(v,g);if(y){const m0=v.m.length;put(y.nice.length?y.nice:Object.keys(poolFam(v.b)).filter(f=>poolFam(v.b)[f][0].has(y.t)&&!v.m.some(m=>grp(m)==f)),y.t);if(v.m.length==m0)break}}}
      if(last){const y=nextSide(v,g);if(y)S.push(boneStep(v,y))}}
    /* swap a bad mod once the item is full */
    if(it0.r==2&&bad.length&&!it0.cor){const full=!B.open(it0).length;S.push({k:'fix',bad,mv:full?best:null,full,act:full&&best?{op:best.op,g:best.g,om:best.om,ess:best.ess}:null,c:best?best.c:0,p:best?best.up:0})}
    else if(it0.r==2&&!B.open(it0).length&&best)S.push({k:'fix',bad,mv:best,full:true,act:{op:best.op,g:best.g,om:best.om,ess:best.ess},c:best.c,p:best.up});
    return S}
  /* every useful mod that still fits, what it does for the price and how to get it */
  function addable(it,g){if(it.cor||it.hid)return[];const z={...cl(it),r:2},F=poolFam(z.b),l=B.lim(z),op=[0,1].filter(t=>l[t]>z.m.filter(m=>B.ty(m)==t).length),ms=missing(z,g),mk=new Set(ms.must.flatMap(x=>x.f)),p0=price1(z,g),out=[],seen=new Set();
    for(const x of [...ms.must,...ms.nice])for(const f of x.f){if(seen.has(f))continue;const t=op.find(t=>F[f][0].has(t));if(t==null)continue;let m=mid(z,[f],t);if(!m)continue;seen.add(f);const e=it.r<2?greater(it).find(e=>M[e.m[X.bases[z.b].p]][1]==f&&(it.r==0||!B.whyEss(it,e,new Set()))):null;if(e)m={...half(e.m[X.bases[z.b].p]),c:1};const y={...z,m:[...z.m,m]},p=B.odds(z,[t],MINL.exalt[1])[t+f]||0;if(!p&&!e)continue;
      out.push({f,t,m,y,e,p,key:mk.has(f),up:price1(y,g)/p0+(score(y,g)-score(z,g))*2})}
    return out.sort((a,b)=>b.key-a.key||b.up-a.up||b.p-a.p)}
  function advise(it,g,mode,N=60){
    const A={rate:rate(it,g),price:price(it,g),roles:roles(it,g),wear:mode=='wear'?ctx.wear(it):null,plan:[]};A.full=it.r==2&&!B.open(it).length&&!it.hid;A.miss=missing(it,g);
    if(it.cor){A.v='cor';return A}if(it.hid){A.v='hid';return A}
    const F=[];if(!A.full)for(let k=0;k<N;k++){const f=finish(it,g,mode),w=mode=='wear'?ctx.wear(f.it):null;F.push({p:price(f.it,g),c:f.c,ok:w&&!w.cant&&!w.sp&&w.score>=3})}
    const cp=q(F.map(x=>x.p),.95);if(F.length)A.fin={p:F.filter(f=>f.ok).length/N,cost:q(F.map(f=>f.c),.5),mid:q(F.map(f=>f.p),.5),top:q(F.map(f=>f.p),.9),win:F.filter(f=>f.p*SALE>A.price*SALE+f.c).length/N,ev:F.reduce((a,f)=>a+Math.min(f.p,cp)*SALE-f.c,0)/N-A.price*SALE};
    /* an unfinished item with good mods is worth part of what a crafter can still make from it */
    if(A.fin)A.asis=Math.max(A.price,(A.fin.ev+A.price*SALE)*.5);
    /* for a full item: is any swap worth it? */
    let best=null;if(A.full){const cand=[],add=(op,g0,om=[],ess)=>{if(ess?B.whyEss(it,ess,new Set(om)):B.why(it,op,g0,new Set(om)))return;cand.push({op,g:g0,om,ess,c:(ess?ess.p:PRICE[op][g0]??PRICE[op][0])+om.reduce((a,o)=>a+PRICE[o][0],0)})};
      for(const x of[1,2])for(const o of[[],['oWhit'],['oSinEr'],['oDexEr']])add('chaos',x,o);for(const e of X.ess)if(e.k&&e.m[X.bases[it.b].p]!=null){const f=M[e.m[X.bases[it.b].p]][1];if(g.must.some(x=>x[1].includes(f))||g.nice.some(x=>x[1].includes(f)))for(const o of[[],['oSinCr'],['oDexCr']])add('ess',0,o,e)}
      const now=obj(it,g,mode),r0=score(it,g);for(const a of cand){let up=0,dn=0,s=0,pr=0;const n=30;for(let k=0;k<n;k++){const y=settle(B.use(it,a.op,a.g||0,new Set(a.om),a.ess).it,g,mode),d=mode=='wear'?obj(y,g,mode)-now:(score(y,g)-r0)*40;s+=d;up+=d>.8;dn+=d<-.8;pr+=price(y,g)}a.up=up/n;a.dn=dn/n;a.pr=(pr/n-A.price)*SALE-a.c;a.v=mode=='wear'?s/n-Math.log1p(a.c)*.5:a.pr}
      cand.sort((a,b)=>b.v-a.v);if(cand[0]&&cand[0].v>(mode=='wear'?.05:0)&&cand[0].up>cand[0].dn*.5)best=cand[0]}
    A.best=best;A.plan=plan(it,g,mode,best);const f=A.fin;
    if(mode=='wear'){const up=!A.wear.cant&&!A.wear.sp&&A.wear.score>=3;A.v=up?(A.full?'done':'upgo'):A.full?(best?'risk':'stop'):f.p>=.25?'go':f.p>=.06?'risk':it.r==0?'bad':it.r==1?'over':'stop'}
    else A.v=A.full?(best?'risk':A.price>=1?'sellnow':'junk'):it.r==1&&A.plan[0]?.k=='over'?'over':f.win>=.35&&f.ev>0?'go':f.win>=.12||f.ev>0?'risk':A.price>=1?'sellnow':it.r==0?'bad':it.r==1?'over':'junk';
    return A}
  return{addable,boneKey,pickEss,pscore,read,rate,price,price1,advise,plan,rank,tf,roles,goals,bestGoal,missing,score,poolFam,cap,dpsOf,bone,extras,restore,N0,special,finish}}
