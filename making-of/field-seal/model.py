"""Original Field Seal press geometry and calibrated moving passes.

Run: blender -b -t 6 -P making-of/field-seal/model.py -- /tmp/relic-field-seal
"""
import bpy, random, math, json, sys
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi
from bpy_extras.object_utils import world_to_camera_view

out=Path(sys.argv[sys.argv.index('--')+1])
out.mkdir(parents=True,exist_ok=True)
random.seed(741)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=112
scene.cycles.use_denoising=False
scene.render.resolution_x=900
scene.render.resolution_y=760
scene.render.resolution_percentage=100
scene.render.image_settings.color_mode='RGBA'
scene.render.film_transparent=True
scene.world=bpy.data.worlds.new('Indirect moonlight')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.11,.16,.21,1)
scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.31
scene.view_settings.view_transform='AgX'

def patina(name, shades, scale=4, metal=.68, rough=.37, grain=(1,1,1), dent=.045):
 m=bpy.data.materials.new(name);m.use_nodes=True
 ns=m.node_tree.nodes; ln=m.node_tree.links
 p=ns.get('Principled BSDF'); p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 coords=ns.new('ShaderNodeTexCoord');vec=ns.new('ShaderNodeVectorMath');vec.operation='MULTIPLY';vec.inputs[1].default_value=grain;ln.new(coords.outputs['Object'],vec.inputs[0])
 tex=ns.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=scale;tex.inputs['Detail'].default_value=6
 ln.new(vec.outputs[0],tex.inputs['Vector'])
 ramp=ns.new('ShaderNodeValToRGB');r=ramp.color_ramp;r.elements.remove(r.elements[1]);r.elements[0].position=shades[0][0]
 for i,(a,v) in enumerate(shades):
  e=r.elements[0] if i==0 else r.elements.new(a);e.color=(*v,1)
 ln.new(tex.outputs['Fac'],ramp.inputs[0]);ln.new(ramp.outputs[0],p.inputs['Base Color'])
 fine=ns.new('ShaderNodeTexNoise');fine.inputs['Scale'].default_value=110;fine.inputs['Roughness'].default_value=.64;ln.new(vec.outputs[0],fine.inputs['Vector'])
 bump=ns.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.37;bump.inputs['Distance'].default_value=dent;ln.new(fine.outputs['Fac'],bump.inputs['Height']);ln.new(bump.outputs['Normal'],p.inputs['Normal'])
 return m

iron=patina('Blued iron, rubbed at the corners',[(.19,(.026,.032,.042)),(.46,(.071,.083,.090)),(.74,(.18,.19,.16))],7,.80,.46)
bronze=patina('Hammered brass',[(.19,(.077,.031,.008)),(.46,(.23,.105,.027)),(.76,(.52,.31,.11))],4.2,.84,.29)
wood=patina('Waxed, smoked oak',[(.21,(.018,.009,.005)),(.45,(.073,.031,.017)),(.76,(.25,.128,.058))],3.4,.02,.47,(.8,8,2),.06)
paper=patina('Linen document',[(.2,(.18,.11,.057)),(.57,(.55,.426,.271)),(.82,(.64,.54,.39))],4,0,.72,(1,1,1),.049)
ink=patina('Lamp black',[(.20,(.024,.012,.008)),(.63,(.10,.06,.024))],6,0,.6)
wax=patina('Pressed wine wax',[(.22,(.046,.004,.007)),(.46,(.23,.022,.019)),(.72,(.54,.067,.047))],4,.08,.39,(1,1,1),.017)
impression=patina('Dark groove in wax',[(.21,(.032,.004,.004)),(.65,(.125,.014,.010))],8,.04,.51)
def finish(obj,name,mat,b=0):
 obj.name=name;obj.data.materials.append(mat)
 if b:
  bevel=obj.modifiers.new('Rolled edges','BEVEL');bevel.width=b;bevel.segments=3
  mod=obj.modifiers.new('Balanced normals','WEIGHTED_NORMAL');mod.keep_sharp=True
 return obj

