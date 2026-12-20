"""Original Kiln Watch. blender -b -t 4 -P model.py -- assets."""
import bpy, math, random, sys
from pathlib import Path
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
rng=random.Random(268)
sc=bpy.context.scene
def mat(name,a,b,scale=12,rough=.76,metal=0,bump=.21):
    m=bpy.data.materials.new(name);m.use_nodes=True
    k=m.node_tree.links;n=m.node_tree.nodes;p=n.get('Principled BSDF')
    p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    g=n.new('ShaderNodeTexNoise');g.inputs['Scale'].default_value=scale;g.inputs['Detail'].default_value=3
    r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.25;r.color_ramp.elements[1].position=.75
    r.color_ramp.elements[0].color=(*a,1);r.color_ramp.elements[1].color=(*b,1)
    k.new(g.outputs['Fac'],r.inputs[0]);k.new(r.outputs['Color'],p.inputs['Base Color'])
    bm=n.new('ShaderNodeBump');bm.inputs['Distance'].default_value=.052;bm.inputs['Strength'].default_value=bump
    k.new(g.outputs['Fac'],bm.inputs['Height']);k.new(bm.outputs[0],p.inputs['Normal']);return m
iron=mat('Blue-black cast iron',(.019,.024,.024),(.071,.083,.077),17,.43,.63)
bronze=mat('Weathered bronze fittings',(.10,.052,.026),(.38,.205,.085),16,.54,.60)
brick=mat('Hand-cut firebrick',(.106,.046,.024),(.27,.123,.055),9,.82)
lighter=mat('Pale refractory block',(.17,.094,.051),(.34,.19,.095),11,.86)
shade=mat('Sooted fireclay',(.022,.013,.010),(.095,.043,.019),13,.88)
stone=mat('Coal dust on floor',(.015,.015,.013),(.053,.043,.032),4,.88)
pot=mat('Unfired red slip',(.18,.069,.037),(.43,.22,.127),20,.72,0,.094)
slip=mat('Slip band',(.066,.047,.030),(.20,.13,.079),24,.77)
cinder=mat('Black iron vent inset',(.009,.009,.008),(.046,.025,.012),31,.84)
def box(name,x,y,z,w,h,d,m,b=.04):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=bpy.context.object;o.name=name;o.dimensions=(w,h,d)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if b:
        mo=o.modifiers.new('Cast edge','BEVEL');mo.width=b;mo.segments=3
        o.modifiers.new('Face weighted normals','WEIGHTED_NORMAL')
    o.data.materials.append(m);return o
def mesh(name,verts,faces,m):
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new(name,me)
    bpy.context.collection.objects.link(o);o.data.materials.append(m);return o
def curve(name,pts,m,r=.02):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=2
    s=c.splines.new('POLY');s.points.add(len(pts)-1)
    for p,xyz in zip(s.points,pts):p.co=(*xyz,1)
    o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);o.data.materials.append(m);return o
def arch_block(name,a,b,r1,r2,y,z0,depth,m):
    pts=[]
    for yy in [y-depth/2,y+depth/2]:
        pts+= [(r*math.cos(t),yy,z0+r*math.sin(t)) for r,t in [(r1,a),(r1,b),(r2,b),(r2,a)]]
    o=mesh(name,pts,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],m)
    bm=o.modifiers.new('Chipped shoulder','BEVEL');bm.width=.018;bm.segments=2
    o.modifiers.new('Face weighted normals','WEIGHTED_NORMAL')
    return o
def rod(name,loc,r,d,m,forward=False):
    bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=r,depth=d,location=loc)
    o=bpy.context.object;o.name=name
    if forward:o.rotation_euler.x=math.pi/2
    o.data.materials.append(m);be=o.modifiers.new('Soft metal edge','BEVEL');be.width=.018;be.segments=3
    return o
box('Slate floor',0,0,-.17,200,200,.22,stone,.04)
box('Firebrick backing',0,.62,1.83,4.44,.43,3.34,shade,.12)
box('Deep chamber back wall',0,.35,1.93,3.16,.09,2.49,shade,.055)
for i in range(6):
    z=.89+i*.30
    for j in range(5):
        x=(j-2)*.64+(.22 if i%2 else 0)
        box('Inset fireclay courses',x,.278,z,.61,.065,.274,shade,.018)
for side in (-1,1):
    x=side*1.70
    for i in range(5):
        z=.69+i*.31
        box('Stacked jamb',x,-.03,z,.42,1.24,.285,brick if i in (0,2,3) else lighter,.025)
    box('Iron outer upright',side*2.04,-.19,1.46,.26,1.11,1.95,iron,.055)
    for z in (.56,1.16,1.72,2.22):
        rod('Upright rivet',(side*2.04,-.755,z),.057,.04,bronze,True)
    box('Kiln leg',side*1.58,-.17,.19,.47,1.08,.43,iron,.082)
    box('Kiln foot',side*1.58,-.27,.045,.64,1.23,.12,iron,.055)
