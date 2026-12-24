"""Nose of the formation B-24H/J, forward of display-model station y = -96 mm.

Works in the display model's frame (mm at 1:48, +x port, -y nose, +z up) and
returns {class: [(name, points in metres, faces)]} in the simulator's frame.
Shape read from the AN 01-5E-2 side views and photographs of 42-50811,
42-94810, 42-95078 and 41-29579; every offset is ESTIMATED to about 5 cm.
The turret is one plain clear cover with plain rods: no interior, no mount.
"""
import math
import numpy as np
S=48/1000.;DY,DZ=-.56,.73
CUT=-96.;COLLAR=-133.;TIP=-149.3;LEDGE=-6.3;WAFT=-130.7;PAINT=-20.4;PAINT_AFT=-50.
ST=[(-133,13.9,-27.4,14.0,2.8),(-130,14.4,-27,14.3,2.8),(-115,17.6,-30.6,15.8,3),(-98,20.4,-32.6,17,3.2),(-83,22.2,-33.6,18.2,3.4)]
def lerp(a,b,t): return a+(b-a)*t
def station(y):
    y=min(max(y,ST[0][0]),ST[-1][0])
    for a,b in zip(ST,ST[1:]):
        if a[0]<=y<=b[0]: return [lerp(a[i],b[i],(y-a[0])/(b[0]-a[0])) for i in range(1,5)]
def pane(y): return lerp(-14.5,-27.4,min(1,(y-TIP)/(WAFT-TIP)))          # the slanted window's height
def plan(y):                                                             # chin half width seen from above
    u=min(1,max(0,(COLLAR-y)/(COLLAR-TIP)));return 13.9*(1-u**2.6)**(1/2.6)
def chin(hw,zb,f):                                                       # f 0 at the ledge, 1 where the window starts
    xw=min(6.6,.72*hw);a=f*math.pi/2
    return xw+(hw-xw)*math.cos(a)**(2/2.8),LEDGE+(zb-LEDGE)*math.sin(a)**(2/2.8),xw
def side_x(y,z):
    hw,bo,to,n=station(y);c=(bo+to)/2;h=(to-bo)/2;return hw*max(0,1-abs((z-c)/h)**n)**(1/n)
