# Renders the made-up Ashcombe Homes listing pictures as 3D scenes (Blender, Cycles).
# Every house is invented and built from simple parts: no photos, no real addresses.
# Run from the repo root, one house at a time or all four:
#   blender -b -P tools/render_houses.py -- (or: python3.11 with the bpy package, which can denoise) semi|flat|cottage|detached|all [out-folder] [size] [samples]
# Writes <name>.png into the out folder (default concept-apple/assets/houses).
import bpy, bmesh, math, sys, os, random
random.seed(3)
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
WHICH = argv[0] if argv else 'all'
OUT = argv[1] if len(argv) > 1 else os.path.join(os.getcwd(), 'concept-apple', 'assets', 'houses')
SIZE = int(argv[2]) if len(argv) > 2 else 1000
SAMPLES = int(argv[3]) if len(argv) > 3 else 128
os.makedirs(OUT, exist_ok=True)

# ---------------------------------------------------------------- scene basics
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = True
    try: sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception: pass
    sc.cycles.max_bounces = 6
    sc.render.resolution_x = SIZE; sc.render.resolution_y = SIZE
    sc.render.film_transparent = False
    try:
        sc.view_settings.view_transform = 'AgX'
        sc.view_settings.look = 'AgX - Punchy'
    except Exception:
        sc.view_settings.view_transform = 'Filmic'
    sc.view_settings.exposure = -0.6
    return sc

def sky(elev=28, rot=215, strength=0.22):
    w = bpy.data.worlds.new('sky'); bpy.context.scene.world = w; w.use_nodes = True
    nt = w.node_tree; nt.nodes.clear()
    s = nt.nodes.new('ShaderNodeTexSky'); s.sky_type = 'NISHITA'
    s.sun_elevation = math.radians(elev); s.sun_rotation = math.radians(rot)
    s.altitude = 50; s.air_density = 1.6; s.dust_density = 3.0; s.sun_intensity = 1.0
    b = nt.nodes.new('ShaderNodeBackground'); b.inputs['Strength'].default_value = strength
    o = nt.nodes.new('ShaderNodeOutputWorld')
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1.0, 1.0, 5.0); nt.links.new(tc.outputs['Generated'], mp.inputs['Vector'])
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2.2; nz.inputs['Detail'].default_value = 12; nz.inputs['Roughness'].default_value = 0.6
    nt.links.new(mp.outputs['Vector'], nz.inputs['Vector'])
    cr = nt.nodes.new('ShaderNodeMapRange'); cr.inputs['From Min'].default_value = 0.5; cr.inputs['From Max'].default_value = 0.72
    nt.links.new(nz.outputs['Fac'], cr.inputs['Value'])
    sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    hz = nt.nodes.new('ShaderNodeMapRange'); hz.inputs['From Min'].default_value = 0.02; hz.inputs['From Max'].default_value = 0.25
    nt.links.new(sep.outputs[2], hz.inputs['Value'])
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'
    nt.links.new(cr.outputs['Result'], mul.inputs[0]); nt.links.new(hz.outputs['Result'], mul.inputs[1])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    mix.inputs[7].default_value = (3.2, 3.15, 3.1, 1)
    nt.links.new(mul.outputs[0], mix.inputs['Factor']); nt.links.new(s.outputs['Color'], mix.inputs[6])
    nt.links.new(mix.outputs[2], b.inputs['Color']); nt.links.new(b.outputs['Background'], o.inputs['Surface'])

def camera(loc, look, lens=30, shift=0.12):
    """A level camera (upright walls, as a property photographer would shoot), framed up with lens shift."""
    cd = bpy.data.cameras.new('cam'); cd.lens = lens; cd.shift_y = shift
    cam = bpy.data.objects.new('cam', cd); bpy.context.collection.objects.link(cam)
    cam.location = loc
    d = Vector(look) - Vector(loc)
    cam.rotation_euler = (math.radians(90), 0, -math.atan2(d.x, d.y))
    bpy.context.scene.camera = cam

# ---------------------------------------------------------------- materials
MATS = {}
def principled(name, color, rough=0.6, spec=0.5, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1); p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    for k in ('Specular IOR Level', 'Specular'):
        if k in p.inputs: p.inputs[k].default_value = spec; break
    MATS[name] = m; return m, m.node_tree, p

