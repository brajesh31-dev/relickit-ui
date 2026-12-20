"""Original Scribe's Folio scene. blender -b -t 4 -P model.py -- assets"""
import bpy, math, random, sys
from pathlib import Path
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
rng=random.Random(42)
base=bpy.data.collections.new("Folio");bpy.context.scene.collection.children.link(base)
layers=[bpy.data.collections.new(n) for n in ('Contour','Tide','Margin')]
for l in layers:bpy.context.scene.collection.children.link(l)
col=base
def link(o):
    for c in list(o.users_collection):c.objects.unlink(o)
    col.objects.link(o)
def mat(name,a,b,scale,rough=.8,metal=0,bump=.15):
    m=bpy.data.materials.new(name);m.diffuse_color=(*a,1);m.use_nodes=True
    n=m.node_tree.nodes;k=m.node_tree.links;p=n.get('Principled BSDF')
    p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=scale;t.inputs['Detail'].default_value=4
    r=n.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position=.23;r.color_ramp.elements[0].color=(*a,1)
    r.color_ramp.elements[1].position=.77;r.color_ramp.elements[1].color=(*b,1)
    k.new(t.outputs['Fac'],r.inputs[0]);k.new(r.outputs[0],p.inputs['Base Color'])
    bm=n.new('ShaderNodeBump');bm.inputs['Strength'].default_value=bump;bm.inputs['Distance'].default_value=.06
    k.new(t.outputs['Fac'],bm.inputs['Height']);k.new(bm.outputs[0],p.inputs['Normal']);return m
wood=mat('Cold smoke-stained ash',(.017,.016,.013),(.067,.048,.028),4)
leather=mat('Cracked ochre vellum cover',(.081,.039,.017),(.38,.225,.096),8)
edge=mat('Scored deckle',(.13,.067,.027),(.46,.29,.144),22)
paper=mat('Unbleached rag paper',(.46,.32,.174),(.74,.59,.37),21,bump=.09)
gold=mat('Soft gilt wire',(.13,.078,.033),(.51,.32,.13),14,.4,.65)
ink=mat('Burnished umber',(.040,.023,.012),(.11,.061,.027),12)
cord=mat('Linen sewing thread',(.099,.054,.034),(.48,.32,.18),30)
tabs=[mat(n,a,b,18) for n,a,b in [
    ('Red ochre',(.23,.088,.048),(.48,.22,.10)),
    ('Lichen gray',(.075,.15,.124),(.22,.35,.26)),
    ('Raw sienna',(.28,.17,.059),(.49,.34,.14))]]
def box(name,x,y,z,w,h,d,m,b=.04):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=bpy.context.object;o.name=name
    o.dimensions=(w,h,d);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if b:
        mod=o.modifiers.new('Rolled edge','BEVEL');mod.width=b;mod.segments=3
        o.modifiers.new('Face weighted normals','WEIGHTED_NORMAL')
    o.data.materials.append(m);link(o);return o
def line(name,pts,m,r=.01):
    cv=bpy.data.curves.new(name,'CURVE');cv.dimensions='3D';cv.bevel_depth=r;cv.bevel_resolution=2
    p=cv.splines.new('POLY');p.points.add(len(pts)-1)
    for q,xyz in zip(p.points,pts):q.co=(*xyz,1)
    o=bpy.data.objects.new(name,cv);col.objects.link(o);o.data.materials.append(m);return o
def sheet(name,pts,m):
    me=bpy.data.meshes.new(name);me.from_pydata(pts,[],[tuple(range(len(pts)))]);me.update()
    o=bpy.data.objects.new(name,me);col.objects.link(o);o.data.materials.append(m)
    so=o.modifiers.new('Paper thickness','SOLIDIFY');so.thickness=.014
    be=o.modifiers.new('Soft corner','BEVEL');be.width=.018;be.segments=2;return o
box('Desk',0,0,-.14,200,100,.2,wood,0)
for y in (-2.61,2.54):
    line('Desk scored line',[(-5.5,y,-.036),(5.5,y+.05,-.036)],ink,.009)
box('Lower binding',1.18,0,.09,3.87,4.5,.22,ink,.06)
for i in range(12):
    box('Compressed leaves',1.18+rng.uniform(-.035,.035),rng.uniform(-.018,.018),.205+i*.012,3.72+rng.random()*.06,4.37+rng.random()*.059,.016,paper if i%4==0 else edge,.007)
