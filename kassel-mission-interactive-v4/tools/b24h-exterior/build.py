#!/usr/bin/env python3
"""Build aircraft/km-b24h-445th.glb, the formation B-24H/J exterior.

  python3 build.py design.json ../../aircraft/km-b24h-445th.glb

design.json is the mesh export of the 1:48 display model, posed gear-up with
the bomb doors shut. Airframe dimensions come from AN 01-5E-2 (Museum of Flight
node 30802). Output frame: the simulator's native one, metres, +X port, +Y up,
+Z nose, with propeller planes on the shafts km3d-v3.js already uses.

Guns and turrets are the display model's plain solids: no mechanism, no detail.
The ball turret, bombs, crew and print hardware are left out.
"""
import sys,json,base64,re,struct,io,math
import numpy as np, meshoptimizer as mo
from PIL import Image,ImageDraw,ImageFilter
SRC,OUT=sys.argv[1:3]
S=48/1000.; DY,DZ=-.56,.73
KEEP=re.compile(r'^(port|starboard)_(fore|aft|wing_inner|wing_outer|fin|rudder|flap|aileron|elevator|leg|wheel|door_fore|door_aft|waist_gun|(in|out)board_(nacelle|cowl|engine|turbo))$|^(wing_centre|tailplane|canopy|(top|tail)_turret(_frame)?|astrodome|loop|tail_skid|ball_turret)$')
CLS={'#5a5b3d':'upper','#8d9396':'lower','#a9c7cf':'glass','#b9bdbd':'inside','#7e8386':'metal','#2b2c2c':'dark','#8a7448':'dark','#6b5344':'rust'}
j=json.load(open(SRC)); parts=[]; ball=None
for b in j['bodies']:
    n=b['id'].split('#')[-1]
    if not KEEP.match(n): continue
    s=j['shapes'][b['shape']]
    g=lambda k,t:np.frombuffer(base64.b64decode(s[k]),t).reshape(-1,3)
    p=g('positions','<f4').astype(float);f=g('indices','<u4').astype(int);M=np.array(b['matrix'],float).reshape(4,4)
    if abs(M[3,:3]).sum()>0 and abs(M[:3,3]).sum()==0: M=M.T
    p=(p@M[:3,:3].T+M[:3,3])*S; p=np.c_[p[:,0],p[:,2]+DY,-p[:,1]+DZ]
    if n=='ball_turret': ball=p; continue
    if np.linalg.det(M[:3,:3])<0: f=f[:,::-1]
    c=np.empty(len(f),object)
    for q in s['faces']: c[q['first']:q['first']+q['count']]=CLS.get(q.get('color') or b['color'],'upper')
    if n.endswith(('_leg','pitot','_waist_gun')) or n=='tail_skid': c[:]='metal'
    if n.endswith('_wheel'): c[c=='inside']='metal'
    parts.append([n,p,f,c])

def tri_n(p,f):
    n=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]);l=np.linalg.norm(n,axis=1);return n/np.maximum(l,1e-12)[:,None],l/2
ERR={'cowl':.007,'nacelle':.008,'wheel':.02,'turret':.007,'loop':.006,'astrodome':.012,'engine':.03,'turbo':.03,'pitot':.02,'skid':.02,'fin':.005,'rudder':.005}
out={k:[] for k in('upper','lower','glass','inside','metal','dark','rust','navbulge')}; n0=0
for n,p,f,c in parts:
    n0+=len(f)
    fn,_=tri_n(p,f)
    if re.search('nacelle|cowl',n): c[(fn[:,1]<-.25)&(c=='upper')]='lower'
    # weld by place, one colour class at a time with its edges locked, so classes stay joined
    hull=bool(re.search('_(fore|aft)$',n))
    k,inv=np.unique(np.round(p*(400 if hull else 5000)).astype(int),axis=0,return_inverse=True);inv=inv.ravel()
    P=np.zeros((len(k),3));P[inv]=p;F=inv[f];ok=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2]);F=F[ok];cc=c[ok]
    e=next((v for a,v in ERR.items() if a in n),.004)
    P32=np.ascontiguousarray(P,dtype=np.float32)
    for k in set(cc):
        # the display model's engraved panel lines (about 1 cm deep at full size) are painted here instead
        if re.search('_(fore|aft)$',n): e={'inside':.05}.get(k,.013)
        I=np.ascontiguousarray(F[cc==k].ravel(),dtype=np.uint32);d=np.zeros_like(I)
        if hull and k=='inside':      # only ever seen as darkness through a window
            m=mo.simplify_sloppy(d,I,P32,target_index_count=2400,target_error=.05);out[k].append((n,P,d[:m].reshape(-1,3).astype(int)));continue
        m=mo.simplify(d,I,P32,target_index_count=3,target_error=e,options=mo.SIMPLIFY_ERROR_ABSOLUTE|mo.SIMPLIFY_PRUNE|(mo.SIMPLIFY_LOCK_BORDER if len(set(cc))>1 and not hull else 0))
        out[k].append((n,P,d[:m].reshape(-1,3).astype(int)))