def wall_coords(nt):
    """A 2D coordinate across any vertical wall: (x or y, z), picked by which way the face points."""
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    sep_p = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(geo.outputs['Position'], sep_p.inputs[0])
    sep_n = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(geo.outputs['Normal'], sep_n.inputs[0])
    absn = nt.nodes.new('ShaderNodeMath'); absn.operation = 'ABSOLUTE'; nt.links.new(sep_n.outputs[0], absn.inputs[0])
    gt = nt.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = 0.5
    nt.links.new(absn.outputs[0], gt.inputs[0])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'FLOAT'
    nt.links.new(gt.outputs[0], mix.inputs['Factor']); nt.links.new(sep_p.outputs[0], mix.inputs[2]); nt.links.new(sep_p.outputs[1], mix.inputs[3])
    comb = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(mix.outputs[0], comb.inputs[0]); nt.links.new(sep_p.outputs[2], comb.inputs[1])
    return comb.outputs[0]

def brick_mat(name, c1, c2, mortar=(0.62, 0.6, 0.55), w=0.225, h=0.075, bump=0.6, rough=0.85, slope=False):
    m, nt, p = principled(name, c1, rough)
    vec = wall_coords(nt)
    if slope:  # roof tiles: rows run along the slope
        geo = nt.nodes.new('ShaderNodeNewGeometry'); sp = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(geo.outputs['Position'], sp.inputs[0])
        cm = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(sp.outputs[0], cm.inputs[0])
        mz = nt.nodes.new('ShaderNodeMath'); mz.operation = 'MULTIPLY'; mz.inputs[1].default_value = 1.35
        nt.links.new(sp.outputs[2], mz.inputs[0]); nt.links.new(mz.outputs[0], cm.inputs[1]); vec = cm.outputs[0]
    b = nt.nodes.new('ShaderNodeTexBrick')
    b.inputs['Color1'].default_value = (*c1, 1); b.inputs['Color2'].default_value = (*c2, 1)
    b.inputs['Mortar'].default_value = (*mortar, 1); b.inputs['Scale'].default_value = 1.0
    b.inputs['Mortar Size'].default_value = 0.008 if not slope else 0.004
    b.inputs['Brick Width'].default_value = w; b.inputs['Row Height'].default_value = h
    b.inputs['Bias'].default_value = 0.0; b.offset = 0.5
    nt.links.new(vec, b.inputs['Vector'])
    # weathering: soft noise over the colour
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 3.0; n.inputs['Detail'].default_value = 8
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 0.25
    nt.links.new(b.outputs['Color'], mx.inputs[6]); nt.links.new(n.outputs['Color'], mx.inputs[7])
    nt.links.new(mx.outputs[2], p.inputs['Base Color'])
    fine = nt.nodes.new('ShaderNodeTexNoise'); fine.inputs['Scale'].default_value = 120
    add = nt.nodes.new('ShaderNodeMath'); add.operation = 'MULTIPLY_ADD'; add.inputs[1].default_value = 0.15
    nt.links.new(fine.outputs['Fac'], add.inputs[0]); nt.links.new(b.outputs['Fac'], add.inputs[2])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = 0.01
    inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0
    nt.links.new(add.outputs[0], inv.inputs[1]); nt.links.new(inv.outputs[0], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], p.inputs['Normal'])
    return m

def noisy_mat(name, color, var=0.15, scale=6, rough=0.8, bump=0.15, bscale=60, color2=None):
    m, nt, p = principled(name, color, rough)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 10
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    c2 = color2 or tuple(max(0, c * (1 - var)) for c in color)
    ramp.color_ramp.elements[0].color = (*c2, 1); ramp.color_ramp.elements[1].color = (*color, 1)
    ramp.color_ramp.elements[0].position = 0.35; ramp.color_ramp.elements[1].position = 0.65
    nt.links.new(n.outputs['Fac'], ramp.inputs[0]); nt.links.new(ramp.outputs[0], p.inputs['Base Color'])
    if bump:
        f = nt.nodes.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value = bscale; f.inputs['Detail'].default_value = 6
        nt.links.new(tc.outputs['Object'], f.inputs['Vector'])
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump
        nt.links.new(f.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], p.inputs['Normal'])
    return m

