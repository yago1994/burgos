# Turns brickwright's out/burgos export into js/cathedral.json. Set R to that folder.
# gcc -O3 -shared -fPIC vis.c -o vis.so -lm ; pip install numpy trimesh embreex fast-simplification
import json,base64,re,ctypes,collections,math
import numpy as np, trimesh, fast_simplification as fs
R='/mnt/user-data/uploads/brickwright/out/burgos/'
A=json.load(open(R+'assembly.json')); M={m['id']:m for m in json.load(open(R+'meshes.json'))}
parts=A['parts']; tris={k:{c:np.frombuffer(base64.b64decode(b),'<f4').reshape(-1,3,3).astype(float) for c,b in m['groups'].items()} for k,m in M.items()}
bb={k:(np.concatenate(list(v.values())).reshape(-1,3).min(0),np.concatenate(list(v.values())).reshape(-1,3).max(0)) for k,v in tris.items()}
names={p['part']:p['name'] for p in parts}
isbox={k:bool(re.match(r'^(Brick|Plate|Tile) +\d+ x +\d+( x +\d+)?( with (Underside Ribs|Groove))?$',names[k])) for k in names}
tile={k:names[k].startswith('Tile') for k in names}
O=np.array([-680,-60,-1080.]);U=np.array([10,8,10.]);N=(np.array([1100,1340,1080])-O)/U; N=N.astype(int); g=np.zeros((N[2],N[1],N[0]),np.uint8)
boxes=[];rot=[np.array(p['t']['r'],float).reshape(3,3) for p in parts]; pos=np.array([p['t']['p'] for p in parts],float)
for p,r,t in zip(parts,rot,pos):
    lo,hi=bb[p['part']]; lo=lo.copy();hi=hi.copy()
    if isbox[p['part']]: hi[1]=0
    c=np.array([[a,b,d] for a in(lo[0],hi[0]) for b in(lo[1],hi[1]) for d in(lo[2],hi[2])])@r.T+t
    a=(c.min(0)-O)/U; b=(c.max(0)-O)/U; i0=np.round(a+.05).astype(int); i1=np.maximum(np.round(b-.05).astype(int),i0+1); boxes.append([*i0,*i1])
    if isbox[p['part']]: g[i0[2]:i1[2],i0[1]:i1[1],i0[0]:i1[0]]=1
boxes=np.array(boxes,np.int32)
D=[];
for el in(-4,3,12,25,42,62,85):
    n=max(3,int(26*math.cos(math.radians(el)))); 
    for i in range(n): a=2*math.pi*(i+.5*(el%2))/n; e=math.radians(el); D.append([math.cos(a)*math.cos(e)/10,math.sin(e)/8,math.sin(a)*math.cos(e)/10])
D=np.array(D,np.float32)*6
L=ctypes.CDLL('./vis.so'); f=lambda a:a.ctypes.data_as(ctypes.c_void_p); vis=np.zeros(len(parts),np.uint8)
L.parts(f(g),int(N[0]),int(N[1]),int(N[2]),f(boxes),len(parts),f(D),len(D),f(vis)); print('visible',vis.sum(),'of',len(parts))
# ---- timeline -------------------------------------------------------------------------
Zmin,Zmax=-1030,850
def when(p,t):
    s=p['section']; y=t[1]/20; z=t[2]; a=p['id'].split('_')[0]; u=(z-Zmin)/(Zmax-Zmin); u=min(1,max(0,u)); r=lambda lo,hi,q:lo+(hi-lo)*min(1,max(0,q))
    if a in('ground','podium','stairs','guard','fountain','street') : return 0.0
    if s=='South spire' or s=='North spire': return r(.635,.755,(y-39)/23)
    if s=='Belfries': return r(.5,.6,(y-24)/15)
    if s=='West front' or a in('front','portal'): return r(.4,.5,(y-1)/23)
    if s=='Lantern tower': return r(.905,.965,(y-27)/27)
    if a in('constable','treasury'): return r(.775,.825,(y-1)/36)
    if a=='tecla': return r(.975,.997,(y-1)/23)
    if a in('ana','presentation','palace','visitation','offices','wing'): return r(.78,.84,(y-1)/26)
    if s.startswith('Cloister') or a in('cloister','turret'): return r(.44,.56,(y+1)/20)
    if s=='Nave and transept roofs': return r(.3,.4,u)
    if s=='High walls and vaults': return r(.17,.32,u*.7+(y-18)/8*.3)
    return r(.02,.24,u*.6+max(0,y)/27*.4)