# glazing: a dark shell just inside the cockpit canopy 
from scipy.spatial import ConvexHull
for n,p,f,c in parts:
    if n=='canopy':
        q=p.mean(0)+(p-p.mean(0))*np.array([.972,.972,.985]);h=ConvexHull(q);F=h.simplices.copy();nn=np.cross(q[F[:,1]]-q[F[:,0]],q[F[:,2]]-q[F[:,0]]);w=(nn*h.equations[:,:3]).sum(1)<0;F[w]=F[w][:,::-1]
        P32=np.ascontiguousarray(q,dtype=np.float32);I=np.ascontiguousarray(F.ravel(),dtype=np.uint32);d=np.zeros_like(I);m=mo.simplify(d,I,P32,target_index_count=3,target_error=.006,options=mo.SIMPLIFY_ERROR_ABSOLUTE);out['glass'].append((n,q,d[:m].reshape(-1,3).astype(int)))
def cut(poly,ax,lim,sg):
    r=[]
    for a,b in zip(poly,poly[1:]+poly[:1]):
        da,db=sg*(lim-a[ax]),sg*(lim-b[ax])
        if da>=0: r.append(a)
        if da*db<0: r.append(a+(b-a)*(da/(da-db)))
    return r
# the nose forward of display station -96 is built here from photographs (nose.py)
import nose
ZC=-nose.CUT*S+DZ
for k in out:
    for i,(n,P,F) in enumerate(out[k]):
        if not re.match('(port|starboard)_fore$',n): continue
        T=[]
        for t in P[F]:
            q=cut(list(t),2,ZC,1)
            T+=[(q[0],q[a],q[a+1]) for a in range(1,len(q)-1)]
        out[k][i]=(n,np.array(T).reshape(-1,3),np.arange(3*len(T)).reshape(-1,3))
for k,l in nose.build().items(): out[k]+=l
# one straight paint line under the nose, from the tip back to the nose wheel doors
ZP=nose.PAINT*S+DY;ZB=-nose.PAINT_AFT*S+DZ;U=[]
def clipped(T,*pl):
    r=[]
    for t in T:
        q=list(t)
        for ax,l,sg in pl:
            q=cut(q,ax,l,sg)
            if len(q)<3: break
        r+=[(q[0],q[a],q[a+1]) for a in range(1,len(q)-1)]
    return np.array(r).reshape(-1,3)
for k in('upper','lower'):
    for n,P,F in out[k]:
        if not re.match('(port|starboard)_fore$',n): U.append((k,n,P,F));continue
        T=P[F]
        for kk,pl in((k,[(2,ZB,1)]),('upper',[(2,ZB,-1),(1,ZP,-1)]),('lower',[(2,ZB,-1),(1,ZP,1)])):
            V=clipped(T,*pl)
            if len(V): U.append((kk,n,V,np.arange(len(V)).reshape(-1,3)))
