"""Generate original stone counter with bronze register pawl with Blender/Cycles.
blender -b -t 4 --python making-of/tally-stones/model.py -- /tmp/tally-stones-render
"""
import math, random, sys
from pathlib import Path
import bpy
from mathutils import Vector
random.seed(1288)
out=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else Path('/tmp/tally-stones-render')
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
 s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=22;s.cycles.use_denoising=False;s.render.film_transparent=True;s.render.resolution_x=width;s.render.resolution_y=height;s.render.resolution_percentage=100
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
oak=mat('Fumed quarter-sawn oak',[(.027,.012,.007),(.195,.085,.032)],.55,.03,5,(.41,13,1),.29)
groove=mat('Recessed oak sockets',[(.008,.006,.005),(.045,.022,.012)],.62,.02,3,(.42,16,1),.31)
bronze=mat('Bronze casting with umber patina',[(.064,.039,.015),(.49,.263,.081)],.33,.77,12,(1,1,1),.26)
steel=mat('Dark case steel',[(.014,.02,.023),(.083,.12,.133)],.45,.71,12,(1,1,1),.22)
ochre=mat('Ochre rule inlay',[(.36,.23,.109),(.62,.48,.255)],.53,.19,8)
pebbles=[
 mat('Dark feldspar',[(.034,.06,.054),(.167,.304,.234)],.31,.12,36,(1,.9,1),.35),
 mat('Green river agate',[(.031,.119,.100),(.183,.307,.239)],.34,.08,21,(1,.9,1),.28),
 mat('Ironstone pebble',[(.089,.034,.021),(.449,.208,.105)],.32,.10,17,(1,1,1),.34),
 mat('Mica tumbled slate',[(.044,.079,.116),(.207,.262,.321)],.28,.16,34,(1.2,1,1),.34),
 mat('Tan tiger quartz',[(.235,.128,.058),(.584,.401,.205)],.32,.09,22,(1,1,1),.26)
]
quartz=mat('Pebble veins of white quartz',[(.29,.23,.17),(.46,.43,.35)],.37,.08,17)
def numeral(x,y,z,text,size,m):
 c=bpy.data.curves.new('Index '+text,'FONT');c.body=text;c.size=size;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.003
 o=bpy.data.objects.new('Index '+text,c);bpy.context.collection.objects.link(o);o.location=(x,y,z);return apply(o,m)
def rect_outline(x,y,z,sx,sy,m):
 line('Engraver’s perimeter',[(-sx/2+x,-sy/2+y,z),(-sx/2+x,sy/2+y,z),(sx/2+x,sy/2+y,z),(sx/2+x,-sy/2+y,z),(-sx/2+x,-sy/2+y,z)],.012,m)
def oval(name,x,y,z,rx,ry,depth,surface,n=64,bevel=.03):
 bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=1,depth=depth,location=(x,y,z));o=bpy.context.object;o.name=name;o.scale.x=rx;o.scale.y=ry
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 b=o.modifiers.new('Smooth wooden lip','BEVEL');b.width=bevel;b.segments=4
 o.modifiers.new('Flat normals','WEIGHTED_NORMAL')
 return apply(o,surface)
# Scene: 8.9 x 3.7 units. Tray and feed rows share center x=-2.52,-1.26,0,1.26,2.52.
setup(979,407,8.9)
box('Plain beech lining underside',0,0,-.111,8.65,3.38,.37,.147,groove)
box('Quarter-sawn tray block',0,0,.059,8.61,3.33,.39,.149,oak)
box('Oil-rubbed tray bed',0,0,.213,8.33,3.023,.113,.054,oak)
rect_outline(0,0,.271,8.20,2.91,bronze)
for x in (-3.79,3.79):
 for y in (-1.258,1.258):
  bolt(x,y,.304,.084)
# Half-lapped dovetail tracks sit beneath a cast bronze traveling stop.
box('Forged outer pawl channel',0,1.094,.261,6.73,.283,.068,.032,bronze)
box('Blackened track inner',0,1.094,.295,6.54,.185,.053,.019,steel)
for j in range(51):
 x=(j-25)*.125;y=1.097
 line('Scored pawl-track graduations',[(x,y-.082,.325),(x,y-(.02 if j%5==0 else .043),.325)],.006,ochre)
# Working row of counter pockets and separate stone reserve route.
for i,x in enumerate((-2.52,-1.26,0,1.26,2.52)):
 oval('Brass ring around numbered socket',x,.359,.267,.556,.406,.115,bronze,56,.033)
 oval('Dark inner tally pocket',x,.359,.31,.496,.348,.084,groove,56,.039)
 for sx in (-1,1):
  line('Half-slot counting tick',[(x+sx*.57,.301,.305),(x+sx*.57,.407,.305)],.009,ochre)
 numeral(x,.362,.364,str(i+1),.294,ochre)