def leaf_mat(name, color, color2):
    m, nt, p = principled(name, color, 0.7)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    v = nt.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 40
    nt.links.new(tc.outputs['Object'], v.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*color2, 1); ramp.color_ramp.elements[1].color = (*color, 1)
    nt.links.new(v.outputs['Distance'], ramp.inputs[0]); nt.links.new(ramp.outputs[0], p.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.9
    nt.links.new(v.outputs['Distance'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], p.inputs['Normal'])
    if 'Subsurface Weight' in p.inputs: p.inputs['Subsurface Weight'].default_value = 0.1
    return m

def make_materials(style):
    MATS.clear()
    brick_mat('brick_red', (0.30, 0.07, 0.03), (0.22, 0.05, 0.025), mortar=(0.45, 0.43, 0.39))
    brick_mat('brick_buff', (0.55, 0.42, 0.25), (0.47, 0.35, 0.21), mortar=(0.55, 0.53, 0.5))
    brick_mat('tile_clay', (0.075, 0.026, 0.016), (0.05, 0.02, 0.013), mortar=(0.03, 0.015, 0.01), w=0.27, h=0.105, bump=1.2, rough=0.7, slope=True)
    brick_mat('tile_slate', (0.09, 0.095, 0.11), (0.07, 0.075, 0.085), mortar=(0.03, 0.03, 0.035), w=0.3, h=0.11, bump=1.0, rough=0.45, slope=True)
    noisy_mat('render', (0.7, 0.68, 0.62), var=0.08, scale=4, rough=0.9, bump=0.12, bscale=200)
    noisy_mat('upvc', (0.86, 0.86, 0.84), var=0.02, rough=0.35, bump=0)
    noisy_mat('sill', (0.72, 0.7, 0.66), var=0.1, rough=0.8, bump=0.2)
    m, nt, pg = principled('glass', (1, 1, 1), rough=0.02, spec=0.5)
    pg.inputs['Transmission Weight'].default_value = 1.0; pg.inputs['IOR'].default_value = 1.5
    principled('room', (0.025, 0.022, 0.02), rough=0.9, spec=0.2)
    noisy_mat('curtain', (0.55, 0.5, 0.42), var=0.2, scale=30, rough=0.95, bump=0.4, bscale=40)
    m, nt, pgr = principled('grass', (0.13, 0.32, 0.05), rough=0.7, spec=0.3)
    noisy_mat('door', style.get('door', (0.05, 0.12, 0.09)), var=0.05, rough=0.35, bump=0)
    noisy_mat('lawn', (0.05, 0.12, 0.02), var=0.4, scale=2, rough=0.9, bump=0.3, bscale=150, color2=(0.08, 0.1, 0.025))
    noisy_mat('concrete', (0.42, 0.41, 0.39), var=0.12, scale=5, rough=0.9, bump=0.15, bscale=80)
    noisy_mat('tarmac', (0.07, 0.07, 0.075), var=0.25, scale=20, rough=0.85, bump=0.3, bscale=300)
    noisy_mat('gravel', (0.5, 0.45, 0.36), var=0.35, scale=180, rough=0.95, bump=0.8, bscale=260)
    noisy_mat('wood_white', (0.85, 0.85, 0.82), var=0.04, rough=0.5, bump=0.05)
    noisy_mat('pot', (0.45, 0.16, 0.07), var=0.1, rough=0.8, bump=0.1)
    noisy_mat('bark', (0.12, 0.08, 0.05), var=0.3, scale=30, rough=0.95, bump=0.6)
    noisy_mat('garage', (0.78, 0.76, 0.7), var=0.03, rough=0.4, bump=0)
    noisy_mat('lead', (0.18, 0.19, 0.2), var=0.1, rough=0.5, bump=0.05)
    leaf_mat('hedge', (0.05, 0.14, 0.03), (0.02, 0.06, 0.015))
    leaf_mat('tree', (0.09, 0.2, 0.04), (0.03, 0.08, 0.02))
    leaf_mat('rose', (0.55, 0.12, 0.2), (0.05, 0.12, 0.03))

# ---------------------------------------------------------------- geometry helpers
def link(ob):
    bpy.context.collection.objects.link(ob); return ob

def box(name, x0, x1, y0, y1, z0, z1, mat):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x = x0 if v.co.x < 0 else x1; v.co.y = y0 if v.co.y < 0 else y1; v.co.z = z0 if v.co.z < 0 else z1
    bm.to_mesh(me); bm.free()
    ob = link(bpy.data.objects.new(name, me)); ob.data.materials.append(MATS[mat]); return ob

def cut(target, cutter):
    mod = target.modifiers.new('cut', 'BOOLEAN'); mod.operation = 'DIFFERENCE'; mod.object = cutter; mod.solver = 'EXACT'
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter, do_unlink=True)

