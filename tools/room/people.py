"""The engineer at his laptop: a Microsoft Rocketbox avatar (MIT), seated by motion capture and typing by hand."""
import glob
import math
import os
import random

import bpy
from mathutils import Matrix, Quaternion, Vector

from scene import ASSETS, FACING, SEAT, TABLE_Z, box, light, place, plain

UP = Vector((0, 0, 1))
WHO, CLIP = 'Male_Adult_02', 'm_sit_chair_breathe_01'
SPINE = ('Spine', 'Spine1', 'Spine2', 'Neck', 'Head')
ARM = ('Clavicle', 'UpperArm', 'Forearm', 'Hand')
FINGERS = [f'{side} Finger{finger}{joint}' for side in 'LR' for finger in range(5) for joint in ('', '1', '2')]
# How far each part of his back bends towards the screen, in degrees, on top of how the clip holds it.
LEAN = {'Spine': 5, 'Spine1': 8, 'Spine2': 11, 'Neck': 19, 'Head': 29}


def load(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=path)
    return [o for o in bpy.data.objects if o not in before]


def armature(objects):
    return next(o for o in objects if o.type == 'ARMATURE')


def avatar(who):
    objects = load(os.path.join(ASSETS, 'people', who, f'{who}.fbx'))
    for ob in objects:
        if ob.type == 'MESH':
            for slot in ob.material_slots:
                dress(slot.material, who)
    return armature(objects)


def dress(mat, who):
    """Rebuilds an avatar's material from its texture files: m003_body_color.tga and so on."""
    files = {os.path.basename(p)[:-4].split('_', 1)[1]: p for p in glob.glob(os.path.join(ASSETS, 'people', who, '*.tga'))}
    kind = mat.name.split('_')[-1].split('.')[0]  # body, head or opacity
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out, bsdf = nt.nodes.new('ShaderNodeOutputMaterial'), nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bsdf.outputs[0], out.inputs[0])

    def texture(name, colour):
        node = nt.nodes.new('ShaderNodeTexImage')
        node.image = bpy.data.images.load(files[name], check_existing=True)
        if not colour:
            node.image.colorspace_settings.name = 'Non-Color'
        return node

    colour = texture(f'{kind}_color', True)
    nt.links.new(colour.outputs['Color'], bsdf.inputs['Base Color'])
    if kind == 'opacity':  # hair and lashes
        nt.links.new(colour.outputs['Alpha'], bsdf.inputs['Alpha'])
        bsdf.inputs['Roughness'].default_value = 0.55
        return
    normal = nt.nodes.new('ShaderNodeNormalMap')
    normal.inputs['Strength'].default_value = 0.8
    nt.links.new(texture(f'{kind}_normal', False).outputs['Color'], normal.inputs['Color'])
    nt.links.new(normal.outputs[0], bsdf.inputs['Normal'])
    bsdf.inputs['Roughness'].default_value = 0.6 if kind == 'head' else 0.85
    if kind == 'head':
        bsdf.inputs['Subsurface Weight'].default_value = 0.12
        bsdf.inputs['Subsurface Radius'].default_value = (0.012, 0.005, 0.003)


def clip(name):
    """The skeleton that carries a motion clip. It is never rendered."""
    objects = load(os.path.join(ASSETS, 'clips', f'{name}.max.fbx'))
    for ob in objects:
        ob.hide_render = True
    return armature(objects)


def follow_clip(who, source):
    """The two skeletons rest differently, so rotations are copied in world space."""
    for bone in who.pose.bones:
        if bone.name not in source.pose.bones:
            continue
        for kind in ('COPY_ROTATION', 'COPY_LOCATION') if bone.name == 'Bip01 Pelvis' else ('COPY_ROTATION',):
            c = bone.constraints.new(kind)
            c.target, c.subtarget = source, bone.name
            c.target_space = c.owner_space = 'WORLD'


