"""Original Glasswright Mosaic. blender -b -t 4 -P model.py -- assets."""
import bpy, math, sys
from pathlib import Path
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
sc=bpy.context.scene
def material(name,dark,light,scale=13,rough=.6,metal=0,tr=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    n=m.node_tree.nodes; e=m.node_tree.links;p=n.get('Principled BSDF')
    p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;p.inputs['Transmission Weight'].default_value=tr;p.inputs['IOR'].default_value=1.49
    n1=n.new('ShaderNodeTexNoise');n1.inputs['Scale'].default_value=scale;n1.inputs['Detail'].default_value=4
    rn=n.new('ShaderNodeValToRGB');rn.color_ramp.elements[0].position=.19;rn.color_ramp.elements[0].color=(*dark,1);rn.color_ramp.elements[1].position=.8;rn.color_ramp.elements[1].color=(*light,1)
    e.new(n1.outputs['Fac'],rn.inputs[0]);e.new(rn.outputs[0],p.inputs['Base Color'])
    b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.19;b.inputs['Distance'].default_value=.035
    e.new(n1.outputs['Fac'],b.inputs['Height']);e.new(b.outputs[0],p.inputs['Normal']);return m
lead=material('Smoke black lead came',(.028,.027,.024),(.071,.064,.054),12,.47,.68)
copper=material('Cold-flashed bronze crown',(.14,.077,.028),(.51,.33,.12),17,.41,.77)
wall=material('Slate wall',(.017,.017,.019),(.060,.049,.037),4,.94)
socket_back=material('Oiled socket teeth',(.016,.015,.013),(.074,.053,.033),15,.45,.57)
pal=[
 ('amber',(.26,.093,.016),(.73,.33,.073),(.97,.47,.075)),
 ('fern',(.038,.18,.056),(.26,.58,.24),(.36,.82,.32)),
 ('cobalt',(.027,.097,.27),(.18,.38,.77),(.22,.52,1)),
 ('plum',(.186,.038,.13),(.53,.21,.42),(.83,.30,.68))
]
def curve(name,coords,m,r=.025):
    cv=bpy.data.curves.new(name,'CURVE');cv.dimensions='3D';cv.bevel_depth=r;cv.bevel_resolution=3
    p=cv.splines.new('POLY');p.points.add(len(coords)-1)
    for q,xyz in zip(p.points,coords):q.co=(*xyz,1)
    o=bpy.data.objects.new(name,cv);bpy.context.collection.objects.link(o);o.data.materials.append(m)
    return o
def mesh(name,pts,faces,m,bevel=0):
    me=bpy.data.meshes.new(name);me.from_pydata(pts,[],faces);me.update()
    o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.data.materials.append(m)
    if bevel:
        b=o.modifiers.new('Worked bevel','BEVEL');b.width=bevel;b.segments=3
        o.modifiers.new('Face weighted normals','WEIGHTED_NORMAL')
    return o
def box(name,loc,dim,m):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=dim
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(m);return o
def ring(name,x,y,z,r,m,width=.038,rx=1,rz=1,N=80):
    return curve(name,[(x+r*rx*math.cos(i*math.tau/N),y,z+r*rz*math.sin(i*math.tau/N)) for i in range(N+1)],m,width)
def stud(name,x,y,z,r,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=r,location=(x,y,z))
    o=bpy.context.object;o.name=name;o.scale=(1,.46,1);o.data.materials.append(m)
box('Warm black slate backing wall',(0,1.1,0),(80,.10,60),wall)
# Suspended lantern crown and the two visible tether points.
for side in (-1,1):
    x=side*3.48
    curve('Tensioned suspension',[(side*2.00,.03,2.94),(side*2.56,.02,2.17),(side*3.12,.02,1.54),(x,0,.94)],lead,.050)
    ring('Suspension eye',side*2.56,-.037,2.17,.119,copper,.024,1,1.14)
    ring('Lead eye at shoulder',x,-.03,.93,.124,lead,.033)
    stud('Peg beside heavy eye',x,-.116,.92,.068,copper)
outline=[(-3.56,.9),(-3.13,1.45),(-2.6,1.81),(-1.72,2.02),(-.8,2.14),(0,2.24),(.8,2.14),(1.72,2.02),(2.6,1.81),(3.13,1.45),(3.56,.9),(3.44,.31),(3.09,-.34),(2.6,-.83),(1.77,-1.19),(.89,-1.36),(0,-1.4),(-.89,-1.36),(-1.77,-1.19),(-2.6,-.83),(-3.09,-.34),(-3.44,.31)]
curve('Outer heavy bronze crown',[(x,-.05,z) for x,z in outline+[outline[0]]],copper,.067)
curve('Inset lead framework',[(.976*x,.005,.962*z) for x,z in outline+[outline[0]]],lead,.059)
outline2=[(x*.91,.91*z) for x,z in outline]
curve('Inner tension frame',[(x,.036,z) for x,z in outline2+[outline2[0]]],lead,.032)
for i,(x,z) in enumerate(outline):
    if i%2==0:stud('Solder bead at frame joint',x,-.108,z,.067,copper)
# Individually cut panes. Each has a faceted front, shallow prismed edge and closed back.
for i,(name,lo,hi,_em) in enumerate(pal):
    x=[-2.54,-.85,.85,2.54][i];z=[.55,.88,.88,.55][i]
    pts=[(x-.72,z+.15),(x-.58,z+.58),(x-.19,z+.93),(x+.24,z+.92),(x+.67,z+.59),(x+.72,z-.34),(x+.47,z-.70),(x-.05,z-.91),(x-.57,z-.57)]
    if i in (2,3):pts=[(2*x-xx,zz) for xx,zz in pts][::-1]
    geom=[(xx,.06,zz) for xx,zz in pts]+[(xx,-.08,zz) for xx,zz in pts]
    center=(x-.105,-.17,z+.085);geom.append(center);n=len(pts)
    glass=material(name+' mottled rolled art glass',lo,hi,8,.31,.05,.30)
    m=mesh(name+' cut glass',geom,[tuple(range(n))]+[(k,(k+1)%n,(k+1)%n+n,k+n) for k in range(n)]+[(k+n,(k+1)%n+n,2*n) for k in range(n)],glass,.023)
    curve('Shaped lead rim for '+name,[(xx,-.13,zz) for xx,zz in pts+[pts[0]]],lead,.049)
    for k in [0,3,6]:
        xx,zz=pts[k]
        curve('Hand soldered seam',[(xx,-.148,zz),(.85*xx+.15*x,-.175,.85*zz+.15*z)],copper,.014)
        stud('Solder bead on colored pane',xx,-.145,zz,.037,copper)
    # Inset mark cut into upper facet; lower facet remains clean for the control label.
    for j in range(i+1):
        ex=x+(j-i/2)*.11
        curve('Counted scrollwork tick',[(ex,-.161,z+.26),(ex+.045,-.165,z+.43)],copper,.011)
    curve('Radial spoke',[(x,-.01,z-.86),(x*.67,.016,-.81),(x*.31,.014,-1.10),(0,.006,-1.12)],lead,.043)
# A faceted optical witness shard set in a deep pendant socket.
z=-1.28
rod=[(.64*math.cos(i*math.tau/6+math.pi/6),z+.55*math.sin(i*math.tau/6+math.pi/6)) for i in range(6)]
ring('Black bevel housing',0,.035,z,.58,socket_back,.15,1,.86,N=6)
curve('Bronze open hex socket',[(x,-.08,zz) for x,zz in rod+[rod[0]]],copper,.059)
pendant=material('Witness shard',(.073,.05,.03),(.45,.35,.22),11,.29,.08,.40)
center=[(x*.77,-.19,z+(zz-z)*.77) for x,zz in rod]
g=center+[(0,-.37,z+.04)]+[(x,.09,zz) for x,_,zz in center]
mesh('Faceted seated witness',g,[(i,(i+1)%6,6) for i in range(6)]+[(i,(i+1)%6,(i+1)%6+7,i+7) for i in range(6)]+[tuple(range(7,13))],pendant,.022)
for x,zz in rod:
    stud('Setting claw',x*.79,-.215,z+(zz-z)*.79,.059,copper)
def lamp(name,loc,target,power,color,size):
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
    o.data.shape='DISK';o.data.size=size;o.data.energy=power;o.data.color=color;return o
lamp('Golden overcast',(-3,-4,5),(0,0,.1),540,(1,.76,.55),4.4)
lamp('Soft arctic return',(4,-3,2),(0,0,.3),375,(.61,.77,1),4.7)
lamp('Glass pale face',(-.4,-4,2.4),(0,0,.6),122,(1,.86,.71),2.7)
diffusion=lamp('Colored diffusion against slate',(0,.18,-1.33),(0,1.1,-1.2),28,(1,.47,.075),.62)
p=pendant.node_tree.nodes.get('Principled BSDF');p.inputs['Emission Strength'].default_value=.32
sc.world.color=(.15,.15,.15)
bpy.ops.object.camera_add(location=(0,-14,1.65))
cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,.40))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=9.5;sc.camera=cam
sc.render.engine='CYCLES';sc.cycles.samples=17;sc.cycles.use_denoising=False
sc.render.resolution_x=840;sc.render.resolution_y=500;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG'
for name,_lo,_hi,col in pal:
    p.inputs['Base Color'].default_value=(*col,1)
    p.inputs['Emission Color'].default_value=(*col,1)
    diffusion.data.color=col
    sc.render.filepath=str(out.resolve()/(name+'.png'));bpy.ops.render.render(write_still=True)
