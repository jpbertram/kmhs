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
 * finish 'metal' only where a source describes that airframe as natural metal.
 *   Every other ship stays olive drab over gray, which is a DEFAULT, not
 *   evidence: many of the later J models were probably natural metal too.
 * ESTIMATED: letter shapes and sizes, code position ahead of the waist
 *   window, marking colours on olive ships, the group letter on every ship.
 */
(function(root){
 'use strict';
 var SHIPS={
  Chilton:['RN','H'],Uebelhoer:['IS','E+'],Hunter:['IS','J+'],French:['IS','D+'],Bruce:['IS','R+'],Pearson:['IS','P+'],
  Carrow:['IS','F'],Heitz:['IS','U+'],Hautman:['RN','A'],Hansen:['IS','C+'],
  Smith:['MK','E','bar'],Walther:['MK','Z+'],Dewey:['MK','A+'],Golden:['MK','T+'],Swofford:['MK','O+'],Reynolds:['MK',''],Bruland:['MK','Q+',null,'metal'],
  Miner:['WV','W+'],Sollien:['WV','V'],Jones:['WV',''],Baynham:['WV','X',null,'metal'],Brent:['WV','S'],Schaen:['WV','C',null,'metal'],
  Potts:['WV','B'],Donald:['WV','Y'],Warman:['WV','Q'],Krivik:['WV','U'],
  Isom:['RN','E'],Johnson:['RN','I'],Mercer:['RN','G'],Bolin:['RN','K'],Elder:['RN','N'],Seeds:['WV','O'],Mowat:['RN',''],Fromm:['RN','']
 };
 /* sheet layout in 512 px, as in tools/b24h-exterior/build.py */
 var RECT={tail:[4,4,254,316],code:[262,4,508,104],serial:[262,112,508,162],group:[262,172,390,300]};
 function ship(pilot){var s=SHIPS[pilot];return s?{code:s[0],letter:s[1],bar:s[2]==='bar',finish:s[3]||'olive'}:null;}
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
  fitText(c,'F',g,100,metal?'#b4b8ba':'#2b2e22',1);
 }
 var metals=new Map();
 function metalSkin(THREE,m){
  var k=metals.get(m);if(k)return k;
  k=m.clone();k.name=m.name;k.color=new THREE.Color(0x878c8f).convertSRGBToLinear();k.metalness=.35;k.roughness=.6;metals.set(m,k);return k;
 }
 function dress(THREE,holder,pd){
  var s=ship(pd&&pd.pilot),n=0;if(!s)return 0;
  holder.traverse(function(o){
   if(!o.isMesh||!o.material||!/^km-b24h-/.test(o.material.name||''))return;
   var name=o.material.name;
   if(name==='km-b24h-marking'){
    var cv=root.document.createElement('canvas');cv.width=cv.height=512;paint(cv.getContext('2d'),s,pd.serial);
    var tx=new THREE.CanvasTexture(cv);tx.encoding=THREE.sRGBEncoding;tx.flipY=false;tx.anisotropy=4;
    o.material=o.material.clone();o.material.name=name;o.material.map=tx;o.visible=true;n++;
   }else if(s.finish==='metal'&&(name==='km-b24h-upper'||name==='km-b24h-lower'))o.material=metalSkin(THREE,o.material);
  });
  return n;
 }
 root.KasselB24Markings={SHIPS:SHIPS,RECT:RECT,ship:ship,tailNumber:tailNumber,paint:paint,dress:dress};
 if(typeof module!=='undefined')module.exports=root.KasselB24Markings;
})(typeof window!=='undefined'?window:globalThis);