def gable_roof(name, x0, x1, y0, y1, z, pitch, mat, over=0.3, ridge_axis='x', thick=0.12):
    """Pitched roof over a rectangle. Ridge along x (gables at the ends) or y."""
    if ridge_axis == 'x':
        half = (y1 - y0) / 2 + over; rise = half * math.tan(math.radians(pitch)); yc = (y0 + y1) / 2
        a, b = x0 - over * 0.6, x1 + over * 0.6
        pts = [(a, yc - half, z), (b, yc - half, z), (b, yc, z + rise), (a, yc, z + rise), (a, yc + half, z), (b, yc + half, z)]
        faces = [(0, 1, 2, 3), (3, 2, 5, 4)]
    else:
        half = (x1 - x0) / 2 + over; rise = half * math.tan(math.radians(pitch)); xc = (x0 + x1) / 2
        a, b = y0 - over * 0.6, y1 + over * 0.6
        pts = [(xc - half, a, z), (xc - half, b, z), (xc, b, z + rise), (xc, a, z + rise), (xc + half, a, z), (xc + half, b, z)]
        faces = [(0, 3, 2, 1), (3, 4, 5, 2)]
    me = bpy.data.meshes.new(name); me.from_pydata(pts, [], faces); me.update()
    ob = link(bpy.data.objects.new(name, me)); ob.data.materials.append(MATS[mat])
    sol = ob.modifiers.new('t', 'SOLIDIFY'); sol.thickness = thick; sol.offset = 1
    if ridge_axis == 'x':
        for ye, sg in ((yc - half, -1), (yc + half, 1)):
            box('fascia', a, b, ye - 0.02 if sg < 0 else ye - 0.02, ye + 0.02, z - 0.2, z + 0.04, 'upvc')
            box('gutter', a, b, ye - 0.12 if sg < 0 else ye, ye if sg < 0 else ye + 0.12, z - 0.16, z - 0.04, 'lead')
    # gable end walls (triangles) in the wall material are added by the caller via gable_ends
    return ob, rise

def gable_ends(name, x0, x1, y0, y1, z, rise, mat, ridge_axis='x'):
    if ridge_axis == 'x':
        yc = (y0 + y1) / 2
        pts = [(x0, y0, z), (x0, y1, z), (x0, yc, z + rise * (1 - 0.3 / ((y1 - y0) / 2 + 0.3))),
               (x1, y0, z), (x1, y1, z), (x1, yc, z + rise * (1 - 0.3 / ((y1 - y0) / 2 + 0.3)))]
    else:
        xc = (x0 + x1) / 2
        pts = [(x0, y0, z), (x1, y0, z), (xc, y0, z + rise * (1 - 0.3 / ((x1 - x0) / 2 + 0.3))),
               (x0, y1, z), (x1, y1, z), (xc, y1, z + rise * (1 - 0.3 / ((x1 - x0) / 2 + 0.3)))]
    me = bpy.data.meshes.new(name); me.from_pydata(pts, [], [(0, 1, 2), (3, 5, 4)]); me.update()
    ob = link(bpy.data.objects.new(name, me)); ob.data.materials.append(MATS[mat])
    s = ob.modifiers.new('t', 'SOLIDIFY'); s.thickness = 0.25
    return ob

def window(wall, x, z, w, h, y_face, panes=(2, 1), sill=True, frame='upvc', depth=0.12, facing=-1):
    """Cut an opening in the front face of a wall (face at y=y_face, facing -y) and fit frame and glass."""
    c = box('cutter', x - w / 2, x + w / 2, y_face - 0.5, y_face + depth + 0.35, z, z + h, 'glass'); cut(wall, c)
    yg = y_face + depth - 0.02
    box('glass', x - w / 2, x + w / 2, yg, yg + 0.006, z, z + h, 'glass')
    box('room', x - w / 2, x + w / 2, y_face + depth + 0.33, y_face + depth + 0.35, z, z + h, 'room')
    cw = w * random.uniform(0.15, 0.3)
    box('curtain', x - w / 2, x - w / 2 + cw, y_face + depth + 0.06, y_face + depth + 0.09, z, z + h, 'curtain')
    box('curtain', x + w / 2 - cw, x + w / 2, y_face + depth + 0.06, y_face + depth + 0.09, z, z + h, 'curtain')
    t = 0.06; fy0, fy1 = y_face + depth - 0.09, y_face + depth - 0.02
    box('f', x - w / 2, x + w / 2, fy0, fy1, z, z + t, frame); box('f', x - w / 2, x + w / 2, fy0, fy1, z + h - t, z + h, frame)
    box('f', x - w / 2, x - w / 2 + t, fy0, fy1, z, z + h, frame); box('f', x + w / 2 - t, x + w / 2, fy0, fy1, z, z + h, frame)
    nx, nz = panes
    for i in range(1, nx):
        xx = x - w / 2 + w * i / nx; box('f', xx - t / 3, xx + t / 3, fy0, fy1, z, z + h, frame)
    for j in range(1, nz):
        zz = z + h * j / nz; box('f', x - w / 2, x + w / 2, fy0, fy1, zz - t / 3, zz + t / 3, frame)
    if sill: box('sill', x - w / 2 - 0.06, x + w / 2 + 0.06, y_face - 0.06, y_face + 0.05, z - 0.07, z, 'sill')

