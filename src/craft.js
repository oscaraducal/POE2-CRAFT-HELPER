/* Crafting bench rules. An item is {b:base index, il:item level, r:0 normal|1 magic|2 rare, m:[{i:mod id, v:[rolls], f,c,d,h}]}.
   f = fractured, c = crafted (essence or alloy), d = desecrated, h = hidden until revealed. */
const LIM=[[0,0],[1,1],[3,3]];
/* every price is in chaos and gets filled in from the price feed */
const PRICE={};
const PID={trans:['CurrencyUpgradeToMagic','CurrencyUpgradeToMagic2','CurrencyUpgradeToMagic3'],aug:['CurrencyAddModToMagic','CurrencyAddModToMagic2','CurrencyAddModToMagic3'],regal:['CurrencyUpgradeMagicToRare','CurrencyUpgradeMagicToRare2','CurrencyUpgradeMagicToRare3'],exalt:['CurrencyAddModToRare','CurrencyAddModToRare2','CurrencyAddModToRare3'],chaos:['CurrencyRerollRare','CurrencyRerollRare2','CurrencyRerollRare3'],alch:['CurrencyUpgradeToRare'],annul:['CurrencyRemoveMod'],divine:['CurrencyModValues'],frac:['CurrencyFractureRare'],
 bJew:['AbyssalBenchTicketJewellery'],bArm:['AbyssalBenchTicketArmour'],bWep:['AbyssalBenchTicketWeapon'],bGem:['AbyssalBenchTicketJewel'],
 mWep:['ConquerorsReforgeWeaponLow','ConquerorsReforgeWeapon','ConquerorsReforgeWeaponHigh'],mArm:['ConquerorsReforgeArmourLow','ConquerorsReforgeArmour','ConquerorsReforgeArmourHigh'],mJwl:['ConquerorsReforgeJewelleryLow','ConquerorsReforgeJewellery','ConquerorsReforgeJewelleryHigh'],mGem:['ConquerorsReforgeJewel'],
 oSinEx:['OmenOnExaltAddPrefixes'],oDexEx:['OmenOnExaltAddSuffixes'],oGrEx:['OmenOnExaltAddTwoMods'],oSinEr:['OmenOnChaosPrefix'],oDexEr:['OmenOnChaosSuffix'],oWhit:['OmenOnChaosLowestLevelMod'],oSinAn:['OmenOnAnnulRemovePrefixes'],oDexAn:['OmenOnAnnulRemoveSuffixes'],oSinCr:['OmenOnPerfectEssencePrefix'],oDexCr:['OmenOnPerfectEssenceSuffix'],oSinNe:['OmenOnAbyssAddPrefixes'],oDexNe:['OmenOnAbyssAddSuffixes'],oEcho:['OmenOnAbyssRerollOptions'],oLight:['OmenOnAnnulRemoveAbyssMod'],oBless:['OmenOnDivineRerollImplicits']};
const MINL={trans:[1,44,70],aug:[1,44,70],regal:[1,35,50],exalt:[1,35,50],chaos:[1,35,50],mark:[1,35,50],alch:[1],bone:[1]};
const ORBS=[
 ['trans','Orb of Transmutation','Turns a Normal item Magic and adds 1 mod.'],
 ['aug','Orb of Augmentation','Adds the second mod to a Magic item.'],
 ['regal','Regal Orb','Turns a Magic item Rare, keeps its mods and adds 1 more.'],
 ['alch','Orb of Alchemy','Turns a Normal or Magic item Rare with 4 random mods. Old mods are lost.'],
 ['exalt','Exalted Orb','Adds 1 random mod to a Rare item that has an open slot.'],
 ['chaos','Chaos Orb','Removes 1 random mod from a Rare item, then adds 1 random mod.'],
 ['annul','Orb of Annulment','Removes 1 random mod.'],
 ['divine','Divine Orb','Rerolls the numbers of every mod, inside each tier. Fractured mods stay as they are.'],
 ['frac','Fracturing Orb','Locks 1 random mod forever. Needs a Rare with at least 4 mods that can be locked.'],
 ['bone','Preserved Bone','Desecrates a Rare: adds 1 hidden mod, and you pick it from 3 options.']];