class Joints:
    """World-space access to an avatar's joints after its clip is applied, and ways to override them."""

    def __init__(self, who):
        self.who = who

    def bone(self, name):
        return self.who.pose.bones[f'Bip01 {name}']

    def refresh(self):
        bpy.context.view_layer.update()
        self.posed = self.who.evaluated_get(bpy.context.evaluated_depsgraph_get())

    def matrix(self, name):
        return self.posed.matrix_world @ self.posed.pose.bones[f'Bip01 {name}'].matrix

    def at(self, name):
        return self.matrix(name).to_translation()

    def facing(self, name):
        return self.matrix(name).to_quaternion()

    def follow(self, name, on):
        for c in self.bone(name).constraints:
            c.mute = not on

    def set(self, name, rotation):
        """Gives a joint a rotation in the world, and leaves it where its parent holds it."""
        m = self.matrix(name)
        size = Matrix.Diagonal((*m.to_scale(), 1))
        self.bone(name).matrix = self.who.matrix_world.inverted() @ Matrix.Translation(m.to_translation()) @ rotation.to_matrix().to_4x4() @ size
        self.refresh()

    def turn(self, name, rotation):
        self.set(name, rotation @ self.facing(name))

    def reach(self, side, goal, elbow_towards):
        """Bends one arm so that its wrist arrives at `goal`."""
        upper, fore, hand = (f'{side} {part}' for part in ('UpperArm', 'Forearm', 'Hand'))
        shoulder, elbow, wrist = self.at(upper), self.at(fore), self.at(hand)
        a, b = (elbow - shoulder).length, (wrist - elbow).length
        distance = min((goal - shoulder).length, (a + b) * 0.995)
        ahead = (goal - shoulder).normalized()
        along = (a * a - b * b + distance * distance) / (2 * distance)
        out = elbow_towards - shoulder
        out = (out - ahead * out.dot(ahead)).normalized()
        bent = shoulder + ahead * along + out * math.sqrt(max(0, a * a - along * along))
        self.turn(upper, (elbow - shoulder).rotation_difference(bent - shoulder))
        elbow, wrist = self.at(fore), self.at(hand)
        self.turn(fore, (wrist - elbow).rotation_difference(shoulder + ahead * distance - elbow))

    def grain(self, side):
        """How a hand lies: along its middle finger, towards its thumb, and out of its palm when that faces down."""
        along = (self.at(f'{side} Finger2') - self.at(f'{side} Hand')).normalized()
        thumb = self.at(f'{side} Finger1') - self.at(f'{side} Finger4')
        return basis(along, thumb)

    def lay(self, side, along, thumb):
        """Turns a hand so that its fingers point `along`, with its index finger towards `thumb`."""
        now, then = Matrix(self.grain(side)).transposed(), Matrix(basis(along, thumb)).transposed()
        self.turn(f'{side} Hand', (then @ now.transposed()).to_quaternion())


def basis(along, thumb):
    along = along.normalized()
    thumb = (thumb - along * thumb.dot(along)).normalized()
    return along, thumb, along.cross(thumb)


def code_screen():
    """A dark editor full of highlighted code, as an emissive picture."""
    import numpy as np

    w, h = 320, 200
    pixels = np.zeros((h, w, 4), dtype=np.float32)
    pixels[:, :] = (0.012, 0.018, 0.032, 1)
    pixels[:, :26, :3] = (0.02, 0.028, 0.048)
    pick = random.Random(3)
    ink = [(0.35, 0.62, 1.0), (0.95, 0.55, 0.28), (0.55, 0.9, 0.5), (0.85, 0.85, 0.9), (0.75, 0.5, 1.0)]
    indent = 0
    for row in range(17):
        y = h - 16 - row * 11
        x = 36 + indent * 14
        for _ in range(pick.randint(1, 5)):
            run = pick.randint(10, 46)
            if x + run > w - 14:
                break
            pixels[y - 4:y, x:x + run, :3] = pick.choice(ink)
            x += run + 7
        indent = max(0, min(4, indent + pick.choice((-1, 0, 0, 1, 1))))
    image = bpy.data.images.new('code', w, h, float_buffer=True)
    image.colorspace_settings.name = 'Non-Color'
    image.pixels.foreach_set(pixels.ravel())
    image.pack()
    mat = bpy.data.materials.new('screen')
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out, glow, tex = (nt.nodes.new(f'ShaderNode{n}') for n in ('OutputMaterial', 'Emission', 'TexImage'))
    tex.image = image
    nt.links.new(tex.outputs['Color'], glow.inputs[0])
    glow.inputs[1].default_value = 5
    nt.links.new(glow.outputs[0], out.inputs[0])
    return mat


