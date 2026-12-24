/* The sun of 27 September 1944, and how it falls on the aircraft.
 *
 * direction(): solar position from the mission clock and longitude (standard
 *   low-precision formulae, good to about half a degree). East +x, up +y, north -z.
 * The on-screen clock starts on British time (UTC+1) and reads German time
 *   (UTC+2) over the target, so the offset is blended across the North Sea.
 * Shadows: one sun shadow map fitted tightly round the ship being followed.
 * Reflections: a small sky-and-ground picture lit by the same sun.
 */
(function(root){
 'use strict';
 var RAD=Math.PI/180;
 function smooth(a,b,v){v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v);}
 function utcMinutes(clock,lon){return clock-60-60*smooth(2.5,6,lon);}
 function position(utc,lat,lon){
  var d=(Date.UTC(1944,8,27)-Date.UTC(2000,0,1,12))/864e5+utc/1440,g=(357.529+.98560028*d)*RAD,q=280.459+.98564736*d;
  var L=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*RAD,e=(23.439-.00000036*d)*RAD;
  var ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)),dec=Math.asin(Math.sin(e)*Math.sin(L));
  var H=((18.697374558+24.06570982441908*d)%24*15+lon)*RAD-ra,la=lat*RAD;
  var el=Math.asin(Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(H));
  var az=Math.atan2(-Math.sin(H)*Math.cos(dec),Math.sin(dec)*Math.cos(la)-Math.cos(dec)*Math.sin(la)*Math.cos(H));
  return {elevation:el/RAD,azimuth:(az/RAD+360)%360};
 }
 function direction(clock,lat,lon){
  var s=position(utcMinutes(clock,lon),lat,lon),e=s.elevation*RAD,a=s.azimuth*RAD;
  return {x:Math.sin(a)*Math.cos(e),y:Math.sin(e),z:-Math.cos(a)*Math.cos(e),elevation:s.elevation,azimuth:s.azimuth};
 }
 /* sky and ground as the metal sees them */
 var env=null,envKey='';
 function reflections(T,renderer,dir,sky){
  var key=[dir.x,dir.y,dir.z].map(function(v){return Math.round(v*14);}).join();if(key===envKey)return env;envKey=key;
  var W=256,H=128,data=new Float32Array(W*H*4),c=function(h){return new T.Color(h).convertSRGBToLinear();},z=c(sky.zenith),m=c(sky.mid),h=c(sky.horizon),g=[.055,.062,.035];
  for(var j=0;j<H;j++)for(var i=0;i<W;i++){
   /* equirectangular, three r128 convention */
   var v=(j+.5)/H,u=(i+.5)/W,ph=(v-.5)*Math.PI,th=(u-.5)*2*Math.PI,y=Math.sin(ph),x=Math.cos(ph)*Math.cos(th),zz=Math.cos(ph)*Math.sin(th),o=(j*W+i)*4,r;
   if(y>0){var a=smooth(0,.3,y),b=smooth(.25,.9,y);r=[0,1,2].map(function(k){var n=['r','g','b'][k];return (h[n]+(m[n]-h[n])*a)*(1-b)+z[n]*b;});}
   else{var f=smooth(0,-.25,y)||0;f=Math.min(1,-y*5);r=[h.r*.6*(1-f)+g[0]*f,h.g*.6*(1-f)+g[1]*f,h.b*.6*(1-f)+g[2]*f];}
   var sd=Math.max(0,x*dir.x+y*dir.y+zz*dir.z),gl=Math.pow(sd,40)*.9+Math.pow(sd,600)*14;
   data[o]=r[0]+gl;data[o+1]=r[1]+gl*.9;data[o+2]=r[2]+gl*.72;data[o+3]=1;
  }
  var t=new T.DataTexture(data,W,H,T.RGBAFormat,T.FloatType);t.mapping=T.EquirectangularReflectionMapping;t.encoding=T.LinearEncoding;t.minFilter=t.magFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;
  try{var p=new T.PMREMGenerator(renderer),rt=p.fromEquirectangular(t);if(env&&env.kmTarget)env.kmTarget.dispose();env=rt.texture;env.kmTarget=rt;p.dispose();}catch(e){env=null;if(root.console)console.warn('KM: reflections unavailable',e);}
  t.dispose();return env;
 }
 var METAL={'km-b24h-upper':1,'km-b24h-lower':1,'km-b24h-glass':1,'km-b24h-navbulge':1,'km-b24h-metal':1,'km-b24h-marking':1,'km-b24h-insignia':1};
 var lit=null;
 /* called once a frame: plane is the ship being followed, or null */
 function dress(T,o){
  var L=o.light,r=o.renderer,p=o.plane,e=reflections(T,r,o.dir,o.sky);
  o.planes.forEach(function(q){q.traverse(function(m){
   var a=m.isMesh&&m.material;if(!a||!METAL[a.name]||a.envMap===e)return;
   a.envMap=e;a.envMapIntensity=/^km-b24h-(glass|navbulge)$/.test(a.name)?1.1:.62;a.needsUpdate=true;});});
  if(lit&&lit!==p){lit.traverse(function(m){if(m.isMesh)m.castShadow=m.receiveShadow=false;});lit=null;}
  if(!p||!p.visible){if(L.castShadow){L.castShadow=false;}return;}
  if(!r.shadowMap.enabled){r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;o.scene.traverse(function(m){if(m.material)[].concat(m.material).forEach(function(a){a.needsUpdate=true;});});}
  p.updateMatrixWorld(true);
  p.traverse(function(m){if(!m.isMesh||!m.material)return;var a=[].concat(m.material)[0],n=a.name||'',ok=/^km-b24h-(upper|lower|metal|dark|rust|glass|navbulge)$/.test(n);m.castShadow=ok;m.receiveShadow=ok||/^km-b24h-(marking|insignia)$/.test(n);});
  lit=p;
  var c=p.getWorldPosition(new T.Vector3()),R=17.5*1.65*p.scale.x*1.04,S=L.shadow,C=S.camera;
  if(!L.castShadow){L.castShadow=true;S.mapSize.set(2048,2048);}
  C.left=C.bottom=-R;C.right=C.top=R;C.near=R*.5;C.far=R*4;C.updateProjectionMatrix();S.bias=-.0006;S.normalBias=R*.0022;S.radius=1.6;
  L.position.set(c.x+o.dir.x*R*2.2,c.y+o.dir.y*R*2.2,c.z+o.dir.z*R*2.2);L.target.position.copy(c);if(!L.target.parent)o.scene.add(L.target);L.target.updateMatrixWorld();
 }
 var api={utcMinutes:utcMinutes,position:position,direction:direction,dress:dress};
 root.KasselSun=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
