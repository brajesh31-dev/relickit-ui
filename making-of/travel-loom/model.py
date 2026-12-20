"""Original Travel Loom walnut frame, heddles and warp.

Run: blender -b -t 6 -P making-of/travel-loom/model.py -- /tmp/relic-travel-loom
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
scene.cycles.samples=116
scene.cycles.use_denoising=False
scene.render.resolution_x=900
scene.render.resolution_y=663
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



linen=patina('Unbleached linen yarn',[(.16,(.16,.103,.049)),(.51,(.47,.37,.216)),(.82,(.68,.589,.403))],12,0,.76,(1,3,2),.015)
ivory=patina('Old antler label',[(.18,(.13,.084,.046)),(.6,(.63,.529,.36))],7,0,.61)
dyed=[
 patina('Juniper-dyed silk',[(.15,(.016,.048,.033)),(.65,(.156,.36,.196))],10,.02,.68),
 patina('Woad-dyed silk',[(.15,(.020,.055,.104)),(.65,(.16,.30,.49))],10,.03,.65),
 patina('Madder-dyed silk',[(.15,(.082,.025,.017)),(.65,(.41,.16,.096))],10,.03,.72)]
def box(name,x,y,dx,dy,z1,z2,mat,b=.05):
 return prism(name,[(x-dx,y-dy),(x+dx,y-dy),(x+dx,y+dy),(x-dx,y+dy)],z1,z2,mat,b)

# Travel loom: saddle-worn walnut with two removable heddle bars and three
# vertically staggered shuttle cradles carved into the right upright.
outer=[(-2.06,-.83),(-1.77,-1.27),(1.97,-1.17),(2.19,-.84),(2.12,.87),(1.83,1.14),(-1.91,1.10),(-2.1,.77)]
prism('Hand-hewn base',outer,.03,.21,wood,.11)
box('Blackened fell support',-.16,-.03,1.43,.82,.185,.238,iron,.11)
box('Walnut lower beam',-.26,-.84,1.42,.139,.23,.40,wood,.074)
box('Walnut upper beam',-.26,.77,1.42,.139,.23,.48,wood,.074)
box('Left peg rail',-1.63,-.02,.13,.86,.25,.43,wood,.06)
box('Slotted shuttle rail',1.73,-.03,.24,.89,.20,.42,wood,.081)
for x in [-1.57,1.02]:
 for y in [-.88,.79]:
  cylinder('Corner peen',x,y,.45,.059,.041,bronze,18)
  curve('Brass screw cut',[(x-.033,y-.012,.474),(x+.033,y+.012,.474)],iron,.008)
# Tensioned warp, not a texture: each strand is built from a raised geometric curve.
for i in range(45):
 x=-1.36+i*.056;y1=-.74;y2=.68
 curve('Warp thread',[(x,y1,.432),(x+.003*sin(i),-.27,.365),(x-.006*sin(i),.28,.351),(x,y2,.428)],linen,random.uniform(.008,.011))
 if i%3==0:
  curve('Warp loops around the crossbar',[(x,-.92,.407),(x,-.889,.446),(x,-.84,.442),(x,-.74,.432)],linen,.011)
  curve('Warp loop above the heddle',[(x,.68,.427),(x,.76,.505),(x,.837,.496),(x,.88,.448)],linen,.011)
# A woven starting selvage at the lowest edge has alternating over/under height.
for j in range(5):
 y=-.705+j*.027
 curve('Woven start edge',[(-1.37+i*.055,y,.421+(.012 if (i+j)%2 else .0)) for i in range(46)],linen,.012)
for j in range(13):
 x=-1.27+j*.173
 curve('Brass bar inlay',[(x-.032,-.91,.412),(x,-.874,.423),(x+.031,-.91,.412)],bronze,.006)
 for side in [-1,1]:
  curve('Heddle filemarks',[(x-.023,side*.81,.48),(x+.016,side*.83,.48)],ink,.003)
rows=[.44,-.043,-.50]
shuttles=[]
for n,y in enumerate(rows):
 x=1.66
 box('Brass cradle',x,y,.265,.13,.435,.51,bronze,.04)
 box('Cradle interior',x,y,.209,.091,.49,.523,iron,.022)
 before=set(scene.objects)
 # A detachable shuttle with a slotted wrap, material and beveled wooden horns.
 pts=[(x-.217,y),(x-.10,y+.066),(x+.120,y+.065),(x+.215,y),(x+.100,y-.066),(x-.12,y-.065)]
 prism('Saddle shuttle',pts,.52,.59,ivory,.025)
 box('Dyed silk wound on the shuttle',x,y,.076,.058,.579,.63,dyed[n],.015)
 for j in range(7):
  k=x-.061+j*.020
  curve('Loop on silk spool',[(k,y-.053,.613),(k+.008,y,.637),(k+.010,y+.053,.614)],dyed[n],.011)
 shuttles.append(set(scene.objects)-before)
# Signature carved into uncoated walnut at the top.
for i in range(7):
 a=-.24+i*.083
 curve('Half diamond maker sign',[(a,.92,.216),(a+.041,.973,.216),(a+.08,.92,.216)],bronze,.004)
frame=set(scene.objects)-set.union(*shuttles)
bpy.ops.object.camera_add(location=(.3,-2.45,7.90));cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=5.1;scene.camera=cam
def look(o,point):
 o.rotation_euler=(Vector(point)-o.location).to_track_quat('-Z','Y').to_euler()
look(cam,(0,-.02,.29))
for name,loc,col,w,size in [('Warm workshop',(-2.1,-3.8,5.8),(1,.74,.52),800,4),('Slate fill',(3.7,1.7,5.9),(.48,.72,1),560,4),('Metal rim',(-2.6,2.5,3.8),(1,.61,.28),324,3.1)]:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.color=col;o.data.energy=w;o.data.size=size;look(o,(0,0,.5))
def uv(v):
 p=world_to_camera_view(scene,cam,Vector(v));return [round(p.x,6),round(1-p.y,6)]
meta={'shuttles':[uv((1.66,y,.608)) for y in rows],
'rows':[[uv((-1.38,y-.005,.428)),uv((-.48,y+.02,.415)),uv((.45,y-.015,.424)),uv((1.14,y,.425))] for y in rows],
'corners':[[uv((-1.39,y+.032,.394)),uv((1.13,y+.034,.394)),uv((1.13,y-.034,.394)),uv((-1.39,y-.034,.394))] for y in rows]}
(out/'positions.json').write_text(json.dumps(meta,indent=2)+'\n')
for visible,name in [(frame,'loom'), *[(part,'shuttle-'+str(i)) for i,part in enumerate(shuttles)]]:
 for obj in frame|set.union(*shuttles):obj.hide_render=obj not in visible
 scene.render.filepath=str(out/(name+'.png'))
 bpy.ops.render.render(write_still=True)
