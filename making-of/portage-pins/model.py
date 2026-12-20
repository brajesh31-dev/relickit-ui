"""Generate original cartographic instrument and relief route tiles with Blender/Cycles.
blender -b -t 4 --python making-of/portage-pins/model.py -- /tmp/portage-render
"""
import math, random, sys
from pathlib import Path
import bpy
from mathutils import Vector
random.seed(1288)
out=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else Path('/tmp/portage-render')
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
setup(900,436,7.9)
box('Cherry carcass',0,0,0,7.72,3.63,.36,.16,wood)
box('Lifted perimeter bronze',0,0,.161,7.55,3.45,.13,.06,rim)
box('Skived leather bed',0,0,.214,7.41,3.31,.105,.051,leather)
for x in (-3.53,3.53):
 for y in (-1.51,1.51): bolt(x,y,.29,.092)
for j in range(58):
 x=(j-28.5)*.1175
 for y in (-1.46,1.46):
  line('Hand-sewn saddle stitch',[(x,y-.013,.269),(x+.052,y+.013,.269)],.009,thread)
for j in range(22):
 y=(j-10.5)*.121
 for x in (-3.47,3.47):
  line('Hand-sewn saddle stitch',[(x-.013,y,.269),(x+.013,y+.051,.269)],.009,thread)
for x in (-2.36,0,2.36):
 box('Recess frame',x,-.03,.259,2.04,2.32,.046,.021,rim)
 box('Recess dark lining',x,-.03,.282,1.96,2.24,.027,.013,leather)
 for a in (-1,1):
  for b in (-1,1):
   line('Registration corner',[(x+a*.93,-.03+b*.88,.303),(x+a*.93,-.03+b*1.05,.303),(x+a*.77,-.03+b*1.05,.303)],.012,metal)
render('board')
for i in range(3):
 setup(464,540,2.13,.048)
 ink=inks[i]
 box('Laminated route card base',0,0,.04,1.78,1.92,.11,.048,rim)
 box('Cut card',0,0,.095,1.735,1.875,.09,.042,cream,[-.008,.006,-.003][i])
 for rr in (.78,.748):
  line('Printed neatline',[(-rr,-.86,.142),(rr,-.86,.142),(rr,.86,.142),(-rr,.86,.142),(-rr,-.86,.142)],.006,ink)
 for j in range(7):
  row=[]
  for k in range(41):
   x=-.72+k*.036
   y=-.40+j*.156+.093*math.sin(x*5+i+j*.24)+.028*math.sin(x*11+j)
   row.append((x,y,.145))
  line('Raised topographic contour',row,.007,ink)
 nodes=[(-.57,-.37),(-.34,-.17),(-.16,-.29),(.06,-.01),(.38,.11),(.55,.37)]
 for j,(x,y) in enumerate(nodes):
  if i==1: x=-x
  if i==2: y=.06-y
  nodes[j]=(x,y)
 line('Inlaid route line',[(x,y,.164) for x,y in nodes],.022,rim)
 for x,y in nodes: disk('Survey point',x,y,.166,.034,.026,etch,16)
 disk('Pin collar',0,.63,.17,.235,.064,rim)
 disk('Domed brass drawing pin',0,.63,.233,.194,.108,metal,12)
 ring(0,.63,.295,.124,.013,rim)
 line('Lift arrow',[(0,.709,.296),(.064,.622,.296),(.022,.622,.296),(.022,.573,.296),(-.022,.573,.296),(-.022,.622,.296),(-.064,.622,.296),(0,.709,.296)],.009,rim)
 render(f'tile-{i}')