# ---- geometry of the shaped parts: only what can be seen, then simplified -------------------
dirs=np.array([[math.cos(a)*math.cos(e),math.sin(e),math.sin(a)*math.cos(e)] for e in(-.15,.15,.5,.95,1.4) for a in np.linspace(0,2*math.pi,14,endpoint=False)])
def shell(T):
    m=trimesh.Trimesh(T.reshape(-1,3),np.arange(len(T)*3).reshape(-1,3),process=False); c=[T.mean(1),T@np.array([1,1,1.])[:,None][:,0]/3] ; keep=np.zeros(len(T),bool)
    n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); l=np.linalg.norm(n,axis=1); ok=l>1e-6; n[ok]/=l[ok][:,None]
    for w in([1/3]*3,[.8,.1,.1],[.1,.8,.1],[.1,.1,.8]):
        c=(T*np.array(w)[None,:,None]).sum(1)
        for s in(1,-1):
            for d in dirs:
                q=np.where(ok&~keep&((n@d)*s>.02))[0]
                if len(q): h=m.ray.intersects_any(c[q]+n[q]*s*.05+d*.02,np.repeat(d[None],len(q),0)); keep[q[~h]]=True
    return T[keep]
def simple(T,ratio):
    m=trimesh.Trimesh(np.round(T.reshape(-1,3),2),np.arange(len(T)*3).reshape(-1,3),process=True); m.merge_vertices()
    if len(m.faces)>60 and ratio<1:
        v,fc=fs.simplify(m.vertices.astype(np.float32),m.faces.astype(np.int32),target_reduction=1-ratio,agg=9)
        for _ in range(3):
            if len(fc)>len(m.faces)*ratio*1.15 and len(fc)>40:
                mm=trimesh.Trimesh(np.round(v,0 if _>0 else 1),fc,process=True); mm.merge_vertices(); mm.update_faces(mm.nondegenerate_faces()); v,fc=fs.simplify(mm.vertices.astype(np.float32),mm.faces.astype(np.int32),target_reduction=min(.97,max(0,1-len(m.faces)*ratio/len(mm.faces))),agg=10)
        return v[fc]
    return m.vertices[m.faces]
def quads(P): return np.array([t for q in P for t in((q[0],q[1],q[2]),(q[0],q[2],q[3]))],float)
def lathe(prof,n):
    # prof: [(radius, y)] from the bottom up, closed on top with a fan
    T=[]; an=[2*math.pi*(i+.5)/n for i in range(n+1)]; P=lambda r,y,a:(r*math.cos(a),y,-r*math.sin(a))
    for (r0,y0),(r1,y1) in zip(prof,prof[1:]):
        for a,b in zip(an,an[1:]):
            T.append((P(r0,y0,a),P(r0,y0,b),P(r1,y1,b)))
            if r1>.01: T.append((P(r0,y0,a),P(r1,y1,b),P(r1,y1,a)))
    r,y=prof[-1]
    if r>.01: T+=[((0,y,0),P(r,y,a),P(r,y,b)) for a,b in zip(an,an[1:])]
    return np.array(T,float)
def prism(poly,w):
    a=-w/2;b=w/2;n=len(poly);T=[]
    for i in range(n):
        (z0,y0),(z1,y1)=poly[i],poly[(i+1)%n]; T+=[((a,y0,z0),(b,y0,z0),(b,y1,z1)),((a,y0,z0),(b,y1,z1),(a,y1,z1))]
    for i in range(1,n-1): p,q,r=poly[0],poly[i],poly[i+1]; T+=[((b,p[1],p[0]),(b,r[1],r[0]),(b,q[1],q[0])),((a,p[1],p[0]),(a,q[1],q[0]),(a,r[1],r[0]))]
    return np.array(T,float)
s33=lambda w:prism([(-10,0),(-10,-24),(50,-24),(50,-20),(10,0)],w); s45=lambda w:prism([(-10,0),(-10,-24),(30,-24),(30,-20),(10,0)],w)
row=lambda w,zs:[(x,z) for x in np.arange(-w/2+10,w/2,20) for z in zs]
HAND={'3062b':(lathe([(8,-24),(8,-20),(10,-20),(10,0),(6,0),(6,4)],9),[]),'4589':(lathe([(10,-24),(10,-20),(6.5,0),(6,4)],9),[]),'3941':(lathe([(20,-24),(20,0)],14),row(40,(-10,10))),'6141':(lathe([(10,-8),(10,0),(6,0),(6,4)],9),[]),
 '3942b':(lathe([(20,-48),(20,-44),(10,0),(6,0),(6,4)],14),[]),'3665b':(prism([(-10,0),(-10,-24),(10,-24),(30,-4),(30,0)],20),[(0,0),(0,20)]),
 '3297':(s33(80),row(80,(0,))),'3298':(s33(40),row(40,(0,))),'4286':(s33(20),row(20,(0,))),'3037':(s45(80),row(80,(0,))),'3039':(s45(40),row(40,(0,))),'3040b':(s45(20),row(20,(0,)))}
