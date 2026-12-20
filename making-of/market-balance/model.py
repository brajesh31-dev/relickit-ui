"""Generate original two-pan market balance and moving links with Blender/Cycles.
blender -b -t 4 --python making-of/market-balance/model.py -- /tmp/market-balance-render
"""
import math, random, sys
from pathlib import Path
import bpy
from mathutils import Vector
random.seed(1288)
out=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else Path('/tmp/market-balance-render')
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
 s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=28;s.cycles.use_denoising=False;s.render.film_transparent=True;s.render.resolution_x=width;s.render.resolution_y=height;s.render.resolution_percentage=100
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
iron=mat('Blue-black forged iron',[(.018,.021,.027),(.127,.142,.154)],.54,.74,18,(1,.8,1),.18)
walnut=mat('Burnished walnut',[(.029,.011,.005),(.16,.062,.021)],.34,.02,5,(.35,10,3),.31)
aged=mat('Tarnished amber brass',[(.095,.051,.018),(.43,.243,.072)],.37,.76,15,(1,1,1),.24)
jade=mat('Market green enamel',[(.018,.064,.046),(.046,.15,.105)],.36,.25,11,(1,1,1),.17)
ivory=mat('Biscuit enamel',[(.48,.39,.23),(.78,.64,.40)],.54,.13)
def lathe(name,x,y,z,profile,surface,segments=64,depth=1):
 verts=[(x+radius*math.cos(k*math.tau/segments),y+radius*math.sin(k*math.tau/segments)*depth,z+h) for radius,h in profile for k in range(segments)]
 faces=[(a*segments+k,a*segments+(k+1)%segments,(a+1)*segments+(k+1)%segments,(a+1)*segments+k) for a in range(len(profile)-1) for k in range(segments)]
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o)
 for poly in mesh.polygons: poly.use_smooth=True
 return apply(o,surface)
def plaque(name,x,y,z,sx,sy,sz,outer,inner):
 box(name,x,y,z,sx,sy,sz,.095,outer)
 box(name+' inset',x,y,z+sz*.52,sx-.12,sy-.087,.036,.015,inner)
def numeral(name,x,y,z,text,size,m):
 c=bpy.data.curves.new(name,'FONT');c.body=text;c.size=size;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.002
 o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);o.location=(x,y,z);return apply(o,m)
def rect_outline(x,y,z,sx,sy,m):
 line('Scribed outer line',[(x-sx/2,y-sy/2,z),(x-sx/2,y+sy/2,z),(x+sx/2,y+sy/2,z),(x+sx/2,y-sy/2,z),(x-sx/2,y-sy/2,z)],.009,m)
# Coordinate convention: web scene covers x=-4.10…4.10 and y=-2.10…2.10.
# Base axle center is world (0,.93); beam hanger centres are +/-2.54 from its pivot.
setup(984,504,8.2)
# Spun heavy base, feet and enameled pillar viewed straight-on from the chosen scale plane.
for x in (-2.95,2.95):
 box('Forged cast foot',x,-1.86,0,1.17,.37,.19,.095,iron)
box('Carved walnut plinth',0,-1.59,.12,7.64,.82,.31,.151,walnut)
box('Lower fillet',0,-1.77,.299,7.34,.07,.038,.017,aged)
box('Beveled plinth crown',0,-1.27,.24,7.6,.19,.19,.078,iron)
for x in (-3.48,3.48):
 bolt(x,-1.56,.302,.093)
box('Flared shoulder of cast column',0,-1.142,.172,1.51,.21,.17,.084,iron)
box('Raised column foot',0,-.966,.18,1.13,.23,.23,.089,jade)
box('Cast tapered post',0,-.053,.22,.55,1.79,.35,.198,iron)
box('Patinated inlaid green stem',0,-.063,.405,.31,1.62,.08,.038,jade)
for x in (-.22,.22):
 line('Pillar brass molding',[(x,-.817,.322),(x,.777,.322)],.022,aged)
for y in (-.79,-.71,.56,.63):
 box('Stem hoop',0,y,.419,.55,.041,.05,.01,aged)
for x in (-.24,.24):
 line('Iron spandrel twisted segment',[(x,-.29,.275),(x*1.4,-.47,.23),(x*1.65,-.54,.225),(x*1.86,-.68,.21),(x,-.85,.25)],.06,iron)
platex=0
plaque('Merchant badge',platex,-.28,.467,.59,.68,.103,aged,jade)
numeral('Badge engraving',0,-.198,.55,'MB',.205,ivory)
numeral('Badge assay',0,-.426,.55,'III',.134,ivory)
# A fixed marker stands behind the sweep; the arm's own needle travels with its beam.
disk('Pivot fixture',0,.93,.418,.33,.16,iron)
disk('Pivot body',0,.93,.522,.26,.14,aged)
disk('Recess hub',0,.93,.613,.15,.08,iron)
ring(0,.93,.65,.127,.014,aged)
for i in range(9):
 a=math.pi*(.31+.38*i/8)
 line('Beam calibration on fixed body',[(.34*math.cos(a),.93+.34*math.sin(a),.518),(.47*math.cos(a),.93+.47*math.sin(a),.518)],.012,aged)