def side_window(wall, y, z, w, h, x_face, depth=0.12, frame='upvc'):
    """Opening in a side wall whose face is at x=x_face, facing -x."""
    c = box('cutter', x_face - 0.5, x_face + depth + 0.35, y - w / 2, y + w / 2, z, z + h, 'glass'); cut(wall, c)
    xg = x_face + depth - 0.02
    box('glass', xg, xg + 0.006, y - w / 2, y + w / 2, z, z + h, 'glass')
    box('room', x_face + depth + 0.33, x_face + depth + 0.35, y - w / 2, y + w / 2, z, z + h, 'room')
    t = 0.06; f0, f1 = x_face + depth - 0.09, x_face + depth - 0.02
    box('f', f0, f1, y - w / 2, y + w / 2, z, z + t, frame); box('f', f0, f1, y - w / 2, y + w / 2, z + h - t, z + h, frame)
    box('f', f0, f1, y - w / 2, y - w / 2 + t, z, z + h, frame); box('f', f0, f1, y + w / 2 - t, y + w / 2, z, z + h, frame)
    box('f', f0, f1, y - t / 3, y + t / 3, z, z + h, frame)
    box('sill', x_face - 0.06, x_face + 0.05, y - w / 2 - 0.06, y + w / 2 + 0.06, z - 0.07, z, 'sill')

def door(wall, x, w, h, y_face, depth=0.14):
    c = box('cutter', x - w / 2, x + w / 2, y_face - 0.5, y_face + depth, 0.12, 0.12 + h, 'glass'); cut(wall, c)
    yd = y_face + depth - 0.05
    box('door', x - w / 2, x + w / 2, yd, yd + 0.05, 0.12, 0.12 + h, 'door')
    box('glass', x - w / 4, x + w / 4, yd - 0.005, yd, 0.12 + h * 0.62, 0.12 + h * 0.9, 'glass')
    box('step', x - w / 2 - 0.15, x + w / 2 + 0.15, y_face - 0.35, y_face + 0.02, 0, 0.12, 'sill')
    k = bpy.data.objects.new('knob', None)

def blob(name, loc, scale, mat, seed=0, detail=4, strength=0.35):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail, radius=1, location=loc)
    ob = bpy.context.active_object; ob.name = name; ob.scale = scale
    tex = bpy.data.textures.new(name + 't', 'CLOUDS'); tex.noise_scale = 0.35; tex.noise_depth = 3
    d = ob.modifiers.new('d', 'DISPLACE'); d.texture = tex; d.strength = strength; d.mid_level = 0.5
    ob.data.materials.append(MATS[mat]); bpy.ops.object.shade_smooth()
    return ob

def hedge(x0, x1, y0, y1, h):
    me_ob = box('hedge', x0, x1, y0, y1, 0, h, 'hedge')
    s = me_ob.modifiers.new('s', 'SUBSURF'); s.levels = 3; s.render_levels = 3; s.subdivision_type = 'SIMPLE'
    tex = bpy.data.textures.new('ht', 'CLOUDS'); tex.noise_scale = 0.18; tex.noise_depth = 4
    r = me_ob.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = 0.05
    d = me_ob.modifiers.new('d', 'DISPLACE'); d.texture = tex; d.strength = 0.12
    return me_ob

def tree(x, y, h, r, seed=0):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.12 * h / 6, depth=h * 0.55, location=(x, y, h * 0.27))
    t = bpy.context.active_object; t.data.materials.append(MATS['bark'])
    random.seed(seed)
    for i in range(4):
        blob('crown', (x + random.uniform(-r, r) * 0.4, y + random.uniform(-r, r) * 0.4, h * 0.62 + random.uniform(-0.6, 0.9)),
             (r * random.uniform(0.6, 0.85),) * 3, 'tree', strength=r * 0.35)

def lawn(x0, x1, y0, y1, grass=False, density=450):
    g = box('lawn', x0, x1, y0, y1, -0.02, 0.0, 'lawn')
    if grass:
        ps = g.modifiers.new('grass', 'PARTICLE_SYSTEM').particle_system.settings
        ps.type = 'HAIR'; ps.count = int((x1 - x0) * (y1 - y0) * density); ps.hair_length = 0.06
        ps.use_advanced_hair = True; ps.render_step = 2; ps.display_step = 1
        ps.child_type = 'NONE'; ps.root_radius = 0.004; ps.tip_radius = 0.0
        g.data.materials.append(MATS['grass']); ps.material = 2
        ps.use_rotations = True; ps.rotation_factor_random = 0.2; ps.normal_factor = 1.0
        ps.factor_random = 0.04; ps.brownian_factor = 0.01
    return g