box('Underlaid bronze supply strip',0,-.768,.251,6.1,.811,.11,.052,bronze)
box('Dark supply trough',0,-.763,.311,5.954,.694,.061,.025,groove)
for x in (-1.89,-.63,.63,1.89):
 line('Supply separator',[(x,-1.036,.346),(x,-.485,.346)],.013,steel)
for x in (-2.52,-1.26,0,1.26,2.52):
 line('Brass reserve notch',[(x,-1.098,.324),(x,-1.039,.324)],.016,ochre)
for x in (-3.66,3.66):
 oval('Bronze button receiving cup',x,-.160,.275,.587,.615,.118,bronze,48,.05)
 oval('Dark button insert',x,-.160,.33,.518,.547,.092,groove,48,.05)
render('tray')
# Model each rounded polished river stone separately with an irregular boundary.
def stone_mesh(i):
 n=56;rows=28;verts=[];faces=[];h=.24+(.03 if i in (0,3) else 0)
 for j in range(rows+1):
  theta=math.pi*j/rows
  for k in range(n):
   a=math.tau*k/n
   f=1+.068*math.sin(3*a+i*1.9)+.039*math.cos(5*a-i)+.021*math.sin(8*a+i*.9)
   x=.454*math.cos(a)*math.sin(theta)*f
   y=(.288+.015*(i%3))*math.sin(a)*math.sin(theta)*f
   z=h*(.5+.5*math.cos(theta))
   angle=(i-2)*.117
   verts.append((x*math.cos(angle)-y*math.sin(angle),x*math.sin(angle)+y*math.cos(angle),z))
 for j in range(rows):
  for k in range(n):faces.append((j*n+k,j*n+(k+1)%n,(j+1)*n+(k+1)%n,(j+1)*n+k))
 mesh=bpy.data.meshes.new('Irregular water-rounded mesh');mesh.from_pydata(verts,[],faces);mesh.update()
 o=bpy.data.objects.new('Polished pebble '+str(i+1),mesh);bpy.context.collection.objects.link(o);apply(o,pebbles[i])
 for f in mesh.polygons:f.use_smooth=True
 # One subtle natural inclusion running across a precomputed upper skin.
 m=pebbles[i];pn=m.node_tree.nodes.get('Principled BSDF')
 mapping=m.node_tree.nodes.new('ShaderNodeTexWave');mapping.wave_type='BANDS';mapping.bands_direction='Z'
 mapping.inputs['Scale'].default_value=3.0+i*.3;mapping.inputs['Distortion'].default_value=7.1
 ramp=m.node_tree.nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.919;ramp.color_ramp.elements[0].color=(0,0,0,1);ramp.color_ramp.elements[1].position=.98;ramp.color_ramp.elements[1].color=(1,1,1,1)
 mix=m.node_tree.nodes.new('ShaderNodeMixRGB');mix.blend_type='MIX';mix.inputs[2].default_value=(.39,.325,.249,1)
 base=pn.inputs['Base Color'].links[0].from_socket
 for a,b in [(mapping.outputs['Fac'],ramp.inputs[0]),(ramp.outputs[0],mix.inputs[0]),(base,mix.inputs[1]),(mix.outputs[0],pn.inputs['Base Color'])]:m.node_tree.links.new(a,b)
for i in range(5):
 setup(239,171,1.15)
 stone_mesh(i)
 render(f'stone-{i}')
for i in range(2):
 setup(232,232,1.07)
 disk('Cast dark button foot',0,0,.08,.489,.126,steel,48)
 disk('Knurled bronze button',0,0,.177,.431,.144,bronze,20)
 disk('Bronze face inset',0,0,.263,.344,.064,bronze)
 ring(0,0,.299,.289,.017,steel)
 line('Inlaid horizontal sign',[(-.151,0,.3),(.151,0,.3)],.028,steel)
 if i:line('Inlaid vertical sign',[(0,-.151,.3),(0,.151,.3)],.028,steel)
 render(f'button-{i}')
setup(200,176,.69)
box('Bronze latch carrier',0,.081,.060,.566,.326,.088,.058,bronze)
box('Bronze latch shaft',0,-.008,.109,.25,.381,.157,.045,bronze)
disk('Hammered latch pin',0,.096,.203,.091,.102,steel,16)
line('Pawl route mark',[(-.094,-.094,.215),(0,-.191,.215),(.094,-.094,.215)],.019,ochre)
render('pawl')