def prism(name,points,z0,z1,mat,b=.04):
 n=len(points);verts=[(x,y,z) for z in [z0,z1] for x,y in points]
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]);mesh.update()
 o=bpy.data.objects.new(name,mesh);scene.collection.objects.link(o);return finish(o,name,mat,b)

def curve(name, floor, mat, depth=.010, close=False):
 c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D';c.resolution_u=6;c.bevel_depth=depth;c.bevel_resolution=2
 s=c.splines.new('POLY');s.points.add(len(floor)-1)
 for k,v in enumerate(floor):s.points[k].co=(*v,1)
 s.use_cyclic_u=close;o=bpy.data.objects.new(name,c);scene.collection.objects.link(o);o.data.materials.append(mat);return o

def ring(name,x,y,z,r,t,mat):
 bpy.ops.mesh.primitive_torus_add(major_segments=64,minor_segments=10,major_radius=r,minor_radius=t,location=(x,y,z))
 o=bpy.context.object
 for p in o.data.polygons:p.use_smooth=True
 return finish(o,name,mat)

def cylinder(name,x,y,z,r,d,mat,vertices=60,b=.018):
 bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=r,depth=d,location=(x,y,z));return finish(bpy.context.object,name,mat,b)


def lift(obj,point):
 obj.location+=Vector(point)
 return obj

base=[(-1.48,-1.13),(1.43,-1.13),(1.68,-.76),(1.55,.73),(1.14,1.03),(-1.28,1.01),(-1.62,.73),(-1.68,-.79)]
prism('Cut oak plank',base,.05,.23,wood,.115)
curve('Beaded front edge',[(-1.44,-1.10,.20),(-.64,-1.11,.19),(.74,-1.11,.20),(1.45,-1.10,.21)],bronze,.015)
for x in [-1.37,1.36]:
 for y in [-.84,.65]:
  cylinder('Dovetailed mounting screw',x,y,.236,.086,.050,bronze,18)
  curve('Slotted head',[(x-.037,y-.037,.261),(x+.037,y+.037,.261)],iron,.010)
# The brass hand device is one true operating frame and a separate carriage.
# Two uprights join the head; their joints and pins are intentionally visible.
for x in [-.87,.86]:
 p=[(x-.18,-.08),(x+.16,-.08),(x+.19,.55),(x-.20,.54)]
 prism('Wrought iron fixed pillar',p,.20,1.51,iron,.07)
 cylinder('Riveted shoe',x,.18,.279,.23,.111,bronze,24)
 ring('Rounded collar on upright',x,.19,1.37,.14,.028,bronze)
head=[(-1.09,-.13),(-.36,-.39),(.39,-.39),(1.02,-.14),(1.11,.22),(.96,.52),(-.95,.52),(-1.10,.30)]
prism('Cast U-yoke lintel',head,1.40,1.65,iron,.079)
curve('Hand-cut ridge',[(x,y,1.666) for x,y in [(a*.925,b*.88) for a,b in head]],bronze,.018,True)
cylinder('Through-bearing collar',0,-.24,1.652,.273,.242,bronze,54,.037)
ring('Carriage guide',0,-.24,1.764,.201,.016,iron)
for x in [-.865,.858]:
 for n in range(6):
  z=.48+n*.129
  curve('Hone-line on front iron',[(x-.094,-.087,z),(x-.031,-.088,z+.055),(x+.09,-.087,z)],bronze,.0059)
  if n in [0,5]:ring('Small headed front pin',x,-.076,z+.032,.028,.009,bronze).rotation_euler[0]=pi/2
doc=[(-1.18,-.81),(.34,-.91),(1.17,-.64),(1.07,.77),(-1.04,.68),(-1.15,.24)]
prism('Ragged document edge',doc,.237,.266,paper,.016)
for j in range(13):
 y=-.75+j*.063
 x=-1.0+random.uniform(-.05,.09); length=random.uniform(.25,.49)
 curve('Handwritten dry ink',[(x+length*i/14,y+.009*sin(i*1.4+j*.7),.270) for i in range(15)],ink,.0032)