class Laptop:
    """Open towards +y, where its user sits; x runs across the keyboard. Its origin is the middle of its underside."""

    WIDTH, DEPTH, LEAN = 0.335, 0.232, math.radians(17)
    KEYS = 0.018  # height of the key tops

    def __init__(self):
        self.root = place('laptop', None)
        shell, keys = plain('aluminium', (0.42, 0.43, 0.45), 0.32, 0.9), plain('keys', (0.015, 0.015, 0.018), 0.5)
        w, d = self.WIDTH, self.DEPTH
        self.add(box((0, 0, 0), (w, d, 0.013), shell, 0.004), Matrix.Translation((0, 0, 0.0095)))
        self.add(box((0, 0, 0), (w * 0.86, d * 0.44, 0.002), keys, 0), Matrix.Translation((0, -0.028, 0.017)))
        lid = Matrix.Translation((0, -d / 2, 0.0155)) @ Matrix.Rotation(self.LEAN, 4, 'X')
        tall = 0.218
        self.add(box((0, 0, 0), (w, 0.007, tall), shell, 0.003), lid @ Matrix.Translation((0, 0, tall / 2)))
        face = bpy.data.meshes.new('screen')
        x, z = w * 0.475, tall * 0.94
        face.from_pydata([(x, 0, 0.012), (-x, 0, 0.012), (-x, 0, z), (x, 0, z)], [], [(0, 1, 2, 3)])
        uv = face.uv_layers.new()
        for loop, value in zip(uv.data, ((0, 0), (1, 0), (1, 1), (0, 1))):
            loop.uv = value
        self.add(place('screen', face, code_screen()), lid @ Matrix.Translation((0, 0.0042, 0)))
        # What the screen throws onto his face, hands and jumper.
        glow = light('AREA', (0, 0, 0), None, 1.4, (0.5, 0.72, 1.0), 0.28, 0.17)
        self.add(glow, lid @ Matrix.Translation((0, 0.02, tall * 0.55)) @ Matrix.Rotation(math.radians(98), 4, 'X'))

    def add(self, part, matrix):
        part.parent = self.root
        part.matrix_parent_inverse = Matrix()
        part.matrix_basis = matrix


def rising(value, low, high):
    """0 below `low`, 1 above `high`, smooth between."""
    k = min(1, max(0, (value - low) / (high - low)))
    return k * k * (3 - 2 * k)


