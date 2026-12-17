"""Starwave Rush — model the five messengers using Blender 4.5 LTS.
blender --background --factory-startup --python make_crew.py -- path/to/export
Units during authoring are (right, towards viewer, up)."""
import bpy, bmesh, sys, math, os
from mathutils import Vector, Matrix
from math import pi, tau, cos, sin, sqrt
from pathlib import Path
out = Path(sys.argv[sys.argv.index('--')+1]).resolve()
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
mat=bpy.data.materials.new('Sugar glaze • vertex tints')
mat.use_nodes=True
nodes=mat.node_tree.nodes
attr=nodes.new('ShaderNodeVertexColor')
attr.layer_name='Tint'
mat.node_tree.links.new(attr.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])
nodes.get('Principled BSDF').inputs['Roughness'].default_value=.53
def part(name,pivot,parent=None):
    global P
    P=[Vector(pivot),parent,[],[],[]]
    parts[name]=P
def vtx(v,col):
    i=len(P[2])
    P[2].append((v[0],-v[1],v[2]))
    P[4].append(col)
    return i
def link(r0,r1):
    for j in range(len(r0)):
        P[3].append((r0[j-1],r0[j],r1[j],r1[j-1]))
def close(r):
    P[3].append(tuple(r))
def ball(x,f,z,rx,rf,rz,c,t=0,n=14,k=10,yaw=0,tilt=0):
    # t rotates in the portrait plane
    m=Matrix.Rotation(-t,3,'Y') @ Matrix.Rotation(yaw,3,'Z') @ Matrix.Rotation(tilt,3,'X')
    mid=Vector((x,f,z))
    prev=None
    for j in range(k+1):
        a=pi*(.005+.99*j/k)
        r=[vtx(mid+m@Vector((rx*sin(a)*cos(i*tau/n),rf*sin(a)*sin(i*tau/n),rz*cos(a))),c) for i in range(n)]
        if prev: link(prev,r)
        else: close(r)
        prev=r
    close(r)
def path(points,radii,c,n=9,flat=1):
    pts=[Vector(t) for t in points]
    if type(radii) in (float,int): radii=[radii]*len(pts)
    last=None
    for i,(p,r) in enumerate(zip(pts,radii)):
        d=(pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)]).normalized()
        if last is None:
            a=Vector((0,1,0)) if abs(d.y)<.97 else Vector((1,0,0))
        b=d.cross(a).normalized()
        a=b.cross(d).normalized()
        row=[vtx(p+(a*(cos(tau*j/n)*flat)+b*sin(tau*j/n))*max(r,.001),c) for j in range(n)]
        if last: link(last,row)
        else: close(row)
        last=row
    close(last)
def loft(x,f,profile,c,n=24,pleat=0):
    last=None
    for z,rx,rf in profile:
        row=[]
        for j in range(n):
            a=tau*j/n
            q=1+pleat*cos(12*a)
            row.append(vtx((x+rx*q*cos(a),f+rf*q*sin(a),z),c))
        if last: link(last,row)
        else: close(row)
        last=row
    close(last)
def charm(x,f,z,r,c,a=0,kind=5,depth=.035,yaw=0):
    mid=Vector((x,f,z))
    m=Matrix.Rotation(yaw,3,'Z') @ Matrix.Rotation(-a,3,'Y')
    outline=[]
    if kind==0:
        for i in range(24):
            u=tau*i/24
            outline.append((sin(u)**3,(13*cos(u)-5*cos(2*u)-2*cos(3*u)-cos(4*u))/16))
    else:
        for i in range(kind*2):
            u=pi*i/kind
            q=1 if i%2==0 else (.38 if kind==4 else .54)
            outline.append((q*sin(u),q*cos(u)))
    prev=None
    for scale,h in [(.8,-1),(1,-.2),(.91,.58),(.66,1)]:
        row=[vtx(mid+m@Vector((u*r*scale,h*depth,w*r*scale)),c) for u,w in outline]
        if prev: link(prev,row)
        else: close(row)
        prev=row
    close(row)
def bow(x,f,z,r,c):
    for s in (-1,1):
        ball(x+s*r*.7,f,z+.02,r*.68,.064,r*.50,c,s*.42)
        path([(x+s*r*.18,f,z),(x+s*r*.58,f,z-r*.63),(x+s*r*.82,f,z-r*1.02)], [r*.18,r*.29,r*.26],c,8,.37)
        ball(x+s*.72*r,f+.055,z+.04,.035,.009,.014,cream,s*.44,n=9,k=5)
    ball(x,f+.04,z,r*.40,.069,r*.37,c)
    charm(x,f+.105,z,r*.29,cream,0,0,.013)
