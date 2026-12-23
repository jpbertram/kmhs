'use strict';
/* The ground picture is licensed, complete and wired in; the sun is where it was. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const at=f=>path.join(__dirname,f),src=fs.readFileSync(at('km3d-v3.js'),'utf8'),page=fs.readFileSync(at('mission-reconstruction.html'),'utf8');
const G=require('./ground-cover.js'),S=require('./sun-1944.js'),M=require('./mission-timeline.js');
let bytes=0;for(const k of Object.keys(G.LAYERS)){const f=at('textures/ground-'+k+'.jpg');bytes+=fs.statSync(f).size;}
bytes+=fs.statSync(at('textures/ground-water.png')).size;assert(bytes<8e6,'ground picture too heavy: '+bytes);
assert(/Sentinel-2 cloudless/.test(G.CREDIT)&&/CC BY 4\.0/.test(G.CREDIT)&&/G\.CREDIT/.test(src),'imagery credit must be on screen');
for(const f of ['ground-cover.js','sun-1944.js','b24-breakup.js','b24h-markings.js'])assert(page.includes('src="'+f),f+' not loaded');
/* layers nest, and the battle layer holds every crash site and the attack */
const tile=(lo,la)=>[(lo+180)/360*128,(1-Math.log(Math.tan(la*Math.PI/180)+1/Math.cos(la*Math.PI/180))/Math.PI)/2*128],inside=(p,r)=>p[0]>r[0]&&p[1]>r[1]&&p[0]<r[0]+r[2]&&p[1]<r[1]+r[3];
for(const [n,lo,la,l] of [['attack',10.0367,50.9854,'battle'],['Goettingen',9.93,51.53,'battle'],['Tibenham',1.159,52.454,'base-england'],['Kassel',9.49,51.31,'battle'],['Ostend',2.92,51.21,'route']])assert(inside(tile(lo,la),G.LAYERS[l]),n+' outside '+l);
/* sun: almanac-style checks. Equinox-ish noon height is 90 - lat + declination */
const noon=S.position(12*60-10.04*4-9.1,50.98,10.04);assert(Math.abs(noon.azimuth-180)<1.2,'solar noon '+noon.azimuth);assert(Math.abs(noon.elevation-(90-50.98-1.6))<.5,'noon height '+noon.elevation);
const a=S.direction(660,50.98,10.04);assert(a.elevation>28&&a.elevation<33&&a.azimuth>135&&a.azimuth<147,'attack sun '+a.elevation+' '+a.azimuth);assert(a.x>0&&a.z>0,'south-east');
const d=S.direction(480,52.45,1.16);assert(d.elevation>7&&d.elevation<13,'departure sun '+d.elevation);
assert(/KasselSun\.direction/.test(src)&&/var ELEV_SCALE=115\/7010;/.test(src));
console.log(`PASS ground and sun: ${(bytes/1e6).toFixed(1)} MB licensed picture covers route and battle; sun at the attack ${a.elevation.toFixed(1)} deg high, bearing ${a.azimuth.toFixed(0)}; 2017 picture, field detail ESTIMATED`);
