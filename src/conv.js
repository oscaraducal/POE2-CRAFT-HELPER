/* bench item -> game text -> parsed item, with real base numbers for every class */
const W1=['Gloom','Raven','Dire','Ember','Hollow','Storm','Bone','Night','Grave','Ash'],W2=['Whorl','Knot','Bite','Shroud','Mark','Song','Ward','Coil','Fang','Veil'];
function Converter(X,B,DB){const M=X.mods;
  return(it,name)=>{const b=X.bases[it.b],L=['Item Class: '+X.cls[b.t],'Rarity: '+['Normal','Magic','Rare'][it.r],it.r==2?(name||'Practice Item'):b.n,b.n,'--------'];
    const red=it.m.filter(m=>!m.h&&M[m.i][1]=='LocalAttributeRequirements').reduce((a,m)=>a+(+B.text(m).match(/\d+/)[0]),0),q=v=>Math.round(v*(1-red/100));
    if(it.q)L.push('Quality: +'+it.q+'% (augmented)');
    L.push('Requires: Level '+b.lv+(b.str?', '+q(b.str)+' Str':'')+(b.dex?', '+q(b.dex)+' Dex':'')+(b.int?', '+q(b.int)+' Int':''),'--------');
    if(it.so)L.push('Sockets: '+'S '.repeat(it.so).trim(),'--------');L.push('Item Level: '+it.il,'--------');
    if(it.ru&&it.ru.length)L.push(...it.ru.map(x=>x+' (rune)'),'--------');
    if(it.iv)L.push(...it.iv.split('\n').map(x=>x+' (implicit)'),'--------');
    L.push(...it.m.filter(m=>!m.h).flatMap(m=>B.text(m).split('\n').map(x=>x+(m.c?' (crafted)':m.f?' (fractured)':m.d?' (desecrated)':''))));
    if(it.cor)L.push('--------','Corrupted');
    const txt=L.join('\n'),o=parseItem(txt,DB);
    if(o.isA)o.b=it.bs?{WD:0,...it.bs}:{ES:b.ES||0,EV:b.EV||0,AR:b.AR||0,WD:0};
    if(o.isW)o.b=it.bw||{f:b.w[0].slice(),aps:b.w[1],crit:b.w[2]};
    o.stat=[];const s=itemStats(o),r=x=>Math.round(x);
    if(o.isA){const es=s.ES-(b.t=='Body Armour'?Math.floor(s.EV/12):0);o.stat=[['Armour',s.AR],['Evasion Rating',s.EV],['Energy Shield',es]].filter(x=>x[1]>0);if(b.BL)o.stat.push(['Block Chance',b.BL+'%'])}
    if(o.isW&&s.w){const w=s.w,ph=w.f[0]*w.aps,el=(w.f[1]+w.f[2]+w.f[3])*w.aps,ch=w.f[4]*w.aps;o.dps=[ph,el,ch];o.stat=[['Total DPS',r(ph+el+ch)],['Physical DPS',r(ph)],...(el>.5?[['Elemental DPS',r(el)]]:[]),...(ch>.5?[['Chaos DPS',r(ch)]]:[]),['Critical Hit Chance',w.crit.toFixed(2)+'%'],['Attacks per Second',w.aps.toFixed(2)]]}
    return o}}
