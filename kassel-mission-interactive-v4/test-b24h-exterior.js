'use strict';
/* The formation bomber: does the shipped mesh match the B-24 erection manual
   (AN 01-5E-2), and does every ship carry its own 445th markings? */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const at=f=>path.join(__dirname,f),src=fs.readFileSync(at('km3d-v3.js'),'utf8');
const url=/b24lo:'([^']+)'/.exec(src)[1];
assert.equal(url,'aircraft/km-b24h-445th.glb','formation bomber must be the bundled 445th B-24H');
const release=fs.readFileSync(at('../build-simulator.cjs'),'utf8');for(const f of [path.basename(url),'ground-base.jpg','ground-base-england.jpg','ground-battle.jpg','ground-route.jpg','ground-water.png'])assert(release.includes("'"+f+"'"),f+' is missing from the packaged simulator');
const d=fs.readFileSync(at(url)),jl=d.readUInt32LE(12),g=JSON.parse(d.toString('utf8',20,20+jl)),bin=d.subarray(28+jl);
const pts={},idx={};let tris=0;
for(const m of g.meshes){const p=m.primitives[0],a=g.accessors[p.attributes.POSITION],v=g.bufferViews[a.bufferView],L=[];
 for(let i=0;i<a.count;i++){const o=(v.byteOffset||0)+i*12;L.push([bin.readFloatLE(o),bin.readFloatLE(o+4),bin.readFloatLE(o+8)]);}
 const ia=g.accessors[p.indices],iv=g.bufferViews[ia.bufferView].byteOffset||0;idx[m.name]=Array.from({length:ia.count},(_,i)=>ia.componentType===5125?bin.readUInt32LE(iv+4*i):bin.readUInt16LE(iv+2*i));
 pts[m.name]=L;tris+=g.accessors[p.indices].count/3;}
const skin=[...pts['km-b24h-upper'],...pts['km-b24h-lower']],ft=.3048,near=(a,b,t,w)=>assert(Math.abs(a-b)<=t,`${w}: ${a.toFixed(3)} m, manual ${b.toFixed(3)} m`);
const ext=(L,k)=>[Math.min(...L.map(p=>p[k])),Math.max(...L.map(p=>p[k]))],size=e=>e[1]-e[0];
near(size(ext(skin,0)),110*ft,.05,'span');
const fins=skin.filter(p=>Math.abs(p[0])>3.8&&p[2]<-9);near(size(ext(fins,1)),12*ft,.06,'fin height');
near((ext(fins,0)[1]+ -ext(fins,0)[0])/2-.11,13*ft,.06,'fin centre from centreline');
/* leading edge sweep 3 deg 30 min, sampled on the outer panel: this is what the compressed CDN model had lost */
const edge=x=>{let z=-9;for(const n of ['km-b24h-upper','km-b24h-lower']){const P=pts[n],I=idx[n];for(let i=0;i<I.length;i+=3)for(let k=0;k<3;k++){const a=P[I[i+k]],b=P[I[i+(k+1)%3]];if((a[0]-x)*(b[0]-x)<0){const t=(x-a[0])/(b[0]-a[0]);z=Math.max(z,a[2]+(b[2]-a[2])*t);}}}return z;};
const sweep=Math.atan((edge(9.8)-edge(15))/5.2)*180/Math.PI;assert(Math.abs(sweep-3.5)<.5,'leading-edge sweep '+sweep.toFixed(2));
/* cockpit: the roof carries on the fuselage top (photos of 42-95078 and 42-50811, manual section I) and does not stand up as a box */
const spine=(a,b)=>Math.max(...skin.filter(p=>Math.abs(p[0])<.35&&p[2]>a&&p[2]<b).map(p=>p[1]));
const nose=ext(skin,2)[1],roof=spine(nose-4.3,nose-2.95),aft=spine(nose-5.2,nose-4.5);assert(roof<=aft+.01,`cockpit roof ${roof.toFixed(3)} m stands above the fuselage top ${aft.toFixed(3)} m`);
/* nose: a deep chin with the bombardier's window under it runs on below the turret, ahead of the collar at z 7.11 (AN 01-5E-2 side view; photos of 42-50811, 42-94810, 42-95078) */
const chin=skin.filter(p=>p[2]>7.2&&p[2]<7.4);assert(Math.min(...chin.map(p=>p[1]))<-1.45,'no chin under the nose turret');
const ledge=skin.filter(p=>p[2]>7.2&&p[2]<7.7&&p[1]>-.88&&p[1]<-.84);assert(ledge.some(p=>Math.abs(p[0])>.5),'no ledge under the nose turret');
assert(pts['km-b24h-glass'].some(p=>p[2]>7.2&&p[2]<7.8&&p[1]<-1.35),'no bombardier window under the chin');
const bulge=pts['km-b24h-navbulge'];assert(bulge,'no bulged navigator window');near((ext(bulge,2)[0]+ext(bulge,2)[1])/2,6.15,.08,'navigator window station');
/* engines on the shafts the propellers already use */
for(const x of [3.38,7.80])for(const s of [-1,1]){const c=skin.filter(p=>Math.abs(p[0]-s*x)<.85&&p[2]>1.9&&Math.abs(p[0])>2.2);near(size(ext(c,0))/2+ext(c,0)[0],s*x,.05,'engine centreline');}
assert(tris<45000,'35 ships are drawn at once: '+tris+' triangles each');
assert(!/ball|bomb|crew/i.test(g.nodes.map(n=>n.name).join()),'display-only parts left out');
const M=require('./b24h-markings.js'),roster=[...src.slice(src.indexOf('V2.ROSTER=['),src.indexOf('var FATE_TYPE')).matchAll(/\{p:'(\w+)'[^\n]*/g)];
assert.equal(roster.length,35);const seen=new Set();
for(const [line,p] of roster){const s=M.ship(p);assert(s,'no markings for '+p);assert(/^(IS|MK|WV|RN)$/.test(s.code),p);
 const serial=(/serial:'([^']+)'/.exec(line)||[])[1];assert(serial,'no serial for '+p);assert(/^\d{6,7}$/.test(M.tailNumber(serial)),p+' '+serial);assert(!seen.has(serial),'serial used twice '+serial);seen.add(serial);
 if(s.letter){const k=s.code+s.letter+(s.bar?'bar':'');assert(!seen.has(k),'letter used twice '+k);seen.add(k);}}
