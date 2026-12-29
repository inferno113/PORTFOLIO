"""The library behind the desk, modelled for Blender 4.5. Metres, z up, camera looks along +y.

The live scene (src/config/scene.ts) uses 1 unit = 10 cm with its desk top at
y = 0, so a point (X, Y, Z) there is (X / 10, -Z / 10, DESK_Z + Y / 10) here.
"""
import glob
import math
import os
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

ASSETS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'assets')

DESK_Z = 0.76
EYE = Vector((0.14, -1.77, DESK_Z + 0.335))  # BACKDROP.eye
BACK = 6.9  # y of the fronts of the cases on the far wall
CASE = 1.16  # width of one bookcase
# Where the engineer sits, on the floor, and the way he faces: 0 is towards the visitor, negative to the left.
SEAT, FACING = Vector((2.55, 3.7, 0)), math.radians(-60)
TABLE_Z = 0.75

WARM = (1.0, 0.62, 0.3)
MOON = (0.42, 0.58, 1.0)

rng = random.Random(7)


# ------------------------------------------------------------------ materials

def shader(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    return mat, mat.node_tree, mat.node_tree.nodes['Principled BSDF']


def picture(path, colour=True):
    image = bpy.data.images.load(path, check_existing=True)
    if not colour:
        image.colorspace_settings.name = 'Non-Color'
    return image


def multiply(nt, source, colour):
    """Tints a colour socket."""
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 1
    mix.inputs['B'].default_value = (*colour, 1)
    nt.links.new(source, mix.inputs['A'])
    return mix.outputs['Result']


def photographic(name, texture, repeat, tint, rough, relief, turned=False):
    """A Poly Haven material projected through the world, so nothing needs unwrapping."""
    mat, nt, bsdf = shader(name)
    position = nt.nodes.new('ShaderNodeNewGeometry')
    mapping = nt.nodes.new('ShaderNodeMapping')
    mapping.inputs['Scale'].default_value = (repeat,) * 3
    mapping.inputs['Rotation'].default_value = (0, math.pi / 2 if turned else 0, 0)
    nt.links.new(position.outputs['Position'], mapping.inputs['Vector'])

    def layer(kind, colour):
        node = nt.nodes.new('ShaderNodeTexImage')
        node.image = picture(os.path.join(ASSETS, 'textures', f'{texture}_{kind}.jpg'), colour)
        node.projection = 'BOX'
        node.projection_blend = 0.1
        nt.links.new(mapping.outputs[0], node.inputs[0])
        return node.outputs['Color']

    nt.links.new(multiply(nt, layer('diff', True), tint), bsdf.inputs['Base Color'])
    limits = nt.nodes.new('ShaderNodeMapRange')
    limits.inputs['To Min'].default_value, limits.inputs['To Max'].default_value = rough
    nt.links.new(layer('rough', False), limits.inputs['Value'])
    nt.links.new(limits.outputs[0], bsdf.inputs['Roughness'])
    normal = nt.nodes.new('ShaderNodeNormalMap')
    normal.inputs['Strength'].default_value = relief
    nt.links.new(layer('nor', False), normal.inputs['Color'])
    nt.links.new(normal.outputs[0], bsdf.inputs['Normal'])
    return mat


def plain(name, colour, rough=0.5, metal=0.0):
    mat, _, bsdf = shader(name)
    bsdf.inputs['Base Color'].default_value = (*colour, 1)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    return mat


def bindings():
    """Old leather and cloth: every copy of a book picks its own colour, wear and gilding."""
    mat, nt, bsdf = shader('bindings')
    new, wire = nt.nodes.new, nt.links.new
    info, coord, position = new('ShaderNodeObjectInfo'), new('ShaderNodeTexCoord'), new('ShaderNodeNewGeometry')

    def calc(operation, a, b=None):
        node = new('ShaderNodeMath')
        node.operation = operation
        for socket, value in zip(node.inputs, (a, b)):
            if isinstance(value, (int, float)):
                socket.default_value = value
            elif value is not None:
                wire(value, socket)
        return node.outputs[0]

    ramp = new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'CONSTANT'
    dyes = ['3b1210', '5b3416', '13271c', '7a5226', '101a2e', '2a1509', '6b1d18', '8a6a3c', '1c1c1a', '4a2a12', '24381f', '4d1420', '9a7a4c', '2f1b10']
    while len(ramp.color_ramp.elements) < len(dyes):
        ramp.color_ramp.elements.new(0.5)
    for i, dye in enumerate(dyes):
        stop = ramp.color_ramp.elements[i]
        stop.position = i / len(dyes)
        stop.color = (*[(int(dye[k:k + 2], 16) / 255) ** 2.2 for k in (0, 2, 4)], 1)
    wire(info.outputs['Random'], ramp.inputs[0])

    noise = new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value, noise.inputs['Detail'].default_value = 9, 7
    wire(position.outputs['Position'], noise.inputs['Vector'])
    wear = new('ShaderNodeMix')
    wear.data_type, wear.blend_type = 'RGBA', 'OVERLAY'
    wear.inputs['Factor'].default_value = 0.75
    wire(ramp.outputs[0], wear.inputs['A'])
    wire(noise.outputs['Fac'], wear.inputs['B'])

    # Gilt rules at fixed heights on about two thirds of the spines, a label on some.
    split = new('ShaderNodeSeparateXYZ')
    wire(coord.outputs['Generated'], split.inputs[0])
    height = split.outputs['Z']
    near = lambda at, within: calc('LESS_THAN', calc('ABSOLUTE', calc('SUBTRACT', height, at)), within)
    chance = lambda seed, above: calc('GREATER_THAN', calc('FRACT', calc('MULTIPLY', info.outputs['Random'], seed)), above)
    rules = None
    for at, within in ((0.1, 0.007), (0.13, 0.004), (0.3, 0.006), (0.68, 0.006), (0.86, 0.004), (0.9, 0.007)):
        rules = near(at, within) if rules is None else calc('MAXIMUM', rules, near(at, within))
    gold = calc('MULTIPLY', rules, chance(37.0, 0.36))
    label = calc('MULTIPLY', calc('MULTIPLY', near(0.77, 0.055), chance(91.0, 0.6)), 0.85)

    colour = wear.outputs['Result']
    for amount, paint in ((label, (0.03, 0.012, 0.01, 1)), (gold, (0.75, 0.5, 0.18, 1))):
        over = new('ShaderNodeMix')
        over.data_type = 'RGBA'
        over.inputs['B'].default_value = paint
        wire(amount, over.inputs['Factor'])
        wire(colour, over.inputs['A'])
        colour = over.outputs['Result']
    wire(colour, bsdf.inputs['Base Color'])
    wire(calc('MULTIPLY', gold, 0.9), bsdf.inputs['Metallic'])
    wire(calc('SUBTRACT', 0.62, calc('MULTIPLY', noise.outputs['Fac'], 0.3)), bsdf.inputs['Roughness'])
    bump = new('ShaderNodeBump')
    bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = 0.25, 0.002
    wire(noise.outputs['Fac'], bump.inputs['Height'])
    wire(bump.outputs[0], bsdf.inputs['Normal'])
    return mat


def lampshade():
    """Fabric lit from inside."""
    mat, nt, _ = shader('lampshade')
    nt.nodes.clear()
    out, add = nt.nodes.new('ShaderNodeOutputMaterial'), nt.nodes.new('ShaderNodeAddShader')
    cloth, glow = nt.nodes.new('ShaderNodeBsdfTranslucent'), nt.nodes.new('ShaderNodeEmission')
    cloth.inputs[0].default_value = (0.8, 0.62, 0.4, 1)
    glow.inputs[0].default_value, glow.inputs[1].default_value = (1.0, 0.55, 0.22, 1), 0.55
    nt.links.new(cloth.outputs[0], add.inputs[0])
    nt.links.new(glow.outputs[0], add.inputs[1])
    nt.links.new(add.outputs[0], out.inputs[0])
    return mat


def night_sky():
    """Moonlit cloud above, dark trees below."""
    mat, nt, _ = shader('sky')
    nt.nodes.clear()
    new, wire = nt.nodes.new, nt.links.new
    out, glow, ramp, split, position, noise = (new(f'ShaderNode{n}') for n in ('OutputMaterial', 'Emission', 'ValToRGB', 'SeparateXYZ', 'NewGeometry', 'TexNoise'))
    noise.inputs['Scale'].default_value, noise.inputs['Detail'].default_value = 2.2, 8
    wire(position.outputs['Position'], noise.inputs['Vector'])
    wire(position.outputs['Position'], split.inputs[0])
    value = split.outputs['Z']
    for scale, offset in ((0.2, -0.12), (0.35, None)):
        step = new('ShaderNodeMath')
        step.operation = 'MULTIPLY_ADD'
        step.inputs[1].default_value = scale
        if offset is None:
            wire(noise.outputs['Fac'], step.inputs[0])
            wire(value, step.inputs[2])
        else:
            wire(value, step.inputs[0])
            step.inputs[2].default_value = offset
        value = step.outputs[0]
    low, high = ramp.color_ramp.elements
    low.position, low.color = 0.12, (0.004, 0.007, 0.012, 1)
    high.position, high.color = 0.5, (0.075, 0.125, 0.25, 1)
    ramp.color_ramp.elements.new(0.3).color = (0.012, 0.022, 0.045, 1)
    wire(value, ramp.inputs[0])
    wire(ramp.outputs[0], glow.inputs[0])
    glow.inputs[1].default_value = 0.95
    wire(glow.outputs[0], out.inputs[0])
    return mat


# ------------------------------------------------------------------- geometry

def place(name, data, material=None):
    ob = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(ob)
    if material:
        data.materials.clear()
        data.materials.append(material)
    return ob


def box(centre, size, material, bevel=0.006, name='part'):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges, offset=min(bevel, min(size) * 0.3), segments=2, profile=0.6, affect='EDGES')
    bm.to_mesh(mesh)
    bm.free()
    ob = place(name, mesh, material)
    ob.location = centre
    return ob