def chimney(x, y, zbase, h, mat='brick_red', pots=2):
    box('chim', x - 0.45, x + 0.45, y - 0.3, y + 0.3, zbase, zbase + h, mat)
    box('cap', x - 0.5, x + 0.5, y - 0.35, y + 0.35, zbase + h, zbase + h + 0.08, 'sill')
    for i in range(pots):
        px = x - 0.18 + 0.36 * i if pots > 1 else x
        bpy.ops.mesh.primitive_cylinder_add(radius=0.1, depth=0.45, location=(px, y, zbase + h + 0.3))
        bpy.context.active_object.data.materials.append(MATS['pot'])

def treeline(seed=20):
    random.seed(seed)
    for i in range(26):
        x = -60 + i * 4.8 + random.uniform(-1.5, 1.5); y = random.uniform(17, 26); r = random.uniform(3.5, 5.5)
        blob('far', (x, y, r * 0.9), (r, r * 0.9, r * 1.1), 'tree', strength=r * 0.3, detail=3)

def ground(street=True):
    lawn(-60, 60, -2, 60, grass=False)
    treeline()
    if street:
        box('pave', -60, 60, -4.2, -2.0, -0.02, 0.02, 'concrete')
        box('kerb', -60, 60, -4.35, -4.2, -0.06, 0.06, 'sill')
        box('road', -60, 60, -14, -4.35, -0.1, -0.06, 'tarmac')

def finish(name):
    sc = bpy.context.scene; sc.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True); print('wrote', sc.render.filepath)

