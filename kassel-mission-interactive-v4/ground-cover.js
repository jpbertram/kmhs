/* What the ground looks like under the mission.
 *
 * Colour: Sentinel-2 cloudless 2017 (EOX, CC BY 4.0), graded by
 *   tools/ground-imagery.py into four nested layers: all of north-west Europe,
 *   the route, the battle area at about 50 m a pixel, and Tibenham.
 * Below that, field strips, furrows, hedges, lanes and tree crowns are drawn in
 *   the shader, steered by the picture: dark green becomes woodland, pale
 *   ground becomes ploughed or stubble strips.
 * Near the ground, real tree and farm geometry stands round the point the
 *   camera is following.
 * ESTIMATED: everything drawn below the picture's own resolution. The picture
 *   is modern: 1944 had smaller fields, smaller towns and no motorway network
 *   of today's extent.
 */
(function(root){
 'use strict';
 var DIR='textures/',V='?v=20261223';
 /* x, y, width, height in web-mercator tiles at zoom 7 */
 var LAYERS={base:[60,38,12,8],route:[64,41.5,4,2.25],battle:[67.1875,42.375,.6875,.75],'base-england':[64.25,41.8125,.375,.375]};
 var CREDIT='Ground: Sentinel-2 cloudless by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2017), CC BY 4.0';
 var tex={},promise=null;
 function fetchTexture(T,name,ext){
  return new Promise(function(ok,no){new T.TextureLoader().load(DIR+'ground-'+name+(ext||'.jpg')+V,function(t){
   t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=8;tex[name]=t;ok(t);},undefined,no);});
 }
 function load(T){return promise||(promise=Promise.all([fetchTexture(T,'base'),fetchTexture(T,'water','.png')]));}
 var HEAD=[
  'varying vec2 vKmT;varying vec2 vKmW;',
  'uniform sampler2D kmBase,kmRoute,kmBattle,kmEngland,kmWater;uniform vec4 kmRB,kmRR,kmRK,kmRE;uniform vec3 kmHave;',
  'vec3 kmLin(vec3 c){return pow(c,vec3(2.2));}',
  'float kmHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}',
  'float kmN2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kmHash(i),kmHash(i+vec2(1,0)),f.x),mix(kmHash(i+vec2(0,1)),kmHash(i+vec2(1,1)),f.x),f.y);}',
  'vec3 kmLayer(vec3 c,sampler2D t,vec4 r,float have){vec2 u=(vKmT-r.xy)/r.zw;vec3 s=kmLin(texture2D(t,vec2(u.x,1.-u.y)).rgb);',
  ' vec2 e=min(u,1.-u);float k=smoothstep(0.,.06,min(e.x,e.y))*have;return mix(c,s,k);}'
 ].join('\n');
 var BODY=[
  '{',
  ' vec2 kmU=(vKmT-kmRB.xy)/kmRB.zw;kmU.y=1.-kmU.y;',
  ' vec3 kmC=kmLin(texture2D(kmBase,kmU).rgb);',
  ' kmC=kmLayer(kmC,kmRoute,kmRR,kmHave.x);kmC=kmLayer(kmC,kmBattle,kmRK,kmHave.y);kmC=kmLayer(kmC,kmEngland,kmRE,kmHave.z);',
  ' kmSea=smoothstep(.35,.65,texture2D(kmWater,kmU).r);',
  ' float kmPx=max(length(dFdx(vKmW)),length(dFdy(vKmW)));',   /* map units a pixel covers; one unit is about 480 m */
  ' float kmL=dot(kmC,vec3(.3,.59,.11)),kmWood=(1.-smoothstep(.085,.15,kmL))*(1.-kmSea);',
  ' float kmOpen=(1.-kmWood)*(1.-kmSea);',
  /* field strips: a lane grid that turns from parish to parish */
  ' vec2 kmQ=vKmW+vec2(kmN2(vKmW*.23),kmN2(vKmW*.23+7.))*2.6;vec2 kmCell=floor(kmQ/3.1);float kmA=kmHash(kmCell)*3.1416;',
  ' vec2 kmR=mat2(cos(kmA),-sin(kmA),sin(kmA),cos(kmA))*vKmW;',
  ' vec2 kmS=vec2(.62,.17+.12*kmHash(kmCell+3.));kmR.x+=kmHash(vec2(floor(kmR.y/kmS.y),kmCell.x))*.4;',
  ' vec2 kmP=kmR/kmS,kmId=floor(kmP),kmF=fract(kmP);float kmH=kmHash(kmId+kmCell*17.);',
  ' float kmFade=1.-smoothstep(.05,.16,kmPx);',
  ' vec3 kmTone=kmH<.34?vec3(1.20,1.06,.72):kmH<.62?vec3(.74,1.02,.62):kmH<.82?vec3(.82,.68,.56):vec3(1.02,1.12,.80);',
  ' kmC*=mix(vec3(1.),kmTone*(.84+.32*kmHash(kmId+5.)),kmFade*kmOpen*.8);',
  ' float kmRow=sin(kmR.y*6.2832/.0075)*(1.-smoothstep(.0012,.0035,kmPx));kmC*=1.+kmRow*.10*kmOpen;',
  ' vec2 kmE=min(kmF,1.-kmF)*kmS;float kmLn=min(kmE.x,kmE.y);',
  ' float kmHedge=(1.-smoothstep(.004,.012,kmLn))*(1.-smoothstep(.008,.03,kmPx))*step(.45,kmHash(kmId+11.));kmC*=1.-kmHedge*.55*kmOpen;',
  ' float kmLane=(1.-smoothstep(.003,.008,kmE.x))*(1.-smoothstep(.006,.02,kmPx))*step(kmHash(kmId+23.),.4);kmC=mix(kmC,vec3(.30,.27,.21),kmLane*.7*kmOpen);',
  /* woodland: crowns, then stands */
  ' float kmT1=kmN2(vKmW*22.)*.6+kmN2(vKmW*61.)*.4;kmC*=mix(1.,.62+.78*kmT1,kmWood*(1.-smoothstep(.012,.05,kmPx)));',
  ' float kmT2=kmN2(vKmW*150.);kmC*=mix(1.,.45+1.1*kmT2,kmWood*(1.-smoothstep(.0018,.008,kmPx)));',
  ' kmC=mix(kmC,kmL*vec3(.86,1.16,.52),kmWood*.6);kmC*=.93+.14*kmN2(vKmW*1.7);kmC*=mix(vec3(1.09,1.0,.86),vec3(1.),kmSea);',
  ' diffuseColor.rgb=kmC*KM_GAIN;',
  '}'
 ].join('\n');
 function apply(T,mat,geo,tileAt){
  var pos=geo.attributes.position,a=new Float32Array(pos.count*2);
  for(var i=0;i<pos.count;i++){var p=tileAt(pos.getX(i),pos.getZ(i));a[i*2]=p[0];a[i*2+1]=p[1];}
  geo.setAttribute('kmTile',new T.BufferAttribute(a,2));
  var v4=function(r){return new T.Vector4(r[0],r[1],r[2],r[3]);},blank=tex.base;
  var U={kmBase:{value:tex.base},kmWater:{value:tex.water},kmRoute:{value:blank},kmBattle:{value:blank},kmEngland:{value:blank},
   kmRB:{value:v4(LAYERS.base)},kmRR:{value:v4(LAYERS.route)},kmRK:{value:v4(LAYERS.battle)},kmRE:{value:v4(LAYERS['base-england'])},kmHave:{value:new T.Vector3()}};
  mat.vertexColors=false;mat.color.set(0xffffff);mat.roughness=1;mat.metalness=0;mat.map=null;
  mat.extensions=Object.assign({},mat.extensions||{},{derivatives:true});
  mat.onBeforeCompile=function(sh){
   Object.assign(sh.uniforms,U);
   sh.vertexShader='attribute vec2 kmTile;varying vec2 vKmT;varying vec2 vKmW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvKmT=kmTile;vKmW=position.xz;');
   sh.fragmentShader='#define KM_GAIN .62\n'+HEAD+'\n'+sh.fragmentShader
    .replace('#include <map_fragment>','float kmSea=0.;\n'+BODY)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.97,.42,kmSea);');
  };
  mat.customProgramCacheKey=function(){return 'km-ground-5';};mat.needsUpdate=true;
  [['route','kmRoute','x'],['battle','kmBattle','y'],['base-england','kmEngland','z']].forEach(function(l){
   fetchTexture(T,l[0]).then(function(t){U[l[1]].value=t;U.kmHave.value[l[2]]=1;},function(){});
  });
  return U;
 }

 /* ---- trees and farms, at true size, round one point ---- */
 function rng(s){s=s>>>0;return function(){s=(Math.imul(s^(s>>>15),2246822507)+0x9e3779b9)>>>0;s^=s>>>13;return (s>>>0)/4294967296;};}
 var wood=null;
 /* is the picture dark green here? read once from the battle layer */
 function woodAt(tx,ty){
  var t=tex.battle;if(!t||!t.image)return .3;
  if(!wood){try{var c=root.document.createElement('canvas');c.width=1408;c.height=1536;var g=c.getContext('2d');g.drawImage(t.image,0,0,1408,1536);wood=g.getImageData(0,0,1408,1536).data;}catch(e){wood=[];}}
  var r=LAYERS.battle,x=Math.floor((tx-r[0])/r[2]*1408),y=Math.floor((ty-r[1])/r[3]*1536);if(x<0||y<0||x>=1408||y>=1536||!wood.length)return .3;
  var i=(y*1408+x)*4,l=wood[i]*.3+wood[i+1]*.59+wood[i+2]*.11;return Math.max(0,Math.min(1,(104-l)/24));
 }
 function paint(T,g,hex){var c=new T.Color(hex).convertSRGBToLinear(),n=g.attributes.position.count,a=new Float32Array(n*3);for(var i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b;}g.setAttribute('color',new T.BufferAttribute(a,3));return g.index?g.toNonIndexed():g;}
 function join(T,l){var P=[],N=[],C=[];l.forEach(function(g){P.push.apply(P,g.attributes.position.array);N.push.apply(N,g.attributes.normal.array);C.push.apply(C,g.attributes.color.array);});var o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('normal',new T.Float32BufferAttribute(N,3));o.setAttribute('color',new T.Float32BufferAttribute(C,3));return o;}
 /* metres, standing on y 0 */
 function models(T){
  function lump(r,x,y,z,sy,hex,seed){var g=new T.IcosahedronGeometry(r,1),p=g.attributes.position,q=rng(seed),memo={};
   for(var i=0;i<p.count;i++){var k=p.getX(i).toFixed(2)+p.getY(i).toFixed(2)+p.getZ(i).toFixed(2),s=memo[k]||(memo[k]=.82+q()*.36);p.setXYZ(i,p.getX(i)*s+x,p.getY(i)*s*sy+y,p.getZ(i)*s+z);}g.computeVertexNormals();return paint(T,g,hex);}
  var oak=join(T,[paint(T,new T.CylinderGeometry(.35,.55,6,5).translate(0,3,0),0x4a3d2c),lump(5,0,10,0,.85,0x38481f,1),lump(3.4,3.2,8.4,1,.8,0x435323,2),lump(3.2,-2.8,8.8,-1.6,.85,0x33421d,3)]);
  var beech=join(T,[paint(T,new T.CylinderGeometry(.3,.45,7,5).translate(0,3.5,0),0x5b5548),lump(4.2,0,12.5,0,1.35,0x475624,4),lump(2.8,1.6,8.5,-1.2,1,0x3b4a1f,5)]);
  var spruce=join(T,[paint(T,new T.CylinderGeometry(.25,.4,4,5).translate(0,2,0),0x3d3226),paint(T,new T.ConeGeometry(3.6,9,7).translate(0,7,0),0x26381f),paint(T,new T.ConeGeometry(2.7,8,7).translate(0,12,0),0x2b3f23),paint(T,new T.ConeGeometry(1.6,7,7).translate(0,17,0),0x31462a)]);
  function house(w,d,h,rf,wall,roof){var s=new T.BufferGeometry(),a=w/2+.5,b=d/2+.5,t=h+rf,V=[[-a,h,-b],[a,h,-b],[a,h,b],[-a,h,b],[-a,t,0],[a,t,0]],F=[[0,4,5],[0,5,1],[2,5,4],[2,4,3],[0,3,4],[1,5,2]],P=[];F.forEach(function(f){f.forEach(function(i){P.push.apply(P,V[i]);});});s.setAttribute('position',new T.Float32BufferAttribute(P,3));s.computeVertexNormals();return [paint(T,new T.BoxGeometry(w,h,d).translate(0,h/2,0),wall),paint(T,s,roof)];}
  var home=join(T,house(12,8,5.5,4.5,0xb9ae98,0x7a3b2a).concat([paint(T,new T.BoxGeometry(.9,2,.9).translate(3,10,0),0x6b4a3c)]));
  var barn=join(T,house(22,11,5,6,0x6d5a45,0x6a3a2c));
  return [oak,beech,spruce,home,barn];
 }
 var set=null;
 function scatter(T,scene,o){
  /* o: x,z focus; near (camera close enough); metres per unit; groundAt; tileAt */
  if(!o.near){if(set)set.group.visible=false;return 0;}
  if(!set){var mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0,side:T.DoubleSide});set={group:new T.Group(),mesh:models(T).map(function(g,i){var m=new T.InstancedMesh(g,mat,[1800,3200,6500,90,60][i]);m.frustumCulled=false;return m;})};
   set.group.name='km-near-landscape';set.mesh.forEach(function(m){set.group.add(m);});scene.add(set.group);}
  if(set.group.parent!==scene)scene.add(set.group);
  set.group.visible=true;
  var R=1500/o.mpu,step=300/o.mpu,key=Math.round(o.x/step)+','+Math.round(o.z/step)+','+(o.revision||0)+(tex.battle?'b':'');if(set.key===key)return set.count;set.key=key;
  var cell=60/o.mpu,cx=Math.round(o.x/step)*step,cz=Math.round(o.z/step)*step,n=[0,0,0,0,0],M=new T.Matrix4(),Q=new T.Quaternion(),Y=new T.Vector3(0,1,0),S=new T.Vector3(),P=new T.Vector3();
  function put(i,x,z,s,a){if(n[i]>=set.mesh[i].instanceMatrix.count)return;var y=o.groundAt(x,z);if(!Number.isFinite(y))return;P.set(x,y,z);Q.setFromAxisAngle(Y,a);S.setScalar(s/o.mpu);set.mesh[i].setMatrixAt(n[i]++,M.compose(P,Q,S));}
  var i0=Math.floor((cx-R)/cell),i1=Math.ceil((cx+R)/cell),j0=Math.floor((cz-R)/cell),j1=Math.ceil((cz+R)/cell);
  for(var i=i0;i<=i1;i++)for(var j=j0;j<=j1;j++){
   var x=(i+.5)*cell,z=(j+.5)*cell;if((x-cx)*(x-cx)+(z-cz)*(z-cz)>R*R)continue;
   var q=rng(Math.imul(i,73856093)^Math.imul(j,19349663)),t=o.tileAt(x,z),w=woodAt(t[0],t[1]),dc=Math.hypot(x-o.x,z-o.z)*o.mpu,k=w>.5?(dc<420?15:dc<800?6:3):q()<.10+w*.5?1:0;
   for(var c=0;c<k;c++)put(w>.5?(q()<.62?2:q()<.86?1:0):(q()<.6?0:1),x+(q()-.5)*cell,z+(q()-.5)*cell,.8+q()*.6,q()*6.28);
   /* hedgerow trees in a line along one side of some fields */
   if(w<.4&&(j%7===0||i%9===0)&&q()<.55){var al=j%7===0;for(c=0;c<3;c++)put(q()<.7?0:1,x+(al?(c-1)*cell*.33:(q()-.5)*.1*cell),z+(al?(q()-.5)*.1*cell:(c-1)*cell*.33),.4+q()*.35,q()*6.28);}
   /* a farmstead every kilometre or so on open ground, never within 90 m of the focus */
   if(w<.25&&q()<.010&&Math.hypot(x-o.x,z-o.z)>90/o.mpu){var a=q()*6.28,u=1/o.mpu;put(3,x,z,1,a);put(4,x+Math.cos(a)*26*u,z-Math.sin(a)*26*u+12*u,1,a+1.57);if(q()<.6)put(4,x-Math.sin(a)*24*u,z-Math.cos(a)*24*u,.85,a);for(c=0;c<4;c++)put(q()<.5?0:1,x+(q()-.5)*80*u,z+(q()-.5)*80*u,.7+q()*.4,q()*6);}
  }
  set.mesh.forEach(function(m,k2){m.count=n[k2];m.instanceMatrix.needsUpdate=true;});
  return set.count=n.reduce(function(a,b){return a+b;},0);
 }
 var api={load:load,apply:apply,scatter:scatter,LAYERS:LAYERS,CREDIT:CREDIT,DIR:DIR};
 root.KasselGroundCover=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
