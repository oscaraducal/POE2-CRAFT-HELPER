/* Reads the text of an item copied from the game and adds up its stats. */
const TY=['Physical','Fire','Cold','Lightning','Chaos'];
const CLS={Rings:['Ring 1','Ring 2'],Amulets:['Amulet'],Belts:['Belt'],Helmets:['Helmet'],Gloves:['Gloves'],Boots:['Boots'],'Body Armours':['Body Armour'],Daggers:['Weapon 1','Weapon 2'],Jewels:['Jewel 1','Jewel 2','Jewel 3']};
const ARM=['Helmets','Gloves','Boots','Body Armours','Foci','Bucklers','Targes','Tower Shields','Crest Shields','Shields'];
const WPN=['Daggers','Bows','Crossbows','Quarterstaves','Spears','One Hand Swords','Two Hand Swords','One Hand Maces','Two Hand Maces','Talismans','Traps'];
const num=s=>+String(s).replace(/,/g,'');
const zero=()=>({flat:[0,0,0,0,0],inc:[0,0,0,0,0],all:0,ele:0,as:0,cc:0,cd:0,ccAdd:0,lvl:0,gain:[0,0,0,0,0],ES:0,ESi:0,EV:0,EVi:0,AR:0,ARi:0,WD:0,FR:0,CR:0,LR:0,XR:0,str:0,dex:0,int:0,spirit:0,mana:0,ms:0,acc:0,acci:0,charms:0,ringScale:0});