def build(name,idx):
    coll=bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(coll)
    objects={}
    for key,(pivot,parent,vs,fs,cs) in parts.items():
        g=bpy.data.meshes.new(name+' '+key)
        offset=Vector((pivot.x,-pivot.y,pivot.z))
        g.from_pydata([Vector(v)-offset for v in vs],[],fs)
        g.update()
        color=g.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='POINT')
        palette={}
        for i,h in enumerate(cs):
            if h not in palette: palette[h]=[j/255 for j in bytes.fromhex(h)]+[1]
            color.data[i].color_srgb=palette[h]
        bm=bmesh.new()
        bm.from_mesh(g)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(g)
        bm.free()
        for poly in g.polygons: poly.use_smooth=True
        g.update()
        g.materials.append(mat)
        obj=bpy.data.objects.new(name+'_'+key,g)
        coll.objects.link(obj)
        objects[key]=obj
        if parent:
            obj.parent=objects[parent]
            pp=parts[parent][0]
            obj.location=offset-Vector((pp.x,-pp.y,pp.z))
        else: obj.location=offset
    bpy.ops.object.select_all(action='DESELECT')
    for ob in objects.values(): ob.select_set(True)
    bpy.context.view_layer.objects.active=objects['body']
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),use_selection=True,export_format='GLB',export_yup=True,export_cameras=False,export_animations=False,export_vertex_color='ACTIVE',export_materials='NONE')
    objects['body'].location.x=(idx-2)*2.55
    print('CREW',name,'vertices',sum(len(o.data.vertices) for o in objects.values()))