for j in range(6):
 x=.79+j*.026
 curve('Fold grain',[(x,-.38,.271),(x+.09,.42,.270)],ink,.0018)
curve('Fine ruling',[(.74,-.65,.270),(.73,.28,.269)],ink,.004)
# Separate rest and sealed wax states, both physically modeled.
fixed=set(scene.objects)
for state,z,rr in [('soft',.325,.204),('pressed',.309,.246)]:
 points=[(rr*(1+.11*sin(i*2*pi/49*7))*cos(i*2*pi/49),-.28+rr*(1+.10*sin(i*2*pi/49*5+.2))*sin(i*2*pi/49)) for i in range(49)]
 before=set(scene.objects)
 prism('Field-waxed puddle: '+state,points,.272,z,wax,.030)
 if state=='pressed':
  curve('Seal imprint roundels',[(.137*cos(i*2*pi/48),-.28+.137*sin(i*2*pi/48),z+.001) for i in range(48)],impression,.008,True)
  curve('Stamped sprig',[(0,-.366,z+.003),(.008,-.224,z+.003)],impression,.009)
  for t in [-1,1]:
   for j in range(3):
    curve('Sprig leaf imprint',[(.005,-.34+j*.039,z+.002),(t*(.049-j*.006),-.315+j*.039,z+.002),(t*.012,-.313+j*.039,z+.002)],impression,.006)
 if state=='soft': soft=set(scene.objects)-before
 else: pressed=set(scene.objects)-before
before=set(scene.objects)
cylinder('Machined steel ram',0,-.28,.86,.125,1.08,iron,44)
cylinder('Rounded bronze stamp rim',0,-.28,.514,.264,.145,bronze,54,.030)
cylinder('Dark stamp face',0,-.28,.443,.222,.056,iron,42,.014)
for i in range(5):ring('Thumb travel index',0,-.28,.63+i*.074,.128,.008,bronze)
ram=set(scene.objects)-before
for obj in ram:obj.location.z+=.16
before=set(scene.objects)
curve('Jointed crank',[(.08,-.24,1.79),(.43,-.26,1.86),(.91,-.24,1.76),(1.23,-.23,1.61)],bronze,.055)
handle=cylinder('Turned walnut grip',1.22,-.21,1.69,.127,.435,wood,40,.043)
handle.rotation_euler[1]=1.17
ring('Small brass pivot',.1,-.24,1.818,.12,.019,iron)
lever=set(scene.objects)-before
all_parts=fixed|soft|pressed|ram|lever
def look(o,point):o.rotation_euler=(Vector(point)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(3.28,-6.1,5.05));cam=bpy.context.object;look(cam,(0,-.04,.72));cam.data.type='ORTHO';cam.data.ortho_scale=5.25;scene.camera=cam
for name,loc,col,w,size in [('Workshop doorway',(-2.6,-4.1,4.4),(1,.76,.52),680,3.7),('Cold rim',(2.8,3.8,4.4),(.51,.72,1.0),490,3.2),('Walnut warmth',(-2.7,2.3,2.4),(1,.52,.26),220,2.4)]:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.color=col;o.data.energy=w;o.data.size=size;look(o,(0,0,.65))
def uv(v):
 p=world_to_camera_view(scene,cam,Vector(v));return [round(p.x,6),round(1-p.y,6)]
(out/'positions.json').write_text(json.dumps({'leverPivot':uv((.09,-.24,1.79)),'grip':uv((1.22,-.21,1.69)),'ramUp':uv((0,-.28,.672)),'ramDown':uv((0,-.28,.420)),'wax':uv((0,-.28,.325))},indent=2)+'\n')
for objs,name in [(fixed,'press'),(soft,'wax-soft'),(pressed,'wax-pressed'),(ram,'ram'),(lever,'lever')]:
 if len(sys.argv)>sys.argv.index('--')+2 and sys.argv[-1]!=name: continue
 for o in all_parts:o.hide_render=o not in objs
 scene.render.filepath=str(out/(name+'.png'))
 bpy.ops.render.render(write_still=True)
