/* 445th Bomb Group markings for the formation B-24s, 27 September 1944.
 *
 * aircraft/km-b24h-445th.glb carries one blank marking sheet (material
 * km-b24h-marking): both outer fin faces, the inner fin faces, the fuselage
 * sides and the top of the right wing. paint() draws one ship's sheet;
 * dress() gives a cloned ship its own sheet and its paint finish.
 *
 * code/letter: 445th BG Association tail-number list and American Air Museum
 *   pages as collected in reference/NOSE-ART.md. letter '' = not found; the
 *   stripe is then left empty rather than guessed.
 * finish: 'P' photograph of the ship, 'R' its American Air Museum record,
 *   otherwise INFERRED from the production block (finishByBuild). Sources and
 *   the two disputed ships (Warman, Sollien) are in reference/FINISH.md.
 * ESTIMATED: letter shapes and sizes, code position ahead of the waist
 *   window, marking colours on olive ships, the group letter on every ship.
 */
(function(root){
 'use strict';
 var SHIPS={
  Chilton:['RN','H'],Uebelhoer:['IS','E+'],Hunter:['IS','J+'],French:['IS','D+'],Bruce:['IS','R+'],Pearson:['IS','P+'],
  Carrow:['IS','F'],Heitz:['IS','U+'],Hautman:['RN','A'],Hansen:['IS','C+'],
  Smith:['MK','E','bar'],Walther:['MK','Z+'],Dewey:['MK','A+'],Golden:['MK','T+'],Swofford:['MK','O+'],Reynolds:['MK',''],Bruland:['MK','Q+'],
  Miner:['WV','W+'],Sollien:['WV','V'],Jones:['WV',''],Baynham:['WV','X'],Brent:['WV','S'],Schaen:['WV','C'],
  Potts:['WV','B'],Donald:['WV','Y'],Warman:['WV','Q'],Krivik:['WV','U'],
  Isom:['RN','E'],Johnson:['RN','I'],Mercer:['RN','G'],Bolin:['RN','K'],Elder:['RN','N'],Seeds:['WV','O'],Mowat:['RN',''],Fromm:['RN','']
 };
 var SEEN={
  olive:{photo:['Jones','Elder','Hunter','Golden','Warman','Krivik','Hautman'],record:[]},
  metal:{photo:['Baynham','Isom','Hansen','Bruce','Heitz','Sollien'],record:['Bruland','Chilton','Schaen']}
 };
 /* [first serial, last serial, finish]: only the blocks these 35 ships came from */
 var BUILD=[
  ['41-29336','41-29606','olive'],                                   /* Fort Worth H-15 */
  ['42-50277','42-50451','metal'],['44-10453','44-10552','metal'],   /* Fort Worth H-20 on, J-55 and J-60 */
  ['41-28753','41-29006','metal'],['42-51077','42-51395','metal'],   /* Tulsa H-15 on, J-1 and J-5 */
  ['42-94795','42-95503','metal'],['42-50509','42-51076','metal'],['42-51431','42-51610','metal'], /* Willow Run H-20 on, J-1 and J-5 */
  ['42-100286','42-100335','olive'],['42-109789','42-109838','olive'],['42-109989','42-110088','olive'] /* San Diego J-90, J-105, J-125, J-130 */
 ];
 /* no photograph or record of the finish found: serials for the build rule */
 var INFERRED={Carrow:'42-110022',Seeds:'42-110073',Brent:'42-50324',Potts:'42-50340',Reynolds:'42-50579',Smith:'42-50710',French:'42-50784',Dewey:'42-50855',Miner:'42-50961',Fromm:'42-51080',Swofford:'42-51105',Donald:'42-51287',Johnson:'42-51342',Bolin:'42-51355',Mowat:'42-51532',Uebelhoer:'42-51547',Mercer:'42-51549',Walther:'44-10490',Pearson:'44-10497'};
 function serialKey(v){var m=/^(\d\d)-(\d+)$/.exec(v||'');return m?+m[1]*1e6+ +m[2]:NaN;}
 function finishByBuild(serial){
  var k=serialKey(serial);
  for(var i=0;i<BUILD.length;i++)if(k>=serialKey(BUILD[i][0])&&k<=serialKey(BUILD[i][1]))return BUILD[i][2];
  return null;
 }
 /* sheet layout in 512 px, as in tools/b24h-exterior/build.py */
 var RECT={tail:[4,4,254,316],code:[262,4,508,104],serial:[262,112,508,162],group:[262,172,390,300]};
 function finishOf(pilot){
  for(var f in SEEN)for(var e in SEEN[f])if(SEEN[f][e].indexOf(pilot)>=0)return [f,e];
  return [finishByBuild(INFERRED[pilot])||'olive','inferred'];
 }
 function ship(pilot){var s=SHIPS[pilot];if(!s)return null;var f=finishOf(pilot);return {code:s[0],letter:s[1],bar:s[2]==='bar',finish:f[0],evidence:f[1]};}
 /* 42-95128 was painted 295128 */
 function tailNumber(serial){var m=/^4(\d)-(\d+)$/.exec(serial||'');return m?m[1]+m[2]:'';}
 function fitText(c,text,r,h,colour,stretch){
  c.fillStyle=colour;c.textAlign='center';c.textBaseline='middle';c.font='bold '+h+'px "Liberation Sans Narrow","Arial Narrow",Arial,sans-serif';
  var w=c.measureText(text).width||1,k=Math.min(stretch||1,(r[2]-r[0]-6)/w);
  c.save();c.translate((r[0]+r[2])/2,(r[1]+r[3])/2+h*.04);c.scale(k,1);c.fillText(text,0,0);c.restore();
 }
 function paint(c,s,serial){
  var metal=s.finish==='metal',r=RECT.tail,h=r[3]-r[1],y0=r[1]+h*.32,y1=r[1]+h*.62;
  c.clearRect(0,0,512,512);
  /* group tail: black, one white horizontal stripe, black aircraft letter */
  c.fillStyle='#141414';c.fillRect(0,0,258,320);
  c.fillStyle='#deded6';c.fillRect(0,y0,258,y1-y0);
  if(s.letter){
   fitText(c,s.letter,[r[0]+30,y0,r[2]-30,y1],(y1-y0)*.98,'#141414',1);
   if(s.bar){c.fillStyle='#141414';c.fillRect(100,y0+5,58,7);}
  }
  fitText(c,s.code,RECT.code,104,metal?'#141414':'#a9adac',2.1);
  var t=tailNumber(serial);if(t)fitText(c,t,RECT.serial,50,metal?'#141414':'#c9a53a',2);
  /* 2nd Air Division group letter F in a circle, top of the right wing */
  var g=RECT.group,cx=(g[0]+g[2])/2,cy=(g[1]+g[3])/2;
  c.fillStyle=metal?'#141414':'#cfd0ca';c.beginPath();c.arc(cx,cy,61,0,Math.PI*2);c.fill();
  fitText(c,'F',g,100,metal?'#b4b8ba':'#1c2a4a',1);
 }
 var metals=new Map();
 function metalSkin(THREE,m){
  var k=metals.get(m);if(k)return k;
  k=m.clone();k.name=m.name;k.color=new THREE.Color(0x878c8f).convertSRGBToLinear();k.metalness=.35;k.roughness=.6;metals.set(m,k);return k;
 }
/* navigator's side window: blown outward on the H ships photographed (41-29579, 42-94810, 42-95078),
  * flat on the J (42-50811). ESTIMATED from the type for every other ship. */
 function bulged(type){return /B-24H/.test(type||'');}
 function dress(THREE,holder,pd){
  var s=ship(pd&&pd.pilot),n=0;if(!s)return 0;
  holder.traverse(function(o){
   if(!o.isMesh||!o.material||!/^km-b24h-/.test(o.material.name||''))return;
   var name=o.material.name;
   if(name==='km-b24h-navbulge'){o.visible=bulged(pd.acType);return;}
   if(name==='km-b24h-marking'){
    var cv=root.document.createElement('canvas');cv.width=cv.height=512;paint(cv.getContext('2d'),s,pd.serial);
    var tx=new THREE.CanvasTexture(cv);tx.encoding=THREE.sRGBEncoding;tx.flipY=false;tx.anisotropy=4;
    o.material=o.material.clone();o.material.name=name;o.material.map=tx;o.visible=true;n++;
   }else if(s.finish==='metal'&&(name==='km-b24h-upper'||name==='km-b24h-lower'))o.material=metalSkin(THREE,o.material);
  });
  return n;
 }
 root.KasselB24Markings={SHIPS:SHIPS,RECT:RECT,ship:ship,finishByBuild:finishByBuild,INFERRED:INFERRED,tailNumber:tailNumber,paint:paint,bulged:bulged,dress:dress};
 if(typeof module!=='undefined')module.exports=root.KasselB24Markings;
})(typeof window!=='undefined'?window:globalThis);