cream='fffafc'
gold='ffda51'
blaze='ff5684'
white='ffffff'
lemon='ffefab'
aqua='67e8ff'
ink='322443'
# hair, shine, pupil tint, fabric, deep fabric, trim, skin
data=[
 ('Lumi','382545','654374','794375','ff80be','d93785','a476ff','ffdbca'),
 ('Rin','18234b','405390','266391','53c8ff','3360ce','ffed77','ffdfc8'),
 ('Sola','964227','d77443','9f462b','ff9e32','f25738','4de3cc','f9c4a3'),
 ('Vivi','8053ac','b68ce9','683c90','b088ff','623cbd','fd77aa','ffe0cd'),
 ('Mio','f3b562','ffda87','486d61','55efc6','118e95','ff8fab','ffd2b7')
]
for idx,(name,hair,shine,iris,main,deep,accent,skin) in enumerate(data):
    parts={}
    part('body',(0,0,.82))
    loft(0,0,[(.73,.23,.145),(.81,.25,.16),(.94,.22,.15),(1.2,.285,.19),(1.28,.246,.145),(1.33,.12,.11)],cream if idx in (0,2,3) else main)
    ball(0,0,1.35,.117,.114,.15,skin)
    # cropped varsity gilet, zipper, enamel charms, sling bag
    for s in (-1,1):
        path([(s*.14,.05,1.31),(s*.23,.06,1.2),(s*.206,.05,1.03),(s*.205,.056,.96)],[.108,.118,.093,.093],main,12,1.01)
        path([(s*.1,.148,1.28),(s*.137,.18,1.19),(s*.107,.15,.97)],.018,deep)
    loft(0,0,[(.94,.3,.187),(.99,.297,.182)],deep)
    loft(0,0,[(.835,.259,.17),(.89,.255,.17)],accent)
    charm(.005,.201,1.126,.09,main if idx!=1 else cream,.15,0)
    ball(0,-.191,1.056,.255,.122,.251,deep)
    ball(0,-.22,1.079,.235,.13,.226,main)
    ball(0,-.32,1.06,.166,.041,.163,cream)
    charm(0,-.373,1.064,.133,gold,.22,5,.021,pi)
    if idx in (0,2,3):
        loft(0,0,[(.607,.389,.274),(.646,.384,.27),(.81,.265,.185),(.838,.258,.18)],main if idx!=0 else '7466af',48,.045)
        loft(0,0,[(.63,.392,.279),(.657,.38,.267)],cream,48,.045)
        loft(0,0,[(.666,.371,.264),(.679,.365,.258)],accent,48,.045)
    else:
        for s in (-1,1):
            loft(s*.15,0,[(.534,.178,.194),(.73,.186,.184),(.83,.121,.15)],'637bb6' if idx==1 else '374978')
            loft(s*.15,0,[(.53,.179,.195),(.581,.182,.199)],cream)
    bow(.226,.146,.826,.076,accent)
    part('head',(0,0,1.52),'body')
    ball(0,.015,1.981,.717,.607,.658,skin,n=48,k=36)
    ball(0,-.113,2.08,.758,.637,.694,hair,n=32,k=22)
    # a halo of hair with individually outlined locks
    for s in (-1,1):
        ball(s*.664,.008,1.837,.092,.082,.133,skin)
        if idx==0:
            ball(s*.652,-.231,2.51,.294,.256,.278,hair,s*.25,n=21,k=15)
            path([(s*.449,-.12,2.55),(s*.638,-.104,2.595),(s*.796,-.13,2.487),(s*.793,-.12,2.35)],[.014,.034,.021,.01],shine)
            ball(s*.647,-.08,2.355,.233,.205,.119,main,s*.2)
            bow(s*.714,.081,2.474,.159,main)
        if idx==1:
            ball(s*.461,-.243,1.877,.297,.406,.51,hair,n=20,k=15)
            ball(s*.41,-.313,1.61,.3,.299,.225,hair)
        if idx==2:
            for j in range(6):
                ball(s*(.65+sin(j*1.3)*.097),-.25+.055*cos(j*1.1),2.39-.167*j,.267,.312,.278,hair)
            charm(s*.644,.182,2.344,.195,accent,.48*s,5,.04)
        if idx==3:
            ball(s*.457,-.411,1.856,.316,.28,.692,hair)
            ball(s*.468,.011,2.434,.27,.219,.28,shine)
        if idx==4:
            ball(s*.53,-.232,1.872,.24,.32,.448,hair)
            bow(s*.638,-.008,1.638,.145,accent)
        length=[1.502,1.452,1.598,1.32,1.67][idx]
        x=s*.602
        path([(s*.282,.224,2.583),(s*.476,.301,2.474),(s*.608,.275,2.23),(s*.639,.246,1.958),(s*.617,.248,1.758),(x,.233,length+.05),(s*.55,.235,length)],[.136,.17,.137,.107,.08,.045,.005],hair,14)
        path([(s*.561,.402,2.312),(s*.604,.389,2.205),(s*.621,.355,2.046),(s*.612,.341,1.823)],[.006,.023,.014,.002],shine)
        ball(s*.635,.151,1.699,.032,.035,.07,gold)
        charm(s*.635,.173,1.629,.062,accent,.16,4,.028)
    # Sculpted irregular fringes
    if idx in (0,1,4):
        for j in range(-3,4):
            x=j*.151
            xx=abs(j)
            f=.686-x*x*.56
            low=([2.157,2.096,2.14,2.115,2.17,2.125,2.157] if idx==0 else [2.14,2.143,2.135,2.114,2.147,2.14,2.131])[j+3]
            if idx==4: low+=.07*(3-xx)
            drift=(.08 if idx==1 else -.058 if j<0 else .061)
            path([(x*.41,.042,2.706),(x*.66,.332,2.615),(x*.9-drift*.25,f-.128,2.482-xx*.018),(x-drift*.32,f-.064,2.35),(x,f-.055,low+.061),(x+drift*.37,f-.049,low+.017),(x+drift*.541,f-.058,low)],[.128,.186,.169,.148,.119,.088,.029],hair,12,.79)
            if j in (-3,-2,-1,2,3):
                ball(x-drift*.3,f+.051,2.387-xx*.014,.056,.013,.024,shine,.05*j,n=10,k=6)
    else:
        for s in (-1,1):
            for j in range(3):
                f=.638-.033*j
                path([(s*.085,.204,2.637),(s*(.123+j*.097),.371,2.547),(s*(.178+j*.106),f-.103,2.451),(s*(.321+j*.074),f-.051,2.329),(s*(.451+j*.042),.429,2.263),(s*(.566+j*.026),.327,2.079)],[.131,.188,.148,.124,.096,.013],hair,12,.74)
            ball(s*.301,.649,2.397,.102,.018,.023,shine,-s*.62)
    for s in (-1,1):
        # blush, brows and tiny cheek glints
        ball(s*.388,.492,1.751,.112,.014,.049,'ff9b9e',.07*s,16,9,-s*.56)
        for j in (-1,1):
            ball(s*(.39+j*.031),.512-j*.022,1.749,.008,.011,.022,'ff697d',-.47,n=8,k=5)
        ball(s*.269,.568,2.097,.103,.019,.022,hair,s*.08,12,7,-s*.34)
    path([(-.086,.572,1.738),(-.054,.575,1.715),(-.016,.576,1.706),(.017,.576,1.706),(.055,.575,1.719),(.085,.571,1.739)],[.008,.014,.014,.014,.014,.008],'843551')
    ball(0,.611,1.828,.029,.016,.017,'ffbbaf',n=10,k=7)
    if idx in (0,1,2):
        # padded star headphones
        path([(.791*cos(j*pi/18),.011,2.023+.79*sin(j*pi/18)) for j in range(19)],.059,main,11)
        for s in (-1,1):
            ball(s*.732,.04,1.973,.168,.231,.243,deep)
            ball(s*.786,.079,1.986,.161,.237,.248,cream)
            ball(s*.848,.092,1.997,.143,.201,.208,main)
            charm(s*.958,.155,1.998,.154,cream,0,5,.03,-s*1.12)
        if idx==0: charm(.452,.639,2.268,.129,gold,.15,5,.039,-.41)
        if idx==1:
            for t in range(2):
                ball(-.429,.651,2.337-.078*t,.118,.035,.025,[accent,main][t],-.33,n=12,k=7)
        if idx==2: bow(-.064,.181,2.74,.237,accent)
    if idx==3:
        # soft lavender bear beanie
        ball(0,-.037,2.411,.86,.773,.468,main,n=28,k=17)
        loft(0,0,[(2.268,.826,.771),(2.297,.874,.786),(2.432,.878,.786),(2.488,.844,.755)],'e7ceff',36)
        for s in (-1,1):
            ball(s*.57,.021,2.744,.21,.162,.182,main)
            ball(s*.57,.132,2.745,.132,.06,.122,cream)
        charm(.016,.792,2.384,.109,accent,.06,0)
    if idx==4:
        ball(-.064,-.04,2.583,.785,.69,.345,main,.161,30,18)
        loft(0,0,[(2.37,.766,.652),(2.45,.8,.68)],deep,32)
        ball(.036,-.011,2.923,.081,.076,.071,deep)
        bow(.456,.551,2.493,.194,accent)
    part('eyes',(0,.566,1.925),'head')
    for s in (-1,1):
        # Layered anime irises and catchlights
        x=.264*s
        for dx,f,z,rx,rf,rz,c in [(0,.56,1.917,.146,.039,.168,'4a2843'),(-.007,.572,1.9,.142,.039,.156,cream),(-.011,.584,1.916,.116,.04,.153,'311d37'),(-.01,.611,1.877,.097,.021,.102,iris),(-.009,.616,1.942,.087,.026,.105,'28192f'),(-.01,.626,1.826,.068,.011,.035,shine if idx==4 else 'ffb575')]:
            ball(x+s*dx,f,z,rx,rf,rz,c,-.07*s,18,12,-s*.327)
        path([(s*.147,.615,2.007),(s*.197,.613,2.053),(s*.26,.592,2.072),(s*.35,.563,2.054),(s*.4,.531,2.026),(s*.466,.509,2.067)],[.009,.019,.026,.026,.024,.002],'341b30')
        ball(x-.042,.649+s*.014,1.981,.044,.014,.048,white,n=12,k=8)
        charm(x+.038,.65-s*.014,1.87,.03,white,.08,4,.011)
        ball(x+.054,.635-s*.015,1.94,.015,.012,.016,white,n=8,k=6)
    for s,label in [(-1,'L'),(1,'R')]:
        if idx in (0,2,3,4):
            x=.621*s
            part('tail'+label,(x,-.233,2.29 if idx!=4 else 1.61),'head')
            if idx==0:
                path([(x,-.307,2.325),(.814*s,-.361,2.19),(.895*s,-.395,1.951),(.886*s,-.427,1.627),(.806*s,-.365,1.321),(.896*s,-.328,1.031),(1.045*s,-.342,.968)],[.135,.194,.186,.148,.146,.091,.004],hair,14)
                path([(.94*s,-.268,2.005),(.968*s,-.278,1.816),(.935*s,-.293,1.59),(.875*s,-.26,1.373)],[.005,.029,.02,.002],shine)
                path([(.877*s,-.527,2.064),(.905*s,-.59,1.872),(.864*s,-.553,1.618),(.817*s,-.514,1.374),(.91*s,-.428,1.028)],[.006,.028,.023,.015,.001],shine)
            if idx==2:
                for j in range(5): ball(s*(.741+cos(j*1.7)*.11),-.36+.053*sin(j*1.1),1.922-.206*j,.213-j*.021,.186,.218,hair)
            if idx==3:
                path([(s*.35,-.457,2.368),(s*.45,-.478,1.966),(s*.433,-.476,1.583),(s*.468,-.521,1.183),(s*.589,-.558,.893),(s*.667,-.469,.766)],[.272,.323,.304,.241,.141,.006],hair,15)
                path([(s*.48,-.77,2.02),(s*.478,-.778,1.63),(s*.536,-.751,1.23),(s*.65,-.62,.929)],[.011,.046,.037,.002],shine)
            if idx==4:
                for j in range(5):
                    ball(s*(.652+sin(j*2.7)*.065),-.245,1.533-j*.13,.148-j*.013,.162-j*.017,.14,hair,.42*s*(-1)**j)
                ball(s*.686,-.234,.939,.079,.094,.047,accent)
                ball(s*.701,-.234,.841,.089,.091,.119,hair,s*.14)
        part('arm'+label,(s*.304,.003,1.219),'body')
        path([(s*.283,0,1.246),(s*.332,0,1.19),(s*.362,0,1.066),(s*.377,.026,.972)],[.099,.124,.11,.099],main,13)
        ball(s*.326,0,1.226,.119,.129,.107,main)
        for j in range(2):
            path([(s*.339,0,1.171-.045*j),(s*.351,0,1.14-.045*j)],.126,cream,13)
        part('wrist'+label,(s*.378,.016,1.014),'arm'+label)
        path([(s*.378,.006,1.05),(s*.387,.027,.986),(s*.408,.075,.876),(s*.415,.102,.812)],[.075,.117,.121,.086],main if idx!=1 else cream,13)
        ball(s*.416,.107,.81,.096,.108,.056,deep)
        ball(s*.418,.135,.737,.089,.097,.093,skin)
        ball(s*.365,.195,.756,.045,.051,.049,skin)
        part('leg'+label,(s*.15,0,.737),'body')
        loft(s*.151,0,[(.442,.099,.103),(.601,.116,.116),(.734,.113,.106)],skin,14)
        part('knee'+label,(s*.15,.008,.464),'leg'+label)
        ball(s*.15,.003,.46,.099,.104,.099,skin)
        loft(s*.151,0,[(.16,.085,.086),(.39,.1,.106),(.437,.11,.112),(.453,.103,.11)],cream,15)
        for h in (.382,.418): loft(s*.151,0,[(h,.111,.115),(h+.019,.112,.115)],accent if idx==1 else main,16)
        for h in (.227,.288,.336): ball(s*.151,0,h,.11,.116,.044,cream)
        # Two-tone platform sneakers
        ball(s*.153,.053,.122,.137,.207,.105,main)
        ball(s*.157,.155,.114,.144,.16,.093,cream)
        loft(s*.154,.078,[(.016,.13,.225),(.043,.153,.242),(.085,.154,.24),(.099,.139,.232)],cream,20)
        loft(s*.154,.078,[(.009,.129,.212),(.022,.146,.237),(.039,.149,.239)],deep,20)
        ball(s*.155,-.103,.125,.105,.064,.088,main)
        for j in range(2): ball(s*.155,.131+j*.052,.213-j*.017,.079,.024,.013,accent,n=12,k=6)
        charm(s*.281,.05,.14,.062,gold,.08,5,.018,-s*1.49)
    build(name,idx)
bpy.ops.object.select_all(action='DESELECT')
bpy.context.scene.world=bpy.data.worlds.new("Cotton sky")
bpy.context.scene.world.color=(.81,.84,.95)
bpy.context.scene.view_settings.view_transform='Standard'
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        sp=area.spaces.active
        sp.shading.color_type='VERTEX'
        sp.shading.light='STUDIO'
        sp.overlay.show_overlays=False
        sp.region_3d.view_distance=9
        sp.region_3d.view_location=(0,0,1.38)
        sp.region_3d.view_rotation=(.707107,.707107,0,0)
        sp.region_3d.view_perspective='ORTHO'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Starwave-Crew.blend'),compress=True)