for k in('upper','lower'): out[k]=[(n,P,F) for q,n,P,F in U if q==k]
skin=[(n,P[F]) for k in('upper','lower') for n,P,F in out[k]]
def decal(names,axes,rect,facing,uvrect,flip,lift=.012):
    """Copy the skin inside rect (projected on axes) as a lifted, UV-mapped sheet."""
    a,b=axes;x0,x1,y0,y1=rect;u0,v0,u1,v1=uvrect;V=[];UV=[]
    for n,T in skin:
        if not re.search(names,n): continue
        nn=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);nn/=np.maximum(np.linalg.norm(nn,axis=1),1e-12)[:,None]
        for t,q in zip(T,nn):
            if q@facing<.35: continue
            poly=list(t)
            for ax,l,s in((a,x0,-1),(a,x1,1),(b,y0,-1),(b,y1,1)):
                poly=cut(poly,ax,l,s)
                if len(poly)<3: break
            if len(poly)<3: continue
            for i in range(1,len(poly)-1):
                for v in(poly[0],poly[i],poly[i+1]):
                    U=(v[a]-x0)/(x1-x0);W=(y1-v[b])/(y1-y0)
                    if flip: U=1-U
                    V.append(v+q*lift);UV.append((u0+(u1-u0)*U,v0+(v1-v0)*W))
    return np.array(V),np.array(UV)

# hull skin across an opening: y = a + b x^2 from the skin on either side
hull=np.vstack([P[np.unique(F)] for k in('upper','lower') for n,P,F in out[k] if re.match('(port|starboard)_(fore|aft)$',n)])
hf=[(P[F]) for k in('upper','lower') for n,P,F in out[k] if re.match('(port|starboard)_(fore|aft)$',n)];hf=np.vstack(hf)
def bottom(x,z):
    a,b,c=hf[:,0],hf[:,1],hf[:,2];d=(b[:,2]-c[:,2])*(a[:,0]-c[:,0])+(c[:,0]-b[:,0])*(a[:,2]-c[:,2]);d=np.where(abs(d)<1e-12,np.nan,d)
    u=((b[:,2]-c[:,2])*(x-c[:,0])+(c[:,0]-b[:,0])*(z-c[:,2]))/d;v=((c[:,2]-a[:,2])*(x-c[:,0])+(a[:,0]-c[:,0])*(z-c[:,2]))/d;w=1-u-v
    k=(u>=-1e-6)&(v>=-1e-6)&(w>=-1e-6)
    return (u*a[:,1]+v*b[:,1]+w*c[:,1])[k].min() if k.any() else np.nan
def plate(z0,z1,hw,edge,nz=14,nx=8):
    zs=np.linspace(z0,z1,nz);xs=np.linspace(-hw,hw,nx);G=[]
    for z in zs:
        e=np.array([edge,edge+.08,edge+.16]);y=np.array([np.nanmin([bottom(q,z),bottom(-q,z)]) for q in e]);ok=~np.isnan(y);B,A=np.polyfit(e[ok]**2,y[ok],1)
        G.append(np.c_[xs,A+B*xs**2+.004,np.full(nx,z)])
    G=np.array(G);T=[]
    for i in range(nz-1):
        for k in range(nx-1):
            a,b,c,d=G[i,k],G[i,k+1],G[i+1,k+1],G[i+1,k];T+=[a,b,c,a,c,d]
    T=np.array(T).reshape(-1,3,3)
    if np.cross(T[0,1]-T[0,0],T[0,2]-T[0,0])[1]>0:T=T[:,::-1]
    return T
zz=np.arange(1.5,7,.05);gap=[z for z in zz if np.isnan(bottom(.05,z)) or bottom(.05,z)>bottom(.62,z)+.15]
nb=(min(gap)-.06,max(gap)+.06)
hw=max(x for x in np.arange(.05,.62,.02) if bottom(x,sum(nb)/2)>bottom(.62,sum(nb)/2)+.15 or np.isnan(bottom(x,sum(nb)/2)))
bz=(ball[:,2].min()+ball[:,2].max())/2;br=np.ptp(ball[:,2])/2
print('nose bay z',np.round(nb,2),'half width',round(hw,2),'| ball well z',round(bz,2),'r',round(br,2))
pl=[('nose_doors',plate(nb[0],nb[1],hw+.03,hw+.06)),('ball_fairing',plate(bz-br-.05,bz+br+.05,br+.03,br+.06))]
for n,T in pl: out['lower'].append((n,T.reshape(-1,3),np.arange(len(T)*3).reshape(-1,3)));skin.append((n,T))

# a dark web behind the rudder hinge line, so the sky does not show through the gap
for sd in(1,-1):
    x0,x1=sd*3.94-.035,sd*3.94+.035;q=np.array([[x,y,z] for x in(x0,x1) for y in(-.55,2.72) for z in(-10.98,-10.76)]);h=ConvexHull(q);F=h.simplices.copy();nn=np.cross(q[F[:,1]]-q[F[:,0]],q[F[:,2]]-q[F[:,0]]);w=(nn*h.equations[:,:3]).sum(1)<0;F[w]=F[w][:,::-1];out['dark'].append(('hinge',q,F))