assert.equal(M.bulged('B-24H'),true);assert.equal(M.bulged('B-24J'),false);
assert.equal(M.tailNumber('42-95128'),'295128');
/* paint finish: photographs first, then aircraft records, then the block each factory stopped painting at */
const O=n=>M.ship(n).finish,ev={photo:0,record:0,inferred:0};
for(const n of ['Jones','Elder','Hunter','Golden','Warman','Krivik','Hautman'])assert(O(n)==='olive'&&M.ship(n).evidence==='photo',n+' is in dark paint in its photograph');
for(const n of ['Baynham','Isom','Hansen','Bruce','Heitz','Sollien'])assert(O(n)==='metal'&&M.ship(n).evidence==='photo',n+' is bare metal in its photograph');
for(const n of ['Bruland','Chilton','Schaen'])assert(O(n)==='metal'&&M.ship(n).evidence==='record',n+' is recorded as natural metal');
for(const [line,p] of roster){const s=M.ship(p),serial=/serial:'([^']+)'/.exec(line)[1];assert(/^(photo|record|inferred)$/.test(s.evidence),p+' finish has no evidence class');ev[s.evidence]++;
 if(s.evidence==='inferred')assert.equal(M.INFERRED[p],serial,p+' serial differs from the roster');
 if(s.evidence==='inferred')assert.equal(s.finish,M.finishByBuild(serial),p+' '+serial+' does not follow the build rule');}
assert.deepEqual(ev,{photo:13,record:3,inferred:19});
assert.equal(M.finishByBuild('42-50961'),'metal');assert.equal(M.finishByBuild('42-110073'),'olive');assert.equal(M.finishByBuild('41-29579'),'olive');assert.equal(M.finishByBuild('43-1'),null);
assert(/nativeFit:/.test(src),'fit must be frozen: crew, exits and damage are calibrated to it');
assert.equal(roster.filter(([,p])=>O(p)==='metal').length,26);
console.log(`PASS formation B-24H: span ${size(ext(skin,0)).toFixed(2)} m, fin ${size(ext(fins,1)).toFixed(2)} m, sweep ${sweep.toFixed(2)} deg, ${tris} triangles; 35 ships marked, ${Object.values(M.SHIPS).filter(s=>!s[1]).length} letters unknown; finish 26 metal / 9 olive (13 photo, 3 record, 19 inferred); paint and stencil shapes ESTIMATED`);