def build():
    T={k:[] for k in('upper','lower','glass','metal','dark','navbulge')}
    hull=lambda q:np.array([0,max(q[1],-141.),-9. if q[1]<COLLAR else -7.])   # a point inside, to face each panel away from
    def quad(k,a,b,c,d,name='port_fore',ref=hull):                       # port side given, mirrored to starboard
        P=[np.array(v,float) for v in(a,b,c,d)]
        for sg in(1,-1):
            Q=[p*[sg,1,1] for p in P]
            for t in((0,1,2),(0,2,3)):
                t=[Q[i] for i in t]
                m=sum(t)/3;r=ref(m*[sg,1,1])*[sg,1,1]
                if np.cross(t[1]-t[0],t[2]-t[0])@(m-r)<0:t=t[::-1]
                T[k].append((name if sg>0 else name.replace('port','starboard'),t))
    # --- hull skin and chin: columns run from the crown, down the side, to the keel
    ys=sorted({CUT+.1,-99,-102,-105,-108,-111,-114,-117,-120,-122.5,-125,-127.5,-129.5,WAFT,-131.7,COLLAR})[::-1]
    yc=[COLLAR,-134.4,-136.7,-137.3,-139.5,-141,-142.7,-143.3,-144.7,-146,-147,-147.8,-148.4,-148.9,-149.15,-149.27,TIP]
    UP=[i/12 for i in range(13)]
    def lowf(y):                                                         # the side pane narrows to a point aft
        t=min(1,max(0,(y+146)/12));f=lerp(.42,.80,t);return [0,.1,.2,.31,f,.90,1]
    FL=[1,.90,.54,.44,0]                                                 # window: edge frame, pane, bar, half pane
    def column(y,front):
        if front: hw,zb=plan(y),pane(y);w=1;up=[]
        else:
            hw,bo,to,n=station(y);zb=min(pane(y),0) if y<WAFT else bo;c=(bo+to)/2;h=(to-bo)/2;w=min(1,max(0,(-118-y)/15));w=w*w*(3-2*w)
            pc=lerp(c,LEDGE,w);up=[(hw*math.sin(a*math.pi/2)**(2/n),pc+(to-pc)*math.cos(a*math.pi/2)**(2/n)) for a in UP]
        lo=[]
        for f in lowf(y):
            x1,z1,xw=chin(hw,zb,f)
            if w<1:
                e=math.acos(min(1,(xw/hw)**(n/2)));a=f*e;x0,z0=hw*math.cos(a)**(2/n),c-(c-bo)*math.sin(a)**(2/n);x1,z1=lerp(x0,x1,w),lerp(z0,z1,w)
            lo.append((x1,z1))
        xw=lo[-1][0];fl=[]
        for f in FL[1:]:
            x=xw*f;z1=zb
            if w<1: z1=lerp(c-(c-bo)*max(0,1-(x/hw)**n)**(1/n),zb,w)
            fl.append((x,z1))
        return [(x,y,z) for x,z in up+(lo if front else lo[1:])+fl]
    def skin(Y,front):
        C=[column(y,front) for y in Y];off=0 if front else len(UP)-1;nl=len(lowf(0))-1
        for i in range(len(Y)-1):
            ym=(Y[i]+Y[i+1])/2;bar=-137.3<ym<-136.7 or -143.3<ym<-142.7
            for k in range(len(C[0])-1):
                m=k-off;cl='upper'
                if ym<-131.7 and ym>-148.4 and m in(nl+1,nl+3) and not bar: cl='glass'
                if m==4 and -146<ym<-134.4 and not bar: cl='glass'
                quad(cl,C[i][k],C[i][k+1],C[i+1][k+1],C[i+1][k])
        return C
    A=skin(ys,False);skin(yc,True)
    for a,b in zip(yc,yc[1:]): quad('upper',(0,a,LEDGE),(plan(a),a,LEDGE),(plan(b),b,LEDGE),(0,b,LEDGE),ref=lambda q:q-[0,0,1])
    # collar: the dark opening the turret stands in, with a skin rim round it
    ring=[p for p in A[-1][:len(UP)]];inn=[(p[0]*.93,p[1],LEDGE+(p[2]-LEDGE)*.93) for p in ring]
    for i in range(len(ring)-1):
        quad('upper',ring[i],ring[i+1],inn[i+1],inn[i],ref=lambda q:q+[0,1,0]);d=[(p[0],p[1]+.6,p[2]) for p in inn]
        quad('dark',d[i],d[i+1],(0,d[i+1][1],LEDGE),(0,d[i][1],LEDGE),ref=lambda q:q+[0,1,0])
    # --- the turret's clear cover: one rounded solid
    C0=np.array([-137.5,3.]);P=[(-128.6,-6.3),(-148.3,-6.3),(-149.4,-4.6)]
    P+=[(-138-11.5*math.cos(a)**(2/2.3),3+12.3*math.sin(a)**(2/2.3)) for a in np.linspace(0,math.pi/2,13)]+[(-133,15.2),(-128.6,14.4)]
    P=np.array(P);vx=[0,.25,3.7,4.5,7.5,9.5,10.8,11.6,12.05,12.2];m=6
    for i in range(len(P)):
        a,b=P[i],P[(i+1)%len(P)]
        for x0,x1 in zip(vx,vx[1:]):
            k0,k1=[(1-(x/12.2)**m)**(1/m) for x in(x0,x1)];q=lambda x,k,p:(x,*(C0+(p-C0)*k))
            back=a[0]>-129 and b[0]>-129;floor=a[1]<-6 and b[1]<-6
            quad('dark' if (back or floor) and x1<=10.8 else 'upper' if x0==3.7 or x1==.25 else 'glass',q(x0,k0,a),q(x0,k0,b),q(x1,k1,b),q(x1,k1,a),'nose_turret',lambda q:np.array([0,-137.5,3.]))
    X=12.32                                                              # plain lower side panel and two ribs
    for a,b,c,d in((-146.5,-129,-5.8,-.6),(-140.6,-139.8,-.6,11.5),(-131.6,-129.6,-.6,12.2)): quad('upper',(X,a,c),(X,a,d),(X,b,d),(X,b,c),'nose_turret',lambda q:q-[1,0,0])
    def rod(k,p,q,r,name,n=8):
        p,q=np.array(p,float),np.array(q,float);d=(q-p)/np.linalg.norm(q-p);u=np.cross(d,[0,0,1.]) if abs(d[2])<.9 else np.cross(d,[1.,0,0]);u/=np.linalg.norm(u);v=np.cross(d,u)
        e=[u*r*math.cos(t)+v*r*math.sin(t) for t in np.linspace(0,2*math.pi,n+1)]
        for a,b in zip(e,e[1:]): quad(k,p+a,p+b,q+b,q+a,name,lambda m:p+d*((m-p)@d));quad(k,q+a,q+b,q,q,name,lambda m:m-d)
    rod('metal',(6.6,-146,3.5),(6.6,-160,3.5),.42,'nose_turret')
    # --- pitot masts, high on the shoulders
    rod('metal',(15.2,-101.5,12.4),(20.8,-106.8,20.6),.42,'port_pitot');rod('metal',(20.8,-105.6,20.6),(20.8,-113,20.6),.3,'port_pitot')
    # --- navigator's side window: flat on J ships, blown out on H ships (shown per ship)
    cy,cz,ry,rz=-113.,4.1,2.2,4.1
    def ringp(r,t,out):
        c,s=math.cos(t),math.sin(t);y=cy+ry*r*math.copysign(abs(c)**(2/3.6),c);z=cz+rz*r*math.copysign(abs(s)**(2/3.6),s);return (side_x(y,z)+out,y,z)
    TT=np.linspace(0,2*math.pi,25);R=[1,.92,.75,.5,.25,0]
    for t0,t1 in zip(TT,TT[1:]):
        for r0,r1 in zip(R,R[1:]):
            for k,f in(('glass',lambda r:.22),('navbulge',lambda r:.26+2.5*math.sqrt(max(0,1-r**2.4)))):
                quad(k,ringp(r0,t0,f(r0)),ringp(r0,t1,f(r0)),ringp(r1,t1,f(r1)),ringp(r1,t0,f(r1)),'port_nav',lambda q:np.array([0,q[1],q[2]]))
        quad('upper',ringp(1.13,t0,.02),ringp(1.13,t1,.02),ringp(.99,t1,.27),ringp(.99,t0,.27),'port_nav',lambda q:np.array([0,q[1],q[2]]))
    # --- to the simulator's frame, wound outwards
    out={}
    for k,L in T.items():
        g={}
        for n,t in L:
            t=np.array(t)
            if np.linalg.norm(np.cross(t[1]-t[0],t[2]-t[0]))<1e-9: continue
            g.setdefault(n,[]).append(np.c_[t[:,0]*S,t[:,2]*S+DY,-t[:,1]*S+DZ])
        out[k]=[(n,np.vstack(v),np.arange(3*len(v)).reshape(-1,3)) for n,v in g.items()]
    return out
