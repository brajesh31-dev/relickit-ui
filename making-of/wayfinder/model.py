"""RelicKit Wayfinder. Render the original solid-metal instrument in two passes.

Use Blender 4.3+: blender -b -t 5 -P making-of/wayfinder/model.py -- /tmp/wayfinder-render
The body and needle share exactly the same framing and lighting.
"""
import bpy, math, random, sys, json
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from math import sin,cos,pi

out=Path(sys.argv[sys.argv.index('--')+1]); out.mkdir(parents=True,exist_ok=True)
random.seed(2187)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'; scene.cycles.samples=160; scene.cycles.use_denoising=False
scene.render.resolution_x=950;scene.render.resolution_y=692;scene.render.resolution_percentage=100
scene.render.image_settings.color_mode='RGBA'; scene.render.film_transparent=True
scene.view_settings.view_transform='AgX'
scene.world=bpy.data.worlds.new('Blue forge bounce');scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.16,.19,.23,1)
scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.34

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
bronze=patina('Red bronze / exposed ridges',[(.23,(.033,.021,.009)),(.45,(.16,.074,.026)),(.62,(.40,.231,.086)),(.76,(.61,.39,.168))],3.7,.81,.29)
gold=patina('Polished brass inlay',[(.24,(.19,.084,.024)),(.53,(.50,.32,.126)),(.72,(.76,.60,.31))],3.8,.86,.23)
iron=patina('Blue-black cast iron',[(.18,(.020,.027,.030)),(.50,(.035,.048,.052)),(.76,(.094,.117,.116))],5,.79,.47)
wood=patina('Smoked walnut figured grain',[(.22,(.018,.008,.004)),(.42,(.069,.023,.007)),(.58,(.17,.064,.021)),(.79,(.33,.16,.065))],3.1,.04,.49,(.68,9,2),.08)
map_=patina('Water-stained goat parchment',[(.21,(.11,.065,.029)),(.45,(.30,.201,.105)),(.62,(.51,.38,.213)),(.83,(.64,.53,.31))],3.6,0,.79,(1,1,1),.027)
ink=patina('Carbon engraving',[(.1,(.016,.010,.004)),(.7,(.078,.044,.012))],9,.1,.72)
ruby=patina('Old garnet',[(.2,(.035,.016,.012)),(.7,(.258,.085,.043))],4,.34,.27)
green=patina('Forest glass',[(.2,(.013,.040,.034)),(.7,(.079,.258,.145))],4,.24,.26)
blue=patina('Slate glass',[(.2,(.014,.036,.061)),(.7,(.045,.22,.29))],4,.3,.25)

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

def routept(a,r,z=.49):
 t=math.radians(a);return (sin(t)*r,.12+cos(t)*r,z)

outer=[(-2.16,-.64),(-1.83,-1.37),(1.78,-1.37),(2.16,-.67),(1.97,.83),(1.55,1.38),(-1.55,1.38),(-1.97,.83)]
def scaled(points,f):
 return [(x*f,y*f) for x,y in points]
prism('Cast base',outer,.05,.25,iron,.10)
prism('Hand-cut instrument case',scaled(outer,.993),.22,.41,wood,.097)
prism('Counterbored iron face',scaled(outer,.904),.38,.468,iron,.068)
curve('Beading: irregular perimeter',[(x,y,.48) for x,y in scaled(outer,.924)],bronze,.023,True)
curve('Beading: hairline accent',[(x,y,.485) for x,y in scaled(outer,.915)],gold,.005,True)
# Parchment arc inset; it is physically below the cast pivot and windows.
prism('Parchment lip',scaled(outer,.786),.46,.485,bronze,.035)
prism('Old survey plate',scaled(outer,.757),.477,.491,map_,.016)
def words(text,x,y,size,mat=ink):
 c=bpy.data.curves.new(text,'FONT');c.body=text;c.align_x='CENTER';c.size=size;c.space_character=1.35
 o=bpy.data.objects.new(text,c);scene.collection.objects.link(o);o.location=(x,y,.499);c.materials.append(mat)
 return o
# Inked rivers and contour lines sit under the inset seals and raised pointer.
# Landmarks are asymmetric, drawn around an imagined watershed rather than mirrored glyphs.
water=patina('Oxidised blue survey ink',[(.23,(.019,.045,.048)),(.70,(.041,.120,.120))],7,.07,.67)
river=[]
for i in range(80):
 t=i/79;x=-1.31+2.60*t;y=-.42+.16*sin(t*9-1)+.085*cos(t*17+.6)-.18*t
 river.append((x,y,.497))
curve('Snaking river from the old map',river,water,.016)
for k in [-1,1]:
 curve('Faint surveyed river bank',[(x,y+k*(.029+.012*sin(i*.31)),z) for i,(x,y,z) in enumerate(river)],water,.003)
for q,(x0,y0,rx,ry,rad) in enumerate([(-.96,-.04,.39,.26,1.23),(.88,.09,.38,.24,-.60),(.47,-.77,.40,.11,-.17)]):
 for j in range(7):
  z=[];f=.36+j*.106
  for i in range(52):
   a=i*2*pi/52; rag=1+.13*sin(a*4+q)+.055*cos(a*7+j*.25)
   x,y=rx*cos(a)*f*rag,ry*sin(a)*f*rag
   z.append((x0+x*cos(rad)-y*sin(rad),y0+x*sin(rad)+y*cos(rad),.496))
  curve('Hill surveyed contour',z,ink,.0031 if j%3 else .005,True)
