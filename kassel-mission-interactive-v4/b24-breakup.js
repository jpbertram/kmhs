/* Parts of a B-24 tearing away, using the ship's own skin.
 *
 * PLAN says what came off which ship. evidence 'documented' means an account in
 * reference/society-crew-cms-snapshot.json states that part was lost;
 * 'inferred' means the ship is recorded as exploding and the split is a guess.
 * ESTIMATED for every ship: where the tear runs, how the pieces fly, and when.
 *
 * Cuts are made in the hull's native frame (metres, +x port, +y up, +z nose):
 * triangles near the tear are subdivided and clipped along a ragged line, so
 * paint, markings and damage carry on across the break. Cut geometry is made
 * once per kind of tear and shared.
 */
(function(root){
 'use strict';
 function h(a,b){var s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s);}
 function n1(t,k){var i=Math.floor(t),f=t-i;f=f*f*(3-2*f);return h(i,k)*(1-f)+h(i+1,k)*f-.5;}
 function jag(a,b,k){return n1(a*2.1+b*1.3,k)*.75+n1(a*6.3-b*5.1,k+3)*.34+n1(a*15+b*13,k+7)*.14;}
 /* positive on the piece that leaves */
 var CUTS={
  tail:function(at){return {f:function(x,y,z){return at+jag(x,y,1)-z;},pivot:[0,.4,at-3],drift:[-1,.32,.16],spin:[.35,.5,1.25]};},
  port_wing:function(){return {f:function(x,y,z){return z<-4.5?-9:x-2.25+jag(z,y,11)*.8;},pivot:[8,.4,0],drift:[-.75,.42,-1],spin:[1.5,.35,.3],props:[0,1]};},
  starboard_wing:function(){return {f:function(x,y,z){return z<-4.5?-9:-x-2.25+jag(z,y,17)*.8;},pivot:[-8,.4,0],drift:[-.75,.36,1],spin:[-1.35,-.4,.3],props:[2,3]};},
  port_tip:function(){return {f:function(x,y,z){return z<-4.5?-9:x-13.1+jag(z,y,23)*.7;},pivot:[14.8,.8,-.4],drift:[-1,.3,-.5],spin:[2.6,1.2,.8],small:true};},
  starboard_rudder:function(){return {f:function(x,y,z){return x>-3.5?-9:-10.86+jag(y,0,29)*.35-z;},pivot:[-3.94,1,-11.4],drift:[-1,.25,.4],spin:[1.1,3,.7],small:true};}
 };
 var PLAN={
  Chilton:[['tail',-7.2,'documented','the tail separated before impact']],
  Carrow:[['tail',-3.7,'documented','broke into two sections']],
  Brent:[['tail',-3.7,'documented','broke in two']],
  Walther:[['tail',-8.4,'documented','a fighter struck the tail']],
  Bolin:[['tail',-7.2,'documented','Blew the tail off; broke into three pieces'],['starboard_wing',0,'inferred','which wing went is not recorded']],
  Seeds:[['port_wing',0,'documented','Both wings caught fire and tore away'],['starboard_wing',0,'documented','Both wings caught fire and tore away']],
  Potts:[['port_wing',0,'inferred','the wing tanks exploded and the ship disintegrated'],['starboard_wing',0,'inferred','the wing tanks exploded and the ship disintegrated'],['tail',-5.2,'inferred','the ship disintegrated']],
  Bruce:[['starboard_wing',0,'inferred','exploded'],['tail',-6.4,'inferred','exploded']],
  Hansen:[['port_wing',0,'inferred','exploded'],['tail',-4.6,'inferred','the midsection was blazing; exploded']]
 };
 /* lost during the attack, while the ship flew on */
 var EARLY={Hansen:[['port_tip',0,'documented','our left wing tip had been carried away',/wing tip/]],French:[['starboard_rudder',0,'documented','the right rudder shot away',/rudder shot away/]]};
 function subdivide(tri,f,out,depth){
  var d=[0,1,2].map(function(i){return f(tri[i][0],tri[i][1],tri[i][2]);}),lo=Math.min(d[0],d[1],d[2]),hi=Math.max(d[0],d[1],d[2]),L=0,e=0;
  for(var i=0;i<3;i++){var a=tri[i],b=tri[(i+1)%3],l=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);if(l>L){L=l;e=i;}}
  var pad=.12+Math.min(.5,L*.5);
  if(L<.26||depth>14||hi<-pad||lo>pad){out.push([tri,d]);return;}
  var p=tri[e],q=tri[(e+1)%3],r=tri[(e+2)%3],m=p.map(function(v,k){return (v+q[k])/2;});
  subdivide([p,m,r],f,out,depth+1);subdivide([m,q,r],f,out,depth+1);
 }
 /* split one geometry (native frame) into what stays and what goes */
 function split(T,geo,cuts){
  var A=['position','normal','uv'],at=A.map(function(n){return geo.attributes[n];}),ix=geo.index,N=ix?ix.count:at[0].count;
  var bins=cuts.map(function(){return [];}).concat([[]]),rim=cuts.map(function(){return [];});
  function vert(i){return [at[0].getX(i),at[0].getY(i),at[0].getZ(i),at[1]?at[1].getX(i):0,at[1]?at[1].getY(i):1,at[1]?at[1].getZ(i):0,at[2]?at[2].getX(i):0,at[2]?at[2].getY(i):0];}
  function clip(poly,d,s){var o=[];for(var i=0;i<poly.length;i++){var a=poly[i],b=poly[(i+1)%poly.length],da=d[i]*s,db=d[(i+1)%poly.length]*s;if(da>=0)o.push(a);if(da*db<0){var t=da/(da-db);o.push(a.map(function(v,k){return v+(b[k]-v)*t;}));}}return o;}
  function push(bin,poly){for(var i=1;i<poly.length-1;i++)bin.push(poly[0],poly[i],poly[i+1]);}
  for(var t=0;t<N;t+=3){
   var stay=[[vert(ix?ix.getX(t):t),vert(ix?ix.getX(t+1):t+1),vert(ix?ix.getX(t+2):t+2)]];
   cuts.forEach(function(c,k){
    var next=[];
    stay.forEach(function(tri){
     var list=[];subdivide(tri,c.f,list,0);
     list.forEach(function(l){var d=l[1];
      if(d[0]<0&&d[1]<0&&d[2]<0){next.push(l[0]);return;}
      if(d[0]>=0&&d[1]>=0&&d[2]>=0){push(bins[k],l[0]);return;}
      push(bins[k],clip(l[0],d,1));var q=clip(l[0],d.map(function(v){return v||-1e-9;}),-1);for(var i=1;i<q.length-1;i++)next.push([q[0],q[i],q[i+1]]);
      if(rim[k].length<900)rim[k].push(l[0][0].slice(0,6));
     });
    });stay=next;
   });
   stay.forEach(function(tri){bins[cuts.length].push(tri[0],tri[1],tri[2]);});
  }
  function build(b){if(!b.length)return null;var g=new T.BufferGeometry(),P=new Float32Array(b.length*3),M=new Float32Array(b.length*3),U=new Float32Array(b.length*2);
   b.forEach(function(v,i){P[i*3]=v[0];P[i*3+1]=v[1];P[i*3+2]=v[2];M[i*3]=v[3];M[i*3+1]=v[4];M[i*3+2]=v[5];U[i*2]=v[6];U[i*2+1]=v[7];});
   g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(M,3));g.setAttribute('uv',new T.BufferAttribute(U,2));return g;}
  return {parts:bins.map(build),rim:rim};
 }
 /* bent stringers and torn strips standing out of a break */
 function ragged(T,rim,cut,sign,seed){
  if(!rim.length)return null;
  var P=[],N=[],e=.05,k=0;
  function box(c,ax,up,l,w,d){var sd=new T.Vector3().crossVectors(ax,up).normalize(),u=new T.Vector3().crossVectors(sd,ax).normalize(),g=new T.BoxGeometry(l,w,d).toNonIndexed();g.applyMatrix4(new T.Matrix4().makeBasis(ax,u,sd).setPosition(c));P.push.apply(P,g.attributes.position.array);N.push.apply(N,g.attributes.normal.array);}
  for(var i=0;i<rim.length&&k<70;i+=Math.max(1,Math.floor(rim.length/70))){
   var v=rim[i],g=new T.Vector3(cut.f(v[0]+e,v[1],v[2])-cut.f(v[0]-e,v[1],v[2]),0,cut.f(v[0],v[1],v[2]+e)-cut.f(v[0],v[1],v[2]-e));
   if(!(g.length()<9)||g.length()<1e-4)continue;
   var ax=(Math.abs(g.x)>Math.abs(g.z)?new T.Vector3(Math.sign(g.x),0,0):new T.Vector3(0,0,Math.sign(g.z))).multiplyScalar(-sign),n=new T.Vector3(v[3],v[4],v[5]);
   var r=h(i+1,seed),q=h(i+7,seed+2),l=.12+r*r*.75;
   ax.addScaledVector(n,(q-.6)*.9);ax.x+=(h(i,seed+4)-.5)*.35;ax.y+=(h(i,seed+5)-.5)*.35;ax.normalize();
   box(new T.Vector3(v[0],v[1],v[2]).addScaledVector(n,-.05).addScaledVector(ax,l*.42),ax,n,l,q>.7?.008:.022,q>.7?.05+r*.10:.022);k++;
  }
  var o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('normal',new T.Float32BufferAttribute(N,3));return o;
 }
 function plan(pilot,early){return ((early?EARLY:PLAN)[pilot]||[]).map(function(c){return {kind:c[0],at:c[1],evidence:c[2],quote:c[3],match:c[4]};});}
 function cut(c){return CUTS[c.kind](c.at);}
 var cache={};
 function pieces(T,key,meshes,list){
  var k=key+'|'+list.map(function(c){return c.kind+c.at;}).join();if(cache[k])return cache[k];
  var cs=list.map(cut),rims=cs.map(function(){return [];});
  var out={cuts:cs,meshes:meshes.map(function(m){var s=split(T,m.geometry,cs);if(/upper|lower/.test(m.material&&m.material.name||''))s.rim.forEach(function(r,i){rims[i]=rims[i].concat(r);});return s.parts;})};
  out.stay=cs.map(function(c,i){return ragged(T,rims[i],c,-1,i+1);});out.go=cs.map(function(c,i){return ragged(T,rims[i],c,1,i+9);});
  out.root=rims.map(function(r){var v=[0,0,0];r.forEach(function(p){v[0]+=p[0]/r.length;v[1]+=p[1]/r.length;v[2]+=p[2]/r.length;});return v;});
  return cache[k]=out;
 }
 /* where a piece is, in ship lengths from the ship, t playback seconds after it tore off. Stateless, so scrubbing works. */
 function drift(c,t,small){var a=.10*t+.075*t*t,b=Math.min(a,60)*(small?1.6:1);return {away:[c.drift[0]*b,c.drift[1]*b,c.drift[2]*b],turn:c.spin.map(function(s){return s*(.35*t+Math.min(t,4)*t*.14);})};}
 var api={PLAN:PLAN,EARLY:EARLY,plan:plan,cut:cut,split:split,pieces:pieces,drift:drift};
 root.KasselB24Breakup=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
