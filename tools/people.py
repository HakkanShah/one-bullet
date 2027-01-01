# Assembles the cast from CC0 MakeHuman data: photo skin, clothes, hair, a small skeleton. Writes raw/<name>.* for people-lod.mjs.
import sys,os,json,numpy as np
sys.path.insert(0,os.environ['PK']);from pk import pack,A
from PIL import Image,ImageFilter
from concurrent.futures import ProcessPoolExecutor
OUT=sys.argv[1];RAW=sys.argv[2]
CAST=[ # name, gender, race, skin, old 0..1, muscle -1..1, weight -1..1, hair, hair tint, outfit, shoes, cover, seed
 ('vito','male','caucasian','middleage_caucasian_male',.45,.1,.35,'short02',None,'toigo_male_double-breasted_suit','shoes01',1,1),
 ('kofi','male','african','young_african_male',.1,.4,0,None,None,'toigo_suit_with_jacket_and_bowtie','shoes01',1,2),
 ('hugo','male','caucasian','old_caucasian_male',.75,-.2,.5,'short04',(200,198,192),'toigo_suit_with_dinner_jacket','shoes01',1,3),
 ('ren','male','asian','middleage_asian_male',.35,0,-.3,'short01',None,'male_elegantsuit01',None,1,4),
 ('otis','male','african','old_african_male',.6,.5,.3,None,None,'male_worksuit01','shoes02',1,5),
 ('leo','male','caucasian','young_caucasian_male2',.12,.2,-.2,'short03',None,'male_casualsuit05','shoes02',1,6),
 ('ana','female','caucasian','young_caucasian_female',.1,0,-.3,'culturalibre_hair_01',None,'toigo_halter_dress_midi','shoes03',0,7),
 ('zuri','female','african','young_african_female',.15,.1,0,'afro01',None,'toigo_halter_dress_with_fluted_skirt','shoes03',0,8),
 ('mei','female','asian','middleage_asian_female',.35,0,0,'toigo_blunt_bob',None,'toigo_female_double-breasted_suit','shoes01',1,9),
 ('rosa','female','caucasian','old_caucasian_female',.7,-.2,.4,'bob02',(205,200,196),'female_elegantsuit01','shoes03',0,10)]
BM,B,_=pack('base.pack');TM,T,_=pack('targets.pack');CAT=json.load(open(A+'catalog.json'));N=BM['vertexCount'];BN=[b['name'] for b in BM['bones']]
W=np.zeros((N,len(BN)),np.float32)
for i in range(N):
    for k in range(B['wOff'][i],B['wOff'][i+1]): W[i,B['wBone'][k]]=B['wVal'][k]
W/=np.maximum(W.sum(1,keepdims=True),1e-6)
def target(n):
    o,c,k=TM['targets'][n];f=lambda q:np.cumsum(q.astype(np.int64));x=lambda a:((f(T[a+'lo'][o:o+c].astype(np.int64)|(T[a+'hi'][o:o+c].astype(np.int64)<<8))+32768)%65536-32768)*k
    return f(T['idx'][o:o+c])%65536,np.stack([x('x'),x('y'),x('z')],-1)
def add(v,n,w):
    if abs(w)>1e-3 and n in TM['targets']: i,d=target(n);np.add.at(v,i,d*w)
    elif abs(w)>1e-3: print('no target',n)
def shape(c):
    _,g,race,_,old,mu,we,*_,seed=c;v=B['positions'].reshape(-1,3).astype(np.float64).copy()
    ages=[('young',1-old),('old',old)];M=[('averagemuscle',1-abs(mu)),('maxmuscle' if mu>0 else 'minmuscle',abs(mu))];F=[('averageweight',1-abs(we)),('maxweight' if we>0 else 'minweight',abs(we))]
    for a,wa in ages:
        add(v,f'macrodetails/{race}-{g}-{a}',wa)
        for m,wm in M:
            for f,wf in F: add(v,f'macrodetails/universal-{g}-{a}-{m}-{f}',wa*wm*wf);add(v,f'macrodetails/height/{g}-{a}-{m}-{f}-maxheight',wa*wm*wf*.2)
    r=np.random.RandomState(seed*13)
    for n,k in [('head/head-oval',.7),('head/head-square',.5 if g=='male' else .1),('head/head-fat-incr',.5*max(we,0)+.1),('chin/chin-prominent-incr',.5 if g=='male' else .1),('chin/chin-width-incr',.6 if g=='male' else 0),('nose/nose-hump-incr',.6 if g=='male' else .1),('nose/nose-scale-vert-incr',.5),('nose/nose-point-down',.4),('mouth/mouth-scale-horiz-incr',.5),('forehead/forehead-scale-vert-incr',.5),('nose/nose-width2-decr',.4)]: add(v,n,k*r.rand())
    return v