for side,x0,y0 in [(0,-.96,-.56),(1,1.14,-.73),(2,-.70,.65)]:
 for i in range(9):
  x=x0+random.uniform(-.18,.18); y=y0+random.uniform(-.10,.12); h=random.uniform(.022,.061)
  curve('Engraved spruce',[(x-.012,y,.497),(x,y+h,.497),(x+.013,y,.497),(x-.010,y,.497)],water,.003)
for i in range(26):
 x=random.uniform(.46,1.35); y=random.uniform(-.15,.66);w=random.uniform(.016,.065)
 if (x-.94)**2+(y-.36)**2>.07:
  curve('Terrain hatch',[(x,y,.494),(x+w,y+.017,.494)],ink,.0019)
words('Reedmere',-.93,-.80,.11)
words('High Cairn',-.54,.72,.096)
words('Lantern Ford',1.02,-.35,.087)
curve('Thin datum beneath lettering',[(-.36,-.84,.5),(.35,-.84,.5)],bronze,.010)
words('SURVEY  III',0,-.96,.103)
for x,y in [(1.61,1.10),(-1.61,1.10),(1.67,-1.07),(-1.67,-1.07),(1.85,.15),(-1.85,.15)]:
 cy=cylinder('Riveted flange',x,y,.492,.073,.044,bronze,18)
 curve('File mark across head',[(x-.039,y-.012,.515),(x+.039,y+.012,.515)],iron,.008)
for j in range(60):
 a=2*pi*j/60
 curve('Engraved edge notch',[(sin(a)*.60,.12+cos(a)*.60,.505),(sin(a)*(.65 if j%5==0 else .633),.12+cos(a)*(.65 if j%5==0 else .633),.505)],ink,.008 if j%5==0 else .004)
for i,a in enumerate([-62,0,62]):
 x,y,_=routept(a,1.075)
 path=[routept(a+6*sin(j*.92+i*.7),r,.498) for j,r in enumerate([.32,.44,.53,.63,.77,.90,1.0])]
 curve('Original ink route',path,ink,.009)
 cylinder('Bezel seat',x,y,.526,.149,.085,iron,36)
 ring('Raised brass bezel',x,y,.579,.115,.026,bronze)
 ring('Burnished edge',x,y,.592,.084,.007,gold)
 cylinder('Hand-cut enamel seal',x,y,.572,.078,.065,[green,blue,ruby][i],8,b=.009)
 # Different stamps: bridge bars, tower diamond, three dots.
 if i==0:
  for d in [-.027,.027]:curve('Bridge etch',[(x-.043,y+d,.609),(x+.043,y+d,.609)],gold,.008)
 elif i==1:
  curve('Cairn etch',[(x-.049,y,.609),(x,y+.05,.609),(x+.049,y,.609),(x,y-.05,.609)],gold,.008,True)
 else:
  for d in [-.036,0,.036]:cylinder('Lantern etch',x+d,y,.609,.007,.007,gold,12,b=.002)
cylinder('Shouldered bearing',0,.12,.535,.225,.105,iron)
ring('Bearing face',0,.12,.582,.164,.035,bronze)
ring('Scribed face',0,.12,.596,.126,.006,gold)
# Render the finger lever in a separate layer at the zero-angle detent.
body=set(scene.objects)
prism('Needle: cast shank',[(-.093,-.30),(.093,-.30),(.103,.07),(.106,.60),(0,.923),(-.106,.60),(-.103,.07)],.607,.659,bronze,.024)
curve('Needle: hand-burnished ridge',[(0,.02,.673),(0,.50,.673),(0,.887,.669)],gold,.018)
cylinder('Needle: thumb crown',0,.12,.71,.130,.126,bronze,48,.035)
ring('Knurled crown band',0,.12,.752,.112,.019,gold)
for j in range(18):
 a=j*pi/9;x,y=.121*cos(a),.12+.121*sin(a)
 curve('Cut thumb grip',[(x,y,.717),(x,y,.748)],iron,.004)
cylinder('Small crown rivet',0,.12,.779,.057,.040,ruby,12,.013)
needle=set(scene.objects)-body

def look(o,point):o.rotation_euler=(Vector(point)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-1.55,8.4));camera=bpy.context.object;look(camera,(0,0,.35));camera.data.type='ORTHO';camera.data.ortho_scale=5.10;scene.camera=camera
for name,loc,color,power,size in [
 ('Warm open door',(-3.2,-3.8,6.2),(1,.76,.47),690,4.1),
 ('Cold sky above',(2.8,1.8,5.5),(.48,.74,1),475,3.4),
 ('Warm relight rim',(-2.7,3,2.2),(1,.61,.29),255,2.7)]:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.color=color;o.data.energy=power;o.data.shape='DISK';o.data.size=size;look(o,(0,0,.25))

def uv(world):
 p=world_to_camera_view(scene,camera,Vector(world));return [round(p.x,6),round(1-p.y,6)]
meta={'pivot':uv((0,.12,.68)),'seals':[uv(routept(a,1.075,.61)) for a in [-62,0,62]],
      'routes':[[uv(routept(a+6*sin(j*.92+i*.7),r,.50)) for j,r in enumerate([.32,.44,.53,.63,.77,.90,1.0])] for i,a in enumerate([-62,0,62])]}
(out/'positions.json').write_text(json.dumps(meta,indent=2)+'\n')
for objs,path in [(needle,'body'),(body,'needle')]:
 for o in body|needle:o.hide_render=o in objs
 scene.render.filepath=str(out/(path+'.png'))
 bpy.ops.render.render(write_still=True)