# ---- fins: the whole outer face is one panel, so the group tail can be painted per ship
def finbox():
    q=np.vstack([P[np.unique(F)] for n,P,F in out['upper'] if re.match('port_(fin|rudder)$',n)]);return q[:,2].min(),q[:,2].max(),q[:,1].min(),q[:,1].max()
fz0,fz1,fy0,fy1=finbox();print('fin',np.round([fz0,fz1,fy0,fy1],2))
# marking sheet, 512 x 512: tail panel, squadron code, serial, group letter (b24h-markings.js paints it)
R={'tail':(4,4,254,316),'code':(262,4,508,104),'serial':(262,112,508,162),'group':(262,172,390,300)};UVR={k:[v/512 for v in r] for k,r in R.items()}
marks=[]
for sd,w in((1,'port'),(-1,'starboard')):
    X=np.array([sd,0,0.])
    marks.append(decal(w+'_(fin|rudder)$',(2,1),(fz0,fz1,fy0,fy1),X,UVR['tail'],sd>0,.006))
    # tail number on the inner faces, above the tailplane
    marks.append(decal(w+'_(fin|rudder)$',(2,1),(-10.62-.95,-10.62+.95,1.72,1.72+.4),-X,UVR['serial'],sd<0))
    marks.append(decal(w+'_aft$',(2,1),(-4.1,-2.95,-.32,.45),X,UVR['code'],sd>0))
marks.append(decal('starboard_wing_outer|starboard_aileron|starboard_wing_inner',(0,2),(-13.35,-11.75,-.85,.75),np.array([0,1,0.]),UVR['group'],True))
star=[];full=[0,0,1,1]
star.append(decal('port_(wing_outer|wing_inner|aileron)',(0,2),(11.2,13.95,-.8,.68),np.array([0,1,0.]),full,True))
star.append(decal('starboard_(wing_outer|wing_inner|aileron)',(0,2),(-13.95,-11.2,-.8,.68),np.array([0,-1,0.]),full,False))
for sd,w in((1,'port'),(-1,'starboard')): star.append(decal(w+'_aft$',(2,1),(-8.95,-7.0,-.72,.33),np.array([sd,0,0.]),full,sd>0))

