"""Original Archivist’s Index bronze body and sliding lens.

Run: blender -b -t 6 -P making-of/archivists-index/model.py -- /tmp/relic-archivists-index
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
scene.cycles.samples=92
scene.cycles.use_denoising=False
scene.render.resolution_x=900
scene.render.resolution_y=648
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




dark=patina('Fine, dark slate leather',[(.19,(.014,.023,.022)),(.45,(.035,.073,.054)),(.80,(.084,.132,.101))],5,0,.67,(1.4,3,1),.024)
edges=[(-2.27,-.87),(-2.10,-1.32),(2.15,-1.28),(2.32,-.96),(2.26,1.05),(1.94,1.29),(-2.10,1.23),(-2.29,.83)]
prism('Walnut crossgrain case',edges,.04,.21,wood,.12)
prism('Inset forest leather',[(x*.927,y*.918) for x,y in edges],.203,.249,dark,.065)
curve('Raised stitched leather lip',[(x*.945,y*.925,.256) for x,y in edges],bronze,.018,True)
for i in range(38):
 x=-1.95+i*.106
 for side in [-1,1]:
  y=side*(1.04+.03*sin(i*.38))
  curve('Angled linen stitch',[(x,y,.257),(x+.040,y+.017,.253)],paper,.0057)
for x,y in [(-1.98,-.96),(1.99,-.89),(-1.98,.95),(1.98,.94)]:
 cylinder('Brass corner tack',x,y,.267,.073,.046,bronze,18)
 curve('Dark rivet kerf',[(x-.034,y-.022,.293),(x+.033,y+.016,.293)],iron,.006)
def panel(name,x,y,w,h,z,mat):
 pts=[(x-w+h*.14,y-h),(x+w-h*.14,y-h),(x+w,y-h*.74),(x+w,y+h*.74),(x+w-h*.14,y+h),(x-w+h*.14,y+h),(x-w,y+h*.74),(x-w,y-h*.74)]
 return prism(name,pts,z,z+.034,mat,.024)
# Raised glass rails: very slight irregularities are intentionally kept.
for side in [-1,1]:
 x=side*1.68
 curve('Polished bronze index rail',[(x,-.92,.353),(x+.025,-.64,.359),(x+.009,.10,.355),(x,.86,.355)],bronze,.037)
 curve('Burnished rail edge',[(x+.012,-.90,.382),(x+.024,.1,.382),(x+.012,.84,.382)],bronze,.010)
for i in range(5):
 y=.57-i*.294
 panel('Waxed sleeve',0,y,1.545,.136,.265,paper)
 for j in range(9):
  x=-1.46+j*.32+random.uniform(-.03,.03)
  curve('Previous indexing marks',[(x,y-.099,.303),(x+.014,y-.080,.303)],ink,.0039)
 for side in [-1,1]:
  x=side*1.493
  cylinder('Sleeve tack',x,y,.30,.020,.025,bronze,12,.002)
panel('Engraved search-slot collar',0,.971,1.507,.123,.255,bronze)
panel('Recessed search slot',0,.971,1.447,.081,.280,iron)
fixed=set(scene.objects)
# The reading lens is a thin moving rectangular brass yoke.
from_x,to_x=-1.72,1.72
for side in [-1,1]:
 x=side*1.68
 panel('Index lens riding shoe',x,0,.083,.134,.349,bronze)
 cylinder('Crown on the reading lens',x,0,.40,.033,.035,iron,17,.008)
for side in [-1,1]:
 y=side*.142
 curve('Reading lens edge',[(from_x+.05,y,.375),(from_x+.13,y+.009,.377),(-.58,y,.378),(.57,y-.003,.376),(to_x-.13,y+.005,.375),(to_x-.05,y,.375)],bronze,.013)
glass=set(scene.objects)-fixed
def look(o,point):o.rotation_euler=(Vector(point)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-.78,8.4));cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=5.23;scene.camera=cam;look(cam,(0,-.04,.3))
for name,loc,col,w,size in [('Amber desk light',(-2.4,-4.2,5.6),(1,.79,.55),815,3.4),('Cold archive window',(3.2,2.1,5.2),(.52,.73,1),560,3.8),('Glancing side',(-1.8,1.9,3.3),(1,.61,.23),162,1.7)]:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.color=col;o.data.energy=w;o.data.size=size;look(o,(0,0,.2))
def uv(v):
 p=world_to_camera_view(scene,cam,Vector(v));return [round(p.x,6),round(1-p.y,6)]
(out/'positions.json').write_text(json.dumps({'rows':[uv((0,.57-i*.294,.305)) for i in range(5)],'slot':uv((0,.971,.35)),'lens':uv((0,0,.373))},indent=2)+'\n')
for objs,name in [(fixed,'index'),(glass,'lens')]:
 for o in fixed|glass:o.hide_render=o not in objs
 scene.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True)
