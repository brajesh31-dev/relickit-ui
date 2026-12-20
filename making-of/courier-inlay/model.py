"""Original Courier’s Inlay: blender -b -t 4 -P model.py -- assets."""
import bpy, math, random, sys
from pathlib import Path
from mathutils import Vector
destination=Path(sys.argv[sys.argv.index('--')+1]);destination.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
rng=random.Random(119)
scene=bpy.context.scene
def mat(name,low,hi,scale=18,metal=0,rough=.55):
    m=bpy.data.materials.new(name);m.use_nodes=True
    n=m.node_tree.nodes; link=m.node_tree.links;p=n.get('Principled BSDF')
    p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=scale;noise.inputs['Detail'].default_value=3
    ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(*low,1);ramp.color_ramp.elements[1].color=(*hi,1)
    link.new(noise.outputs['Fac'],ramp.inputs[0]);link.new(ramp.outputs[0],p.inputs['Base Color'])
    bump=n.new('ShaderNodeBump');bump.inputs['Distance'].default_value=.04;bump.inputs['Strength'].default_value=.16
    link.new(noise.outputs['Fac'],bump.inputs['Height']);link.new(bump.outputs[0],p.inputs['Normal']);return m
oak=mat('Lamp-black tabletop',(.008,.008,.007),(.044,.028,.016),4,0,.86)
case=mat('Oxidized walnut',(.019,.012,.008),(.10,.056,.024),7,0,.75)
base=mat('Black forged iron',(.015,.016,.014),(.049,.042,.035),17,.6,.43)
copper=mat('Hammered copper',(.31,.091,.036),(.62,.27,.11),19,.69,.32)
mirror=mat('Polished rose copper',(.27,.094,.054),(.72,.34,.16),6,.95,.16)
patina=mat('Blued copper reverse',(.033,.065,.058),(.14,.25,.18),13,.45,.45)
gold=mat('Worn brass wire',(.23,.11,.034),(.65,.38,.113),14,.72,.33)
rag=mat('Unglazed route vellum',(.31,.21,.106),(.76,.58,.32),15,0,.8)
ink=mat('Carbon-dark groove',(.025,.014,.009),(.12,.062,.029),23,0,.86)
pad=mat('Amber press pad',(.25,.098,.024),(.61,.32,.10),18,.51,.39)
def shape(name,x,y,z,w,h,d,m,b=.05):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x,y,z));o=bpy.context.object;o.name=name;o.dimensions=(w,h,d)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if b:
        mo=o.modifiers.new('Hand rounded','BEVEL');mo.width=b;mo.segments=4
        o.modifiers.new('Face normal','WEIGHTED_NORMAL')
    o.data.materials.append(m);return o
def polygon(name,points,material,thickness=.022,bevel=.017):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(points,[],[list(range(len(points)))]);mesh.update()
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.data.materials.append(material)
    if thickness:
        sm=o.modifiers.new('Stock','SOLIDIFY');sm.thickness=thickness
    if bevel:
        bm=o.modifiers.new('Worked edge','BEVEL');bm.width=bevel;bm.segments=3
    return o
def line(name,pts,material,r=.012):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=2
    s=c.splines.new('POLY');s.points.add(len(pts)-1)
    for p,xyz in zip(s.points,pts):p.co=(*xyz,1)
    o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);o.data.materials.append(material);return o
def circle(name,x,y,z,r,m):
    bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=r,depth=.025,location=(x,y,z))
    o=bpy.context.object;o.name=name;o.data.materials.append(m);b=o.modifiers.new('Softened','BEVEL');b.width=.01;b.segments=3;return o
def corners(x,y,z,w,h,c):
    return [(x+xx,y+yy,z) for xx,yy in [(-w+c,-h),(w-c,-h),(w,-h+c),(w,h-c),(w-c,h),(-w+c,h),(-w,h-c),(-w,-h+c)]]
shape('Dark oak workbench',0,0,-.11,200,90,.14,oak,0)
for y in (-2.61,2.61):
    line('Table scoring',[(-7,y,-.038),(7,y+.07,-.038)],ink,.013)
