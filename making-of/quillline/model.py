"""Original Quillline letter tray, gall ink and original quill.

Run: blender -b -t 6 -P making-of/quillline/model.py -- /tmp/relic-quillline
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
scene.cycles.samples=96
scene.cycles.use_denoising=False
scene.render.resolution_x=900
scene.render.resolution_y=686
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




dark=patina('Iron-gall stain',[(.17,(.008,.012,.019)),(.51,(.025,.039,.057)),(.73,(.079,.09,.078))],9,.12,.49)
ceramic=patina('Smoke-crackled ink jar',[(.16,(.021,.038,.041)),(.46,(.06,.14,.138)),(.71,(.149,.248,.20))],9,.16,.33)
feather=patina('Comb-marked blue raven-feather enamel',[(.15,(.022,.030,.038)),(.46,(.061,.10,.12)),(.75,(.145,.224,.239))],10,.19,.53,(1,9,6),.016)
bone=patina('Cut bone haft',[(.2,(.10,.061,.029)),(.42,(.218,.151,.08)),(.73,(.60,.46,.26))],7,.035,.45)
tray=[(-2.22,-.78),(-1.95,-1.21),(1.70,-1.24),(2.11,-1.00),(2.26,.65),(2.03,1.14),(-1.84,1.16),(-2.19,.88)]
prism('Pressed dark walnut writing tray',tray,.02,.23,wood,.12)
prism('Hammered inset sheet',[(x*.915,y*.88) for x,y in tray],.225,.292,iron,.067)
curve('Asymmetric copper lip',[(x*.943,y*.928,.296) for x,y in tray],bronze,.024,True)
for x,y in [(-1.98,-.79),(-1.85,1.01),(1.91,.89),(1.79,-.94)]:
 cylinder('Well-worn corner screw',x,y,.314,.075,.048,bronze,18)
 curve('Small chisel slot',[(x-.034,y-.020,.340),(x+.034,y+.017,.339)],dark,.008)
letter=[(-1.71,-.79),(.82,-.83),(1.06,-.52),(.99,.58),(.82,.79),(-1.56,.82),(-1.74,.56)]
prism('Support for the dispatch sheet',[(x*1.02,y*1.03) for x,y in letter],.289,.326,bronze,.040)
prism('Pressed rag paper',letter,.325,.354,paper,.015)
for i in range(12):
 y=-.58+i*.106
 curve('Old letter ruling',[(-1.55,y,.359),(-.95,y+.006,.360),(-.32,y+.003,.359),(.71,y-.003,.359)],ink,.0027)
for x,y in [(-1.56,-.68),(.85,-.56),(.82,.62),(-1.55,.68)]:
 prism('Copper sheet pin',[(x-.049,y-.047),(x+.059,y-.048),(x+.075,y+.030),(x-.054,y+.038)],.35,.397,bronze,.013)
x,y=1.55,.42
cylinder('Dark salt-glazed ink cask',x,y,.378,.284,.241,ceramic,56,.055)
ring('Uneven ceramic rim',x,y,.52,.232,.034,ceramic)
ring('Brass rim catchlight',x,y,.545,.202,.011,bronze)
cylinder('Settled ink',x,y,.514,.198,.021,dark,64,.008)
for k in range(23):
 a=k*2*pi/23
 curve('Ceramic hand tooling',[(x+.281*cos(a),y+.281*sin(a),.33),(x+.285*cos(a+.04),y+.285*sin(a+.04),.436)],ceramic,.0048)
body=set(scene.objects)
# The pen lives in a separate camera plate, pivoted at the nib. Each barb
# attaches to the tapered spine and bends with its own offset.
def quill(t,v=0):
 return (.61+1.18*t-.30*v, -.47+1.19*t+.45*v, .45+.17*t+.047*sin(t*pi)*v)
curve('Original tapered shaft',[quill(i/36) for i in range(37)],bone,.025)
curve('Fine shaft highlight',[tuple([x,y,z+.025]) for x,y,z in [quill(i/25) for i in range(26)]],bronze,.007)
for j in range(28):
 t=.22+j*.026
 for side in [-1,1]:
  v=(.06+sin((t-.15)*pi)*.31)*side*(1.04 if side>0 else .73)
  curve('Feather barb',[quill(t,0),quill(min(1,t+.052),v*.44),quill(min(1,t+.098),v*.88),quill(min(1,t+.14),v)],feather,.011)
curve('Ink nib tip',[(.59,-.493,.433),(.622,-.457,.452),(.705,-.390,.478)],dark,.026)
quillParts=set(scene.objects)-body
def look(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(.11,-.92,8.25));cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=5.18;scene.camera=cam;look(cam,(0,-.04,.28))
for name,p,c,w,size in [('Gate candle',(-2.3,-4.0,5.4),(1,.75,.48),825,4.1),('Archive light',(3.3,1.4,5.5),(.51,.73,1),590,4),('Copper glint',(-2.4,2.8,3.3),(1,.58,.23),214,2.7)]:
 bpy.ops.object.light_add(type='AREA',location=p);o=bpy.context.object;o.name=name;o.data.color=c;o.data.energy=w;o.data.size=size;look(o,(0,0,.32))
def uv(p):
 q=world_to_camera_view(scene,cam,Vector(p));return [round(q.x,6),round(1-q.y,6)]
(out/'positions.json').write_text(json.dumps({'nib':uv((.60,-.49,.445)),'ink':uv((1.55,.42,.53)),'areaTopLeft':uv((-1.54,.65,.359)),'areaBottomRight':uv((.68,-.66,.359))},indent=2)+'\n')
for group,name in [(body,'desk'),(quillParts,'quill')]:
 for o in body|quillParts:o.hide_render=o not in group
 scene.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True)
