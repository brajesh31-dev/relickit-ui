"""Generate original sandstone sundial and brass index blade with Blender/Cycles.
blender -b -t 4 --python making-of/sundial-register/model.py -- /tmp/sundial-register-render
"""
import math, random, sys
from pathlib import Path
import bpy
from mathutils import Vector
random.seed(1288)
out=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else Path('/tmp/sundial-register-render')
out.mkdir(parents=True,exist_ok=True)
def mat(name, colors, rough=.5, metal=0, scale=12, stretch=(1,1,1), grain=.12):
 m=bpy.data.materials.new(name);m.use_nodes=True
 n=m.node_tree.nodes;l=m.node_tree.links; p=n.get('Principled BSDF');p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 t=n.new('ShaderNodeTexCoord');v=n.new('ShaderNodeVectorMath');v.operation='MULTIPLY';v.inputs[1].default_value=stretch;l.new(t.outputs['Object'],v.inputs[0]);s=n.new('ShaderNodeTexNoise');s.inputs['Scale'].default_value=scale;l.new(v.outputs[0],s.inputs['Vector'])
 r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.22;r.color_ramp.elements[0].color=(*colors[0],1);r.color_ramp.elements[1].position=.78;r.color_ramp.elements[1].color=(*colors[1],1)
 l.new(s.outputs['Fac'],r.inputs[0]);l.new(r.outputs[0],p.inputs['Base Color'])
 u=n.new('ShaderNodeTexNoise');u.inputs['Scale'].default_value=112;l.new(v.outputs[0],u.inputs['Vector'])
 b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=grain;b.inputs['Distance'].default_value=.023;l.new(u.outputs['Fac'],b.inputs['Height']);l.new(b.outputs[0],p.inputs['Normal'])
 return m
wood=mat('Ribbon-grain oiled cherry',[(.033,.009,.004),(.28,.089,.029)],.39,.06,7,(.35,11,2),.25)
leather=mat('Brown boot leather',[(.015,.010,.006),(.083,.032,.015)],.72,0,22,(1,1,1),.35)
metal=mat('Hammered brass',[(.12,.06,.019),(.66,.37,.11)],.31,.73,27,(1,1,1),.16)
rim=mat('Blackened bronze',[(.03,.018,.011),(.16,.075,.025)],.41,.7,9)
thread=mat('Faxed oat linen',[(.24,.13,.056),(.48,.33,.153)],.74)
cream=mat('Biscuit millboard',[(.31,.22,.107),(.62,.49,.27)],.69,0,7,(1,.9,1),.22)
inks=[mat('Verdigris ink',[(.023,.055,.044),(.071,.136,.098)],.74),mat('Iron-gall blue',[(.016,.041,.069),(.067,.095,.146)],.74),mat('Sienna ink',[(.091,.023,.012),(.178,.067,.030)],.74)]
etch=mat('Cream foil',[((.59,.42,.229)),((.83,.63,.34))],.53)
def apply(o,m):
 o.data.materials.append(m)
 return o
def box(name,x,y,z,sx,sy,sz,r,m,angle=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=bpy.context.object;o.name=name;o.dimensions=(sx,sy,sz);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if r:
  b=o.modifiers.new('Hand-beveled edges','BEVEL');b.width=r;b.segments=4
  o.modifiers.new('Face normals','WEIGHTED_NORMAL')
 o.rotation_euler.z=angle
 return apply(o,m)
def disk(name,x,y,z,r,d,m,n=48):
 bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=d,location=(x,y,z));o=bpy.context.object;o.name=name;b=o.modifiers.new('Machined edge','BEVEL');b.width=.012;b.segments=3
 o.modifiers.new('Face normals','WEIGHTED_NORMAL')
 return apply(o,m)
def line(name,pts,w,m):
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=1;c.bevel_depth=w;c.bevel_resolution=1
 s=c.splines.new('POLY');s.points.add(len(pts)-1)
 for p,co in zip(s.points,pts): p.co=(*co,1)
 o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);return apply(o,m)
def ring(x,y,z,r,w,m):
 return line('Engraved circular fillet',[(x+r*math.cos(i*math.tau/48),y+r*math.sin(i*math.tau/48),z) for i in range(49)],w,m)