box('Vellum',1.18,0,.40,3.74,4.49,.15,leather,.06)
box('Narrow rounded spine',-.64,0,.40,.28,4.52,.2,ink,.073)
for y in (-1.71,-.85,0,.85,1.71):
    for s in range(2):
        line('Spine stitch',[(-.80,y+s*.08,.395),(-.74,y+s*.08,.487),(-.63,y+s*.08,.502),(-.52,y+s*.08,.484),(-.43,y+s*.08,.473)],cord,.019)
for j in range(2):
    a,b,c,d=-.34+j*.10,2.86-j*.10,-2.02+j*.1,2.02-j*.1
    line('Blind tooling',[(a,c,.477),(b,c,.477),(b,d,.477),(a,d,.477),(a,c,.477)], gold if j==0 else ink,.0095)
for j in range(7):
    pts=[]
    for i in range(73):
        t=i/72*math.tau
        r=1.0+j*.085+.074*math.sin(t*3+j*.16)+.055*math.cos(t*5)
        pts.append((1.20+r*math.cos(t)*.68,r*math.sin(t),.477))
    line('Incised contour ornament',pts,gold if j%3==0 else ink,.009)
for i in range(135):
    x,y=rng.uniform(-.32,2.81),rng.uniform(-2,2)
    line('Vellum scoring',[(x,y,.476),(x+.041,y+.037,.476),(x+.075,y+.044,.477)],edge,.003)
ys=(1.30,0,-1.30)
def tab(i,raised=False):
    y=ys[i];z=.39 if raised else .28; tip=4.45 if raised else 4.32
    sheet('Turned thumb tab',[(2.72,y-.46,.30),(3.77,y-.48,z),(tip-.12,y-.43,z+.10),(tip,y-.29,z+.12),(tip,y+.29,z+.12),(tip-.13,y+.44,z+.08),(3.77,y+.48,z),(2.72,y+.43,.30)],tabs[i])
    line('Tab rim',[(3.03,y-.38,.31),(3.78,y-.39,z+.01),(tip-.18,y-.35,z+.10)],gold,.011)
    for k in range(i+1):
        xx=tip-.52+k*.115
        line('Chapter tally',[(xx,y+.12,z+.10),(xx+.024,y+.24,z+.10)],gold,.015)
for i,l in enumerate(layers):
    col=l
    for j in range(3):tab(j,j==i)
    sheet('Returned hinge', [(-.73,-2.06,.34),(-.73,2.06,.34),(-1.11,2.06,.18),(-1.11,-2.06,.18)],edge)
    sheet('Accordion leaf', [(-1.04,-2.07,.18),(-1.04,2.07,.18),(-1.24,2.14,.16),(-4.07,2.11,.09),(-4.36,1.92,.10),(-4.27,-1.98,.15),(-4.10,-2.13,.16),(-1.26,-2.06,.19)],paper)
    sheet('Turned corner', [(-4.36,1.92,.11),(-4.07,2.11,.10),(-4.09,1.88,.22)],edge)
    for yy in (-1.48,-1.12,-.76,-.4,-.04,.32,.68,1.04,1.4):
        line('Ruled line',[(-4.01,yy,.205),(-1.37,yy,.206)],edge,.005)
    for k in range(i+1):line('Section signature',[(-3.99+k*.105,1.8,.206),(-3.95+k*.105,1.62,.205)],ink,.016)
closed=bpy.data.collections.new('Closed tab stack');bpy.context.scene.collection.children.link(closed)
col=closed
for i in range(3):tab(i)
sc=bpy.context.scene
bpy.ops.object.camera_add(location=(0,0,11));cam=bpy.context.object;cam.rotation_euler=(0,0,0);cam.data.type='ORTHO';cam.data.ortho_scale=10
sc.camera=cam
def area(name,loc,color,power,size):
    bpy.ops.object.light_add(type='AREA',location=loc)
    o=bpy.context.object;o.name=name;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
    o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color
area('Warm window',(-3,4,5),(1,.75,.48),660,4.4)
area('Cold bounce',(4,-1,6),(.55,.68,1),170,5)
sc.world.color=(.15,.15,.15)
sc.render.engine='CYCLES';sc.cycles.samples=22;sc.cycles.use_denoising=False
sc.render.resolution_x=900;sc.render.resolution_y=558;sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'
for i,chapter in enumerate(['closed','contour','tide','margin']):
    for k,l in enumerate([closed,*layers]):l.hide_render=k!=i
    sc.render.filepath=str(out.resolve()/f'{chapter}.png');bpy.ops.render.render(write_still=True)