# ---------------------------------------------------------------- the four houses
def semi():
    reset(); make_materials({'door': (0.03, 0.09, 0.06)}); sky(elev=24, rot=200); ground()
    W, D, E = 5.6, 8.0, 5.3   # one half: width, depth, eaves height
    for side, sgn in (('L', -1), ('R', 1)):
        x0, x1 = (-W, 0) if sgn < 0 else (0, W)
        low = box('low' + side, x0, x1, 0, D, 0, 2.7, 'brick_red')
        up = box('up' + side, x0, x1, 0, D, 2.7, E, 'render')
        box('band', x0, x1, -0.04, D, 2.66, 2.74, 'upvc')
        far = x0 if sgn < 0 else x1; mid = (x0 + x1) / 2
        # bay window, ground floor
        bx0, bx1 = mid - 0.4 * sgn - 1.35, mid - 0.4 * sgn + 1.35
        bay = box('bay', bx0, bx1, -0.8, 0.0, 0, 2.6, 'brick_red')
        window(bay, (bx0 + bx1) / 2, 0.9, 2.3, 1.45, -0.8, panes=(3, 1))
        box('bayroof', bx0 - 0.1, bx1 + 0.1, -0.95, 0.05, 2.6, 2.72, 'lead')
        window(up, (bx0 + bx1) / 2, 3.35, 1.9, 1.3, 0.0, panes=(3, 1))
        door(low, far - 1.0 * sgn, 0.95, 2.05, 0.0)
        window(up, far - 1.0 * sgn, 3.5, 0.7, 1.05, 0.0, panes=(1, 1))
        box('canopy', far - 1.0 * sgn - 0.75, far - 1.0 * sgn + 0.75, -0.6, 0.0, 2.4, 2.5, 'lead')
    side_window(bpy.data.objects['upL'], 3.2, 3.5, 1.0, 1.0, -W)
    roof, rise = gable_roof('roof', -W, W, 0, D, E, 38, 'tile_clay', over=0.35)
    gable_ends('gab', -W, W, 0, D, E, rise, 'render')
    chimney(0, D / 2, E + rise - 0.6, 1.3, pots=4 // 2)
    # gardens
    box('path', -W + 0.45, -W + 1.55, -2.0, 0, 0.0, 0.03, 'concrete')
    box('path2', W - 1.55, W - 0.45, -2.0, 0, 0.0, 0.03, 'concrete')
    lawn(-W + 1.6, -0.3, -1.9, -0.85); lawn(0.3, W - 1.6, -1.9, -0.85)
    box('wall', -W + 1.6, -0.15, -2.05, -1.9, 0, 0.5, 'brick_red'); box('wall2', 0.15, W - 1.6, -2.05, -1.9, 0, 0.5, 'brick_red')
    box('cop', -W + 1.55, -0.1, -2.1, -1.85, 0.5, 0.56, 'sill'); box('cop2', 0.1, W - 1.55, -2.1, -1.85, 0.5, 0.56, 'sill')
    hedge(-W - 6, -W - 0.3, -1.9, 3, 1.6)
    tree(-W - 4, 6, 9, 2.6, 1); tree(W + 5, 9, 11, 3.0, 2); tree(-1, 16, 12, 3.4, 3)
    camera((-5.6, -6.6, 1.65), (-1.6, 2, 1.65), lens=20, shift=0.2); finish('semi')

def flat():
    reset(); make_materials({'door': (0.08, 0.08, 0.09)}); sky(elev=32, rot=230); ground()
    W, D, F = 16.0, 10.0, 2.95
    b = box('block', -W / 2, W / 2, 0, D, 0, F * 3 + 0.4, 'brick_buff')
    for fl in range(3):
        for i, x in enumerate([-6.2, -3.6, 3.6, 6.2]):
            window(b, x, 0.9 + fl * F, 1.35, 1.5, 0.0, panes=(2, 1))
        if fl > 0: window(b, 0, 0.9 + fl * F, 1.0, 1.5, 0.0, panes=(1, 1))
    door(b, 0, 1.7, 2.3, 0.0)
    box('canopy', -1.5, 1.5, -1.2, 0.0, 2.6, 2.75, 'lead')
    box('parapet', -W / 2 - 0.05, W / 2 + 0.05, -0.05, D + 0.05, F * 3 + 0.4, F * 3 + 0.6, 'sill')
    roof, rise = gable_roof('roof', -W / 2, W / 2, 0, D, F * 3 + 0.6, 22, 'tile_slate', over=0.1)
    gable_ends('gab', -W / 2, W / 2, 0, D, F * 3 + 0.6, rise, 'brick_buff')
    box('park', -W / 2 - 4, W / 2 + 4, -2.0, -0.4, -0.01, 0.01, 'tarmac')
    for x in (-9.5, -7, -4.5, 4.5, 7, 9.5):
        box('bay', x - 0.04, x + 0.04, -2.0, -0.4, 0.011, 0.013, 'upvc')
    box('pathf', -1.0, 1.0, -2.0, 0, 0.0, 0.03, 'concrete')
    hedge(-W / 2 - 6, -W / 2 - 0.5, -1.9, 4, 1.3); hedge(W / 2 + 0.5, W / 2 + 6, -1.9, 4, 1.3)
    tree(-W / 2 - 3, 5, 10, 3.0, 4); tree(W / 2 + 4, 7, 9, 2.8, 5)
    camera((-7.0, -8.2, 1.65), (-1.0, 3, 1.65), lens=18, shift=0.24); finish('flat')

def cottage():
    reset(); make_materials({'door': (0.12, 0.2, 0.26)}); sky(elev=22, rot=205); ground()
    W, D, E = 7.0, 5.6, 3.1
    c = box('cot', -W / 2, W / 2, 0, D, 0, E, 'render')
    for x in (-2.2, 1.6):
        window(c, x, 0.85, 1.05, 1.1, 0.0, panes=(3, 2), frame='wood_white')
    door(c, -0.3, 0.9, 1.95, 0.0)
    box('porch', -1.05, 0.45, -0.9, 0.0, 2.25, 2.35, 'tile_clay')
    roof, rise = gable_roof('roof', -W / 2, W / 2, 0, D, E, 50, 'tile_clay', over=0.3)
    gable_ends('gab', -W / 2, W / 2, 0, D, E, rise, 'render')
    # small dormer-free upstairs: a window in the gable end
    side_window(c, D / 2, 1.0, 0.9, 1.0, -W / 2)
    ext = box('ext', W / 2, W / 2 + 3.4, 0.6, D, 0, 2.6, 'render')
    window(ext, W / 2 + 1.7, 0.9, 1.3, 1.0, 0.6, panes=(3, 2), frame='wood_white')
    r2, rise2 = gable_roof('roof2', W / 2, W / 2 + 3.4, 0.6, D, 2.6, 40, 'tile_clay', over=0.25)
    gable_ends('gab2', W / 2, W / 2 + 3.4, 0.6, D, 2.6, rise2, 'render')
    chimney(-W / 2 + 0.6, D / 2, E + rise * 0.55, 1.7, mat='brick_red', pots=1)
    box('path', -0.75, 0.15, -2.0, -0.9, 0.0, 0.03, 'concrete')
    lawn(-W / 2 - 1, -0.8, -1.9, -0.05); lawn(0.2, W / 2 + 3.4, -1.9, 0.5)
    # white picket fence
    x = -W / 2 - 1.0
    while x < W / 2 + 3.4:
        if not (-0.9 < x < 0.3): box('picket', x, x + 0.07, -1.98, -1.95, 0, 0.95, 'wood_white')
        x += 0.16
    box('rail', -W / 2 - 1.0, -0.9, -1.95, -1.92, 0.25, 0.32, 'wood_white'); box('rail', 0.3, W / 2 + 3.4, -1.95, -1.92, 0.25, 0.32, 'wood_white')
    box('rail', -W / 2 - 1.0, -0.9, -1.95, -1.92, 0.7, 0.77, 'wood_white'); box('rail', 0.3, W / 2 + 3.4, -1.95, -1.92, 0.7, 0.77, 'wood_white')
    random.seed(7)
    for i in range(7):
        xx = random.choice([random.uniform(-W / 2 - 0.5, -1.2), random.uniform(0.8, W / 2 + 2.8)])
        blob('rose', (xx, -0.35, 0.45), (0.45, 0.35, 0.5), 'rose', strength=0.25)
    tree(-W / 2 - 3.5, 4, 8, 2.6, 8); tree(W / 2 + 6, 6, 10, 3.1, 9); tree(0, 14, 12, 3.6, 10)
    camera((-4.2, -6.4, 1.6), (0.8, 1.5, 1.6), lens=20, shift=0.14); finish('cottage')

def detached():
    reset(); make_materials({'door': (0.04, 0.05, 0.1)}); sky(elev=26, rot=210); ground()
    W, D, E = 10.0, 8.5, 5.4
    h = box('house', -W / 2, W / 2, 0, D, 0, E, 'brick_red')
    for x in (-3.2, 3.2):
        window(h, x, 0.85, 1.8, 1.4, 0.0, panes=(3, 1)); window(h, x, 3.4, 1.6, 1.2, 0.0, panes=(2, 1))
    window(h, 0, 3.5, 0.8, 1.05, 0.0, panes=(1, 1))
    door(h, 0, 1.0, 2.1, 0.0)
    pr, prise = gable_roof('porch', -1.0, 1.0, -1.1, 0.0, 2.45, 40, 'tile_clay', over=0.15, ridge_axis='y')
    box('post', -0.95, -0.85, -1.1, -1.0, 0, 2.45, 'wood_white'); box('post', 0.85, 0.95, -1.1, -1.0, 0, 2.45, 'wood_white')
    roof, rise = gable_roof('roof', -W / 2, W / 2, 0, D, E, 38, 'tile_clay', over=0.35)
    gable_ends('gab', -W / 2, W / 2, 0, D, E, rise, 'brick_red')
    chimney(-W / 2 + 0.6, D / 2, E + rise * 0.6, 1.5)
    side_window(h, 3.0, 3.4, 1.0, 1.1, -W / 2)
    g = box('garage', W / 2, W / 2 + 3.4, 0.4, D - 1.0, 0, 2.8, 'brick_red')
    c = box('cutter', W / 2 + 0.35, W / 2 + 3.05, 0.0, 0.55, 0, 2.15, 'glass'); cut(g, c)
    box('gdoor', W / 2 + 0.35, W / 2 + 3.05, 0.5, 0.55, 0, 2.15, 'garage')
    for z in (0.45, 0.95, 1.45, 1.9):
        box('groove', W / 2 + 0.35, W / 2 + 3.05, 0.48, 0.5, z, z + 0.03, 'upvc')
    gr, grise = gable_roof('groof', W / 2, W / 2 + 3.4, 0.4, D - 1.0, 2.8, 35, 'tile_clay', over=0.25, ridge_axis='y')
    box('drive', W / 2 - 0.3, W / 2 + 3.7, -2.0, 0.4, 0.0, 0.025, 'gravel')
    box('path', -0.6, 0.6, -2.0, -1.1, 0.0, 0.03, 'concrete')
    lawn(-W / 2 - 2, -0.7, -1.9, -0.05); lawn(0.7, W / 2 - 0.4, -1.9, -0.05)
    hedge(-W / 2 - 8, -W / 2 - 2.2, -1.9, 6, 1.7)
    for xx in (-4.6, 4.0): blob('shrub', (xx, -0.5, 0.45), (0.6, 0.45, 0.55), 'hedge', strength=0.25)
    tree(-W / 2 - 4, 8, 10, 3.0, 11); tree(W / 2 + 7, 10, 12, 3.4, 12); tree(2, 18, 13, 3.8, 13)
    camera((-6.6, -7.4, 1.65), (0.6, 2.5, 1.65), lens=18, shift=0.18); finish('detached')

JOBS = {'semi': semi, 'flat': flat, 'cottage': cottage, 'detached': detached}
for k in (JOBS if WHICH == 'all' else [WHICH]):
    JOBS[k]()