def setup(width,height,span,shift=0):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=24;s.cycles.use_denoising=False;s.render.film_transparent=True;s.render.resolution_x=width;s.render.resolution_y=height;s.render.resolution_percentage=100
 s.world.color=(.24,.24,.24);s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
 s.view_settings.view_transform='AgX';s.view_settings.exposure=.8
 bpy.ops.object.camera_add(location=(0,shift,12));o=bpy.context.object;o.rotation_euler=(0,0,0);o.data.type='ORTHO';o.data.ortho_scale=span;s.camera=o
 for n,loc,power,sz,c in [('Amber key',(-3,2.3,4.8),525,3.8,(1,.78,.54)),('Cool fill',(3,-.9,3.9),190,3.8,(.59,.74,1)),('Low raking bounce',(0,-2,4),65,2,(1,.85,.63))]:
  d=bpy.data.lights.new(n,'AREA');d.energy=power;d.shape='DISK';d.size=sz;d.color=c;o=bpy.data.objects.new(n,d);s.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
def render(name):
 bpy.context.scene.render.filepath=str(out/f'{name}.png');bpy.ops.render.render(write_still=True)
def bolt(x,y,z,r):
 disk('Anchor',x,y,z,r,.041,metal)
 line('Screw slot',[(x-r*.50,y-r*.29,z+.023),(x+r*.50,y+r*.29,z+.023)],.009,rim)
sand=mat('Warm compact sandstone',[(.19,.114,.056),(.48,.339,.187)],.84,.02,11,(1,1,1),.44)
stone=mat('Tar-sealed sandstone groove',[(.042,.03,.017),(.182,.117,.064)],.88,0,14,(1,1,1),.39)
iron=mat('Blued iron numeral inlay',[(.014,.027,.033),(.065,.108,.115)],.49,.37,16,(1,1,1),.21)
tarnish=mat('Buried brass oxide',[(.072,.04,.026),(.267,.132,.046)],.48,.71,17,(1,1,1),.27)
gold=mat('Brushed brass index',[(.224,.126,.036),(.65,.415,.133)],.31,.75,19,(1,1,1),.26)
light=mat('Milk quartz grout',[(.362,.272,.172),(.63,.507,.328)],.84,0,21,(1,1,1),.23)
def txt(name,x,y,z,text,size,m,rot=0):
 c=bpy.data.curves.new(name,'FONT');c.body=text;c.size=size;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.0015
 o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);o.location=(x,y,z);o.rotation_euler.z=rot;return apply(o,m)
def slab(name,z,r1,r2,surface,n=12,bevel=.085,stretch=1):
 bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r1,depth=r2,location=(0,0,z),rotation=(0,0,math.pi/n))
 o=bpy.context.object;o.name=name;bpy.ops.object.transform_apply(location=False,rotation=True,scale=False);o.scale.x=stretch;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 b=o.modifiers.new('Chisel easing','BEVEL');b.width=bevel;b.segments=3
 o.modifiers.new('Flat bed normals','WEIGHTED_NORMAL');return apply(o,surface)
def polygon(name,verts,faces,m,bevel=.018):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
 o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o)
 if bevel:
  b=o.modifiers.new('Filed arris','BEVEL');b.width=bevel;b.segments=3
  o.modifiers.new('Facet normals','WEIGHTED_NORMAL')
 return apply(o,m)
# Scene is 7.4 by 4.24 world units, with top-down shadow-coordinate orthographic projection.
setup(888,508,7.4)
slab('Chiseled outside foundation',-.06,2.00,.33,stone,10,.103,1.78)
slab('Raised perimeter of red sandstone',.077,1.986,.25,sand,10,.095,1.77)
slab('Flush circular cut recess',.201,1.767,.146,stone,80,.05,1.78)
slab('Sandstone index bed',.232,1.72,.13,sand,80,.053,1.78)
for r,w,m in [(1.55,.017,tarnish),(1.470,.011,iron),(1.361,.005,iron),(1.012,.011,iron),(.915,.006,tarnish)]:
 line('Hand-scored ellipse',[(r*1.78*math.cos(j*math.tau/96),r*math.sin(j*math.tau/96),.301) for j in range(97)],w,m)