/* ---- one mod line -> stats ---- */
const RES={Fire:'FR',Cold:'CR',Lightning:'LR',Chaos:'XR'};
const RULES=[
 [/^Adds ([\d.]+) to ([\d.]+) (Physical|Fire|Cold|Lightning|Chaos) damage to Attacks$/i,(s,m)=>{s.flat[TY.findIndex(t=>t.toLowerCase()==m[3].toLowerCase())]+=(+m[1]+ +m[2])/2}],
 [/^([\d.]+)% increased (?:Global )?(Physical|Fire|Cold|Lightning|Chaos) Damage$/i,(s,m)=>{s.inc[TY.findIndex(t=>t.toLowerCase()==m[2].toLowerCase())]+=+m[1]}],
 [/^([\d.]+)% increased Elemental Damage( with Attacks)?$/i,(s,m)=>{s.ele+=+m[1]}],
 [/^([\d.]+)% increased (Attack |Melee )?Damage( with Daggers| with Hits against Rare and Unique Enemies| against Rare or Unique Enemies)?$/i,(s,m)=>{s.all+=+m[1]}],
 [/^([\d.]+)% increased Attack Speed( with Daggers)?$/i,(s,m)=>{s.as+=+m[1]}],
 [/^([\d.]+)% increased (Attack )?Critical Hit Chance( for Attacks| with Daggers)?$/i,(s,m)=>{s.cc+=+m[1]}],
 [/^([\d.]+)% increased Critical Damage Bonus( for Attack Damage| with Daggers)?$/i,(s,m)=>{s.cd+=+m[1]}],
 [/^\+([\d.]+) to Level of all (Melee |Attack )?Skills$/i,(s,m)=>{s.lvl+=+m[1]}],
 [/^Gain ([\d.]+)% of Damage as Extra (Physical|Fire|Cold|Lightning|Chaos) Damage$/i,(s,m)=>{s.gain[TY.findIndex(t=>t.toLowerCase()==m[2].toLowerCase())]+=+m[1]}],
 [/^([+-][\d.]+)% to (Fire|Cold|Lightning|Chaos) Resistance$/i,(s,m)=>{s[RES[m[2]]]+=+m[1]}],
 [/^([+-][\d.]+)% to (Fire|Cold|Lightning) and (Fire|Cold|Lightning|Chaos) Resistances$/i,(s,m)=>{s[RES[m[2]]]+=+m[1];s[RES[m[3]]]+=+m[1]}],
 [/^([+-][\d.]+)% to all Elemental Resistances$/i,(s,m)=>{s.FR+=+m[1];s.CR+=+m[1];s.LR+=+m[1]}],
 [/^([+-][\d.]+) to (Strength|Dexterity|Intelligence)$/i,(s,m)=>{s[m[2].slice(0,3).toLowerCase()]+=+m[1]}],
 [/^([+-][\d.]+) to (Strength|Dexterity) and (Dexterity|Intelligence)$/i,(s,m)=>{s[m[2].slice(0,3).toLowerCase()]+=+m[1];s[m[3].slice(0,3).toLowerCase()]+=+m[1]}],
 [/^([+-][\d.]+) to all Attributes$/i,(s,m)=>{s.str+=+m[1];s.dex+=+m[1];s.int+=+m[1]}],
 [/^\+([\d.]+) to Accuracy Rating$/i,(s,m)=>{s.acc+=+m[1]}],
 [/^([\d.]+)% increased Accuracy Rating$/i,(s,m)=>{s.acci+=+m[1]}],
 [/^\+([\d.]+) to Spirit$/i,(s,m)=>{s.spirit+=+m[1]}],
 [/^\+([\d.]+) to maximum Mana$/i,(s,m)=>{s.mana+=+m[1]}],
 [/^([\d.]+)% increased Movement Speed$/i,(s,m)=>{s.ms+=+m[1]}],
 [/^\+([\d.]+) to maximum Energy Shield$/i,(s,m)=>{s.ES+=+m[1]}],
 [/^([\d.]+)% increased maximum Energy Shield$/i,(s,m)=>{s.ESi+=+m[1]}],
 [/^\+([\d.]+) to Evasion Rating$/i,(s,m)=>{s.EV+=+m[1]}],
 [/^([\d.]+)% increased Evasion Rating$/i,(s,m)=>{s.EVi+=+m[1]}],
 [/^\+([\d.]+) to Armour$/i,(s,m)=>{s.AR+=+m[1]}],
 [/^([\d.]+)% increased Armour$/i,(s,m)=>{s.ARi+=+m[1]}],
 [/^([\d.]+)% increased (Global )?Armour, Evasion and Energy Shield$/i,(s,m)=>{s.ARi+=+m[1];s.EVi+=+m[1];s.ESi+=+m[1]}],
 [/^Has (\d+) Charm Slots?$/i,(s,m)=>{s.charms+=+m[1]}],
 [/^([\d.]+)% increased bonuses gained from left Equipped Ring$/i,(s,m)=>{s.ringScale+=+m[1]}],
];
const LOCAL_A=[
 [/^\+([\d.]+) to maximum Energy Shield$/i,(l,m)=>{l.fES+=+m[1]}],[/^\+([\d.]+) to Evasion Rating$/i,(l,m)=>{l.fEV+=+m[1]}],[/^\+([\d.]+) to Armour$/i,(l,m)=>{l.fAR+=+m[1]}],
 [/^([\d.]+)% increased ((?:Armour|Evasion|Energy Shield|Rating|,|and| )+)$/i,(l,m)=>{if(/energy shield/i.test(m[2]))l.iES+=+m[1];if(/evasion/i.test(m[2]))l.iEV+=+m[1];if(/armour/i.test(m[2]))l.iAR+=+m[1]}],
];
const LOCAL_W=[
 [/^Adds ([\d.]+) to ([\d.]+) (Physical|Fire|Cold|Lightning|Chaos) Damage$/i,(l,m)=>{l.f[TY.findIndex(t=>t.toLowerCase()==m[3].toLowerCase())]+=(+m[1]+ +m[2])/2}],
 [/^([\d.]+)% increased Physical Damage$/i,(l,m)=>{l.iP+=+m[1]}],
 [/^([\d.]+)% increased Attack Speed$/i,(l,m)=>{l.iS+=+m[1]}],
 [/^([\d.]+)% increased Critical Hit Chance$/i,(l,m)=>{l.iC+=+m[1]}],
 [/^\+([\d.]+)% to Critical Hit Chance$/i,(l,m)=>{l.fC+=+m[1]}],
 [/^\+([\d.]+)% to Critical Damage Bonus$/i,(l,m)=>{l.cd+=+m[1]}],
 [/^\+([\d.]+) to Accuracy Rating$/i,(l,m)=>{l.acc+=+m[1]}],
];
const local0=()=>({fES:0,fEV:0,fAR:0,iES:0,iEV:0,iAR:0,f:[0,0,0,0,0],iP:0,iS:0,iC:0,fC:0,cd:0,acc:0});

