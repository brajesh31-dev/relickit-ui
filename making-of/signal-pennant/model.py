"""Original Signal Pennant stand, cord and hand-sewn flag.

Run: blender -b -t 6 -P making-of/signal-pennant/model.py -- /tmp/relic-signal-pennant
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
scene.render.resolution_y=765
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




textile=patina('Hand-dyed juniper linen',[(.16,(.022,.058,.043)),(.49,(.060,.19,.129)),(.76,(.149,.34,.239))],8,0,.88,(1,12,1),.018)
thread=patina('Leaf gold stitching',[(.20,(.23,.123,.041)),(.70,(.71,.51,.205))],12,.18,.63)
line=patina('Flax rope rubbed by use',[(.19,(.13,.076,.029)),(.64,(.47,.33,.14))],14,0,.87,(4,8,3),.037)
wax=patina('Burred red-clay cord handle',[(.12,(.063,.012,.007)),(.73,(.34,.081,.042))],7,.10,.65)
base=[(-1.92,-.75),(-1.73,-.97),(1.62,-.91),(1.82,-.67),(1.68,.42),(-1.72,.49)]
prism('Rough ash ballast platform',base,.05,.23,wood,.10)
curve('Cast front rail',[(x,y,.239) for x,y in base[:4]],bronze,.022)
for x,y in [(-1.65,-.68),(1.54,-.66),(-1.57,.30),(1.53,.27)]:
 cylinder('Rounded screws in ballast',x,y,.242,.069,.042,bronze,18)
 curve('Milled screw slots',[(x-.029,y-.01,.265),(x+.030,y+.011,.265)],iron,.008)
cylinder('Layered casting pedestal',-1.03,-.15,.294,.34,.13,iron,38,.037)
ring('Brass seam around pedestal',-1.03,-.15,.366,.25,.020,bronze)
cylinder('Cut walnut pole',-1.03,-.15,1.39,.108,2.21,wood,44,.025)
for z in [.55,1.02,1.56,2.18]:
 cylinder('Crimped brass hoop',-1.03,-.15,z,.124,.051,bronze,34,.011)
ring('Head collar',-1.03,-.15,2.46,.177,.041,bronze)
cylinder('Pulley bracket',-1.03,-.15,2.50,.14,.137,iron,42,.02)
for j in range(28):
 a=j*pi/14
 curve('Flax twist on halyard', [(-1.43+.019*cos(a),-.36+.019*sin(a),.65+j*.057),(-1.43+.025*cos(a+.48),-.36+.025*sin(a+.48),.687+j*.057)],line,.010)
curve('Halyard from eye through pulley to cleat',[(-.91,-.15,2.29),(-.93,-.20,2.46),(-1.05,-.23,2.58),(-1.29,-.30,2.47),(-1.43,-.36,2.21),(-1.43,-.36,.59)],line,.023)
for x,z in [(-.90,2.29),(-.91,1.73),(-.93,.77)]:
 c=cylinder('Small brass grommet',x,-.19,z,.036,.072,bronze,22,.006)
 c.rotation_euler[0]=pi/2
body=set(scene.objects)
# Cloth has a real varying normal, a sewn hem and a scalloped, non-emblematic edge.
nx,ny=53,30
def cloth(u,v):
 x=-.89+2.32*u-.19*(sin(v*pi)**1.8)*(u**10)
 return x,-.23+.074*sin(u*4*pi-v*.8)*(u**.85)+.041*u*sin(v*4.1),2.30-.89*v-.115*u*u+.10*sin(6.7*u)*u
verts=[cloth(i/(nx-1),j/(ny-1)) for j in range(ny) for i in range(nx)]
faces=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]
mesh=bpy.data.meshes.new('Tensioned linen sail')
mesh.from_pydata(verts,[],faces);mesh.update()
flag=bpy.data.objects.new('Cloth under lateral tension',mesh);scene.collection.objects.link(flag)
flag.data.materials.append(textile)
for f in mesh.polygons:f.use_smooth=True
mod=flag.modifiers.new('Linen edge thickness','SOLIDIFY');mod.thickness=.006
for v in [.048,.94]:
 curve('Stitched selvage',[(x,y-.013,z) for x,y,z in (cloth(i/65,v) for i in range(66))],thread,.008)
for u in [.038,.978]:
 curve('Closed hem seam',[(x,y-.015,z) for x,y,z in (cloth(u,i/45) for i in range(46))],thread,.006)
# Original wheat emblem on the cloth. Not a real-world flag or movie emblem.
for side in [-1,1]:
 for j in range(5):
  v=.36+j*.063
  samples=[(.49,v+.065),(.49+side*.064,v+.012),(.49+side*.016,v+.033),(.49,v+.065)]
  curve('Embroidered wheat grain',[(x,y-.018,z) for x,y,z in (cloth(u,v) for u,v in samples)],thread,.008)
curve('Sewn wheat stalk',[(x,y-.018,z) for x,y,z in (cloth(.49,v) for v in [.30,.43,.60,.73])],thread,.014)
clothParts=set(scene.objects)-body
before=set(scene.objects)
cylinder('Red clay pull bead',-1.43,-.36,.72,.099,.174,wax,24,.041)
for j in range(8):
 a=2*pi*j/8
 curve('Handle incised rib',[(-1.43+.091*cos(a),-.36+.091*sin(a),.66),(-1.43+.093*cos(a),-.36+.093*sin(a),.78)],line,.004)
bead=set(scene.objects)-before
def look(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(.37,-7.6,3.86));cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=5.02;scene.camera=cam;look(cam,(0,-.08,1.39))
for name,p,c,w,size in [('Amber vestibule',(-3.1,-4.2,5.5),(1,.76,.46),870,4),('Silver side',(3.4,1.8,4.3),(.51,.73,1),620,4),('Brass edge',(-2.2,2.6,4),(1,.57,.24),210,2.7)]:
 bpy.ops.object.light_add(type='AREA',location=p);o=bpy.context.object;o.name=name;o.data.color=c;o.data.energy=w;o.data.size=size;look(o,(0,0,1.1))
def uv(v):
 q=world_to_camera_view(scene,cam,Vector(v));return [round(q.x,6),round(1-q.y,6)]
(out/'positions.json').write_text(json.dumps({'pivot':uv((-.89,-.23,2.3)),'lower':uv((-.89,-.23,.8)),'bead':uv((-1.43,-.36,.72))},indent=2)+'\n')
for group,name in [(body,'stand'),(clothParts,'cloth'),(bead,'bead')]:
 for o in body|clothParts|bead:o.hide_render=o not in group
 scene.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True)