# Five master sun stations and short interim calibration ticks on upper arc.
for i in range(37):
 a=math.radians(154-i*128/36)
 factor=1 if i%9==0 else .31
 a0=1.25+(1-factor)*.102;a1=1.431
 line('Engraved hour station',[(a0*1.78*math.cos(a),a0*math.sin(a),.308),(a1*1.78*math.cos(a),a1*math.sin(a),.308)],.014 if factor==1 else .007,iron)
 if factor==1:
  r=1.19
  disk('Brass daypart stone peg',r*1.78*math.cos(a),r*math.sin(a),.31,.056,.037,gold,16)
for i,label in enumerate(['I','II','III','IV','V']):
 a=math.radians(154-i*32)
 txt('Inlaid station '+label,1.67*1.78*math.cos(a),1.67*math.sin(a),.304,label,.183,iron)
# Lower half: compass-rose small-scale inlay and identifying line; shadow stays above.
for j in range(8):
 a=j*math.pi/4
 length=.22 if j%2==0 else .135
 x,y=0,-1.038
 line('Survey compass spur',[(x+math.cos(a)*.044,y+math.sin(a)*.044,.303),(x+math.cos(a)*length,y+math.sin(a)*length,.303)],.013,tarnish)
ring(0,-1.038,.304,.143,.009,iron)
for sign in (-1,1):
 line('Hand-scribed calibration title rule',[(sign*.37,-1.044,.305),(sign*1.93,-1.044,.305)],.009,iron)
txt('Latitude note',0,-1.48,.301,'E Q U I N O C T I A L',.172,iron)
# Outside decorative brass domed studs on the upper and lower outer land.
for x in (-2.76,2.76):
 for y in (-.73,.73):
  bolt(x,y,.209,.103)
# Sparse inclusions scored into the bed, not a repeated web texture.
for i in range(100):
 x=random.uniform(-2.935,2.935); y=random.uniform(-1.52,1.52)
 if (x/2.935)**2+(y/1.55)**2<.98 and abs(y+.53)>.20 and random.random()>.37:
  line('Quartz inclusion',[(x,y,.301),(x+.019+random.random()*.049,y+.009,.301)],.0035,light)
render('dial')
# Blade is a separate render in the same 7.4-unit coordinates, so its web footprint
# aligns exactly with the dynamic SVG shadow drawn on the sandstone.
setup(888,508,7.4)
box('Cast gnomon shoe',0,-.393,.306,.51,.854,.102,.054,tarnish)
box('Recessed brass shoe facet',0,-.393,.363,.416,.738,.044,.02,gold)
for y in (-.715,-.075):bolt(0,y,.403,.056)
verts=[(-.072,-.59,.384),(-.072,-.018,.384),(-.072,-.30,.949),(.072,-.59,.384),(.072,-.018,.384),(.072,-.30,.949)]
blade=polygon('Triangular calibrated gnomon',verts,[(0,1,2),(5,4,3),(0,3,4,1),(0,2,5,3),(1,4,5,2)],gold)
blade.data.materials.append(tarnish)
blade.data.polygons[3].material_index=1
line('Blackened triangular edge',[(.063,-.584,.401),(.063,-.303,.944),(.063,-.028,.392)],.014,tarnish)
line('Polished raised trailing ridge',[(-.073,-.583,.39),(-.074,-.300,.923),(-.071,-.018,.39)],.011,gold)
render('blade')
# The control stones are smaller versions of the dial, hand-cut with brass stops.
setup(330,151,2.33)
box('Stone front undercut',0,-.034,-.08,2.205,.918,.221,.093,stone)
box('Cut sandstone daypart tab',0,0,.075,2.188,.884,.222,.103,sand)
box('Bronze name pocket',0,-.082,.186,1.914,.479,.035,.017,tarnish)
box('Blued name pocket',0,-.081,.210,1.839,.417,.033,.015,iron)
for sign in (-1,1):
 bolt(sign*1.005,-.105,.200,.061)
 line('Corner strike',[(sign*.957,.313,.191),(sign*.902,.353,.191),(sign*.802,.353,.191)],.011,tarnish)
for x in (-.174,-.087,0,.087,.174):
 line('Thumb register cut',[(x,.269,.191),(x,.347,.191)],.009,tarnish)
render('tab')
