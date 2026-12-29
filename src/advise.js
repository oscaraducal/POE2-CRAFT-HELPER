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
  const tf=(it,m)=>{const r=rank(it,m);if(!r)return .85;const g=grp(m);if(r[1]==2&&r[0]==2&&/SkillGemLevel/.test(g))return .35;const t=/SkillGemLevel/.test(g)?TL:g=='MovementVelocity'?TM:TF;return t[Math.min(t.length,r[0])-1]};
  const pf={};const poolFam=b=>{const p=X.bases[b].p;return pf[p]??=(()=>{const o={};for(const i of X.pools[p].m)(o[M[i][1]]??=[new Set(),[]],o[M[i][1]][0].add(M[i][0]),o[M[i][1]][1].push(i));return o})()};
  const gc={};const goals=b=>gc[b]??=goalsFor(X.bases[b],f=>f in poolFam(b));
  /* role of every mod: must, nice, ok (leave to luck) or skip */
  function roles(it,g){const R=new Map(),left=g.must.map(x=>x[2]),L=it.m.filter(m=>!m.h).sort((a,b)=>tf(it,b)-tf(it,a));
    for(const m of L){const f=grp(m);if(m.i>=N0||f[0]=='x'){R.set(m,'special');continue}if(f==ATLV){R.set(m,'nice');continue}let k=g.must.findIndex((x,i)=>left[i]>0&&x[1].includes(f));if(k>=0){left[k]--;R.set(m,'must');continue}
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
  /* ---- asking price in chaos, fitted to live listings (Dec 29 and 30, 2026) ---- */
  const lifeOf=it=>it.m.reduce((a,m)=>a+(!m.h&&/Life/.test(grp(m))?+(B.text(m).match(/(\d+) to maximum Life/)||[0,0])[1]:0),0);
  const val1=(it,f)=>it.m.reduce((a,m)=>a+(!m.h&&f.includes(grp(m))?nums(B.text(m))[0]:0),0), clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  /* best armour, evasion and energy shield this kind of base can reach at 20% quality, and the best life roll */
  const dm={};const dmax=b=>{const p=X.bases[b].p;return dm[p]??=(()=>{const L=X.bases.map((x,i)=>[x,i]).filter(([x])=>x.p==p&&!x.x),D=DEFS[(p.split('/')[1]||'').split('#')[0]]||DEFS[SHSUB[X.bases[b].t]],F=poolFam(b),o={};const top=f=>F[f]?rng(M[F[f][1].reduce((a,c)=>M[c][2]>M[a][2]?c:a)][4]).map(x=>x[1]):[];
    const fl=D?top(D.f):[],inc=D?top(D.p)[0]||0:0,ks=['AR','EV','ES'].filter(k=>Math.max(...L.map(([x])=>x[k]||0))>0);ks.forEach((k,j)=>o[k]=(Math.max(...L.map(([x])=>x[k]||0))+(fl[Math.min(j,fl.length-1)]||0))*(1+inc/100)*1.2);return{o,life:top('IncreasedLife')[0]||150}})()};
  /* life, resistances and defence, each as a share of the best possible, added up (3 is perfect) */
  const defU=(it,s,R)=>{const q=dmax(it.b),k=Object.keys(q.o),v={AR:s.AR,EV:s.EV,ES:s.ES-(X.bases[it.b].t=='Body Armour'?Math.floor(s.EV/12):0)};return{L:lifeOf(it)/q.life,R:R/130,D:k.length?k.reduce((a,x)=>a+v[x]/q.o[x],0)/k.length:0}};
  const DC={Body:[[.8,.04],[1.4,.2],[1.75,.7],[2.05,1.7],[2.5,24],[2.8,110],[3,260]],BodyAR:[[.8,.04],[1.4,.2],[1.75,.7],[2.04,1.7],[2.25,6],[2.5,125],[2.8,480],[3,900]],Helmet:[[.8,.04],[1.4,.12],[1.6,.2],[1.98,.5],[2.4,10],[2.7,38],[3,110]],
    Gloves:[[.7,.04],[1.1,.2],[1.36,1],[1.75,9],[2.2,28],[2.7,80]],Boots30:[[.6,.2],[1,1.6],[1.36,5],[1.75,32],[2.2,85],[2.7,200]],Boots35:[[.6,.8],[1,4],[1.36,11],[1.75,72],[2.2,190],[2.7,450]],Shield:[[.8,.04],[1.4,.2],[1.95,3.4],[2.4,15],[2.8,48]]};
  function price1(it,g){
    const b=X.bases[it.b],t=b.t,s=ctx.stats(it),R=Math.max(0,s.FR)+Math.max(0,s.CR)+Math.max(0,s.LR),sub=(b.p.split('/')[1]||'').split('#')[0],hv=(k,q=.6)=>it.m.some(m=>!m.h&&k.includes(grp(m))&&tf(it,m)>=q);let p=.03;
    if(it.r==0)return .03;
    if(MARTIAL.includes(t)){const x=dpsOf(s)/cap(t)+val1(it,MELV)/maxLv(t)*.21+val1(it,[ATLV])/maxLv(t)*(t=='Dagger'?.44:.21);p=li(MK.w[t],x)*(b.w[2]?1:.25)}
    else if(t=='Gloves'){let q=0;for(const m of it.m){const th=!m.h&&FLATG[grp(m)];if(!th)continue;const v=nums(B.text(m));q+=clamp(((v[0]+v[1])/2/th-.6)/.4)}
      const lv=val1(it,['GlobalIncreaseMeleeSkillGemLevel']),as=val1(it,['IncreasedAttackSpeed']);
      /* +2 Melee Skills is what buyers look for, and attack speed on top of it multiplies the price */
      const fl=li([[0,.04],[1,.25],[2,1.3],[3,120]],q),ml=lv>=2?14:lv?.5:0;p=(fl+ml)*(lv>=2&&q>.8?1.8:1)*(as>=14?lv>=2?13:25:as>=8?9:as?3:1)*Math.exp(Math.min(R,90)*(lv>=2?.003:.008));if(!lv&&!q&&as)p=.6;
      const u=defU(it,ctx.q20(it),R);p=Math.max(p,li(DC.Gloves,u.L+u.R+u.D*.35));if(sub=='es')p=Math.max(p,li([[100,.1],[170,5],[222,190],[244,290]],ctx.q20(it).ES)*clamp((lifeOf(it)-50)/50)*clamp(R/85))}
    else if(g.id=='attack'&&t=='Ring'){let q=0,n=0;for(const m of it.m){const th=!m.h&&FLATG[grp(m)];if(!th)continue;const v=nums(B.text(m));n++;q+=clamp(((v[0]+v[1])/2/th-.6)/.4)}
      p=li([[0,.04],[1,.14],[1.5,1.7],[2,4],[2.5,60],[3,555]],q);if(n==3)p=Math.max(p,2);p*=q<2.5?Math.exp(Math.min(R,110)*(q>1?.025:.012)):Math.exp(Math.min(R,90)*.006)}
    else if(t=='Ring'&&g.id=='def')p=li([[0,.04],[60,.06],[99,1],[120,10],[153,32],[185,90]],R+Math.max(0,s.XR)*.6+lifeOf(it)*.3);
    else if(t=='Amulet'){const lv=val1(it,g.must[0][1]),i={melee:0,spell:1,proj:2,minion:3}[g.id],c=hv(['CriticalStrikeChance'],.75),d=hv(['CriticalStrikeMultiplier'],.75),sp=val1(it,['BaseSpirit'])>=42;
      if(lv>=3){p=[78,17,17,5][i]*(c?[4.2,18,4.8,1][i]:1)*(d?[2.6,2.5,2.4,1][i]:1)*(c&&d?[6,2,3,1][i]:1)*(1+2.3*clamp((lifeOf(it)-60)/40)*clamp(R/50))*(hv(['GlobalEnergyShieldPercent'],.6)&&i==1?1.8:1)*(sp?[1.5,1.5,1.5,22][i]:1)*(hv(['SpellDamage'],.75)?[1,1.9,1,1][i]:1)*(hv(['GlobalEvasionRatingPercent','MaximumLifeIncreasePercent','IncreasedCastSpeed'],.75)?1.3:1)}
      else p=lv>=2?[2.5,1,1,.4][i]*(c||d?2:1)*(sp?i==3?4:1.3:1):lv?.1:.05}
    else if(['Body Armour','Helmet','Boots'].includes(t)&&sub=='es'){const q=ctx.q20(it),es=q.ES,lf=lifeOf(it);
      if(t=='Body Armour')p=li([[300,.05],[500,.6],[600,2],[700,16],[800,125],[950,500]],es)*Math.exp((Math.min(R,120)-70)*.012)*(1+.6*clamp((lf-50)/50));
      if(t=='Helmet')p=li([[150,.05],[300,2],[350,7],[400,18],[480,70]],es)*Math.exp((Math.min(R,110)-60)*.018)*(1+.9*clamp((lf-50)/50));
      if(t=='Boots')p=li([[80,.3],[200,5],[250,15],[330,60]],es)*Math.exp((Math.min(R,120)-70)*.03)*(s.ms>=35?4.8:s.ms>=30?1:s.ms>=25?.3:.05)*(1+3*clamp((lf-50)/50))}
    else if(['Body Armour','Helmet','Boots','Buckler','Targe','Tower Shield','Crest Shield'].includes(t)){const u=defU(it,ctx.q20(it),R+Math.max(0,s.XR)*.6);
      if(t=='Body Armour'){const U=u.L+u.R+u.D,z=val1(it,['BaseSpirit']);p=li(sub=='ar'?DC.BodyAR:DC.Body,U)*(1+19*clamp((z-30)/22)*clamp((U-1)/.8))*(sub=='eves'?.6:1)}
      else if(t=='Helmet')p=li(DC.Helmet,u.L+u.R+u.D)*(sub=='ar'?2:1);
      else if(t=='Boots')p=s.ms>=30?li(s.ms>=35?DC.Boots35:DC.Boots30,u.L+u.R+u.D*.35):li(DC.Boots30,u.L+u.R+u.D*.35)*(s.ms>=25?.2:.04);
      else p=li(DC.Shield,u.L+u.R+u.D)*(t=='Tower Shield'?1:t=='Buckler'?.5:.7)}
    else if(t=='Belt')p=li([[0,.04],[70,.2],[98,3.2],[108,10],[126,18],[143,65],[170,170]],R+Math.max(0,s.XR)*.6+lifeOf(it)*.22);
    else if(t=='Quiver'){const lv=val1(it,['GlobalIncreaseProjectileSkillGemLevel']),as=val1(it,['IncreasedAttackSpeed']),n=[['DamageWithBowSkills'],['AttackCriticalStrikeMultiplier'],['AttackCriticalStrikeChance'],['AdditionalArrowChanceCanExceed100%']].filter(k=>hv(k,.75)).length,f=FLAT4.filter(k=>hv([k],.75)).length;
      p=(lv?as>=13?3:as>=8?1:.4:as?.25:.05)*Math.pow(5.5,Math.min(n,3))*Math.pow(2.4,f)}
    else if(t=='Sceptre'){const lv=val1(it,g.must[0][1]),z=val1(it,['LocalIncreasedSpiritPercent','LocalIncreasedSpiritAndMana']),d=val1(it,['AlliesInPresenceAllDamage']);p=(lv>=4?13:lv>=3?2.2:lv?.5:.08)*Math.exp(clamp(z-45,-30,30)*.07)*(lv>=3&&d>=60?1+(lv>=4?50:9)*clamp((d-60)/30):1)}
    else{const c=MK.c[t+(sub&&t!='Jewel'?'/'+sub:'')+':'+g.id]||MK.c[t+':'+g.id]||MK.c.any;p=li(c,pscore(it,g))}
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
  /* ---- crafting rules. t1: how good the first key mod must be. two: both magic mods must help. k2: good mods needed once it is Rare. b: bad mods that end the craft. mk: reforge bad mods at the end ---- */
  const POL={lo:{t1:0,lo:1},t2:{t1:.75,mk:1},stop:{t1:.75,k2:2,b:2,mk:1},two:{t1:.75,t2:.6,two:1,b:2,mk:1},two3:{t1:.75,t2:.6,two:1,k2:3,b:2,mk:1},bat:{t1:.75,reg:1,bat:1,b:2,mk:1},bat2:{t1:.75,t2:.6,two:1,reg:1,bat:1,b:2,mk:1}};
  const polOf=(b,g)=>ctx.aim&&ctx.aim()=='hi'?POL[ctx.force||MK.r?.[X.bases[b].p+' '+g.id]||'t2']:POL.lo;
  const okMagic=(it,g,want,avoid,P)=>{const R=roles(it,g),f=m=>['must','nice'].includes(R.get(m));return it.m.some(m=>want.includes(grp(m))&&grp(m)!=avoid&&tf(it,m)>=P.t1)&&(P.lo||!fam1(it,[avoid]))&&(!P.two||it.m.length>1&&it.m.every(m=>f(m)&&tf(it,m)>=P.t2))};
  const rollOne=(b,il,g,want,avoid,P)=>{let it=B.use(B.fresh(b,il),'trans',1).it,c=PRICE.trans[1]+RATE.ex,aug=0,ok=okMagic(it,g,want,avoid,P);const dead=fam1(it,[avoid])||P.two&&!(['must','nice'].includes(roles(it,g).get(it.m[0]))&&tf(it,it.m[0])>=P.t2);if(!ok&&!dead){it=B.use(it,'aug',1).it;c+=PRICE.aug[1];aug=1;ok=okMagic(it,g,want,avoid,P)}return{it,c,aug,ok}};
  /* a handful of magic items that pass the rules, with what it took to roll them */
  const SC={};const starts=(b,il,g,P)=>{const e=P.reg?null:pickEss({...B.fresh(b,il),m:[]},g),want=firstWant(B.fresh(b,il),g,e),k=[b,il,g.id,JSON.stringify(P),e&&e.f].join();const o=SC[k]??=(()=>{const L=[];let n=0,a=0;for(;n<9000&&L.length<(P.two?30:40);){const x=rollOne(b,il,g,want,e&&e.f,P);n++;a+=x.aug;if(x.ok)L.push(x.it)}return{L,n:n/Math.max(1,L.length),a:a/n,want,avoid:e&&e.f,e}})();return{...o,each:PRICE.trans[1]+RATE.ex+o.a*PRICE.aug[1],p:1/o.n}};
  const boneKey=b=>['Ring','Amulet','Belt'].includes(X.bases[b].t)?'bJew':X.bases[b].t=='Jewel'?'bGem':MARTIAL.includes(X.bases[b].t)||['Wand','Staff','Sceptre','Quiver'].includes(X.bases[b].t)?'bWep':'bArm', bone=b=>PRICE[boneKey(b)][0];
  const obj=(it,g,mode)=>{if(mode!='wear')return Math.log(price(it,g))*6+score(it,g)*4;const w=ctx.wear(it);return w.score-(w.cant?4:0)-(w.fix?2:0)-(w.sp?12:0)};
  function settle(it,g,mode){if(!it.hid)return it;let b=null,bv=-1e9;it.hid.o.forEach((o,k)=>{const q=B.reveal(it,k).it,v=obj(q,g,mode);if(v>bv){bv=v;b=q}});return b||it}
  /* which side to fill next, and what we want there */
  function nextSide(it,g){const o=B.open(it);if(!o.length)return null;const ms=missing(it,g);let best=null;for(const t of o){const must=[...new Set(ms.must.flatMap(x=>onSide(it.b,x.f,t)))],nice=[...new Set(ms.nice.flatMap(x=>onSide(it.b,x.f,t)))],n=ms.must.filter(x=>onSide(it.b,x.f,t).length).length,v=n*10+(must.length?5:0)+(nice.length?1:0)-t*.5;if(!best||v>best.v)best={v,t,must,nice,n,om:o.length>1}}return best}
  /* Perfect Essence of Battle adds + Attack Skill levels. With the Dextral omen it can only take a suffix. */
  const battle=(it,g,mode)=>{const id0=X.ess.find(e=>e.k==1&&e.m[X.bases[it.b].p]!=null&&M[e.m[X.bases[it.b].p]][1]==ATLV);if(!id0||it.r!=2||it.m.some(m=>m.c||m.h)||it.cor)return null;const id=id0.m[X.bases[it.b].p];let om=['oDexCr'];if(B.whyEss(it,id0,new Set(om)))return null;const l=B.swaps(it,M[id],new Set(om));if(!l.length)return null;
    const now=price(it,g),v=l.map(y=>price({...it,m:[...it.m.filter(x=>x!=y),{i:id,v:[],c:1}]},g)),ev=v.reduce((a,x)=>a+x,0)/l.length,c=id0.p+PRICE.oDexCr[0];return{e:id0,id,om,c,l,now,ev,up:v.filter(x=>x>now*1.15).length/l.length,gain:(ev-now)*SALE-c}};
  /* one full practice craft, start to finish, counting what it used */
  function finish(it0,g,mode){let it=it0,c=0,n=0;const P=polOf(it.b,g),u={},pay=(k,i=0,x=1)=>{u[k+'|'+i]=(u[k+'|'+i]||0)+x;c+=PRICE[k][i]*x},payE=e=>{u['ess|'+e.id]=(u['ess|'+e.id]||0)+1;c+=e.p},end=()=>({it,c,u});
    const good=()=>{const R=roles(it,g);return it.m.filter(m=>!m.h&&['must','nice'].includes(R.get(m))&&tf(it,m)>=.6).length},bad=()=>{const R=roles(it,g);return it.m.filter(m=>!m.h&&R.get(m)=='skip').length};
    if(it.r<2){const e0=P.reg?null:pickEss({...it,m:[]},g);if(it.r==0||(it.m.length>1&&!it.m.some(m=>['must','nice'].includes(roles(it,g).get(m))))){const S=starts(it.b,it.il,g,P);if(S.L.length){it=JSON.parse(JSON.stringify(S.L[Math.floor(Math.random()*S.L.length)]));u.base=(u.base||0)+S.n;c+=RATE.ex*S.n;pay('trans',1,S.n);pay('aug',1,S.n*S.a)}else it=B.use(it,'trans',1).it}
      const e=P.reg?null:pickEss(it,g)||e0;if(e&&!B.whyEss(it,e.e,new Set())){it=B.use(it,'ess',0,new Set(),e.e).it;payE(e.e)}else{it=B.use(it,'regal',1).it;pay('regal',1)}
      if(P.k2&&good()<P.k2)return end()}
    let bn=it.m.some(m=>m.d);while(n++<7){const s=nextSide(it,g);if(!s)break;if(P.b&&it0.r<2&&bad()>=P.b)return end();const same=B.lim(it)[s.t]-it.m.filter(m=>B.ty(m)==s.t).length;
      if(!bn&&!s.om&&same==1&&X.pools[X.bases[it.b].p].v.length&&!B.why(it,'bone',0,new Set())){bn=true;it=settle(B.use(it,'bone',0,new Set()).it,g,mode);pay(boneKey(it.b));continue}
      const o=s.om&&s.n?[s.t?'oDexEx':'oSinEx']:[];if(B.why(it,'exalt',1,new Set(o)))break;it=B.use(it,'exalt',1,new Set(o)).it;pay('exalt',1);o.forEach(x=>pay(x))}
    if(mode!='wear'&&MARTIAL.includes(X.bases[it.b].t)){const w=battle(it,g,mode);if(w&&w.gain>0){it=B.use(it,'ess',0,new Set(w.om),w.e).it;payE(w.e);pay('oDexCr')}}
    /* a forgemark at the end, if the item is worth it */
    if(P.mk&&mode!='wear'){const R=roles(it,g),L=it.m.map((m,i)=>i).filter(i=>R.get(it.m[i])=='skip'&&canMark(it.m[i])),x=grades(it)[0];if(L.length&&x!=null&&price(it,g)*.12>PRICE[markKey(it.b)][x]*L.length){it=B.use(it,'mark',x,new Set(),null,L).it;pay(markKey(it.b),x,L.length)}}
    return end()}
  const q=(a,p)=>a.length?a.slice().sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*p))]:0;
  /* ---- the plan: ordered steps, each with cost, odds and what to do on a miss ---- */
  const cl=x=>JSON.parse(JSON.stringify(x));
  const half=i=>({i,v:rng(M[i][4]).map(([x,y])=>{const v=(x+y)/2;return x%1||y%1?Math.round(v*10)/10:Math.round(v)})});
  const mid=(it,fs,t)=>{const F=poolFam(it.b);for(const f of fs){if(!F[f])continue;const l=F[f][1].filter(i=>M[i][2]<=it.il&&(t==null||M[i][0]==t)).sort((a,b)=>M[b][2]-M[a][2]);if(l.length)return half(l[Math.min(1,l.length-1)])}return null};
  const boneStep=(v,s)=>{const w=s.must.length?s.must:s.nice,o=B.odds(v,[s.t],1),x=1-Math.pow(1-sumO(o,s.t,w),3),y=1-Math.pow(1-sumO(o,s.t,[...new Set([...s.must,...s.nice])]),3);return{k:'bone',t:s.t,want:w,p:x,pa:y,c:bone(v.b),act:{op:'bone',om:[]}}};
  function plan(it0,g,mode,best){
    const S=[],v=cl(it0);if(v.hid)return S;v.m=v.m.filter(m=>!m.h);const R=roles(it0,g),bad=it0.m.filter(m=>!m.h&&!m.f&&R.get(m)=='skip'),put=(fs,t,x)=>{const m=mid(v,fs,t);if(m)v.m.push({...m,...x})};
    if(it0.r==1&&it0.m.length&&!it0.m.some(m=>['must','nice'].includes(R.get(m)))&&(it0.m.length>1)){S.push({k:'over',c:0,act:{op:'fresh'}});v.r=0;v.m=[]}
    if(v.r==0){const P=polOf(v.b,g),T=starts(v.b,v.il,g,P);S.push({k:'first',P,want:T.want,avoid:T.avoid,p:T.p,n:T.n,c:T.each*T.n,each:T.each,act:{op:'roll',want:T.want,avoid:T.avoid,P}});v.r=1;if(T.L.length)v.m=cl(T.L[0].m);else put(T.want)}
    else if(v.r==1&&v.m.length<2){const t=B.open(v)[0],ms=missing(v,g),e=pickEss(v,g),w=[...new Set([...ms.must,...ms.nice].flatMap(x=>onSide(v.b,x.f,t)))].filter(f=>!e||f!=e.f),p=sumO(B.odds(v,[t],MINL.aug[1]),t,w),has=v.m.some(m=>['must','nice'].includes(R.get(m)));if(!has||p>=.35){S.push({k:'aug',t,want:w,p,c:PRICE.aug[1],act:{op:'aug',g:1},has});put(w,t)}}
    if(v.r==1){const e=polOf(v.b,g).reg?null:pickEss(v,g);if(e){S.push({k:'ess',ess:e.e,id:e.id,p:1,c:e.e.p,act:{op:'ess',ess:e.e}});v.m.push({i:e.id,v:rng(M[e.id][4]).map(x=>x[0]),c:1})}
      else{const ms=missing(v,g),w=[...new Set([...ms.must,...ms.nice].flatMap(x=>x.f))],o=B.odds(v,B.open(v),MINL.regal[1]);S.push({k:'regal',reg:polOf(v.b,g).reg,want:w,p:sumO(o,0,w)+sumO(o,1,w),c:PRICE.regal[1],act:{op:'regal',g:1}});put(w)}v.r=2}
    /* fill the open slots, must-haves first */
    let bn=v.m.some(m=>m.d),n=0;while(n++<6){const s=nextSide(v,g);if(!s||!s.n)break;const w=s.must,rest=[...new Set([...s.must,...s.nice])],same=B.lim(v)[s.t]-v.m.filter(m=>B.ty(m)==s.t).length,po=sumO(B.odds(v,[s.t],MINL.exalt[1]),s.t,w),pa=sumO(B.odds(v,[s.t],MINL.exalt[1]),s.t,rest);
      if(!bn&&!s.om&&same==1&&X.pools[X.bases[v.b].p].v.length){bn=true;S.push(boneStep(v,s));put(w,s.t,{d:1});continue}
      const om=s.om?[s.t?'oDexEx':'oSinEx']:[];S.push({k:'exalt',t:s.t,om,want:w,p:po,pa,c:PRICE.exalt[1]+om.reduce((a,x)=>a+PRICE[x][0],0),act:{op:'exalt',g:1,om}});const m0=v.m.length;put(w,s.t);if(v.m.length==m0)break}
    const lm=B.lim(v),op=lm[0]+lm[1]-v.m.length;if(op>0&&v.r==2){const last=!bn&&X.pools[X.bases[v.b].p].v.length>0,k=last?op-1:op;
      if(k>0){const ms=missing(v,g),w=[...new Set(ms.nice.flatMap(x=>x.f))],o=B.odds(v,B.open(v),MINL.exalt[1]);S.push({k:'fill',n:k,sides:B.open(v),want:w,p:sumO(o,0,w)+sumO(o,1,w),c:k*PRICE.exalt[1],act:{op:'exalt',g:1}});for(let j=0;j<k;j++){const y=nextSide(v,g);if(y){const m0=v.m.length;put(y.nice.length?y.nice:Object.keys(poolFam(v.b)).filter(f=>poolFam(v.b)[f][0].has(y.t)&&!v.m.some(m=>grp(m)==f)),y.t);if(v.m.length==m0)break}}}
      if(last){const y=nextSide(v,g);if(y)S.push(boneStep(v,y))}}
    /* weapons: finish with + Attack Skills */
    if(mode!='wear'&&!it0.cor&&MARTIAL.includes(X.bases[v.b].t)&&!(it0.r==2&&!B.open(it0).length)){const w=battle(v,g,mode);if(w&&w.gain>0){S.push({k:'bat',w,ess:w.e,id:w.id,p:w.up,c:w.c});const y=w.l.reduce((a,x)=>tf(v,x)<tf(v,a)?x:a);v.m=[...v.m.filter(x=>x!=y),{i:w.id,v:[],c:1}]}}
    /* swap a bad mod once the item is full */
    if(it0.r==2&&bad.length&&!it0.cor){const full=!B.open(it0).length;S.push({k:'fix',bad,mv:full?best:null,full,act:full&&best?{op:best.op,g:best.g,om:best.om,ess:best.ess,tg:best.tg}:null,c:best?best.c:0,p:best?best.up:0});
      /* with open slots, the forgemark waits until the item is full */
      if(!full&&grades(v).length){const tg=bad.map(m=>v.m.findIndex(x=>x.i==m.i)).filter(i=>i>=0&&canMark(v.m[i])),w=tg.length?bestMark(v,g,mode,tg):null,s=S[S.length-1];if(w){s.later=w;if(w.v>0)s.mv=w}}}
    else if(it0.r==2&&!B.open(it0).length&&best)S.push({k:'fix',bad,mv:best,full:true,act:{op:best.op,g:best.g,om:best.om,ess:best.ess,tg:best.tg},c:best.c,p:best.up});
    return S}
  /* every useful mod that still fits, what it does for the price and how to get it */
  function addable(it,g){if(it.cor||it.hid)return[];const z={...cl(it),r:2},F=poolFam(z.b),l=B.lim(z),op=[0,1].filter(t=>l[t]>z.m.filter(m=>B.ty(m)==t).length),ms=missing(z,g),mk=new Set(ms.must.flatMap(x=>x.f)),p0=price1(z,g),out=[],seen=new Set();
    for(const x of [...ms.must,...ms.nice])for(const f of x.f){if(seen.has(f))continue;const t=op.find(t=>F[f][0].has(t));if(t==null)continue;let m=mid(z,[f],t);if(!m)continue;seen.add(f);const e=it.r<2?greater(it).find(e=>M[e.m[X.bases[z.b].p]][1]==f&&(it.r==0||!B.whyEss(it,e,new Set()))):null;if(e)m={...half(e.m[X.bases[z.b].p]),c:1};const y={...z,m:[...z.m,m]},p=B.odds(z,[t],MINL.exalt[1])[t+f]||0;if(!p&&!e)continue;
      out.push({f,t,m,y,e,p,key:mk.has(f),up:price1(y,g)/p0+(score(y,g)-score(z,g))*2})}
    return out.sort((a,b)=>b.key-a.key||b.up-a.up||b.p-a.p)}
  /* ---- rerolling one mod ---- */
  const markKey=b=>{const t=X.bases[b].t;return t=='Jewel'?'mGem':['Ring','Amulet'].includes(t)?'mJwl':MARTIAL.includes(t)||['Wand','Staff','Sceptre','Quiver'].includes(t)?'mWep':'mArm'};
  const grades=it=>[0,1,2].filter(x=>PRICE[markKey(it.b)][x]!=null&&!B.why({...it,r:2},'mark',x,new Set()));
  const useful=(it,R,m)=>['must','nice'].includes(R.get(m))&&tf(it,m)>=.6, 
    /* what a changed item is worth next to the one you have. My price curves don't see every mod, so one more useful mod counts as roughly 10 to 15% more. */
    valOf=(it,g,mode)=>{if(mode=='wear')return y=>obj(y,g,mode);const p0=price(it,g),s0=score(it,g);return y=>{const p=price(y,g),d=score(y,g)-s0,q=p0*(1+1.2*d);return d>0?p<p0*.98?p:Math.max(p,q):Math.min(p,q)}};
  /* take m off and put every mod that can come back in its place: chance to be better, chance to be worse, average value */
  function swap(it,g,mode,m,min,side){const z={...it,m:it.m.filter(x=>x!=m)},ty=side!=null?[side]:B.open(z);let ids=B.avail(z,ty,min);if(!ids.length)return null;
    if(mode=='wear'&&ids.length>16){const w=ids.map(B.wt),T=w.reduce((a,x)=>a+x,0),o=[];let c=0,k=0;ids.forEach((id,j)=>{c+=w[j];while(k<16&&c>=(k+.5)*T/16){o.push(id);k++}});ids=o}
    const flat=mode=='wear'&&ids.length==16,s0=score(it,g),n0=mode=='wear'?obj(it,g,mode):0,VL=valOf(it,g,mode),F={};let W0=0,up=0,dn=0,ev=0;
    for(const id of ids){const w=flat?1:B.wt(id),nw=half(id),y={...z,m:[...z.m,nw]},v=VL(y),d=mode=='wear'?v-n0:(score(y,g)-s0)*40;W0+=w;ev+=w*v;if(d>.8&&(mode=='wear'||['must','nice'].includes(roles(y,g).get(nw)))){up+=w;F[M[id][1]]=(F[M[id][1]]||0)+w}else if(d<-.8)dn+=w}
    return{up:up/W0,dn:dn/W0,ev:ev/W0,f:Object.keys(F).sort((a,b)=>F[b]-F[a])}}
  /* mark some mods and reforge: exact for one mod, practice rolls for several */
  function mark(it,g,mode,tg,x){const c=PRICE[markKey(it.b)][x]*tg.length,VL=valOf(it,g,mode),now=VL(it);let e;if(tg.length==1)e=swap(it,g,mode,it.m[tg[0]],MINL.mark[x],B.ty(it.m[tg[0]]));
    else{const n=mode=='wear'?16:80,s0=score(it,g);e={up:0,dn:0,ev:0,f:[]};for(let k=0;k<n;k++){const y=B.use(it,'mark',x,new Set(),null,tg).it,v=VL(y),d=mode=='wear'?v-now:(score(y,g)-s0)*40;const Q=mode=='wear'?null:roles(y,g);e.up+=(d>.8&&(!Q||y.m.some(m=>m.f&&['must','nice'].includes(Q.get(m)))))/n;e.dn+=(d<-.8)/n;e.ev+=v/n}}
    return e&&{...e,op:'mark',g:x,om:[],tg,c,hit:1,lose:0,av:(e.ev-now)*(mode=='wear'?1:SALE)-(mode=='wear'?0:c),v:mode=='wear'?e.ev-now-Math.log1p(c)*.5:(e.ev-now)*SALE-c}}
  const bestMark=(it,g,mode,tg)=>grades(it).map(x=>mark(it,g,mode,tg,x)).filter(Boolean).sort((a,b)=>b.v-a.v)[0]||null;
  const canMark=m=>!m.f&&!m.d&&!m.h;
  /* how lucky the numbers of a mod are, 0 to 1, and the chance that a reroll beats them */
  function luck(m){const T=[...M[m.i][4].matchAll(/\((-?[\d.]+)-(-?[\d.]+)\)/g)].map(([,a,b],k)=>({a:+a,b:+b,v:m.v[k],d:/\./.test(a+b)?10:1})).filter(x=>x.b!=x.a);if(!T.length)return null;
    const pos=T.reduce((a,x)=>a+(x.v-x.a)/(x.b-x.a),0)/T.length;let n=0,up=0;(function go(k,s){if(k==T.length){n++;up+=s/T.length>pos+1e-6;return}const x=T[k],c=Math.round((x.b-x.a)*x.d),q=Math.max(1,Math.ceil(c/60));for(let j=0;j<=c;j+=q)go(k+1,s+j/c)})(0,0);return{T,pos:Math.max(0,Math.min(1,pos)),up:up/n}}
  /* every way to get rid of mod number k, best first */
  function ways(it,g,mode,k,deep=true){const m=it.m[k],T=B.ty(m),R=roles(it,g),r=R.get(m),t=tf(it,m),L=luck(m),wear=mode=='wear',VL=valOf(it,g,mode),now=VL(it),out={m,k,L,W:[]},wantIt=['must','nice'].includes(r);
    out.kind=it.cor?'cor':m.f?'lock':r=='skip'?'wrong':!wantIt?'luck':t<.6?'tier':L&&L.pos<.5?'num':'keep';if(it.cor||m.f)return out;
    if(L){const c=PRICE.divine[0];let ev=0;const n=wear?12:150;for(let j=0;j<n;j++){const y=B.use(it,'divine').it;ev+=(wear?obj(y,g,mode):price(y,g))/n}out.div={c,up:L.up,av:(ev-now)*(wear?1:SALE)-(wear?0:c)}}
    out.now=now;if(!deep&&!['wrong','tier'].includes(out.kind))return out;
    const C={},sw=(x,min)=>C[it.m.indexOf(x)+'|'+min]??=swap(it,g,mode,x,min)||{up:0,dn:1,ev:now,f:[]},fin=w=>({...w,av:(w.ev-now)*(wear?1:SALE)-(wear?0:w.c),v:wear?w.ev-now-Math.log1p(w.c)*.5:(w.ev-now)*SALE-w.c});
    if(it.r==1){const o=it.m.find(x=>x!=m),ok=o&&useful(it,R,o),f=plan(B.fresh(it.b,it.il),g,mode)[0],a=swap(it,g,mode,m,MINL.aug[1],T),mk=grades(it)[0];
      if(ok&&mk!=null&&canMark(m)){const e=swap({...it,r:2},g,mode,m,MINL.mark[mk],T);if(e)out.W.push({k:'later',op:'mark',g:mk,om:[],c:PRICE[markKey(it.b)][mk],hit:1,lose:0,up:e.up,f:e.f})}
      if(f&&f.k=='first')out.W.push({k:'fresh',c:f.c,n:f.n,hit:1,up:1,lose:0,f:[],act:{op:'fresh'}});
      if(a){const ex=om=>out.W.push({k:'annul',op:'annul',g:0,om,c:PRICE.annul[0]+PRICE.aug[1]+om.reduce((s,x)=>s+PRICE[x][0],0),hit:om.length||it.m.length==1?1:1/it.m.length,lose:ok&&!om.length?1/it.m.length:0,up:a.up,f:a.f,act:{op:'annul',om}});ex([]);if(it.m.length>1)ex([T?'oDexAn':'oSinAn'])}
      return out}
    if(it.r!=2)return out;
    /* forgemarks take exactly the mod you click */
    if(canMark(m)){const G=grades(it).map(x=>mark(it,g,mode,[k],x)).filter(Boolean);if(G.length)out.W.push(...G.filter((w,i)=>i==0||w.v>G[0].v).map(w=>({k:'mark',...w})));
      const bad=it.m.map((x,i)=>i).filter(i=>R.get(it.m[i])=='skip'&&canMark(it.m[i]));if(r=='skip'&&bad.length>1){const w=bestMark(it,g,mode,bad);if(w)out.W.push({k:'mark',all:1,...w})}}
    out.nomark=it.m.some(x=>x.f)?'frac':m.d?'des':canMark(m)&&!grades(it).length?'il':m.c?'craft':'';
    if(m.d){const z={...it,m:it.m.filter(x=>x!=m)},s=B.lim(z)[T]-z.m.filter(x=>B.ty(x)==T).length,e=sw(m,1),f=e.f;out.W.push(fin({k:'light',op:'annul',g:0,om:['oLight'],c:PRICE.annul[0]+PRICE.oLight[0]+bone(it.b),hit:1,lose:0,up:1-Math.pow(1-e.up,3),dn:Math.pow(e.dn,3),ev:e.ev,f,act:{op:'annul',om:['oLight']}}))}
    /* chaos orbs pick by chance, omens narrow it down */
    const loose=it.m.filter(x=>!x.f&&!x.h),side=T?'oDexEr':'oSinEr',low=l=>{const q=Math.min(...l.map(x=>M[x.i][2]));return l.filter(x=>M[x.i][2]==q)},seen=[];
    for(const om of [[],['oWhit'],[side],['oWhit',side]]){let l=om.includes(side)?loose.filter(x=>B.ty(x)==T):loose;if(om.includes('oWhit'))l=low(l);if(!l.includes(m)){if(om.length==1&&om[0]=='oWhit')out.whit=l[0];continue}const hit=1/l.length;if(seen.some(h=>h>=hit))continue;seen.push(hit);
      const A=[1,2].filter(x=>!B.why(it,'chaos',x,new Set(om))&&it.il>=MINL.chaos[x]).map(x=>{const E=l.map(y=>sw(y,MINL.chaos[x]));return fin({k:'chaos',op:'chaos',g:x,om,c:PRICE.chaos[x]+om.reduce((s,y)=>s+PRICE[y][0],0),hit,lose:l.filter(y=>y!=m&&useful(it,R,y)).length/l.length,up:sw(m,MINL.chaos[x]).up,ev:E.reduce((s,e)=>s+e.ev,0)/E.length,f:sw(m,MINL.chaos[x]).f,act:{op:'chaos',g:x,om}})}).sort((a,b)=>b.v-a.v);if(A[0])out.W.push(A[0])}
    /* perfect essences and alloys: the new mod is certain, the removed one is not */
    let E=null;const s0=score(it,g);for(const e of X.ess){const id=e.m[X.bases[it.b].p];if(!e.k||id==null)continue;const mm=half(id),good=score({...it,m:[...it.m.filter(x=>x!=m),mm]},g)-s0>.02;if(!good)continue;for(const om of [[],[T?'oDexCr':'oSinCr']]){if(B.whyEss(it,e,new Set(om)))continue;const l=B.swaps(it,M[id],new Set(om));if(!l.includes(m))continue;const w=fin({k:'ess',op:'ess',g:0,ess:e,id,om,c:e.p+om.reduce((s,y)=>s+PRICE[y][0],0),hit:1/l.length,lose:l.filter(y=>y!=m&&useful(it,R,y)).length/l.length,up:1,ev:l.reduce((s,y)=>s+VL({...it,m:[...it.m.filter(x=>x!=y),mm]}),0)/l.length,f:[M[id][1]],act:{op:'ess',om,ess:e}});if(!E||w.v>E.v)E=w}}
    if(E)out.W.push(E);
    out.W.forEach(w=>{w.act??={op:w.op,g:w.g,om:w.om,tg:w.tg}});/* if nothing pays off, the cheapest way to a good result comes first */const pays=out.W.some(w=>w.v>0),k2=w=>(w.c+w.lose*(wear?20:now))/(w.hit*Math.max(w.up,.02));out.pays=pays;out.W.sort(pays?(a,b)=>b.v-a.v:(a,b)=>k2(a)-k2(b));out.free=B.open(it).length;return out}
  /* the mod most in need of a reroll */
  function worst(it,g){const R=roles(it,g);let b=-1,bv=9;it.m.forEach((m,i)=>{if(m.h||m.f)return;const r=R.get(m),L=luck(m),v=r=='skip'?0:['must','nice'].includes(r)?tf(it,m)<.6?1+tf(it,m):2+(L?L.pos:1):4;if(v<bv){bv=v;b=i}});return b<0?it.m.findIndex(m=>!m.h):b}
  function advise(it,g,mode,N=60){
    const A={rate:rate(it,g),price:price(it,g),roles:roles(it,g),wear:mode=='wear'?ctx.wear(it):null,plan:[]};A.full=it.r==2&&!B.open(it).length&&!it.hid;A.miss=missing(it,g);
    if(it.cor){A.v='cor';return A}if(it.hid){A.v='hid';return A}
    const F=[];if(!A.full)for(let k=0;k<N;k++){const f=finish(it,g,mode),w=mode=='wear'?ctx.wear(f.it):null;F.push({p:price(f.it,g),c:f.c,ok:w&&!w.cant&&!w.sp&&w.score>=3})}
    const cp=q(F.map(x=>x.p),.95);if(F.length)A.fin={p:F.filter(f=>f.ok).length/N,cost:q(F.map(f=>f.c),.5),mid:q(F.map(f=>f.p),.5),top:q(F.map(f=>f.p),.9),win:F.filter(f=>f.p*SALE>A.price*SALE+f.c).length/N,div:F.filter(f=>f.p>=RATE.div).length/N,ev:F.reduce((a,f)=>a+Math.min(f.p,cp,10*RATE.div)*SALE-f.c,0)/N-A.price*SALE};
    /* an unfinished item with good mods is worth part of what a crafter can still make from it */
    if(A.fin)A.asis=Math.max(A.price,(A.fin.ev+A.price*SALE)*.5);
    /* for a full item: is any swap worth it? */
    let best=null;if(A.full){const cand=[],add=(op,g0,om=[],ess)=>{if(ess?B.whyEss(it,ess,new Set(om)):B.why(it,op,g0,new Set(om)))return;cand.push({op,g:g0,om,ess,c:(ess?ess.p:PRICE[op][g0]??PRICE[op][0])+om.reduce((a,o)=>a+PRICE[o][0],0)})};
      for(const x of[1,2])for(const o of[[],['oWhit'],['oSinEr'],['oDexEr']])add('chaos',x,o);for(const e of X.ess)if(e.k&&e.m[X.bases[it.b].p]!=null){const f=M[e.m[X.bases[it.b].p]][1];if(f==ATLV||g.must.some(x=>x[1].includes(f))||g.nice.some(x=>x[1].includes(f)))for(const o of[[],['oSinCr'],['oDexCr']])add('ess',0,o,e)}
      const now=obj(it,g,mode),r0=score(it,g),VL=mode=='wear'?null:valOf(it,g,mode);for(const a of cand){let up=0,dn=0,s=0,pr=0;const n=30;for(let k=0;k<n;k++){const y=settle(B.use(it,a.op,a.g||0,new Set(a.om),a.ess).it,g,mode),d=mode=='wear'?obj(y,g,mode)-now:(score(y,g)-r0)*40;s+=d;up+=d>.8;dn+=d<-.8;pr+=VL?VL(y):0}a.up=up/n;a.dn=dn/n;a.pr=(pr/n-A.price)*SALE-a.c;a.v=mode=='wear'?s/n-Math.log1p(a.c)*.5:a.pr}
      if(grades(it).length&&it.r==2){const R=A.roles,bad=it.m.map((m,i)=>i).filter(i=>R.get(it.m[i])=='skip'&&canMark(it.m[i])),w=bad.length?bestMark(it,g,mode,bad):null;if(w){cand.push(w);A.mk=w}}
      cand.sort((a,b)=>b.v-a.v);if(cand[0]&&cand[0].v>(mode=='wear'?.05:0)&&cand[0].up>cand[0].dn*.5)best=cand[0]}
    A.best=best;A.plan=plan(it,g,mode,best);
    /* first the orb that picks at random, then the forgemark that locks */
    if(best&&best.op!='mark'&&A.mk&&A.mk.v>0){const k=A.plan.findIndex(s=>s.k=='fix'),bad=it.m.filter(m=>A.roles.get(m)=='skip'&&canMark(m));A.plan.splice(k+1,0,{k:'fix',bad,mv:A.mk,full:true,act:null,c:A.mk.c,p:A.mk.up})}
    const f=A.fin;
    if(mode=='wear'){const up=!A.wear.cant&&!A.wear.sp&&A.wear.score>=3;A.v=up?(A.full?'done':'upgo'):A.full?(best?'risk':'stop'):f.p>=.25?'go':f.p>=.06?'risk':it.r==0?'bad':it.r==1?'over':'stop'}
    else A.v=A.full?(best?'risk':A.price>=1?'sellnow':'junk'):it.r==1&&A.plan[0]?.k=='over'?'over':f.win>=.35&&f.ev>0?'go':f.win>=.12||f.ev>0?'risk':A.price>=1?'sellnow':it.r==0?'bad':it.r==1?'over':'junk';
    return A}
  return{battle,POL,polOf,rollOne,starts,nextSide,ways,worst,luck,markKey,grades,addable,boneKey,pickEss,pscore,read,rate,price,price1,advise,plan,rank,tf,roles,goals,bestGoal,missing,score,poolFam,cap,dpsOf,bone,extras,restore,N0,special,finish}}