/* ---- item text -> object ---- */
function parseItem(text,DB){
  let t=String(text||'').replace(/\r/g,'').trim(); if(!t) return null;
  const it={raw:t,mods:[],req:{lvl:0,str:0,dex:0,int:0},q:0,sockets:0,runes:0,corrupted:false,disp:{ele:[0,0,0,0,0]}};
  const L=t.split('\n').map(x=>x.trim());
  let hdr=[],sec=0,tier=null,inHdr=true,pobImp=0,isPob=/^Implicits: \d+/m.test(t);
  for(let x of L){
    if(!x) continue;
    if(/^-{4,}$/.test(x)){sec++;inHdr=false;continue}
    let m;
    if(m=x.match(/^Item Class: (.+)$/)){it.cls=m[1].trim();continue}
    if(m=x.match(/^Rarity: (.+)$/i)){it.rarity=m[1].trim().toLowerCase();continue}
    if(/^\{.*\}$/.test(x)&&!/\{range|\{tags|\{crafted\}\S/.test(x)){const k=x.match(/Tier: (\d+)/);tier={t:k?+k[1]:0,n:/Prefix/.test(x)?'P':/Suffix/.test(x)?'S':/Implicit/.test(x)?'I':'',a:(x.match(/"([^"]+)"/)||[])[1]||'',f:/Fractured/.test(x)?'f':/Desecrated/.test(x)?'d':/Crafted/.test(x)?'c':'',k:Math.random()};continue}
    if(m=x.match(/^Quality(?: \(.*?\))?: \+?(\d+)/)){it.q=+m[1];inHdr=false;continue}
    if(m=x.match(/^Physical Damage: ([\d.,]+)-([\d.,]+)/)){it.disp.phys=(num(m[1])+num(m[2]))/2;continue}
    if(/^(Elemental|Fire|Cold|Lightning|Chaos) Damage: /.test(x)){const only=x.match(/^(Fire|Cold|Lightning|Chaos)/);for(const e of x.matchAll(/([\d.,]+)-([\d.,]+)(?: \((?:augmented|(fire|cold|lightning|chaos))\))?/g)){const n=(e[3]||(only&&only[1])||'').toLowerCase(),i=TY.findIndex(y=>y.toLowerCase()==n);if(i>0)it.disp.ele[i]+=(num(e[1])+num(e[2]))/2;else it.disp.eleX=(it.disp.eleX||0)+(num(e[1])+num(e[2]))/2}it.disp.hasEle=1;continue}
    if(m=x.match(/^Critical Hit Chance: ([\d.]+)%/)){it.disp.crit=+m[1];continue}
    if(m=x.match(/^Attacks per Second: ([\d.]+)/)){it.disp.aps=+m[1];continue}
    if(m=x.match(/^Energy Shield: ([\d,]+)/)){it.disp.ES=num(m[1]);continue}
    if(m=x.match(/^Evasion(?: Rating)?: ([\d,]+)/)){it.disp.EV=num(m[1]);continue}
    if(m=x.match(/^Armour: ([\d,]+)/)){it.disp.AR=num(m[1]);continue}
    if(m=x.match(/^Runic Ward: ([\d,]+)/)){it.disp.WD=num(m[1]);continue}
    if(m=x.match(/^Charm Slots: (\d+)/)){it.disp.charms=+m[1];continue}
    if(m=x.match(/^(?:Requires|LevelReq):? ?(.*)$/)){const r=m[1].replace(/\((?:unmet|augmented)\)/g,'');let k;if(k=r.match(/Level:? ?(\d+)/)||r.match(/^(\d+)$/))it.req.lvl=+k[1];for(const [a,b] of [['str','Str'],['dex','Dex'],['int','Int']])if(k=r.match(new RegExp('(\\d+) *'+b)))it.req[a]=+k[1];continue}
    if(/^Requirements:$/.test(x))continue;
    if(m=x.match(/^Level: (\d+)/)){it.req.lvl=+m[1];continue}
    if(m=x.match(/^(Str|Dex|Int)\w*: (\d+)/)){it.req[m[1].toLowerCase()]=+m[2];continue}
    if(m=x.match(/^Sockets: (.+)$/)){it.sockets=(m[1].match(/S/g)||[]).length;continue}
    if(m=x.match(/^Rune: (.+)$/)){if(m[1]!='None')it.runes++;continue}
    if(m=x.match(/^Item Level: (\d+)/)){it.ilvl=+m[1];inHdr=false;continue}
    if(/^Corrupted$/i.test(x)){it.corrupted=true;continue}
    if(/^Unidentified$/i.test(x)){it.unid=true;continue}
    if(!it.ilvl&&/^(Block Chance|Spirit|Reload Time|Weapon Range|Melee Weapon Range|Projectile Speed|Radius|Limited to)[^:]*:/i.test(x))continue;
    if(m=x.match(/^Implicits: (\d+)/)){pobImp=+m[1];inHdr=false;continue}
    if(/^(Note:|Unique ID|Crafted:|Prefix:|Suffix:|Limited to|Radius:|Stack Size|Mirrored|Split|Fractured Item|Desecrated \w+$|Place into|Right click|Can only be equipped|You cannot use|Allocated|Source:|Sanctified$|Searing|Selected Variant|Variant:|Catalyst|League:|Shift click)/i.test(x))continue;
    if(inHdr||(isPob&&hdr.length<2&&!it.ilvl)){hdr.push(x);continue}
    // mod line
    let kind='x';
    if(/\((rune|augment)\)$/i.test(x)||/\{rune\}/.test(x))kind='r'; else if(/\((enchant)\)$/i.test(x)||/\{enchant\}/.test(x))kind='e'; else if(/\(implicit\)$/i.test(x)||(tier&&tier.n=='I'))kind='i';
    if(isPob&&pobImp>0){pobImp--;if(kind=='x')kind='i'}
    const fl=/\(fractured\)|\{fractured\}/i.test(x)?'f':/\(desecrated\)|\{desecrated\}/i.test(x)?'d':/\(crafted\)|\{crafted\}/i.test(x)?'c':tier&&tier.f||'';
    const rg=x.match(/\{range:([\d.]+)/);
    x=x.replace(/\{[^}]*\}/g,'').replace(/( — Unscalable Value| - Unscalable Value)/g,'').replace(/ \((?:rune|augment|enchant|implicit|crafted|desecrated|fractured|sanctified|mutated|corrupted|unique|augmented)\)/gi,'').trim();
    if(rg)x=x.replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g,(_,a,b)=>{const v=+a+(b-a)*rg[1];return a%1==0&&b%1==0?Math.round(v):Math.round(v*10)/10});
    x=x.replace(/([\d.])\(-?[\d.,]+-+-?[\d.,]+\)/g,'$1').replace(/(\d),(\d{3})/g,'$1$2').trim();
    if(!x||/^Bonded:/.test(x))continue;
    if(kind=='r')it.runes=Math.max(it.runes,1);
    it.mods.push({text:x,kind,tier:tier&&tier.t||0,ps:tier&&tier.n||'',fl,aff:tier&&tier.a||'',key:tier?tier.k:0});
  }
  it.name=hdr[0]||''; it.base=hdr[1]||hdr[0]||'';
  const clean=b=>b.replace(/^Superior /,'');
  if(DB){
    let hit=DB.names[clean(it.base)];
    if(!hit){for(const n in DB.names)if(it.base.includes(n)&&(!hit||n.length>hit.n.length))hit={n,c:DB.names[n]};if(hit){it.base=hit.n;hit=hit.c}}
    if(!it.cls&&hit)it.cls=hit;
  }
  if(it.rarity=='magic'||it.rarity=='normal'){it.name=hdr[0]||''}
  it.slots=CLS[it.cls]||null;
  it.isW=WPN.includes(it.cls); it.isA=ARM.includes(it.cls);
  // flavour text on uniques is not a mod
  if(it.rarity=='unique')it.mods=it.mods.filter(m=>/\d|increased|reduced|more|less|Trigger|Grants|cannot|You |Skill|Gain/i.test(m.text));
  // local mods -> work out the base
  const l=local0(); for(const m of it.mods){m.local=false;for(const [r,f] of (it.isW?LOCAL_W:it.isA?LOCAL_A:[])){const k=m.text.match(r);if(k){f(l,k);m.local=true;break}}}
  it.loc=l; const q=1+it.q/100,d=it.disp,b=it.b={};
  if(it.isA){for(const k of ['ES','EV','AR'])b[k]=d[k]?Math.max(0,d[k]/q/(1+l['i'+k]/100)-l['f'+k]):0;b.WD=d.WD||0}
  if(it.isW){
    const D=DB&&DB.daggers[clean(it.base)];
    if(D){b.f=D.f.slice();b.aps=D.aps;b.crit=D.crit;if(d.phys){const p=d.phys/q/(1+l.iP/100)-l.f[0];if(p>0&&Math.abs(p/b.f[0]-1)>.05&&it.cls!='Daggers'){b.f[0]=p;it.baseX=1}}}
    else if(d.phys!=null){b.f=[d.phys/q/(1+l.iP/100)-l.f[0],0,0,0,0];let e=d.ele.slice();if(d.eleX){const s=l.f[1]+l.f[2]+l.f[3];e=l.f.map((v,i)=>i?v:0);if(d.eleX>s)e[1]+=0}for(let i=1;i<5;i++)b.f[i]=Math.max(0,e[i]-l.f[i]);b.aps=d.aps/(1+l.iS/100);b.crit=d.crit/(1+l.iC/100)-l.fC}
    else it.bad='The item text is incomplete: there is no Physical Damage line.';
  }
  return it;
}

/* ---- total stats of one item (skip = index of the mod to leave out) ---- */
function itemStats(it,opt={}){
  const s=zero(); if(!it) return s;
  const l=local0(); let q=it.q,rune=0;
  if(opt.finish&&(it.isA||it.isW)){if(!it.corrupted)q=Math.max(q,20);const max=Math.max(it.sockets,it.corrupted?0:it.cls=='Body Armours'?2:1);if(!it.runes)rune=18*max}
  if(opt.q20&&!it.corrupted)q=Math.max(q,20); // the trade site compares items at 20% quality
  it.mods.forEach((m,i)=>{ if(i===opt.skip)return; const T=m.text;
    if(m.local){for(const [r,f] of (it.isW?LOCAL_W:LOCAL_A)){const k=T.match(r);if(k){f(l,k);return}}}
    for(const [r,f] of RULES){const k=T.match(r);if(k){f(s,k);return}} });
  if(it.isA){const b=it.b;for(const k of ['ES','EV','AR'])s[k]+=b[k]||l['f'+k]?Math.round((b[k]+l['f'+k])*(1+(l['i'+k]+rune)/100)*(1+q/100)):0;s.WD+=b.WD;if(it.cls=='Body Armours')s.ES+=Math.floor(s.EV/12)}
  if(it.isW&&it.b.f){const b=it.b;s.w={f:b.f.map((v,i)=>i?v+l.f[i]:(v+l.f[0])*(1+(l.iP+rune)/100)*(1+q/100)),aps:Math.round(b.aps*(1+l.iS/100)*100)/100,crit:(b.crit+l.fC)*(1+l.iC/100),cd:l.cd,acc:l.acc}}
  return s;
}
const add=(a,b,k=1)=>{for(const p in b){if(p=='w')continue;if(Array.isArray(b[p]))b[p].forEach((v,i)=>a[p][i]+=k==1?v:Math.trunc(v*k+1e-6));else a[p]+=k==1?b[p]:Math.trunc(b[p]*k+1e-6)}return a};
