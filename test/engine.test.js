// Próf á hljóðvélinni: node test/engine.test.js
const path=require('path').join(__dirname,'..');const assert=require('assert');const {makeEngine}=require(path+'/engine.js'),{makeData}=require(path+'/data.js');
const E=makeEngine(),D=makeData();const ids=new Set(D.pins.map(p=>p.id));
console.log('pins',E.PINS.length,'missing in ui',E.PINS.filter(p=>!ids.has(p)),'unknown',[...ids].filter(p=>!E.PINS.includes(p)));
const init=s=>[...Object.entries(s.k).map(([id,v])=>({t:'k',id,v})),...Object.entries(s.s).map(([id,v])=>({t:'s',id,v})),{t:'w',v:s.w},...s.p.map((v,i)=>({t:'pat',b:i>>2,c:i&3,v}))];
D.presets.forEach((p,i)=>{const s=D.state(i);for(const w of s.w)for(const q of w)if(!ids.has(q))console.log('BAD',q);
 const e=new E(48000);init(s).forEach(m=>e.msg(m));const t=Date.now(),L=new Float32Array(128),R=new Float32Array(128);let pk=0,sq=0,bad=0,n=0;const env=[0,0,0,0];
 for(let b=0;b<375*10;b++){e.render(L,R);for(const x of L){if(!(Math.abs(x)<=1))bad++;pk=Math.max(pk,Math.abs(x));sq+=x*x;n++}for(let c=0;c<4;c++)env[c]=Math.max(env[c],e.env[c])}
 assert.equal(bad,0);console.log(p.n,'cpu%',(Date.now()-t)/100,'peak',pk.toFixed(2),'rms',Math.sqrt(sq/n).toFixed(3),'bad',bad,'env',env.map(x=>x.toFixed(2)).join(),'pos',e.tick.join(),e.count)});
// random patch fuzz
let r=0;for(let i=0;i<40;i++){const s=D.state(i%5);for(let j=0;j<25;j++)s.w.push([E.PINS[Math.random()*E.PINS.length|0],E.PINS[Math.random()*E.PINS.length|0]]);for(const k in s.k)s.k[k]=Math.random();const e=new E(48000);init(s).forEach(m=>e.msg(m));const L=new Float32Array(128);for(let b=0;b<400;b++){e.render(L);for(const x of L)if(!Number.isFinite(x)){r++;break}}}
console.log('fuzz nonfinite',r);assert.equal(r,0);
// record + capacitor decay checks
{const s=D.state(5);s.s.rec0='rec';s.s.clksrc='INT';const e=new E(48000);init(s).forEach(m=>e.msg(m));const L=new Float32Array(128);const run=n=>{for(let i=0;i<n;i++)e.render(L)};run(40);e.msg({t:'sens',id:'add',c:0,v:1});run(60);e.msg({t:'sens',id:'add',c:0,v:0});run(3200);console.log('rec',JSON.stringify(e.getPat(0)));let hit=0;for(let i=0;i<3100;i++){e.render(L);hit=Math.max(hit,e.env[0])}console.log('replays',hit>.5);assert(hit>.5);
 for(const c of ['c1','c2']){const q=D.state(5);q.w.push(['v10',c+'a'],[c+'b','lpfmod']);const f=new E(48000);init(q).forEach(m=>f.msg(m));const i=E.PINS.indexOf('lpfmod');let n=0;f.render(new Float32Array(1));do{f.render(new Float32Array(1));n++}while(f.V[i]>.368&&n<2e5);console.log(c,'tau ms',n/48)}}
// hljóðsýni: hver rödd á að spila sýnið á réttri tónhæð
{const d=new Float32Array(48000);for(let i=0;i<d.length;i++)d[i]=.9*Math.sin(2*Math.PI*1000*i/48000);
 const open=[{bdtune:.22,bdpitch:0,bddrive:.4,rel_0:.75},{bstune:.5,shape:0,warp:0,lpf:1,lpq:.1,rel_1:.7},{sdtune:.6,clap:0,sdmix:0,rel_2:.75},{hhtune:.6,hhwarp:0,hpf:0,hpq:0,rel_3:.7}];
 for(let c=0;c<4;c++){const s=D.state(5);Object.assign(s.k,open[c]);s.s['src'+c]='SMP';const e=new E(48000);init(s).forEach(m=>e.msg(m));e.msg({t:'smp',c,d,sr:48000});e.msg({t:'play',v:false});e.render(new Float32Array(4800));e.msg({t:'sens',id:'add',c,v:1});
  const o=E.PINS.indexOf('out'+c);let up=0,prev=0,pk=0;for(let i=0;i<24000;i++){e.render(new Float32Array(1));const v=e.V[o];if(i>2400&&prev<=0&&v>0)up++;prev=v;if(i>2400)pk=Math.max(pk,Math.abs(v))}
  const hz=up/(21600/48000);console.log('smp',c,Math.round(hz)+' Hz','peak',pk.toFixed(2));assert(Math.abs(hz-1000)<8);assert(pk>.2)}}
