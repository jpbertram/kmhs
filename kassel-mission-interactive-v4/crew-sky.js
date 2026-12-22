/* What the crews saw outside: the undercast of 27 September 1944, and
 * ground relief at its true proportion, for the crew-station views only.
 *
 * Evidence for the undercast (see SOURCES.md, "Undercast"):
 *  - the Society's mission overview: thick undercast, base about 3,000 ft,
 *    tops 6,000-7,000 ft;
 *  - Mercer: "flying above a 9/10 overcast"; Bruland and Hansen crews 10/10;
 *  - Golden crew: fighters "coming up from the cloud cover below".
 * ESTIMATED: the shapes of the clouds, where the breaks fall, and the
 * longitudes at which the deck thins out to the west.
 *
 * The mission map draws height about eight times larger than distance, and
 * relief a further 1.55 times. That reads well from overhead; from a seat it
 * turned the hills of Hesse into alpine peaks. Only the drawn mesh is scaled
 * here. Ground contact, crash sites and routes keep using the stored heights.
 */
(function(root){
 'use strict';
 var FT=.3048,TOPS_FT=6500,COVER=.9;
 var METRES_PER_VERTICAL_UNIT=7010/115; // route curve: 23,000 ft at y 115
 var WEST_CLEAR=4.5,WEST_SOLID=7;       // degrees east
 function clamp(v){return Math.max(0,Math.min(1,v));}
 function smooth(a,b,v){v=clamp((v-a)/(b-a));return v*v*(3-2*v);}
 /* true when something at this height is hidden under the deck from above */
 function hides(amount,y){return amount>.5&&y<deckY();}
 function deckY(){return TOPS_FT*FT/METRES_PER_VERTICAL_UNIT;}
 /* how solid the deck is drawn for an eye at this longitude and height */
 function strength(longitude,eyeY){
  var y=deckY();
  return smooth(WEST_CLEAR,WEST_SOLID,longitude)*smooth(y+2,y+14,eyeY);
 }
 /* mesh scale that brings exaggerated relief back to the map's own metres */
 function reliefScale(unitsPerMetreDrawn,metresPerHorizontalUnit){
  return 1/(metresPerHorizontalUnit*unitsPerMetreDrawn);
 }
 /* Tiling height field: rounded cells at three sizes. Seeded, so the deck is
    the same on every visit. Second channel: broad patches that place breaks. */
 function field(size){
  var seed=19440927,out=new Uint8Array(size*size*4),x,y;
  function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
  function cells(n){
   var px=[],i;for(i=0;i<n*n;i++)px.push([rnd(),rnd()]);
   return function(u,v){
    var gx=Math.floor(u*n),gy=Math.floor(v*n),best=9;
    for(var j=-1;j<=1;j++)for(var k=-1;k<=1;k++){
     var q=px[((gy+j+n)%n)*n+(gx+k+n)%n],dx=gx+k+q[0]-u*n,dy=gy+j+q[1]-v*n,d=dx*dx+dy*dy;
     if(d<best)best=d;}
    return 1-Math.min(1,best);
   };
  }
  var a=cells(6),b=cells(15),c=cells(38),d=cells(84),p=cells(3),q=cells(7);
  for(y=0;y<size;y++)for(x=0;x<size;x++){
   var u=x/size,v=y/size,i=(y*size+x)*4;
   // bend the lookups a little so cells do not read as circles
   var wu=u+.018*Math.sin(2*Math.PI*(3*v+Math.sin(2*Math.PI*u)*.3)),wv=v+.018*Math.sin(2*Math.PI*(2*u+Math.cos(2*Math.PI*v)*.3));
   wu-=Math.floor(wu);wv-=Math.floor(wv);
   out[i]=255*clamp(a(wu,wv)*.52+b(wu,wv)*.29+c(wu,wv)*.13+d(u,v)*.06);
   out[i+1]=255*clamp(p(wu,wv)*.62+q(wu,wv)*.38);
   out[i+2]=0;out[i+3]=255;
  }
  return out;
 }
 var VERT='varying vec3 vWorld;void main(){vec4 w=modelMatrix*vec4(position,1.0);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
 var FRAG=[
  'varying vec3 vWorld;',
  'uniform sampler2D field;uniform vec3 eye,sunDir,horizon,dawn;uniform float amount,deck,cover;',
  'float tops(vec2 p){return texture2D(field,p/430.0).r*.66+texture2D(field,mat2(.8,.6,-.6,.8)*p/171.0+.37).r*.34;}',
  'void main(){',
  ' vec3 dir=normalize(vWorld-eye);float range=length(vWorld-eye);',
  ' vec2 flatDir=normalize(dir.xz+vec2(1e-5));',
  /* same horizon colour as the sky dome at eye level, so the two meet unseen */
  ' vec3 level=vec3(flatDir.x,0.0,flatDir.y);float s=max(dot(level,sunDir),0.0);',
  ' vec3 far=horizon+dawn*pow(s*.5+.5,3.0)*.85+dawn*pow(s,18.0)*.55;',
  ' vec2 p=vWorld.xz;vec2 slope=dir.xz/max(-dir.y,.22);',
  ' float h=tops(p);h=tops(p-slope*(h-.5)*7.0);p-=slope*(h-.5)*12.0;h=tops(p);',
  ' vec2 toSun=normalize(sunDir.xz);',
  ' float lit=clamp(.62+(h-tops(p+toSun*5.0))*2.6+(h-tops(p+toSun*18.0))*1.5,0.0,1.0);',
  ' float patches=texture2D(field,p/980.0+.13).g*.6+h*.4;',
  ' float solid=smoothstep(1.0-cover+.09,1.0-cover+.30,patches);',
  ' vec3 col=mix(vec3(.55,.63,.73),vec3(.97,.965,.94),lit)*(.86+.18*h);',
  ' float haze=1.0-exp(-pow(range*.00105,1.35));',
  ' if(vWorld.y>deck+.5)haze=1.0;',
  ' col=mix(col,min(far,vec3(1.0)),haze);',
  ' gl_FragColor=vec4(col,amount*mix(solid,1.0,smoothstep(.18,.55,haze)));',
  '}'].join('\n');
 function build(T,anisotropy){
  var size=512,tex=new T.DataTexture(field(size),size,size,T.RGBAFormat);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;tex.anisotropy=anisotropy||1;tex.needsUpdate=true;
  var mat=new T.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,side:T.DoubleSide,fog:false,
   /* Painted straight after the ground and before every aircraft. The seat
      cameras need so near a clip plane that depth cannot separate cloud from
      ground kilometres off, and the two flickered through each other. */
   transparent:false,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
   uniforms:{field:{value:tex},eye:{value:new T.Vector3()},sunDir:{value:new T.Vector3(.4,.5,-.2)},
    horizon:{value:new T.Color(0xc7d8e8)},dawn:{value:new T.Color(0xeaeede)},amount:{value:0},deck:{value:deckY()},cover:{value:COVER}}});
  var g=new T.Group();g.name='km-undercast';
  var R=2600,disc=new T.Mesh(new T.CircleGeometry(R,96),mat);disc.rotation.x=-Math.PI/2;
  /* closes the sliver between the far edge of the deck and eye level */
  var rim=new T.Mesh(new T.CylinderGeometry(R,R,1,96,1,true),mat);rim.name='rim';
  [disc,rim].forEach(function(m){m.renderOrder=-8;m.frustumCulled=false;g.add(m);});
  g.userData={mat:mat,rim:rim};g.visible=false;return g;
 }
 var state=null;
 function update(T,o){
  /* o: scene, camera, crew, terrain, reliefScale, longitude, clouds, anisotropy */
  if(o.terrain){o.terrain.scale.y=o.crew?o.reliefScale:1;o.terrain.renderOrder=o.crew?-9:0;}
  var amount=o.crew?strength(o.longitude,o.camera.position.y):0;
  if(amount>.002&&!state){state=build(T,o.anisotropy);o.scene.add(state);}
  (o.clouds||[]).forEach(function(c){c.visible=amount<.5;});
  if(!state)return amount;
  state.visible=amount>.002;if(!state.visible)return amount;
  var y=deckY(),c=o.camera.position,u=state.userData.mat.uniforms,rim=state.userData.rim,h=Math.max(1,c.y-y);
  state.position.set(c.x,y,c.z);rim.scale.y=h;rim.position.y=h/2;
  u.eye.value.copy(c);u.amount.value=amount;
  var sky=o.scene.userData.v2skyMat;
  if(sky){u.sunDir.value.copy(sky.uniforms.sunDir.value);u.horizon.value.copy(sky.uniforms.horizon.value);u.dawn.value.copy(sky.uniforms.dawn.value);}
  return amount;
 }
 /* Muted September ground, used only while no satellite imagery is loaded. */
 function groundColour(metres,x,z){
  if(metres<=-8)return [.018,.045,.065];
  var patch=.5+.25*Math.sin(x*.61+Math.sin(z*.37)*2)+.25*Math.sin(z*.83+Math.sin(x*.29)*2);
  var wood=smooth(180,420,metres+90*(patch-.5));
  var field=[.052+.026*patch,.060+.010*patch,.034+.006*patch],forest=[.019,.030,.018];
  return field.map(function(v,i){return v+(forest[i]-v)*wood;});
 }
 var api={topsFeet:TOPS_FT,cover:COVER,deckY:deckY,strength:strength,hides:hides,reliefScale:reliefScale,field:field,build:build,update:update,groundColour:groundColour};
 root.KasselCrewSky=api;
 if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