polygon('Black walnut carrier',corners(0,0,.14,4.45,1.86,.48),case,.17,.072)
polygon('Forged top rim',corners(0,0,.23,4.38,1.78,.45),base,.067,.049)
rim=corners(0,0,.242,4.17,1.60,.43)
line('Copper key line',rim+[rim[0]],copper,.0175)
for x in (-3.89,3.89):
    for y in (-1.44,1.44):
        circle('Copper peen',x,y,.253,.080,copper)
        line('Rivet slot',[(x-.036,y+.01,.268),(x+.033,y-.02,.268)],ink,.009)
# Small sheet is trapped under two metal clips; code is laid on it by the browser.
sheet=[(-4.04,-1.04,.276),(-3.76,-1.24,.275),(-.35,-1.20,.275),(-.22,-.97,.275),(-.26,1.23,.277),(-3.86,1.26,.275),(-4.04,1.10,.277)]
polygon('Edge-torn route slip',sheet,rag,.022)
for x in (-3.95,-.31):
    for y in (-.89,.97):
        shape('Slip hook',x,y,.294,.22,.23,.073,copper,.031)
for y in (-.72,.69):
    line('Raw engraved rule',[(-3.58,y,.278),(-.71,y,.278)],ink,.011)
for i in range(62):
    x=rng.uniform(-3.82,-.4);y=rng.uniform(-1.13,1.12)
    line('Vellum thread',[(x,y,.2773),(x+.035,y+.019,.2773)],rag,.0036)
# Copper stamp pad: socket, carved grip, heel marks.
polygon('Pad socket',corners(2.83,-.66,.263,1.10,.67,.21),ink,.034,.024)
polygon('Visible strike pad',corners(2.83,-.66,.355,.96,.56,.19),pad,.12,.045)
for i in range(11):
    x=2+i*.166;line('Pad grip scoring',[(x,-1.13,.354),(x+.09,-1.04,.356)],gold,.013)
for i in range(3):
    y=-.94+i*.069;line('Spring gap',[(1.65,y,.263),(1.88,y,.264)],gold,.019)
variants=[[],[]]
for j in range(2):
    finish=mirror if j==0 else patina
    plate=corners(2.53,.64,.354,1.32,.56,.29)
    variants[j].append(polygon('Route mirror' if j==0 else 'Transfer reverse',plate,finish,.087,.052))
    variants[j].append(line('Mirror edge',plate+[plate[0]],copper,.023))
    for x in (1.35,3.71):
        variants[j].append(circle('Mirror pin',x,.64,.364,.062,gold))
    for k in range(3):
        pts=[]
        for i in range(70):
            a=i*math.tau/69
            pts.append((2.53+(.31+k*.096)*math.cos(a),.64+(.18+k*.057)*math.sin(a),.357))
        variants[j].append(line('Incised bearing ring',pts,gold if j else copper,.012))
    if j:
        for s in (-1,1):
            variants[j].append(line('Transfer route arrow',[(2.53+s*.69,.64,.368),(2.53+s*.23,.64,.368),(2.53+s*.13,.77,.368)],gold,.023))
        variants[j].append(line('Reverse center stamp',[(2.34,.62,.368),(2.48,.50,.369),(2.72,.78,.369)],gold,.029))
scene.world.color=(.13,.13,.13)
def light(name,x,y,z,color,power,sizex,sizey):
    bpy.ops.object.light_add(type='AREA',location=(x,y,z))
    o=bpy.context.object;o.name=name;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler();o.data.shape='RECTANGLE'
    o.data.size=sizex;o.data.size_y=sizey;o.data.energy=power;o.data.color=color
light('Amber strip',-2,4,5.2,(1,.72,.46),560,3.3,2)
light('Cool flank',4,-2,6,(.59,.71,1),290,4.5,3.0)
light('Reflection card',2.6,1.4,5,(1,.89,.68),135,2.0,1.25)
bpy.ops.object.camera_add(location=(0,0,11));o=bpy.context.object;o.rotation_euler=(0,0,0);o.data.type='ORTHO';o.data.ortho_scale=10;scene.camera=o
scene.render.engine='CYCLES';scene.cycles.samples=20;scene.cycles.use_denoising=False
scene.render.resolution_x=820;scene.render.resolution_y=450;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
states=[(0,'front'),(1,'reverse'),(2,'bed')]
if 'bed-only' in sys.argv: states=states[2:]
for j,n in states:
    for k,objects in enumerate(variants):
        for o in objects:o.hide_render=k!=j
    scene.render.filepath=str(destination.resolve()/(n+'.png'));bpy.ops.render.render(write_still=True)