def lathe(points, material, segments=40):
    """Turned object from (radius, height) pairs."""
    mesh = bpy.data.meshes.new('turned')
    ring = lambda r, z: [(r * math.cos(2 * math.pi * i / segments), r * math.sin(2 * math.pi * i / segments), z) for i in range(segments)]
    verts = [v for r, z in points for v in ring(r, z)]
    faces = []
    for j in range(len(points) - 1):
        for i in range(segments):
            k = (i + 1) % segments
            faces.append((j * segments + i, j * segments + k, (j + 1) * segments + k, (j + 1) * segments + i))
    mesh.from_pydata(verts, [], faces)
    for face in mesh.polygons:
        face.use_smooth = True
    return place('turned', mesh, material)


def light(kind, at, towards, energy, colour, size, size_y=None):
    data = bpy.data.lights.new('light', kind)
    data.energy, data.color = energy, colour
    if kind == 'AREA':
        data.size = size
        if size_y:
            data.shape, data.size_y = 'RECTANGLE', size_y
    else:
        data.shadow_soft_size = size
    ob = place('light', data)
    ob.location = at
    if towards:
        ob.rotation_euler = (Vector(towards) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    return ob


def model(name, at, turn=0.0, scale=(1, 1, 1), tint=None):
    """A Poly Haven model, optionally dyed."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=glob.glob(os.path.join(ASSETS, 'models', name, '*.gltf'))[0])
    parts = [o for o in bpy.data.objects if o not in before]
    root = place(name, None)
    for part in parts:
        if part.parent is None:
            part.parent = root
    root.location, root.rotation_euler, root.scale = at, (0, 0, math.radians(turn)), scale
    if tint:
        for mat in {slot.material for p in parts if p.type == 'MESH' for slot in p.material_slots}:
            nt = mat.node_tree
            bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
            links = bsdf.inputs['Base Color'].links
            if links:
                nt.links.new(multiply(nt, links[0].from_socket, tint), bsdf.inputs['Base Color'])
    return root


# ------------------------------------------------------------------ bookcases

class Joinery:
    """The library's woodwork, and the books that fill it."""

    def __init__(self):
        wood = lambda name, tint, rough, relief, turned=False: photographic(name, 'wood_table_001', 0.9, tint, rough, relief, turned)
        self.upright = wood('upright', (0.95, 0.85, 0.75), (0.25, 0.7), 0.4)
        self.level = wood('level', (0.95, 0.85, 0.75), (0.25, 0.7), 0.4, turned=True)
        self.inside = wood('inside', (0.4, 0.34, 0.3), (0.5, 0.9), 0.3)
        self.brass = plain('brass', (0.72, 0.45, 0.16), 0.28, 1.0)
        cover = bindings()
        self.books = []
        for roundness in (0.1, 0.16, 0.05):
            mesh = self.volume(roundness)
            mesh.materials.append(cover)
            self.books.append(mesh)

    @staticmethod
    def volume(roundness, steps=9):
        """A book of unit size with its spine rounded towards -y."""
        outline = [(0.5, 1.0), (-0.5, 1.0)]
        for i in range(steps + 1):
            a = math.pi * i / steps
            outline.append((-0.5 * math.cos(a), 0.1 - roundness * math.sin(a)))
        n = len(outline)
        mesh = bpy.data.meshes.new('book')
        faces = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
        faces += [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        mesh.from_pydata([(x, y, z) for z in (0, 1) for x, y in outline], [], faces)
        return mesh

    def case(self, front, height, rows, turn=0.0):
        """One bookcase. `front` is the middle of its front edge on the floor."""
        frame = Matrix.Translation(front) @ Matrix.Rotation(turn, 4, 'Z')
        post, depth = 0.09, 0.34

        def add(centre, size, material, bevel=0.006):
            box(centre, size, material, bevel).matrix_world = frame @ Matrix.Translation(centre)

        for side in (-1, 1):
            x = side * CASE / 2
            add((x, depth / 2 - 0.02, height / 2), (post, depth + 0.04, height), self.upright)
            add((x, -0.035, height / 2), (post * 0.55, 0.03, height - 0.3), self.upright)
            add((x, depth / 2 - 0.04, 0.09), (post + 0.05, depth + 0.1, 0.18), self.upright)
        add((0, depth + 0.01, height / 2), (CASE, 0.02, height), self.inside, 0)
        add((0, depth / 2, 0.08), (CASE, depth - 0.02, 0.16), self.level)
        add((0, depth / 2 - 0.02, height + 0.06), (CASE + post, depth + 0.06, 0.16), self.level)
        add((0, depth / 2 - 0.05, height + 0.18), (CASE + post + 0.06, depth + 0.16, 0.08), self.level, 0.02)
        add((0, depth / 2 - 0.07, height + 0.25), (CASE + post + 0.1, depth + 0.22, 0.05), self.level, 0.015)
        pitch = (height - 0.16) / rows
        for row in range(rows):
            z = 0.16 + row * pitch
            add((0, depth / 2, z), (CASE - post + 0.01, depth - 0.01, 0.026), self.level, 0.004)
            self.fill(frame, CASE - post - 0.02, z + 0.013, pitch - 0.045)

    def fill(self, frame, width, z, room):
        """Runs of matching volumes, the odd gap, the odd leaning book."""
        x = -width / 2
        rng.uniform(0.72, 0.95), rng.uniform(0.028, 0.045)  # keeps the arrangement of the published picture
        run = 0
        while x < width / 2 - 0.02:
            if run <= 0:
                run = rng.randint(3, 12)
                tall, thick = room * rng.uniform(0.66, 0.97), rng.uniform(0.022, 0.052)
                if rng.random() < 0.15:
                    x += rng.uniform(0.03, 0.14)
            run -= 1
            w = thick * rng.uniform(0.85, 1.2)
            h = min(room, tall * rng.uniform(0.96, 1.03))
            d = rng.uniform(0.17, 0.24)
            if x + w > width / 2:
                break
            book = place('book', rng.choice(self.books))
            lean = rng.uniform(0.05, 0.16) if rng.random() < 0.035 else 0
            at = Matrix.Translation((x + w / 2, rng.uniform(0.02, 0.05), z))
            book.matrix_world = frame @ at @ Matrix.Rotation(lean, 4, 'Y') @ Matrix.Diagonal((w * 0.97, d, h, 1))
            x += w + (h * math.sin(lean) if lean else 0)

    def table_lamp(self, at):
        profile = [(0, 0), (0.075, 0), (0.08, 0.01), (0.06, 0.025), (0.022, 0.05), (0.03, 0.09), (0.036, 0.13), (0.026, 0.18), (0.01, 0.21), (0.008, 0.34), (0, 0.34)]
        lathe(profile, self.brass).location = at
        lathe([(0.085, 0.46), (0.155, 0.27)], lampshade(), 48).location = at
        light('POINT', at + Vector((0, 0, 0.35)), None, 8, WARM, 0.035)

    def writing_table(self):
        """The engineer's table and chair. In their own frame he sits at the origin and looks along -y."""
        here = Matrix.Translation(SEAT) @ Matrix.Rotation(FACING, 4, 'Z')
        w, d, y = 1.24, 0.66, -0.64  # of the top, and where its middle is

        def add(part, x, y, z):
            part.matrix_world = here @ Matrix.Translation((x, y, z))

        add(box((0, 0, 0), (w, d, 0.032), self.level, 0.012), 0, y, TABLE_Z - 0.016)
        add(box((0, 0, 0), (w - 0.07, d - 0.07, 0.014), self.level, 0.005), 0, y, TABLE_Z - 0.039)
        rail = 0.1
        for side in (-1, 1):
            add(box((0, 0, 0), (w - 0.2, 0.022, rail), self.level, 0.003), 0, y + side * (d / 2 - 0.075), TABLE_Z - 0.046 - rail / 2)
            add(box((0, 0, 0), (0.022, d - 0.2, rail), self.level, 0.003), side * (w / 2 - 0.075), y, TABLE_Z - 0.046 - rail / 2)
        turned = [(0, 0), (0.014, 0), (0.021, 0.02), (0.015, 0.045), (0.017, 0.07), (0.026, 0.42), (0.028, 0.5), (0.019, 0.525), (0.03, 0.55), (0.019, 0.575), (0.019, 0.6)]
        for x in (-1, 1):
            for side in (-1, 1):
                corner = (x * (w / 2 - 0.075), y + side * (d / 2 - 0.075))
                add(lathe(turned, self.level, 24), *corner, 0)
                add(box((0, 0, 0), (0.056, 0.056, 0.125), self.upright, 0.004), *corner, TABLE_Z - 0.046 - 0.0625)
        model('GreenChair_01', here @ Vector((0, 0.02, 0)), turn=math.degrees(FACING), scale=(0.9, 0.95, 1.03), tint=(0.8, 0.62, 0.42))

    def ladder(self, at):
        root = place('ladder', None)
        root.location, root.rotation_euler = at, (0, math.radians(-13), 0)
        for side in (-1, 1):
            box((0, side * 0.2, 1.45), (0.055, 0.03, 2.95), self.upright).parent = root
        for i in range(9):
            box((0, 0, 0.25 + i * 0.31), (0.08, 0.4, 0.024), self.level).parent = root


# ----------------------------------------------------------------------- room

def build():
    """Models and lights the room. Returns `pose(frame, phase)`, which moves its people."""
    world = bpy.data.worlds.new('night')
    bpy.context.scene.world = world
    world.use_nodes = True
    ambient = world.node_tree.nodes['Background']
    ambient.inputs[0].default_value, ambient.inputs[1].default_value = (0.35, 0.42, 0.6, 1), 0.02

    joinery = Joinery()
    tall = 3.75
    window = 3.13
    for x in (-4.06, -2.9, -1.74, -0.58, 0.58, 1.74, 4.52, 5.68):
        joinery.case(Vector((x, BACK, 0)), tall, rows=11)
    # A run of cases on the left, side on, that leads the eye into the room.
    along = [3.93 + i * CASE for i in range(4)]
    for y in along:
        joinery.case(Vector((-2.36, y, 0)), 3.0, rows=9, turn=math.pi / 2)
    box((-2.56, 3.28, 1.5), (0.46, 0.05, 3.0), photographic('end panel', 'wooden_panels', 0.55, (0.7, 0.6, 0.55), (0.3, 0.75), 0.8))

    box((0, 3, -0.05), (16, 16, 0.1), photographic('floor', 'herringbone_parquet', 0.55, (0.34, 0.22, 0.14), (0.18, 0.55), 0.3), 0)
    wall = photographic('wall', 'wooden_panels', 0.4, (0.45, 0.36, 0.3), (0.35, 0.8), 0.8)
    for centre, size in (((-5.4, 3, 2.3), (0.1, 16, 4.6)), ((6.4, 3, 2.3), (0.1, 16, 4.6)), ((0, -5, 2.3), (16, 0.1, 4.6))):
        box(centre, size, wall, 0)
    box((0, 3, 4.65), (16, 16, 0.1), plain('ceiling', (0.09, 0.06, 0.045), 0.9), 0)
    for y in (0.5, 2.6, 4.7, 6.8):
        box((0, y, 4.52), (16, 0.22, 0.2), joinery.level)

    # Window: deep reveal, leaded bars, a moonlit garden beyond.
    w, sill, top, y = 1.5, 0.42, 3.5, BACK + 0.18
    for side in (-1, 1):
        box((window + side * (w / 2 + 0.06), y, 2.1), (0.12, 0.5, 4.2), joinery.upright)
    box((window, y - 0.06, sill), (w + 0.2, 0.5, 0.06), joinery.level)
    box((window, y + 0.05, sill / 2), (w, 0.3, sill), joinery.upright)
    box((window, y, top + 0.45), (w + 0.2, 0.5, 0.9), joinery.level)
    lead = plain('lead', (0.02, 0.016, 0.014), 0.5)
    for i in range(1, 4):
        box((window - w / 2 + i * w / 4, y + 0.1, (sill + top) / 2), (0.05 if i == 2 else 0.028, 0.04, top - sill), lead, 0.004)
    for i in range(1, 8):
        box((window, y + 0.1, sill + i * (top - sill) / 8), (w, 0.035, 0.022), lead, 0.004)
    box((window, y + 1.3, 2), (6, 0.02, 5), night_sky(), 0)

    model('marble_bust_01', (0.0, BACK - 0.1, 3.99))
    joinery.ladder((-2.04, 6.2, 0))
    joinery.writing_table()
    # A lamp beside his chair, at the edge of the picture: squarer windows crop it without missing anything.
    # Any taller, and the desk in front would mirror its shade.
    lamp = SEAT + Vector((0.735, 0.55, 0))
    model('side_table_tall_01', lamp)
    joinery.table_lamp(lamp + Vector((0, 0, 0.761)))

    from people import populate
    pose = populate()

    # Small warm sources low in the room; the top falls away into the dark.
    for x, energy in ((-4.06, 13), (-2.9, 13), (-1.74, 10), (-0.58, 5), (0.58, 5), (1.74, 9), (4.52, 13), (5.68, 13)):
        light('AREA', (x, BACK - 0.42, tall + 0.1), (x, BACK - 0.02, 1.0), energy, WARM, 0.8, 0.06)
    for y in along:
        light('AREA', (-1.9, y, 3.1), (-2.34, y, 0.9), 13, WARM, 0.06, 0.8)
    light('AREA', (window + 0.5, BACK + 1.1, 3.6), (window - 1.4, 3.6, 0.4), 60, MOON, 1.4, 2.4)
    light('AREA', (0.2, 1.2, 4.3), (0.2, 1.6, 0), 26, WARM, 1.4)
    # What that lamp and the ceiling throw over the engineer's shoulders.
    light('AREA', lamp + Vector((0, 0, 1.9)), SEAT + Vector((0, 0, 1.1)), 11, WARM, 0.35)
    # A softer one above and before him, so that his face and the table are not lit by the screen alone.
    light('AREA', SEAT + Vector((-1.5, -1.7, 2.5)), SEAT + Vector((-0.2, -0.1, 0.95)), 32, WARM, 0.8)
    # What reaches under the table from the visitor's side, so that its legs and his do not vanish.
    light('AREA', SEAT + Vector((-0.6, -2.7, 0.8)), SEAT + Vector((-0.1, -0.2, 0.4)), 15, WARM, 0.6)
    return pose


def desk_probe():
    """The desk and its lantern, which only the light probe needs to see."""
    wood = photographic('desk', 'wood_table_001', 0.9, (0.95, 0.85, 0.75), (0.25, 0.7), 0.4, turned=True)
    box((0, 0.2, DESK_Z - 0.03), (3.2, 1.2, 0.06), wood)
    light('AREA', (-0.75, -0.55, 2.25), (0.0, 0.0, 0.8), 20, (1.0, 0.76, 0.5), 0.9, 0.5).visible_camera = True