CAP={'32932':420,'90398':260,'30044':240,'30046':260,'60592':200,'60593':200,'33320':300,'60474':400,'87081':500,'64566':900,'87087':120,'38320':200}
use=collections.Counter(p['part'] for p,v in zip(parts,vis) if v and not isbox[p['part']])
G=[];gi={};tot=0
for k,n in use.most_common():
    if k in HAND: gi[k]=[(len(G),'16')]; G.append(HAND[k][0]/20); tot+=len(G[-1])*n; print(k,names[k][:40],n,'by hand',len(G[-1])); continue
    out={}
    for c,T in tris[k].items():
        out[c]=T
    allT=np.concatenate(list(out.values())); 
    sh={c:shell(T) if len(out)==1 else T for c,T in out.items()}
    nt=sum(len(T) for T in sh.values()); goal=CAP.get(k) or max(24,min(nt, 90 if n>200 else 130 if n>60 else 220 if n>20 else 500)); 
    gi[k]=[]
    for c,T in sh.items():
        if not len(T): continue
        S=simple(T,min(1,goal/nt)); gi[k].append((len(G),c)); G.append(S/20); tot+=len(S)*n
    print(k,names[k][:44],n,'x',len(allT),'->',nt,'->',sum(len(G[i]) for i,_ in gi[k]))
print('shaped tris',tot)
# ---- instances ---------------------------------------------------------------------------------
cols=[];ci={}
def col(c):
    c=str(c)
    if c not in ci: ci[c]=len(cols); cols.append(A['colors'][c])
    return ci[c]
rots=[];ri={}
def ro(r):
    k=tuple(np.round(r.flatten(),4))
    if k not in ri: ri[k]=len(rots); rots.append(list(k))
    return ri[k]
Bx=[];Sh=collections.defaultdict(list);St=[];lan=[]
for i,(p,r,t) in enumerate(zip(parts,rot,pos)):
    if not vis[i]: continue
    w=when(p,t); lo,hi=bb[p['part']]
    if isbox[p['part']]:
        w0,h0,d0=hi[0]-lo[0],-lo[1],hi[2]-lo[2]; c=np.array([(lo[0]+hi[0])/2,-h0/2,(lo[2]+hi[2])/2])@r.T+t; e=np.abs(r)@np.array([w0,h0,d0])
        Bx.append([*(c/20),*(e/20),col(p['color']),w])
        if not tile[p['part']]:
            for a in np.arange(lo[0]+10,hi[0],20):
                for b in np.arange(lo[2]+10,hi[2],20): 
                    q=np.array([a,0,b])@r.T+t; up=r@np.array([0,1,0]); St.append([*(q/20),*up,col(p['color']),w])
    else:
        if p['part'] in HAND:
            for a,b in HAND[p['part']][1]: q=np.array([a,0,b])@r.T+t; St.append([*(q/20),*(r@np.array([0,1,0])),col(p['color']),w])
        for idx,c in gi[p['part']]: Sh[idx].append([*(t/20),ro(r),col(p['color'] if c=='16' else c),w])
St=np.array(St); q=np.ascontiguousarray((((St[:,:3]*20+St[:,3:6]*4)-O)/U).astype(np.float32)); sv=np.zeros(len(St),np.uint8); L.pts(f(g),int(N[0]),int(N[1]),int(N[2]),f(q),len(q),f(D),len(D),f(sv)); 
# studs under a shaped part are covered too
occ=np.zeros_like(g)
for p,b in zip(parts,boxes):
    if not isbox[p['part']] and p['part'] not in('90398','33320','5785'): occ[b[2]:b[5],b[1]:b[4],b[0]:b[3]]=1
qi=q.astype(int); cov=occ[np.clip(qi[:,2],0,N[2]-1),np.clip(qi[:,1],0,N[1]-1),np.clip(qi[:,0],0,N[0]-1)]; St=St[(sv==1)&(cov==0)&(St[:,4]>.9)]
print('boxes',len(Bx),'studs',len(St),'shaped',sum(map(len,Sh.values())),'geoms',len(G),'rots',len(rots))
b64=lambda a:base64.b64encode(np.asarray(a).tobytes()).decode()
Bx=np.array(Bx)
out=dict(note="Baked from brickwright creations/burgos. Shaped parts: LDraw.org Parts Library, CC BY 4.0, simplified.",pieces=len(parts),colors=cols,rots=rots,
 box=dict(n=len(Bx),p=b64((Bx[:,:3]*40).round().astype('<i2')),s=b64((Bx[:,3:6]*40).round().astype('<i2')),c=b64(Bx[:,6].astype('u1')),t=b64((Bx[:,7]*65535).round().astype('<u2'))),
 stud=dict(n=len(St),p=b64((St[:,:3]*40).round().astype('<i2')),c=b64(St[:,6].astype('u1')),t=b64((St[:,7]*65535).round().astype('<u2'))),shapes=[])
for i,T in enumerate(G):
    I=np.array(Sh.get(i,[]));
    if not len(I): continue
    out['shapes'].append(dict(g=b64((T.reshape(-1,3)*2000).round().astype('<i2')),n=len(I),p=b64((I[:,:3]*40).round().astype('<i2')),r=b64(I[:,3].astype('u1')),c=b64(I[:,4].astype('u1')),t=b64((I[:,5]*65535).round().astype('<u2'))))
json.dump(out,open('../js/cathedral.json','w'),separators=(',',':')); import os; print(os.path.getsize('../js/cathedral.json')/1e3,'kB; tris',len(Bx)*12+len(St)*16+tot)
