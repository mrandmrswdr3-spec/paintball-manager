# Pictures of the gear you can only win (PB.WON), made in Blender (pip install bpy): python3 wongear.py
import bpy, math, os
from mathutils import Vector
OUT='/home/claude/paintball-manager/img/won/'
def mat(c,rough=.3,metal=0.0):
    m=bpy.data.materials.new('m'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; return m
def put(o,m,smooth=True,bev=0):
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth=smooth
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=5; b.limit_method='ANGLE'
    return o
def cyl(r,d,loc,m,rot=(0,0,0),bev=.02,r2=None):
    bpy.ops.mesh.primitive_cone_add(radius1=r,radius2=r if r2 is None else r2,depth=d,location=loc,rotation=rot,vertices=64); o=put(bpy.context.object,m,False,bev); return o
def ball(s,loc,m,rot=(0,0,0)): bpy.ops.mesh.primitive_uv_sphere_add(radius=1,location=loc,rotation=rot,segments=48,ring_count=24); o=bpy.context.object; o.scale=s; return put(o,m)
def box(s,loc,m,bev=.04,rot=(0,0,0)): bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); return put(o,m,False,bev)
def tor(R,r,loc,m,rot=(0,0,0),sc=(1,1,1)): bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,location=loc,rotation=rot,major_segments=80,minor_segments=20); o=bpy.context.object; o.scale=sc; return put(o,m)
def slab(pts,th,loc,m,bev=.04,rot=(0,0,0)):   # an outline in x,z made thick
    n=len(pts); v=[(x,-th/2,z) for x,z in pts]+[(x,th/2,z) for x,z in pts]; f=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(k,k+n,(k+1)%n+n,(k+1)%n) for k in range(n)]
    me=bpy.data.meshes.new('s'); me.from_pydata(v,[],f); me.update(); o=bpy.data.objects.new('s',me); o.location=loc; o.rotation_euler=rot; bpy.context.collection.objects.link(o); import bmesh; b=bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(me); return put(o,m,False,bev)
def star(r,loc,m): return slab([(math.cos(math.pi/2+k*math.pi/5)*(r if k%2==0 else r*.42),math.sin(math.pi/2+k*math.pi/5)*(r if k%2==0 else r*.42)) for k in range(10)],.05,loc,m,.012)
def bandana(M):
    red=M((.70,.02,.08),.7); w=M((.9,.86,.76),.7)
    tor(1,.16,(0,0,0),red,(0,0,0),(1,.8,1.9)); ball((.2,.2,.22),(1.02,-.18,0),red)
    slab([(0,.1),(.75,-.25),(.95,-.95),(.45,-.8),(.05,-.25)],.07,(1.02,-.22,0),red,.02); slab([(0,.08),(.35,-.35),(.25,-1.15),(-.1,-.85),(-.1,-.2)],.07,(1.05,-.3,0),red,.02)
    for k in range(-3,4): a=-math.pi/2+k*.34; ball((.075,.03,.075),(math.cos(a)*1.15,math.sin(a)*.95,0),w,(0,0,a+math.pi/2))
def tank(M):
    c=M((.72,.27,.09),.22,1); b=M((.02,.02,.025),.35); s=M((.75,.77,.8),.2,1); r=(0,math.radians(35),0); D=Vector((math.sin(r[1]),0,math.cos(r[1])))
    P=lambda t:tuple(D*t)
    cyl(.52,1.5,P(0),c,r,.05); ball((.52,.52,.5),P(-.75),c,r); ball((.52,.52,.42),P(.75),c,r); cyl(.2,.28,P(1.2),b,r); cyl(.24,.2,P(1.4),s,r); cyl(.13,.24,P(1.6),b,r); cyl(.53,.12,P(-.35),b,r,.01); cyl(.53,.05,P(-.2),s,r,.01)
    star(.26,(D.x*.22,-.53,D.z*.22),s)
def spikes(M):   # a pair of soles standing up, studs toward you
    s=M((.8,.82,.86),.16,1); b=M((.03,.035,.05),.4); g=M((.10,.28,.72),.35)
    key=[(0,1.3),(.34,1.18),(.5,.8),(.48,.4),(.34,0),(.3,-.35),(.38,-.75),(.3,-1.12),(0,-1.28),(-.3,-1.1),(-.36,-.75),(-.26,-.35),(-.22,0),(-.36,.4),(-.42,.8),(-.3,1.16)]
    n=len(key); out=[]
    for k in range(n):
        q=[key[(k+d)%n] for d in(-1,0,1,2)]
        for t in(0,.25,.5,.75): out.append(tuple(.5*(2*q[1][a]+(q[2][a]-q[0][a])*t+(2*q[0][a]-5*q[1][a]+4*q[2][a]-q[3][a])*t*t+(3*q[1][a]-q[0][a]-3*q[2][a]+q[3][a])*t**3) for a in(0,1)))
    for f in(-1,1):
        L=lambda q,k:[(x*f*k,z*k) for x,z in q]; c=f*.62
        slab(L(out,1),.26,(c,0,0),s,.05,(0,f*.1,0)); slab(L(out,.9),.1,(c,-.13,0),g,.02,(0,f*.1,0))
        for x,z in[(.05,1.0),(.3,.66),(-.22,.66),(.28,.24),(-.16,.24),(.22,-.72),(-.2,-.72),(.02,-1.0)]: cyl(.13,.1,(c+x*f+z*f*.1,-.22,z),b,(math.pi/2,0,0),.02); cyl(.1,.42,(c+x*f+z*f*.1,-.44,z),s,(math.pi/2+.35,0,0),.005,.02)