def populate():
    """Adds the engineer. Returns `pose(frame, phase)`: a frame of motion capture, and 0..1 through the loop."""
    scene = bpy.context.scene
    engineer, sitting = avatar(WHO), clip(CLIP)
    seat = place('engineer', None)
    seat.location, seat.rotation_euler = SEAT, (0, 0, FACING)
    engineer.parent = sitting.parent = seat
    follow_clip(engineer, sitting)

    # Clips face -y; his left hand is towards +x.
    frame_of = Matrix.Translation(SEAT) @ Matrix.Rotation(FACING, 4, 'Z')
    ahead, aside = frame_of.to_3x3() @ Vector((0, -1, 0)), frame_of.to_3x3() @ Vector((1, 0, 0))
    laptop = Laptop()
    laptop.root.matrix_world = frame_of @ Matrix.Translation((0, -0.53, TABLE_Z))

    him = Joints(engineer)
    solved = [*SPINE, *(f'{side} {part}' for side in 'LR' for part in ARM)]
    held, bends = {}, {}

    def settle_fingers():
        """Keeps the relaxed curl his fingers have in the clip, and finds the axis each one taps about."""
        for name in FINGERS:
            bone = him.bone(name)
            parent = bone.parent
            rest = (parent.bone.matrix_local.inverted() @ bone.bone.matrix_local).to_quaternion()
            held[name] = rest.inverted() @ him.facing(parent.name[6:]).inverted() @ him.facing(name)
            along, _, palm = him.grain(name[0])
            palm = palm if palm.dot(UP) < 0 else -palm
            bends[name] = him.facing(name).inverted() @ along.cross(palm)
        for name in FINGERS:
            him.follow(name, False)
            him.bone(name).rotation_mode = 'QUATERNION'

    def pose(frame, phase=0.0):
        for name in solved:
            # Start clean: offsets left from the last frame would add up and stretch his arms.
            him.bone(name).matrix_basis.identity()
            him.follow(name, True)
        scene.frame_set(int(frame), subframe=frame - int(frame))
        him.refresh()
        if not held:
            settle_fingers()
        captured = {name: him.facing(name) for name in solved}
        for name in solved:
            him.follow(name, False)

        # Everything below repeats a whole number of times, so the loop closes on itself.
        t = phase * 2 * math.pi
        typing = rising(math.sin(2 * t + 0.9), -0.75, -0.3)  # two bursts, with a pause to read after each
        nod = math.radians(1.3) * math.sin(t) + math.radians(0.7) * math.sin(3 * t + 1) - math.radians(2.2) * (1 - typing)
        glance = math.radians(3) * math.sin(t + 0.6) + math.radians(1.5) * math.sin(2 * t)
        for name in SPINE:
            share = LEAN[name] / LEAN['Head']
            him.set(name, Quaternion(UP, glance * share ** 2) @ Quaternion(aside, math.radians(LEAN[name]) + nod * share) @ captured[name])
        leaning = Quaternion(aside, math.radians(LEAN['Spine2']))
        for side, sign in (('L', 1), ('R', -1)):
            for part in ARM:
                him.set(f'{side} {part}', leaning @ captured[f'{side} {part}'])
            # Fingers wander over the keys while he types. In a pause his right hand drops to the trackpad.
            busy = typing if side == 'R' else rising(math.sin(2 * t + 0.75), -0.8, -0.3)
            wander = Vector((0.016 * math.sin(5 * t + sign), 0.011 * math.sin(7 * t + 2 * sign), 0.0025 * math.sin(31 * t + sign))) * busy
            rest = Vector((0.05, 0.065, 0)) if side == 'R' else Vector((0.012, 0.012, 0))
            lift = UP * 0.05 * busy * (1 - busy)
            wrist = Vector((sign * 0.088, -0.385, TABLE_Z + Laptop.KEYS + 0.046)) + wander + rest * (1 - busy) + lift
            him.reach(side, frame_of @ wrist, him.at(f'{side} UpperArm') + aside * (sign * 0.35) - UP * 0.6 - ahead * 0.12)
            him.lay(side, ahead - aside * (sign * 0.2) - UP * 0.1, -aside * sign + UP * 0.12)
            for name in FINGERS:
                if name[0] != side:
                    continue
                finger, joint = int(name[8]), name[9:]
                tap = 0.0
                if finger and not joint:
                    beat = math.sin((5 + finger + (1 if side == 'R' else 0)) * t + 1.7 * finger * sign)
                    tap = math.radians(13) * max(0, beat) ** 3 * busy
                curl = math.radians(0 if finger == 0 else 9)
                him.bone(name).rotation_quaternion = held[name] @ Quaternion(bends[name], curl + tap)
        him.refresh()

    return pose