for i in range(13):
    a=i*math.pi/13+.009;b=(i+1)*math.pi/13-.009
    arch_block('Individual wedge arch brick',a,b,1.47,1.86,-.07,2.03,1.22,lighter if i%4==0 else brick)
    arch_block('Black iron arch band',a-.008,b+.008,1.87,2.04,-.41,2.03,.53,iron)
for side in (-1,1):
    for i in range(4):
        z=.86+i*.27
        box('Closed air slot',side*2.22,-.57,z,.32,.19,.10,iron,.024)
        box('Slot shadow',side*2.22,-.669,z,.255,.028,.060,cinder,.01)
# Flattened short chimney with crown and collar
box('Flue base',0,.02,3.91,1.10,1.07,.28,iron,.063)
box('Short rising flue',0,.03,4.10,.79,.78,.37,iron,.064)
box('Chimney crown',0,.04,4.33,1.08,.98,.19,iron,.055)
box('Bronze chimney seam',0,-.48,4.31,.86,.045,.044,bronze,.017)
# Ash shelf and native demonstration rail (blank in production)
box('Chamber fire shelf',0,-.06,.58,3.12,1.29,.19,lighter,.058)
box('Heavy kiln sill',0,-.30,.47,4.65,1.10,.28,iron,.064)
box('Scrubber backing',0,-.879,.44,2.78,.045,.24,cinder,.027)
for i in range(11):
    x=(i-5)*.247
    box('Sill scale tick',x,-.909,.44,.023,.009,.085,bronze,.008)
# Lathed, separately modeled heavy slip vessel with rolled lip and a hollow interior.
profile=[(.18,.67),(.35,.67),(.45,.75),(.55,.91),(.61,1.11),(.60,1.35),(.49,1.58),(.365,1.72),(.348,1.86),(.40,1.89),(.40,1.96),(.34,1.985),(.29,1.94),(.30,1.87),(.28,1.73),(.39,1.54),(.50,1.32),(.50,1.10),(.44,.93),(.28,.78),(.06,.78)]
n=96
verts=[(r*(1+.014*math.sin(3*t))*math.cos(t),-.10+r*(1+.014*math.sin(3*t))*math.sin(t),z) for r,z in profile for j in range(n) for t in [math.tau*j/n]]
faces=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(profile)-1) for j in range(n)]
vessel=mesh('Hand-thrown hollow vase',verts,faces,pot);vessel.data.materials.append(slip)
for i,p in enumerate(vessel.data.polygons):
    p.use_smooth=True
    if i//n in (3,8,9,10):p.material_index=1
for i in range(5):
    z=1.40+i*.022;r=.574-(i*.011)
    curve('Wheel trace',[(r*math.cos(t),-.10+r*math.sin(t),z) for j in range(81) for t in [math.tau*j/80]],slip,.007)
def light(name,loc,target,color,power,size):
    bpy.ops.object.light_add(type='AREA',location=loc)
    o=bpy.context.object;o.name=name;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
    o.data.energy=power;o.data.color=color;o.data.shape='DISK';o.data.size=size
    return o
light('Soft warm exterior key',(-4,-6,7),(0,0,2),(1,.78,.53),710,5.3)
light('Quiet blue daylight',(4,-3,5),(0,0,2),(.51,.70,1),420,4.8)
light('Vessel reading fill',(0,-4,3.1),(0,0,1.35),(.87,.81,.68),97,2.8)
heater=light('Moving inner ceramic reflection',(0,.16,.75),(0,-.53,1.35),(1,.26,.067),0,1.35)
def glow(name,side,index):
    n=bpy.data.materials.new(name);n.use_nodes=True
    p=n.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(.19,.044,.012,1)
    p.inputs['Emission Color'].default_value=(1,.284,.054,1);p.inputs['Emission Strength'].default_value=0
    box('Heat seen below the vent lip',side*2.22,-.687,.86+index*.27,.20,.015,.035,n,.011)
    return p.inputs['Emission Strength']
vents=[(i,glow('Sill or vent glow',side,i)) for i in range(4) for side in (-1,1)]
sc.world.color=(.13,.13,.13)
bpy.ops.object.camera_add(location=(4.8,-19.5,6.5))
cam=bpy.context.object;cam.rotation_euler=(Vector((0,-.07,2.20))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=7.7;sc.camera=cam
sc.render.engine='CYCLES';sc.cycles.samples=17;sc.cycles.use_denoising=False
sc.render.resolution_x=840;sc.render.resolution_y=540;sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'
for n in range(4):
    heater.location.z=.66+n*.555
    heater.rotation_euler=(Vector((0,-.55,.84+n*.40))-heater.location).to_track_quat('-Z','Y').to_euler()
    heater.data.energy=(0,53,74,96)[n]
    for i,emission in vents:emission.default_value=0 if n==0 or i>n else (.28 if i!=n else 1.12)
    sc.render.filepath=str(out.resolve()/f'heat-{n}.png');bpy.ops.render.render(write_still=True)
