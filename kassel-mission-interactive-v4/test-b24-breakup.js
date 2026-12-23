'use strict';
/* Do the documented ships break where their accounts say, with nothing lost or duplicated? */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),T=require('../tmp/three-r128.js');
const B=require('./b24-breakup.js'),src=fs.readFileSync(path.join(__dirname,'km3d-v3.js'),'utf8');
assert(!/CylinderGeometry\(\.52,1\.03,6\.8/.test(src),'break-up must use the real hull, not a cylinder and boxes');
assert(/KasselB24Breakup/.test(src),'simulator must apply the break-up');
const prof=src.slice(src.indexOf('V2.LOSS_PROFILES={'),src.indexOf('V2.GROUND_DEATH_BAILOUTS'));
for(const [,p,m] of prof.matchAll(/(\w+):\{motion:'(\w+)'/g))if(/breakup|wingless|explosion|rammed/.test(m))assert(B.plan(p).length,p+' is recorded as '+m+' but nothing comes off');
const acc=fs.readFileSync(path.join(__dirname,'aircraft-damage-data.js'),'utf8');
for(const [p,k] of [['Seeds','tore away'],['Bolin','Blew the tail off'],['Hansen','wing tip had been carried away'],['French','right rudder shot away']])assert(acc.includes(k),p+' quote');
const d=fs.readFileSync(path.join(__dirname,'aircraft/km-b24h-445th.glb')),jl=d.readUInt32LE(12),g=JSON.parse(d.toString('utf8',20,20+jl)),bin=d.subarray(28+jl);
const rd=(i,c)=>{const a=g.accessors[i],o=g.bufferViews[a.bufferView].byteOffset||0;return a.componentType===5126?new Float32Array(Array.from({length:a.count*c},(_,k)=>bin.readFloatLE(o+4*k))):Array.from({length:a.count},(_,k)=>a.componentType===5125?bin.readUInt32LE(o+4*k):bin.readUInt16LE(o+2*k));};
const meshes=g.meshes.map(m=>{const p=m.primitives[0],q=new T.BufferGeometry();q.setAttribute('position',new T.BufferAttribute(rd(p.attributes.POSITION,3),3));q.setAttribute('normal',new T.BufferAttribute(rd(p.attributes.NORMAL,3),3));q.setAttribute('uv',new T.BufferAttribute(rd(p.attributes.TEXCOORD_0,2),2));q.setIndex(rd(p.indices,1));return {geometry:q,material:{name:m.name}};});
const area=q=>{if(!q)return 0;const P=q.attributes.position,I=q.index,a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();let s=0;for(let i=0,n=I?I.count:P.count;i<n;i+=3){const f=k=>I?I.getX(i+k):i+k;a.fromBufferAttribute(P,f(0));b.fromBufferAttribute(P,f(1));c.fromBufferAttribute(P,f(2));s+=b.sub(a).cross(c.sub(a)).length()/2;}return s;};
const whole=meshes.reduce((s,m)=>s+area(m.geometry),0);let worst=0,n=0,most=0;
for(const p of Object.keys(B.PLAN).concat(Object.keys(B.EARLY))){for(const early of [false,true]){const l=B.plan(p,early);if(!l.length)continue;
 const r=B.pieces(T,'t',meshes,l),parts=l.map((_,i)=>r.meshes.reduce((s,m)=>s+area(m[i]),0)),left=r.meshes.reduce((s,m)=>s+area(m[l.length]),0);
 worst=Math.max(worst,Math.abs(parts.reduce((a,b)=>a+b,left)/whole-1));parts.forEach((a,i)=>{assert(a>1.5,p+' '+l[i].kind+' is empty');assert(r.stay[i]&&r.go[i],p+' has a clean edge');n++;});
 most=Math.max(most,r.meshes.reduce((s,m)=>s+m.reduce((q,x)=>q+(x?x.attributes.position.count/3:0),0),0));
 l.forEach(c=>assert(/^(documented|inferred)$/.test(c.evidence)&&c.quote,p));}}
assert(worst<1e-3,'skin lost or duplicated: '+worst);
const c=B.cut({kind:'tail',at:-7}),a=B.drift(c,0),b=B.drift(c,3);assert(a.away.every(v=>Math.abs(v)<1e-9),'starts attached');assert(b.away[0]<-.5,'falls behind');
console.log(`PASS break-up: ${n} pieces cut from the real hull on ${new Set([...Object.keys(B.PLAN),...Object.keys(B.EARLY)]).size} ships, skin area conserved to ${(worst*100).toFixed(4)}%, at most ${most|0} triangles; tear lines and flight of pieces ESTIMATED`);
