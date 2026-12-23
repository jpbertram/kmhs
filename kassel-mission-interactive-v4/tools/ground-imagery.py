#!/usr/bin/env python3
"""Grade the Sentinel-2 cloudless 2017 mosaics (EOX, CC BY 4.0) for the mission map.

  python3 tools/ground-imagery.py <folder with g8 g9 g11 g11e .png>

Brightens the dark composite, evens out the sea, and writes textures/ground-*.jpg
with a water mask. The source is 2017 imagery: field sizes, towns and motorways
are modern, not 1944.
"""
import sys,json,os,cv2,numpy as np
SRC=sys.argv[1];ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','textures')
dem=cv2.imread(ROOT+'/elevation-7-60-38.png')[:,:,::-1].astype(float);E=dem[:,:,0]*256+dem[:,:,1]+dem[:,:,2]/256-32768
def elev(z,x0,y0,w,h):
    k=2**(z-7);a=(x0/k-60)*256;b=(y0/k-38)*256;W,H=w/k,h/k
    M=np.float32([[W/w,0,a],[0,H/h,b]]);return cv2.warpAffine(E.astype(np.float32),M,(w,h),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
SETS={'base':('g8',8,120,76,4096,80),'route':('g9',9,256,166,4096,82),'battle':('g11',11,1075,678,2816,84),'base-england':('g11e',11,1028,669,1536,84)}
man={'credit':'Sentinel-2 cloudless by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2017), CC BY 4.0','layers':{}}
for name,(f,z,x0,y0,wide,q) in SETS.items():
    im=cv2.imread(f'{SRC}/{f}.png');h,w=im.shape[:2];e=elev(z,x0,y0,w,h);a=im.astype(np.float32);b,g,r=a[:,:,0],a[:,:,1],a[:,:,2]
    sea=((e<0)&(b>r+6)&(b>=g-14)|(e<-14)|(e<1)&((g+b)/2>r+16)&(b>70)).astype(np.float32);sea=cv2.GaussianBlur(sea,(0,0),1.2)
    c=(a/255)**.70*1.10                       # the composite is very dark
    l=c.mean(2,keepdims=True);c=l+(c-l)*1.12;g2=np.clip(c[:,:,1]-np.maximum(c[:,:,0],c[:,:,2]),0,1);c[:,:,1]-=g2*.45;c[:,:,2]*=1.03;c[:,:,0]*=.97   # late-September cast
    s=np.array([.33,.235,.135],np.float32)*(.85+.3*l/ max(l.mean(),.01));c=c*(1-sea[...,None])+s*sea[...,None]
    o=np.clip(c*255,0,255).astype(np.uint8)
    if w>wide: o=cv2.resize(o,(wide,round(h*wide/w)),interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'{ROOT}/ground-{name}.jpg',o,[cv2.IMWRITE_JPEG_QUALITY,q,cv2.IMWRITE_JPEG_PROGRESSIVE,1])
    k=2**(z-7);man['layers'][name]=[x0/k,y0/k,w/256/k,h/256/k]
    if name=='base': cv2.imwrite(f'{ROOT}/ground-water.png',cv2.resize((sea*255).astype(np.uint8),(2048,round(h*2048/w)),interpolation=cv2.INTER_AREA))
    print(name,o.shape,os.path.getsize(f'{ROOT}/ground-{name}.jpg')//1024,'KB')
print(json.dumps(man))
