/* ---------- currency prices: GGG's public hourly Currency Exchange feed, or the snapshot below ---------- */
const SNAP=/*SNAP*/;
const RATE={div:16.65,ex:.0451}, PX={src:'snap',at:SNAP.at,league:SNAP.league,v:{},old:{},n:{}};
function vwap(hours){ // [[hour,[[idA,idB,volA,volB],...]],...], newest first -> {id:[chaos price, chaos traded]}
  const C='CurrencyRerollRare',D='CurrencyModValues',E='CurrencyAddModToRare',T={},out={};
  hours.forEach(([,m],h)=>{for(const [a,b,x,y] of m)for(const [i,j,p,q] of [[a,b,x,y],[b,a,y,x]])if(p>0&&q>0&&(j==C||j==D||j==E))((T[i]??={})[j]??=[]).push([h,p,q])});
  const sum=(i,j,k)=>{let p=0,q=0;for(const [h,x,y] of T[i]?.[j]||[])if(h<k){p+=x;q+=y}return[p,q]};
  const rate=(i,j)=>{for(const k of [3,hours.length]){const [p,q]=sum(i,j,k);if(p)return q/p}return 0};
  const dc=rate(D,C);if(!dc)return null;const ec=rate(E,C)||rate(E,D)*dc,R={[C]:1,[D]:dc,[E]:ec};
  for(const i in T){let best=null;for(let k=1;k<=hours.length&&!best;k++)for(const j in T[i]){const [p,q]=sum(i,j,k),v=q*R[j];if(p&&(v>=60||k==hours.length)&&(!best||v>best[1]))best=[v/p,v]}if(best)out[i]=best}
  out[C]=[1,1e9];out[D]=[dc,1e9];out[E]=[ec,1e9];return out}
function setPrices(v,ess){
  RATE.div=v.CurrencyModValues[0];RATE.ex=v.CurrencyAddModToRare[0];
  for(const k in PID)PRICE[k]=PID[k].map((id,i)=>v[id]?.[0]??SNAP.v[id]??PRICE[k]?.[i]??0);
  for(const e of ess)e.p=v[e.id]?.[0]??SNAP.v[e.id]??.2;PX.v=v}
const useSnap=ess=>setPrices(Object.fromEntries(Object.entries(SNAP.v).map(([k,x])=>[k,[x,1e3]])),ess);
/* data comes from prices-live.js, which the starter program writes next to this page */
function useLive(d,ess){
  if(!d||!d.hours||!d.hours.length)return false;const H=d.hours.slice().sort((a,b)=>b[0]-a[0]),v=vwap(H);if(!v)return false;
  setPrices(v,ess);PX.src='live';PX.at=H[0][0]+3600;PX.league=d.league;const o=H.filter(x=>x[0]<=H[0][0]-3600*9);PX.old=o.length?vwap(o)||{}:{};PX.span=o.length?Math.round((H[0][0]-o[0][0])/3600):0;return true}