BONES=['hips','spine','chest','neck','head']+[b+s for s in('.L','.R') for b in('clav','uarm','farm','hand','fing','thigh','shin','foot')]
def group(n):
    s=n[-2:] if n[-2:] in('.L','.R') else '';b=n[:-2] if s else n
    for k,g in [('pelvis','thigh'),('upperleg','thigh'),('lowerleg','shin'),('foot','foot'),('toe','foot'),('clavicle','clav'),('shoulder','clav'),('upperarm','uarm'),('lowerarm','farm'),('wrist','hand'),('metacarpal','hand'),('finger','fing')]:
        if b.startswith(k): return ('hand' if b.startswith('finger1') else g)+s
    return {'root':'hips','spine05':'hips','spine04':'spine','spine03':'spine','spine02':'chest','spine01':'chest','breast':'chest','neck01':'neck','neck02':'neck','neck03':'neck'}.get(b,'head')
G=np.array([BONES.index(group(n)) for n in BN])
J=lambda v,k:v[BM['joints'][k]].mean(0)
def curl(v): # relax the fingers
    v=v.copy();R0=v.copy()
    for s in('.L','.R'):
        ac=J(R0,'finger5-1'+s+'____head')-J(R0,'finger2-1'+s+'____head');d=J(R0,'finger3-1'+s+'____tail')-J(R0,'finger3-1'+s+'____head');th=J(R0,'finger1-3'+s+'____tail')-J(R0,'finger3-1'+s+'____head');ac/=np.linalg.norm(ac);n=np.cross(ac,d);sg=np.sign(n@th) or 1
        for f in(2,3,4,5):
            for k,a in((1,.42),(2,.5),(3,.35)):
                h=J(v,f'finger{f}-{k}{s}____head');w=sum(W[:,BN.index(f'finger{f}-{q}{s}')] for q in range(k,4));t=a*sg*w;c,z=np.cos(t)[:,None],np.sin(t)[:,None];q=v-h;v=h+q*c+np.cross(ac,q)*z+ac*(q@ac)[:,None]*(1-c)
    return v
def fit(f,v):
    m,a,_=pack(f);r=a['refs'].reshape(-1,3);w=a['weights'].reshape(-1,3);o=a['offsets'].reshape(-1,3).astype(np.float64).copy()
    for i,s in enumerate(m['scale']):
        if s: o[:,i]*=abs(v[int(s[0])][i]-v[int(s[1])][i])/s[2]
    return (v[r]*w[...,None]).sum(1)+o,(W[r]*w[...,None]).sum(1),a