# Recessed transverse slider bed; real browser range and visible brass knob overlay this slot.
plaque('Brass-edged grocer allocation rail',0,-1.53,.354,6.68,.40,.07,aged,iron)
for j in range(21):
 x=-3.04+j*.304;y=-1.676
 line('Rail tick',[(x,y,.445),(x,y+(.083 if j%5==0 else .043),.445)],.009,aged)
rect_outline(0,-1.498,.452,6.16,.059,iron)
render('body')
# Beam layer, vector axis horizontal at image centre.
setup(720,140,5.84)
for side in (-1,1):
 line('Tapered forged balance arm',[(0,0,.17),(.48*side,.045,.16),(1.42*side,.069,.16),(2.39*side,.003,.16),(2.54*side,0,.16)],.071,iron)
 line('Raised fire-polished trimming',[(0,.048,.21),(.52*side,.098,.21),(1.47*side,.108,.21),(2.35*side,.034,.21)],.019,aged)
 disk('Hanger tongue',2.54*side,0,.17,.122,.085,aged)
 disk('Hanger dark eye',2.54*side,0,.223,.055,.03,iron)
for r,z,surface in [( .252,.20,iron),(.194,.264,aged),(.117,.316,metal),(.054,.355,iron)]:
 disk('Fulcrum brass collar',0,0,z,r,.097,surface)
line('Integral needle',[(0,.11,.242),(0,.32,.242),(0,.44,.236)],.016,aged)
render('beam')
# Pan/unit sprites centre x and top web y=0; x span 2.63, y span ~2.0; pivot y=.88.
for side in (0,1):
 setup(390,313,2.63,.0)
 for sign in (-1,1):
  pts=[(0,.904,.19),(sign*.21,.642,.19),(sign*.43,.383,.19),(sign*.63,.101,.19),(sign*.866,-.194,.19)]
  line('Hanger chain core',pts,.019,iron)
  def lerp(i):
   k=min(int(i),3); t=i-k
   return tuple(pts[k][j]*(1-t)+pts[k+1][j]*t for j in range(3))
  for i in range(15):
   x,y,z=lerp(i*4/14)
   ring(x,y,z+.019,.024 if i%2 else .036,.010,aged)
 disk('Hook cap',0,.912,.17,.077,.066,aged)
 # Shallow spun brass dish; elliptical perspective is in the geometry.
 lathe('Spun brass pan',0,-.321,.11,[(0,0),(.39,0),(.62,.018),(.84,.054),(1.02,.112),(1.07,.14),(1.065,.158),(.99,.157),(.82,.116),(.61,.079),(.38,.067),(0,.064)],aged,64,.44)
 for x in (-.69,.69):
  bolt(x,-.215,.26,.052)
 line('Dark front dish edge',[(1.045*math.cos(a*math.pi/36),-.328-1.045*.39*math.sin(a*math.pi/36),.253) for a in range(37)],.021,iron)
 # Counterweights differ in silhouette: low square merchant mass on the left,
 # squat round calibration mass on the right.
 if not side:
  box('Forged square grocer weight',0,-.208,.27,.72,.52,.18,.082,iron,.087)
  box('Brass facet cap',0,-.164,.39,.52,.32,.075,.043,aged,.087)
  ring(0,-.139,.467,.11,.035,iron)
  numeral('Stamped merchant mass',0,-.315,.448,'L',.146,ivory)
 else:
  for d,z,sz,s in [(.415,.235,.098,iron),(.337,.311,.104,jade),(.277,.365,.076,aged),(.124,.438,.107,iron)]:
   disk('Turned green counterweight',0,-.17,z, d,sz,s,32)
  numeral('Stamped compensator mass',0,-.356,.416,'R',.146,ivory)
 render(f'pan-{side}')
# Native input thumb sprite: machined knurled brass knob.
setup(192,192,1.07)
disk('Rim housing',0,0,.10,.468,.139,iron)
disk('Knurled grooved brass rim',0,0,.207,.396,.162,aged,32)
for i in range(24):
 a=i*math.tau/24
 line('Knurl cut',[(.34*math.cos(a),.34*math.sin(a),.294),(.39*math.cos(a),.39*math.sin(a),.294)],.010,iron)
disk('Central cabochon',0,0,.293,.300,.069,jade)
ring(0,0,.336,.238,.015,metal)
line('Centre line',[(-.118,0,.338),(.118,0,.338)],.023,aged)
render('thumb')
