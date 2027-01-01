# The six league trophies, made in Blender (pip install bpy): python3 leaguecups.py. An upright dish in a ring of paintballs,
# in the same style as the tournament cups: black base, gold plate. Richer metal in a higher league.
import bpy, math, sys, os
OUT=sys.argv[1] if len(sys.argv)>1 else '/home/claude/paintball-manager/img/cups/'
DIV=[('l0',(.42,.47,.50),.55,(.55,.57,.58),3),('l1',(.62,.27,.10),.30,(.12,.45,.25),4),('l2',(.80,.82,.85),.22,(.10,.32,.75),5),('l3',(.95,.62,.16),.25,(.62,.06,.16),6),('l4',(.95,.62,.16),.18,(.04,.06,.10),7),('l5',(1.0,.70,.22),.12,(.75,.04,.20),8)]
def mat(c,rough=.3,metal=1.0):
    m=bpy.data.materials.new('m'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; return m
def done(o,m,bev=0):
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth=True
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=4
        for p in o.data.polygons: p.use_smooth=False
    return o
def cyl(r,d,loc,m,rot=(0,0,0),bev=0,v=96): bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d,location=loc,rotation=rot,vertices=v); o=done(bpy.context.object,m); b=o.modifiers.new('b','BEVEL'); b.width=bev or .02; b.segments=4; b.limit_method='ANGLE'; return o
def ball(r,loc,m): bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=loc,segments=40,ring_count=20); return done(bpy.context.object,m)
def tor(R,r,loc,m): bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,location=loc,rotation=(math.pi/2,0,0),major_segments=96,minor_segments=20); return done(bpy.context.object,m)
def box(s,loc,m,bev=.03): bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(scale=True); return done(o,m,bev)
def star(r,loc,m,th=.07):
    v=[];
    for y in (-th,th):
        for k in range(10):
            a=math.pi/2+k*math.pi/5; q=r if k%2==0 else r*.42; v.append((math.cos(a)*q,y*.35,math.sin(a)*q))
    v+= [(0,-th*1.5,0),(0,th*1.5,0)]; f=[]
    for k in range(10): n=(k+1)%10; f+=[(k,n,20),(10+n,10+k,21),(k,10+k,10+n,n)]
    me=bpy.data.meshes.new('s'); me.from_pydata(v,[],f); o=bpy.data.objects.new('s',me); o.location=loc; bpy.context.collection.objects.link(o); me.materials.append(m); return o
for name,c,rough,en,pips in DIV:
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
    M=mat(c,rough); blk=mat((.012,.013,.016),.18,0); gold=mat((.62,.32,.03),.35); enam=mat(en,.25,.1); pink=mat((.85,.06,.16),.25,0); g2=mat((1,.66,.2),.15)
    box((1.25,.8,.34),(0,0,.17),blk); box((.95,.62,.16),(0,0,.42),blk); box((.72,.03,.2),(0,-.41,.17),gold,.005)
    cyl(.2,.12,(0,0,.56),M); cyl(.09,.3,(0,0,.74),M); ball(.14,(0,0,.78),M)
    Z=1.75; r=(math.pi/2,0,0)
    cyl(.86,.12,(0,0,Z),M,r,.04); tor(.84,.065,(0,-.02,Z),M); cyl(.60,.04,(0,-.075,Z),enam,r,.01); tor(.60,.03,(0,-.085,Z),M)
    star(.36,(0,-.13,Z),g2 if c[2]<.7 or name=='l2' else M)
    for k in range(pips):
        a=math.pi/2+(k-(pips-1)/2)*.36; ball(.062,(math.cos(a)*.72,-.10,Z+math.sin(a)*.72),pink)
    if name in('l3','l4','l5'):
        for s in(-1,1):
            for k in range(5):
                a=math.radians(-35+k*24); o=ball(.13,(s*math.cos(a)*1.0,0,Z+math.sin(a)*1.0),M); o.scale=(.45,.3,1.25); o.rotation_euler=(0,-s*(a+.35),0)
    if name=='l5': star(.24,(0,0,Z+1.08),g2,.06)
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.72,.68,1); w.node_tree.nodes['Background'].inputs[1].default_value=.22
    def area(loc,e,s,cc=(1,1,1)):
        l=bpy.data.lights.new('a','AREA'); l.energy=e; l.size=s; l.color=cc; o=bpy.data.objects.new('a',l); o.location=loc; sc.collection.objects.link(o); t=o.constraints.new('TRACK_TO'); t.target=tgt; t.track_axis='TRACK_NEGATIVE_Z'; t.up_axis='UP_Y'
    tgt=bpy.data.objects.new('t',None); tgt.location=(0,0,1.3); sc.collection.objects.link(tgt)
    area((-3,-4,4.5),120,1.6,(1,.95,.86)); area((3.4,-3,2.2),40,2.5,(.85,.92,1)); area((0,3,4),90,2)
    top=3.15 if name=='l5' else 2.75; cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; co=bpy.data.objects.new('c',cam); co.location=(0,-8,1.95); sc.collection.objects.link(co); ct=co.constraints.new('TRACK_TO'); tc=bpy.data.objects.new('tc',None); tc.location=(0,0,top/2-.02); sc.collection.objects.link(tc); ct.target=tc; ct.track_axis='TRACK_NEGATIVE_Z'; ct.up_axis='UP_Y'; sc.camera=co
    sc.render.resolution_x=int(460*2.5/top); sc.render.resolution_y=460; cam.ortho_scale=top+.12; sc.render.film_transparent=True; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=72; sc.cycles.use_denoising=True; sc.view_settings.view_transform='Standard' ; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.filepath='/tmp/'+name+'.png'; bpy.ops.render.render(write_still=True)
    from PIL import Image
    im=Image.open('/tmp/'+name+'.png'); im=im.crop(im.getbbox()); im.thumbnail((999,290)); im.save(OUT+name+'.webp',quality=86); print(name,im.size,os.path.getsize(OUT+name+'.webp'))