def tris(a):
    fs=a['faceSizes'] if 'faceSizes' in a else np.full(len(a['faceVerts'])//4,4);o=0;V=[];U=[]
    for n in fs:
        q=a['faceVerts'][o:o+4];u=a['faceUVs'][o:o+4];V.append(q[:3]);U.append(u[:3])
        if n==4 and q[3]!=q[0]: V.append(q[[0,2,3]]);U.append(u[[0,2,3]])
        o+=4
    return np.array(V,np.int64),np.array(U,np.int64)
def normals(v,f):
    n=np.zeros_like(v);c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for k in range(3): np.add.at(n,f[:,k],c)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
S=1024
def img(n,mode='RGBA'): return Image.open(A+'textures/'+n).convert(mode)
def make(c):
    name,g,race,skin,old,mu,we,hair,ht,outfit,shoes,cover,seed=c;v=curl(shape(c));atlas=Image.new('RGBA',(S,S),(128,128,128,255));nm=Image.new('RGB',(S,S),(128,128,0));P=[];item=lambda k,i:next(o for o in CAT[k] if o['id']==i)
    dele=set()
    def part(pv,pw,f,uf,uv,cell,pid,tex=None,ro=.8,box=(0,0,1,1),nrm=None,mask=None,sub=None):
        x,y,w,h=cell;u0,v0,u1,v1=box;n=normals(pv,f);key=f.reshape(-1)*1000003+uf.reshape(-1);_,ix,inv=np.unique(key,return_index=True,return_inverse=True);vi=f.reshape(-1)[ix];ui=uf.reshape(-1)[ix];u=uv[ui].copy();u[:,0]=(u[:,0]-u0)/(u1-u0);u[:,1]=(1-u[:,1]-v0)/(v1-v0);u=np.clip(u,0,1);u=(u*[w-4,h-4]+[x+2,y+2])/S
        P.append((pv[vi],n[vi],u,pw[vi],np.full(len(vi),pid),np.full(len(vi),ro),inv.reshape(-1,3)))
        if tex is not None:
            tw,th=tex.size;t=tex.crop((int(u0*tw),int(v0*th),int(np.ceil(u1*tw)),int(np.ceil(v1*th)))).resize((w,h),Image.LANCZOS);atlas.paste(t,(x,y))
            if nrm is not None: nm.paste(nrm.resize((w,h),Image.LANCZOS),(x,y))
    # clothes
    o=item('outfits',outfit);M=o['material'];pv,pw,a=fit(o['file'],v);f,uf=tris(a);dele|=set(a['deleteVerts'].tolist());d=img(M['diffuse'],'RGB').resize((1024,1024),Image.LANCZOS);q=np.asarray(d).astype(float);col=np.array([int(M['color'][i:i+2],16)/255 for i in(1,3,5)]);lum=q.mean(-1);white=np.clip((lum-120)/60,0,1)*np.clip(1-(q.max(-1)-q.min(-1)-30)/40,0,1)
    if outfit=='male_worksuit01': white=np.clip((lum-225)/20,0,1)
    if outfit=='male_casualsuit05': white=np.clip((q[...,2]-q[...,0]-4)/10,0,1)
    if M.get('dye') : gray=np.asarray(img(M['dye'],'L').resize((1024,1024),Image.LANCZOS)).astype(float)
    else: gray=lum
    tint=1-white
    if outfit=='toigo_suit_with_dinner_jacket': tint=np.ones_like(white);tint[:,:]=(np.asarray(Image.new('L',(1024,1024),255))/255);tint*=1-np.clip((q[...,0]-q[...,2]-40)/40,0,1)
    if outfit=='toigo_halter_dress_with_fluted_skirt': gray=lum+120
    med=np.median(gray[(tint>.9)&(lum>12)]);dy=np.clip(gray/max(med,1)*200,0,255);base=q*(1-tint[...,None])+dy[...,None]*tint[...,None];tex=Image.fromarray(np.dstack([base,np.full(lum.shape,255)]).clip(0,255).astype('uint8'),'RGBA')
    if M.get('normal'): nn=np.asarray(img(M['normal'],'RGB').resize((1024,1024),Image.LANCZOS)).astype(float)[...,:2]
    else: L=np.asarray(Image.fromarray(lum.astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))).astype(float);nn=np.dstack([128-(np.roll(L,-1,1)-np.roll(L,1,1))*1.6,128+(np.roll(L,-1,0)-np.roll(L,1,0))*1.6])
    nrm=Image.fromarray(np.dstack([nn,tint*255]).clip(0,255).astype('uint8'));part(pv,pw,f,uf,a['uvs'].reshape(-1,2),(0,0,640,640),0,tex,.82 if cover else .5,nrm=nrm);cloth=np.median((q*col)[(tint>.9)&(lum>12)],0)
    if shoes: o=item('shoes',shoes);pv,pw,a=fit(o['file'],v);f,uf=tris(a);dele|=set(a['deleteVerts'].tolist());part(pv,pw,f,uf,a['uvs'].reshape(-1,2),(768,640,256,192),5,img(o['material']['diffuse']),.35)
    # skin: head, then whatever the clothes leave bare
    f,uf=tris(B);uv=B['uvs'].reshape(-1,2);head=sum(W[:,i] for i in range(len(BN)) if BONES[G[i]] in('head','neck'));hand=sum(W[:,i] for i in range(len(BN)) if BONES[G[i]][:4] in('hand','fing'));keep=(f<13380).all(1)&~np.isin(f,list(dele)).all(1)
    if cover: keep&=((head+hand)[f]>.3).any(1)
    cu=uv[uf].mean(1);ish=(cu[:,0]>.63)&(cu[:,1]>.1)&(cu[:,1]<.86)
    ish&=head[f].mean(1)>.05
    sk=img(item('skins',skin)['material']['diffuse'])
    for sel,cell in((keep&ish,(640,0,384,640)),(keep&~ish,(384,640,384,384))):
        u=uv[uf[sel]].reshape(-1,2);bx=(u[:,0].min(),1-u[:,1].max(),u[:,0].max(),1-u[:,1].min());part(v[:13380],W[:13380],f[sel],uf[sel],uv,cell,3,sk,.52,bx)
    for file,mat,cell,pid,ro in[(CAT['eyeMesh'].replace('high','low'),item('eyes','brown')['material'],(768,832,96,96),6,.06),(item('eyebrows',['eyebrow001','eyebrow010'][g=='female'])['file'],item('eyebrows',['eyebrow001','eyebrow010'][g=='female'])['material'],(896,832,128,96),4,.8),(CAT['eyelashes'][0]['file'],CAT['eyelashes'][0]['material'],(896,928,128,96),4,.8)]:
        pv,pw,a=fit(file,v);f,uf=tris(a);t=img(mat['diffuse'])
        if pid==6: t.putalpha(255)
        part(pv,pw,f,uf,a['uvs'].reshape(-1,2),cell,pid,t,ro)
    if hair:
        o=item('hair',hair);pv,pw,a=fit(o['file'],v);f,uf=tris(a);t=img(o['material']['dye' if ht else 'diffuse'])
        if ht: q=np.asarray(t).astype(float);q[...,:3]*=np.array(ht)/255;t=Image.fromarray(q.clip(0,255).astype('uint8'),'RGBA')
        part(pv,pw,f,uf,a['uvs'].reshape(-1,2),(0,640,384,384),4,t,.45)
    o=0;V=[[] for _ in range(6)];F=[]
    for p in P:
        for i in range(6): V[i].append(p[i])
        F.append(p[6]+o);o+=len(p[0])
    X,Nn,U,Wt,Pi,Ro=[np.concatenate(q) for q in V];F=np.concatenate(F);y0=X[:,1].min();H={b:None for b in BONES}
    R=np.zeros((len(X),len(BONES)));[np.add.at(R,(slice(None),G[i]),Wt[:,i]) for i in range(len(BN))];top=np.argsort(-R,1)[:,:4];tw=np.take_along_axis(R,top,1);tw/=tw.sum(1,keepdims=True)
    jn={'hips':('root','spine05'),'spine':('spine04','spine03'),'chest':('spine02','spine01'),'neck':('neck01','neck03'),'head':('head','head')};side={'clav':('clavicle','shoulder01'),'uarm':('upperarm01','upperarm02'),'farm':('lowerarm01','lowerarm02'),'hand':('wrist','wrist'),'fing':('finger3-1','finger3-3'),'thigh':('upperleg01','upperleg02'),'shin':('lowerleg01','lowerleg02'),'foot':('foot','foot')};sk={}
    for b in BONES:
        h,t=jn[b] if b in jn else [x+b[-2:] for x in side[b[:-2]]];sk[b]=[((J(v,h+'____head')-[0,y0,0])/10).round(4).tolist(),((J(v,t+'____tail')-[0,y0,0])/10).round(4).tolist()]
    X=(X-[0,y0,0])/10;np.savez(RAW+'/'+name+'.npz',X=X);D=np.concatenate([X,Nn,U,top,tw,Pi[:,None],Ro[:,None]],1).astype('<f4');D.tofile(RAW+'/'+name+'.v');F.astype('<u4').tofile(RAW+'/'+name+'.i');json.dump({'name':name,'bones':sk,'cloth':[int(k) for k in cloth],'height':float(X[:,1].max())},open(RAW+'/'+name+'.json','w'))
    atlas.save(f'{OUT}/p-{name}.webp',quality=86,method=6,alpha_quality=70);nm.resize((512,512),Image.LANCZOS).save(f'{OUT}/p-{name}-n.webp',quality=84,method=6);return name,len(X),len(F),round(float(X[:,1].max()),2),cloth.tolist()
if __name__=='__main__':
    with ProcessPoolExecutor() as ex:
        for r in ex.map(make,CAST): print(*r)