const OMENS=[
 ['oSinEx','Omen of Sinistral Exaltation','exalt','The next Exalted Orb adds only a prefix.'],
 ['oDexEx','Omen of Dextral Exaltation','exalt','The next Exalted Orb adds only a suffix.'],
 ['oGrEx','Omen of Greater Exaltation','exalt','The next Exalted Orb adds 2 mods.'],
 ['oWhit','Omen of Whittling','chaos','The next Chaos Orb removes the lowest level mod.'],
 ['oSinEr','Omen of Sinistral Erasure','chaos','The next Chaos Orb removes only a prefix.'],
 ['oDexEr','Omen of Dextral Erasure','chaos','The next Chaos Orb removes only a suffix.'],
 ['oSinAn','Omen of Sinistral Annulment','annul','The next Orb of Annulment removes only a prefix.'],
 ['oDexAn','Omen of Dextral Annulment','annul','The next Orb of Annulment removes only a suffix.'],
 ['oLight','Omen of Light','annul','The next Orb of Annulment removes only a desecrated mod.'],
 ['oBless','Omen of the Blessed','divine','The next Divine Orb rerolls only the implicit mod.'],
 ['oSinCr','Omen of Sinistral Crystallisation','ess','The next Perfect Essence or Alloy removes only a prefix.'],
 ['oDexCr','Omen of Dextral Crystallisation','ess','The next Perfect Essence or Alloy removes only a suffix.'],
 ['oSinNe','Omen of Sinistral Necromancy','bone','The next bone adds only a prefix.'],
 ['oDexNe','Omen of Dextral Necromancy','bone','The next bone adds only a suffix.'],
 ['oEcho','Omen of Abyssal Echoes','bone','Lets you reroll the 3 revealed options once.']];