# ---- normals (creased at 40 deg) and paint UVs
def finish(tris,uvf):
    T=tris;n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);ar=np.linalg.norm(n,axis=1);k=ar>1e-10;T,n,ar=T[k],n[k],ar[k];fn=n/ar[:,None]
    key=np.round(T.reshape(-1,3)*2000).astype(int);_,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel()
    from collections import defaultdict
    at=defaultdict(list)
    for i,v in enumerate(inv): at[v].append(i//3)
    N=np.empty((len(T)*3,3));cs=math.cos(math.radians(40))
    for i,v in enumerate(inv):
        t=i//3;L=np.array(at[v]);L=L[fn[L]@fn[t]>cs];q=n[L].sum(0);N[i]=q/max(np.linalg.norm(q),1e-12)
    V=T.reshape(-1,3);UV=uvf(V,np.repeat(fn,3,0));return pack(V,N,UV)
def pack(V,N,UV):
    A=np.c_[V,N,UV].astype('<f4');q=np.round(A*[2e3]*1) if 0 else np.round(A*np.array([5000]*3+[200]*3+[8192]*2)).astype(int)
    _,i,inv=np.unique(q,axis=0,return_index=True,return_inverse=True);return A[i],inv.ravel()
TS=2048;SP=90;TP=70;ZN=8.05;SIDEH=494
def paint_uv(V,fn):
    side=abs(fn[:,0])>.62
    u=np.where(side,(ZN-V[:,2])*SP,abs(V[:,0])*TP);v=np.where(side,(3.0-V[:,1])*SP,SIDEH+8+(ZN-V[:,2])*TP)
    return np.c_[u,v]/TS
def flat(V,fn): return np.zeros((len(V),2))

# ---- paint sheet: neutral multiplier for either finish. Panel lines on the manual's stations.
rng=np.random.default_rng(445)
def noise(w,h,cell):
    a=(rng.random((max(2,h//cell+2),max(2,w//cell+2)))*255).astype(np.uint8);return np.asarray(Image.fromarray(a).resize((w,h),Image.BICUBIC),float)/255-.5
t=np.full((TS,TS),232.)
for c,a in((340,16),(120,13),(40,9),(9,6)): t+=noise(TS,TS,c)*a
streak=np.asarray(Image.fromarray((rng.random((TS,64))*255).astype(np.uint8)).resize((TS,TS),Image.BICUBIC),float)/255-.5
t[:SIDEH]+=streak[:SIDEH]*7
im=Image.fromarray(np.clip(t,0,255).astype(np.uint8));d=ImageDraw.Draw(im)
ST=[0,36,74.5,112,151,189,224,263,309,353,397,438,484,528,572,616,661,698.5,736,791.5]
zst=lambda s:7.5-s*.0254
def ln(p,c=196,w=1): d.line(p,fill=c,width=w)
for s in ST:
    x=(ZN-zst(s))*SP;ln([x,int(1.35*SP),x,SIDEH-1]);ln([x+1,int(1.35*SP),x+1,SIDEH-1],242)
    y=SIDEH+8+(ZN-zst(s))*TP;ln([0,y,1.42*TP,y])
for y in(.55,.05,-.55,-1.15,-1.7): ln([.4*SP,(3-y)*SP,20.3*SP,(3-y)*SP],208)
for x in(.45,.95): ln([x*TP,SIDEH+8,x*TP,SIDEH+8+20.3*TP],208)
W=lambda x,z:(x*TP,SIDEH+8+(ZN-z)*TP)
le=lambda x:1.518-.0613*x; te=lambda x:-2.75+.097*x   # leading and trailing edge, m
for x in(1.45,2.6,4.4,5.3,6.6,8.7,9.6,10.6,11.6,12.6,13.6,14.6,15.5): ln([W(x,le(x)-.02),W(x,te(x)+.02)])
for k in(.14,.40,.66): ln([W(1.45,le(1.45)+(te(1.45)-le(1.45))*k),W(16.2,le(16.2)+(te(16.2)-le(16.2))*k)],204)
ov=Image.new('L',(TS,TS),0);o=ImageDraw.Draw(ov)
for x in(3.38,7.8):                                      # exhaust and oil staining behind each engine
    for k in range(26):
        q=x+rng.normal(0,.22);a,b=W(q,.9-rng.random()*.5),W(q+rng.normal(0,.05),-1.2-rng.random()*1.3);o.line([a,b],fill=34,width=int(3+rng.random()*7))
o.polygon([W(1.45,.9),W(2.3,.85),W(2.3,-2.2),W(1.45,-2.3)],fill=12)   # wing-root walkway wear
ov=ov.filter(ImageFilter.GaussianBlur(5));im=Image.fromarray(np.clip(np.asarray(im,float)-np.asarray(ov,float)*.7,0,255).astype(np.uint8))
# star and bar with the 1943-47 blue surround
def starbar(w=512):
    s=3;h=int(w*.535);I=Image.new('RGBA',(w*s,h*s),(31,42,68,0));q=ImageDraw.Draw(I);cx,cy=w*s/2,h*s/2;r=w*s/4*.98;b=r/8;BL=(31,42,68,255);WH=(226,226,218,255)
    q.rectangle([cx-2*r,cy-r*.25-b,cx+2*r,cy+r*.25+b],fill=BL)
    q.ellipse([cx-r-b*.6,cy-r-b*.6,cx+r+b*.6,cy+r+b*.6],fill=BL);q.rectangle([cx-2*r+b,cy-r*.25,cx+2*r-b,cy+r*.25],fill=WH);q.ellipse([cx-r,cy-r,cx+r,cy+r],fill=BL)
    P=[(cx+r*(1 if i%2==0 else .382)*math.sin(i*math.pi/5),cy-r*(1 if i%2==0 else .382)*math.cos(i*math.pi/5)) for i in range(10)];q.polygon(P,fill=WH);return I.resize((w,h),Image.LANCZOS)

# ---- write
g={'asset':{'version':'2.0','generator':'tools/b24h-exterior/build.py','extras':{'title':'B-24H/J exterior, 445th BG','frame':'metres, +X port, +Y up, +Z nose','source':'Airframe from AN 01-5E-2; paint and stencils ESTIMATED'}},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':'km-b24h-445th','children':[]}],'meshes':[],'materials':[],'accessors':[],'bufferViews':[],'buffers':[{}],'textures':[],'images':[],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}]};buf=bytearray()
def bv(b,t=None):
    while len(buf)%4: buf.append(0)
    e={'buffer':0,'byteOffset':len(buf),'byteLength':len(b)}
    if t: e['target']=t
    buf.extend(b);g['bufferViews'].append(e);return len(g['bufferViews'])-1
def acc(a,ty,ct,t):
    e={'bufferView':bv(a.tobytes(),t),'componentType':ct,'count':len(a),'type':ty}
    if ty=='VEC3': e['min']=a.min(0).tolist();e['max']=a.max(0).tolist()
    g['accessors'].append(e);return len(g['accessors'])-1
def tex(I,fmt,**k):
    b=io.BytesIO();I.save(b,fmt,**k);g['images'].append({'bufferView':bv(b.getvalue()),'mimeType':'image/'+fmt.lower()});g['textures'].append({'sampler':0,'source':len(g['images'])-1});return len(g['textures'])-1
lin=lambda h:[((c/255+.055)/1.055)**2.4 if c/255>.04045 else c/255/12.92 for c in bytes.fromhex(h)]+[1]
tp=tex(im.convert('RGB'),'JPEG',quality=88);ts=tex(starbar(),'PNG')
MAT={'upper':('4f5236',.05,.82,tp),'lower':('8a9094',.05,.8,tp),'glass':('1e2b30',.35,.16,None),'navbulge':('1e2b30',.35,.16,None),'inside':('23281a',.0,.95,None),'metal':('5d6164',.45,.55,None),'dark':('17181a',.05,.9,None),'rust':('4a3a2e',.35,.75,None),'marking':('ffffff',0,.85,None),'insignia':('ffffff',0,.85,ts)}
tot=0
def mesh(name,A,I):
    global tot
    c,m,r,t=MAT[name];M={'name':'km-b24h-'+name,'pbrMetallicRoughness':{'baseColorFactor':lin(c),'metallicFactor':m,'roughnessFactor':r}}
    if t is not None: M['pbrMetallicRoughness']['baseColorTexture']={'index':t}
    if name in('marking','insignia'): M['alphaMode']='MASK';M['alphaCutoff']=.5
    g['materials'].append(M);I=I.astype('<u4' if len(A)>65535 else '<u2')
    g['meshes'].append({'name':'km-b24h-'+name,'primitives':[{'attributes':{'POSITION':acc(A[:,:3].copy(),'VEC3',5126,34962),'NORMAL':acc(A[:,3:6].copy(),'VEC3',5126,34962),'TEXCOORD_0':acc(A[:,6:].copy(),'VEC2',5126,34962)},'indices':acc(I,'SCALAR',5125 if I.dtype=='<u4' else 5123,34963),'material':len(g['materials'])-1}]})
    g['nodes'].append({'name':'km-b24h-'+name,'mesh':len(g['meshes'])-1});g['nodes'][0]['children'].append(len(g['nodes'])-1);tot+=len(I)//3;print(f'{name:9s} {len(I)//3:6d} tris {len(A):6d} verts')
for k,l in out.items():
    T=np.vstack([P[F] for _,P,F in l]);A,I=finish(T,paint_uv if k in('upper','lower') else flat);mesh(k,A,I)
def sheet(l):
    V=np.vstack([a for a,_ in l if len(a)]);UV=np.vstack([b for a,b in l if len(a)]);T=V.reshape(-1,3,3);n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);n/=np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None]
    return pack(V,np.repeat(n,3,0),UV)
print('decal pieces',[len(a)//3 for a,_ in marks],[len(a)//3 for a,_ in star])
mesh('marking',*sheet(marks));mesh('insignia',*sheet(star))
g['buffers'][0]['byteLength']=len(buf);js=json.dumps(g,separators=(',',':')).encode();js+=b' '*(-len(js)%4);buf+=b'\0'*(-len(buf)%4)
open(OUT,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x004E4942)+buf)
print('total',tot,'tris, from',n0,'|',round((28+len(js)+len(buf))/1e6,2),'MB')
im.save('/tmp/paint.png')