def pads(M):
    b=M((.03,.035,.05),.5); g=M((.62,.02,.10),.3); s=M((.95,.6,.14),.2,1)
    for x,rz in((-.72,.14),(.72,-.14)):
        ball((.62,.34,.98),(x,0,0),b,(0,rz,0)); ball((.5,.3,.56),(x,-.14,.05),g,(0,rz,0)); star(.25,(x,-.45,.07),s)
        for z in(.62,-.62): tor(.5,.07,(x-(z*.14 if x<0 else -z*.14)*-1,.02,z),s if z>0 else b,(0,rz,0),(1.0,.66,1.3))
def jersey(M):
    n=M((.012,.016,.07),.65); g=M((.95,.6,.14),.25,1); w=M((.85,.85,.9),.5)
    slab([(-.35,.98),(-.75,.85),(-1.5,.1),(-1.12,-.25),(-.72,.12),(-.72,-1.1),(.72,-1.1),(.72,.12),(1.12,-.25),(1.5,.1),(.75,.85),(.35,.98),(.0,.74)],.3,(0,0,0),n,.07)
    slab([(-.72,-.52),(.72,-.52),(.72,-.66),(-.72,-.66)],.33,(0,0,0),g,.01); star(.36,(0,-.17,.1),g)
    for s in(-1,1): slab([(s*1.5,.1),(s*1.12,-.25),(s*1.05,-.16),(s*1.43,.19)],.33,(0,0,0),g,.01)
    slab([(-.35,.98),(-.27,.99),(0,.82),(.27,.99),(.35,.98),(0,.72)],.33,(0,0,0),w,.01)
def marker(M):
    g=M((.95,.58,.12),.16,1); b=M((.02,.02,.025),.35); d=M((.07,.075,.085),.3)
    box((1.0,.26,.34),(.1,0,.2),g,.05); box((.8,.2,.09),(.1,0,.42),b,.02); cyl(.07,1.5,(-1.1,0,.24),g,(0,math.pi/2,0)); cyl(.095,.36,(-1.7,0,.24),b,(0,math.pi/2,0)); cyl(.1,.05,(-1.45,0,.24),g,(0,math.pi/2,0))
    cyl(.09,.24,(0,0,.56),b); ball((.44,.25,.24),(.12,0,.82),d); ball((.32,.19,.08),(.14,0,1.02),g)
    box((.2,.19,.56),(.48,0,-.2),b,.05,(0,math.radians(-14),0)); box((.42,.06,.05),(.2,0,-.2),b,.01); box((.05,.06,.2),(.24,0,-.06),g,.01); cyl(.085,.42,(-.22,0,-.14),g)
    cyl(.19,.78,(1.05,0,-.5),d,(0,math.radians(72),0),.03); ball((.19,.19,.19),(1.41,0,-.62),d); cyl(.196,.1,(.88,0,-.445),g,(0,math.radians(72),0),.01); star(.11,(.12,-.14,.2),b)
import sys
for name,fn in [q for q in [('l0',bandana),('l1',tank),('l2',spikes),('l3',pads),('l4',jersey),('l5',marker)] if len(sys.argv)<2 or q[0] in sys.argv]:
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; fn(mat); bpy.context.view_layer.update()
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.8,.78,.75,1); w.node_tree.nodes['Background'].inputs[1].default_value=.45
    tgt=bpy.data.objects.new('t',None); sc.collection.objects.link(tgt)
    def area(loc,e,s):
        l=bpy.data.lights.new('a','AREA'); l.energy=e; l.size=s; o=bpy.data.objects.new('a',l); o.location=loc; sc.collection.objects.link(o); t=o.constraints.new('TRACK_TO'); t.target=tgt; t.track_axis='TRACK_NEGATIVE_Z'; t.up_axis='UP_Y'
    area((-3,-4,4),190,1.8); area((3.5,-3,1),70,2.5); area((0,3,4),120,2)
    cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=4.2; co=bpy.data.objects.new('c',cam); co.location=(0,-8,2.2 if name not in('l4',) else .4); sc.collection.objects.link(co); ct=co.constraints.new('TRACK_TO'); ct.target=tgt; ct.track_axis='TRACK_NEGATIVE_Z'; ct.up_axis='UP_Y'; sc.camera=co
    sc.render.resolution_x=520; sc.render.resolution_y=420; sc.render.film_transparent=True; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=64; sc.cycles.use_denoising=True; sc.view_settings.view_transform='Standard'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.filepath='/tmp/won-'+name+'.png'; bpy.ops.render.render(write_still=True)
    from PIL import Image
    im=Image.open('/tmp/won-'+name+'.png'); im=im.crop(im.getbbox()); im.thumbnail((320,220)); im.save(OUT+name+'.webp',quality=86); print(name,im.size,os.path.getsize(OUT+name+'.webp'))