function Bench(X,rnd=Math.random){
  const M=X.mods, pick=a=>a[Math.floor(rnd()*a.length)], ty=m=>m.h?m.t:M[m.i][0], cnt=(it,t)=>it.m.filter(m=>ty(m)==t).length;
  /* prefix and suffix limits; a few bases change them */
  const lim=it=>{if(it.r!=2)return LIM[it.r];const a=X.bases[it.b].t=='Jewel'?[2,2]:[3,3];for(const [,s,n,k] of (X.bases[it.b].imp||'').matchAll(/([+-])(\d) (Prefix|Suffix) Modifiers? allowed/gi))a[/pre/i.test(k)?0:1]+=(s=='+'?1:-1)*n;return a};
  /* The real odds are hidden. Best tiers are made rarer here, and skill levels and fast boots much rarer, because their market price only makes sense that way. */
  const wt={};for(const p of Object.values(X.pools)){const F={};for(const i of p.m)(F[M[i][0]+M[i][1]]??=[]).push(i);for(const k in F){const l=[...new Set(F[k].map(i=>M[i][2]))].sort((a,b)=>b-a),s=/SkillGemLevel/.test(k)?[.05,.2,.5]:/MovementVelocity/.test(k)?[.12,.3,.6]:l.length<3?[1,1]:[.3,.55,.8];for(const i of F[k])wt[i]=s[l.indexOf(M[i][2])]??1}}
  const W=i=>wt[i]??1, wpick=a=>{let s=0;for(const i of a)s+=W(i);s*=rnd();for(const i of a){s-=W(i);if(s<=0)return i}return a[a.length-1]};
  const open=it=>{const l=lim(it);return[0,1].filter(t=>cnt(it,t)<l[t])};
  const roll=id=>[...M[id][4].matchAll(/\((-?[\d.]+)-(-?[\d.]+)\)/g)].map(([,a,b])=>{const d=/\./.test(a+b)?10:1;return Math.round((+a+(b-a)*rnd())*d)/d});
  const text=m=>{let k=0;return M[m.i][4].replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g,()=>m.v[k++])};
  const pool=it=>X.pools[X.bases[it.b].p];
  /* Mods that can be added now. If a family has nothing at the minimum level, its best tier stays in the pool, as in game. */
  function avail(it,types,min=1,extra=[]){
    const has=new Set(it.m.map(m=>M[m.i][1])), fam={};
    for(const id of [...pool(it).m,...extra]){const q=M[id];if(!types.includes(q[0])||has.has(q[1])||q[2]>it.il)continue;(fam[q[0]+q[1]]??=[]).push(id)}
    const out=[];for(const k in fam){const ok=fam[k].filter(i=>M[i][2]>=min);if(ok.length)out.push(...ok);else{const t=Math.max(...fam[k].map(i=>M[i][2]));out.push(...fam[k].filter(i=>M[i][2]==t))}}
    return out}
  const add=(it,types,min,flag)=>{const a=avail(it,types,min);if(!a.length)return null;const id=wpick(a),m={i:id,v:roll(id),...flag};it.m.push(m);return m};
  const loose=it=>it.m.filter(m=>!m.f);
  const fresh=(b,il)=>({b,il,r:0,m:[],iv:roll2(X.bases[b].imp)});
  function roll2(s){return s.replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g,(_,a,b)=>{const d=/\./.test(a+b)?10:1;return Math.round((+a+(b-a)*rnd())*d)/d})}
  /* new numbers for the implicit lines that have a range */
  const itpl=s=>s.replace(/\(-?[\d.]+--?[\d.]+\)/g,'#').replace(/\d[\d.]*/g,'#'), rimp=it=>(X.bases[it.b].imp||'').split('\n').filter(l=>/\(-?[\d.]+--?[\d.]+\)/.test(l)&&(it.iv||'').split('\n').some(x=>itpl(x)==itpl(l)));
  const reiv=it=>{const L=(it.iv||'').split('\n');for(const l of rimp(it))L[L.findIndex(x=>itpl(x)==itpl(l))]=roll2(l);it.iv=L.join('\n')};
  /* why(it,op,omens) -> '' if the currency can be used, or the reason it cannot */
  function why(it,op,g,om,ess){
    const R=['Normal','Magic','Rare'][it.r], side=(a,b)=>om.has(a)?0:om.has(b)?1:-1;
    if(it.m.some(m=>m.h)&&op!='reveal')return'Reveal the hidden mod first.';
    if(op=='trans')return it.r==0?'':'Only works on a Normal (white) item. This one is '+R+'.';
    if(op=='aug')return it.r!=1?'Only works on a Magic (blue) item. This one is '+R+'.':it.m.length<2?'':'This Magic item already has both mods.';
    if(op=='regal')return it.r==1?'':'Only works on a Magic (blue) item. This one is '+R+'.';
    if(op=='alch')return it.r<2?'':'Only works on a Normal or Magic item.';
    if(op=='divine'){if(it.r==2&&it.m.length&&it.m.every(m=>m.f)&&!rimp(it).length)return'Every mod is fractured, so no number can change.';return om.has('oBless')?rimp(it).length?'':'The implicit has no range to reroll.':it.m.length||rimp(it).length?'':'There are no mods to reroll.'}
    if(op=='annul'){if(om.has('oLight'))return it.m.some(m=>m.d)?'':'There is no desecrated mod to remove.';const s=side('oSinAn','oDexAn'),l=loose(it).filter(m=>s<0||ty(m)==s);return l.length?'':it.m.length?'There is no '+(s==0?'prefix':s==1?'suffix':'mod')+' it could remove.':'There are no mods to remove.'}
    if(it.r!=2)return'Only works on a Rare (yellow) item. This one is '+R+'.';
    if(op=='exalt'){const s=side('oSinEx','oDexEx'),o=open(it).filter(t=>s<0||t==s);return o.length?'':s<0?'Every mod slot is full.':'Every '+(s?'suffix':'prefix')+' slot is full.'}
    if(op=='chaos'){const s=side('oSinEr','oDexEr');return loose(it).some(m=>s<0||ty(m)==s)?'':'There is nothing it could remove.'}
    if(op=='mark')return it.m.some(m=>m.f)?'An item that already has a fractured mod can’t be Forgemarked.':g==0&&it.il>64&&X.bases[it.b].t!='Jewel'?'The basic Forgemark only works up to item level 64. This one is '+it.il+'.':it.il<MINL.mark[g]?'Needs item level '+MINL.mark[g]+' or higher.':'';
    if(op=='frac')return it.m.some(m=>m.f)?'This item already has a fractured mod.':it.m.filter(m=>!m.d).length<4?'Needs at least 4 mods that are not desecrated.':'';
    if(op=='bone'){if(it.m.some(m=>m.d))return'An item can hold only one desecrated mod.';const s=side('oSinNe','oDexNe');if(open(it).length&&s>=0&&!open(it).includes(s))return'Every '+(s?'suffix':'prefix')+' slot is full.';return''}
    return''}
  function whyEss(it,e,om){
    const id=e.m[X.bases[it.b].p], q=M[id]; if(it.m.some(m=>m.h))return'Reveal the hidden mod first.';
    if(e.k==0){if(it.r!=1)return'Only works on a Magic (blue) item. This one is '+['Normal','Magic','Rare'][it.r]+'.';if(cnt(it,q[0])>=lim({...it,r:2})[q[0]])return'Every '+(q[0]?'suffix':'prefix')+' slot is full.';return it.m.some(m=>M[m.i][1]==q[1])?'The item already has a mod of this kind.':''}
    if(it.r!=2)return'Only works on a Rare (yellow) item. This one is '+['Normal','Magic','Rare'][it.r]+'.';
    if(it.m.some(m=>m.c))return'An item can hold only one crafted mod, and this one has it.';
    return swaps(it,q,om).length?'':'It cannot remove a mod that would make room for this one.'}
  const swaps=(it,q,om)=>{const s=om.has('oSinCr')?0:om.has('oDexCr')?1:-1;return loose(it).filter(m=>(s<0||ty(m)==s)&&(ty(m)==q[0]||cnt(it,q[0])<lim(it)[q[0]])&&!it.m.some(x=>x!=m&&M[x.i][1]==q[1]))};
  /* use(it,op,g,omens) -> {it, log, used:[omens]}; it is a new object */
  function use(it0,op,g=0,om=new Set(),ess,tg){
    const it=JSON.parse(JSON.stringify(it0)),log=[],used=[],min=(MINL[op]||[1])[g]||1,take=o=>{if(om.has(o)){used.push(o);return true}return false};
    const rem=m=>{it.m.splice(it.m.indexOf(m),1);log.push(['-',m])},plus=m=>{if(m)log.push(['+',m])};
    if(op=='trans'){it.r=1;plus(add(it,[0,1],min))}
    else if(op=='aug')plus(add(it,open(it),min));
    else if(op=='regal'){it.r=2;plus(add(it,open(it),min))}
    else if(op=='alch'){it.r=2;it.m=[];for(let k=0;k<4;k++)plus(add(it,open(it),1))}
    else if(op=='exalt'){const s=take('oSinEx')?0:take('oDexEx')?1:-1,n=take('oGrEx')?2:1;for(let k=0;k<n;k++){const o=open(it).filter(t=>s<0||t==s);if(o.length)plus(add(it,o,min))}}
    else if(op=='annul'&&take('oLight'))rem(it.m.find(m=>m.d));
    else if(op=='annul'){const s=take('oSinAn')?0:take('oDexAn')?1:-1;rem(pick(loose(it).filter(m=>s<0||ty(m)==s)))}
    else if(op=='chaos'){const s=take('oSinEr')?0:take('oDexEr')?1:-1;let l=loose(it).filter(m=>s<0||ty(m)==s);if(take('oWhit')){const lo=Math.min(...l.map(m=>M[m.i][2]));l=l.filter(m=>M[m.i][2]==lo)}rem(pick(l));plus(add(it,open(it),min))}
    else if(op=='mark'){/* the chosen mods go, and each one comes back as a random fractured mod on the same side */const L=tg.map(k=>it.m[k]),sd=L.map(ty);L.forEach(rem);sd.forEach(t=>plus(add(it,[t],min,{f:1})))}
    else if(op=='divine'){if(take('oBless')){reiv(it);log.push(['i']);return{it,log,used}}reiv(it);it.m.forEach(m=>{if(!m.f)m.v=roll(m.i)});log.push(['~'])}
    else if(op=='frac'){const m=pick(it.m.filter(m=>!m.d));m.f=1;log.push(['f',m])}
    else if(op=='bone'){const s=take('oSinNe')?0:take('oDexNe')?1:-1;if(!open(it).length)rem(pick(loose(it).filter(m=>s<0||ty(m)==s)));const t=pick(open(it).filter(t=>s<0||t==s));it.hid={t,o:opts(it,t),re:take('oEcho')};it.m.push({i:-1,h:1,t});log.push(['h',t])}
    else if(op=='ess'){const id=ess.m[X.bases[it.b].p],q=M[id];if(ess.k){const l=swaps(it,q,om);take('oSinCr')||take('oDexCr');rem(pick(l))}it.r=2;const m={i:id,v:roll(id),c:1};it.m.push(m);plus(m)}
    return{it,log,used}}
  function opts(it,t){const o=[],vis={...it,m:it.m.filter(m=>!m.h)};let a=avail(vis,[t],1,pool(it).v);while(o.length<3&&a.length){const id=wpick(a);o.push({i:id,v:roll(id),d:1});a=a.filter(x=>M[x][1]!=M[id][1])}return o}
  function reveal(it0,k){const it=JSON.parse(JSON.stringify(it0)),m=it.hid.o[k];it.m=it.m.filter(x=>!x.h);it.m.push(m);delete it.hid;return{it,log:[['+',m]],used:[]}}
  function echo(it0){const it=JSON.parse(JSON.stringify(it0));it.hid.o=opts(it,it.hid.t);it.hid.re=false;return{it,log:[],used:[]}}
  /* chance that the next random mod is each family */
  function odds(it,types,min){const a=avail(it,types,min),o={},s=a.reduce((x,i)=>x+W(i),0);for(const i of a){const k=M[i][0]+M[i][1];o[k]=(o[k]||0)+W(i)/s}return o}
    return{M,rimp,itpl,swaps,text,fresh,why,whyEss,use,reveal,echo,odds,open,avail,ty,lim,wt:W,base:it=>X.bases[it.b]}
}
