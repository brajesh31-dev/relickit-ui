"""Original Lamplighter collar housing, guide ring and opposite glass passes.

Run: blender -b -t 6 -P making-of/lamplighter-collar/model.py -- /tmp/relic-lamplighter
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
scene.cycles.samples=106
scene.cycles.use_denoising=False
scene.render.resolution_x=900
scene.render.resolution_y=710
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



# Squared flange and cast frame are separate from the moving iris. The camera
# is nearly orthographic on the focal plane so the aperture can rotate cleanly.
mount=[(-1.33,-.87),(-.94,-1.20),(.88,-1.18),(1.37,-.80),(1.33,.80),(.84,1.20),(-.88,1.22),(-1.35,.82)]
prism('Wrought iron lamp bracket',mount,.03,.26,iron,.074)
prism('Walnut contact backing',[(x*.987,y*.987) for x,y in mount],.06,.17,wood,.038)
radius=1.02
ring('Raised cast collar',0,0,.28,radius,.110,iron)
ring('Wear on machined rim',0,0,.313,radius,.066,bronze)
ring('Thin bearing on lens opening',0,0,.342,.884,.034,bronze)
ring('Inner blued stop',0,0,.309,.834,.036,iron)
for i in range(48):
 a=2*pi*i/48
 r=1.006
 curve('Scratch at collar edge',[(r*cos(a),r*sin(a),.382),((r+.039)*cos(a+.02),(r+.039)*sin(a+.02),.370)],bronze,.007 if i%6 else .014)
for x,y in [(-1.11,.81),(1.06,.85),(-1.12,-.78),(1.08,-.81)]:
 cylinder('Iron screw bed',x,y,.26,.103,.055,iron,20)
 cylinder('Worn brass screw',x,y,.287,.070,.045,bronze,18)
 a=random.uniform(0,pi)
 curve('Slot in brass screw',[(x-.052*cos(a),y-.052*sin(a),.312),(x+.052*cos(a),y+.052*sin(a),.312)],iron,.009)
for az in [25,105,153,207,327]:
 a=az*pi/180
 p=[(r*cos(a+d),r*sin(a+d)) for r,d in [(1.196,-.046),(1.196,.054),(1.351,.046),(1.355,-.045)]]
 prism('Bent captive tab',p,.15,.326,bronze,.023)
for i in range(9):
 x=-.46+i*.104
 curve('Maker notch below',[(x,-1.069,.273),(x+.029,-1.099,.274),(x+.065,-1.067,.273)],bronze,.006)

frame=set(scene.objects)
opal=bpy.data.materials.new('Fluted oil lantern glass');opal.use_nodes=True
pn=opal.node_tree.nodes.get('Principled BSDF')
pn.inputs['Base Color'].default_value=(.50,.19,.046,1)
pn.inputs['Emission Color'].default_value=(1,.317,.052,1)
pn.inputs['Emission Strength'].default_value=.25
pn.inputs['Roughness'].default_value=.29
cylinder('Soft amber lens',0,0,.25,.833,.097,opal,96,.035)
for k in range(23):
 a=2*pi*k/23
 curve('Fluted lens work',[(.12*cos(a),.12*sin(a),.307),(.37*cos(a+.05),.37*sin(a+.05),.306),(.76*cos(a+.09),.76*sin(a+.09),.303)],bronze,.0048)
glass=set(scene.objects)-frame
curve('Winding lever',[(.82,-.43,.377),(1.05,-.55,.438),(1.21,-.64,.469)],bronze,.044)
cylinder('Handle pin through bearing',.84,-.441,.41,.070,.044,iron,24)
grip=cylinder('Knurled collar handle',1.23,-.65,.48,.086,.10,bronze,36,.018)
for i in range(15):
 a=2*pi*i/15
 curve('Cross-grain knob teeth',[(1.23+.084*cos(a),-.65+.084*sin(a),.45),(1.23+.084*cos(a),-.65+.084*sin(a),.52)],iron,.0038)
handle=set(scene.objects)-frame-glass

def look(o,point):o.rotation_euler=(Vector(point)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-.67,7.9));cam=bpy.context.object
cam.data.type='ORTHO';cam.data.ortho_scale=3.52;scene.camera=cam;look(cam,(0,0,.23))
for name,loc,col,w,size in [('Workshop light',(-2.4,-3.5,5.2),(1,.71,.43),475,3.1),('Blue cold rim',(2.9,2.5,4.7),(.45,.68,1),378,3.0),('Brass rim',(-2.1,1.9,4),(1,.52,.27),245,2.0)]:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.color=col;o.data.energy=w;o.data.size=size;look(o,(0,0,.2))
def uv(v):
 p=world_to_camera_view(scene,cam,Vector(v));return [round(p.x,6),round(1-p.y,6)]
(out/'positions.json').write_text(json.dumps({'center':uv((0,0,.31)),'irisRim':uv((.834,0,.31)),'collarRim':uv((1.02,0,.31)),'handle':uv((1.23,-.65,.52))},indent=2)+'\n')
for visible,name in [(frame,'housing'),(glass,'lens'),(handle,'handle')]:
 for o in frame|glass|handle:o.hide_render=o not in visible
 scene.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True)
