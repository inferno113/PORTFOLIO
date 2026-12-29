"""Renders the room behind the desk into public/scene. Needs Blender 4.5 and `node tools/room/fetch.mjs`.

    blender -b --factory-startup -P tools/room/render.py -- still            room.webp   (about 25 s)
    blender -b --factory-startup -P tools/room/render.py -- probe            room.hdr    (about 10 s)
    blender -b --factory-startup -P tools/room/render.py -- people           frames of whoever moves (about 4 min)
    blender -b --factory-startup -P tools/room/render.py -- clip             joins those frames into people.mp4

Options: --out <file or folder>, --samples <n>, --width <px>, --sharp (no depth of field), --frames <first> <last>
Times are for an RTX 3050 laptop. Render `still` and `people` with the same width.
"""
import argparse
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import bpy

SITE = os.path.join(HERE, '..', '..', 'public', 'scene')
FRAMES = os.path.join(HERE, 'out')

# Extent of the picture as tangents from the eye: BACKDROP in src/config/scene.ts.
LEFT, RIGHT, BOTTOM, TOP = -0.7, 0.7, -0.225, 0.255
WIDTH = 2400
HEIGHT = round(WIDTH * (TOP - BOTTOM) / (RIGHT - LEFT))

# The loop: 9 seconds, plus the frames that fade its end into its beginning. FIRST is a frame of motion capture.
COUNT, FADE, FPS, FIRST = 216, 16, 24, 1
# Windows around whoever moves, as left, bottom, right, top in pixels of the picture: the numbers in
# BACKDROP.people. Sizes must be even, for the video. The outer tenth of a window blends into the still,
# so anything that moves has to stay clear of it or its edges show twice.
WINDOWS = {'engineer': (1815, 212, 2079, 546)}


def options():
    parser = argparse.ArgumentParser(prog='render.py')
    parser.add_argument('job', choices=('still', 'probe', 'people', 'clip'))
    parser.add_argument('--out')
    parser.add_argument('--samples', type=int)
    parser.add_argument('--width', type=int, default=WIDTH)
    parser.add_argument('--sharp', action='store_true')
    parser.add_argument('--frames', type=int, nargs=2, default=(0, COUNT + FADE))
    parser.add_argument('--frames-from', help='for clip: where people wrote its frames')
    return parser.parse_args(sys.argv[sys.argv.index('--') + 1:])


def renderer(samples):
    scene = bpy.context.scene
    prefs = bpy.context.preferences.addons['cycles'].preferences
    scene.render.engine = 'CYCLES'
    for backend in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI', 'METAL'):
        try:
            prefs.compute_device_type = backend
        except TypeError:
            continue  # not built for this platform
        prefs.get_devices()
        found = [d for d in prefs.devices if d.type == backend]
        if found:
            for device in prefs.devices:
                device.use = device in found
            scene.cycles.device = 'GPU'
            break
    cycles = scene.cycles
    cycles.samples = samples
    cycles.use_denoising, cycles.denoiser = True, 'OPENIMAGEDENOISE'
    cycles.max_bounces = 6
    cycles.diffuse_bounces = cycles.glossy_bounces = cycles.transmission_bounces = 3
    cycles.sample_clamp_indirect = 4
    cycles.caustics_reflective = cycles.caustics_refractive = False
    # The same noise in every frame, so whatever stands still in the clip stays perfectly still.
    cycles.use_animated_seed, cycles.seed = False, 3
    scene.render.use_persistent_data = True
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    return scene


def camera(scene, width, sharp):
    from scene import EYE

    data = bpy.data.cameras.new('camera')
    ob = bpy.data.objects.new('camera', data)
    scene.collection.objects.link(ob)
    scene.camera = ob
    ob.location, ob.rotation_euler = EYE, (math.radians(90), 0, 0)
    span = RIGHT - LEFT
    data.sensor_fit, data.sensor_width, data.lens = 'HORIZONTAL', 36, 36 / span
    data.shift_y = (TOP + BOTTOM) / 2 / span
    data.clip_start = 0.05
    # Focused on the books, with the blur of a 45 mm lens at f/4.2.
    data.dof.use_dof = not sharp
    data.dof.focus_distance = 1.8
    data.dof.aperture_fstop = 4.2 * data.lens / 44.8
    scene.render.resolution_x, scene.render.resolution_y = width, round(width * (TOP - BOTTOM) / span)
    scene.render.resolution_percentage = 100


def still(args):
    from scene import build

    pose = build()
    scene = renderer(args.samples or 160)
    camera(scene, args.width, args.sharp)
    # The loop opens on what follows its last frame, so the still shows that moment.
    pose(FIRST)  # where the curl of his fingers is taken from, as in the loop
    pose(FIRST + COUNT * 30 / FPS)
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.quality = 84
    scene.render.filepath = os.path.abspath(args.out or os.path.join(SITE, 'room.webp'))
    bpy.ops.render.render(write_still=True)


def probe(args):
    from mathutils import Vector
    from scene import DESK_Z, build, desk_probe

    pose = build()
    desk_probe()
    scene = renderer(args.samples or 256)
    pose(FIRST)
    data = bpy.data.cameras.new('probe')
    data.type, data.panorama_type, data.clip_start = 'PANO', 'EQUIRECTANGULAR', 0.01
    ob = bpy.data.objects.new('probe', data)
    scene.collection.objects.link(ob)
    scene.camera = ob
    ob.location = Vector((0.0, -0.16, DESK_Z + 0.2))
    # three.js puts +x at the centre of an equirectangular map and +z to its right.
    ob.rotation_euler = (math.radians(90), 0, math.radians(-90))
    scene.render.resolution_x, scene.render.resolution_y = 512, 256
    scene.view_settings.view_transform = 'Raw'
    scene.view_settings.look = 'None'
    scene.render.image_settings.file_format = 'HDR'
    scene.render.filepath = os.path.abspath(args.out or os.path.join(SITE, 'room.hdr'))
    bpy.ops.render.render(write_still=True)


def people(args):
    from scene import build

    pose = build()
    scene = renderer(args.samples or 64)
    camera(scene, args.width, args.sharp)
    scene.render.use_border = scene.render.use_crop_to_border = True
    folder = os.path.abspath(args.out or FRAMES)
    pose(FIRST)  # as in the still; also lets the frames be shared out between several runs
    for i in range(*args.frames):
        pose(FIRST + i * 30 / FPS, (i / COUNT) % 1.0)
        for name, (x0, y0, x1, y1) in WINDOWS.items():
            r = scene.render
            # Aimed a quarter of a pixel inside each one, so that rounding cannot pick its neighbour.
            r.border_min_x, r.border_max_x = ((x + 0.25) / WIDTH for x in (x0, x1))
            r.border_min_y, r.border_max_y = ((y + 0.25) / HEIGHT for y in (y0, y1))
            r.filepath = os.path.join(folder, f'{name}_{i:03d}.png')
            bpy.ops.render.render(write_still=True)


def clip(args):
    """Puts the windows side by side and encodes them. Colours pass through untouched."""
    import numpy as np

    frames = os.path.abspath(args.frames_from or FRAMES)
    joined = os.path.join(frames, 'joined')
    os.makedirs(joined, exist_ok=True)

    def read(name):
        image = bpy.data.images.load(os.path.join(frames, name))
        image.colorspace_settings.name = 'Non-Color'
        w, h = image.size
        pixels = np.empty(w * h * 4, dtype=np.float32)
        image.pixels.foreach_get(pixels)
        bpy.data.images.remove(image)
        x0, y0, x1, y1 = WINDOWS[name.rsplit('_', 1)[0]]
        return pixels.reshape(h, w, 4)[:y1 - y0, :x1 - x0]

    for i in range(COUNT):
        halves = []
        for window in WINDOWS:
            half = read(f'{window}_{i:03d}.png')
            if i < FADE:
                k = (i + 1) / (FADE + 1)
                k = k * k * (3 - 2 * k)
                half = half * k + read(f'{window}_{COUNT + i:03d}.png') * (1 - k)
            halves.append(half)
        pixels = np.concatenate(halves, axis=1)
        height, width = pixels.shape[:2]
        image = bpy.data.images.new('joined', width, height)
        image.colorspace_settings.name = 'Non-Color'
        image.pixels.foreach_set(pixels.astype(np.float32).ravel())
        image.filepath_raw, image.file_format = os.path.join(joined, f'{i + 1:04d}.png'), 'PNG'
        image.save()
        bpy.data.images.remove(image)

    scene = bpy.context.scene
    scene.sequence_editor_create()
    strip = scene.sequence_editor.strips.new_image('loop', os.path.join(joined, '0001.png'), channel=1, frame_start=1)
    for i in range(2, COUNT + 1):
        strip.elements.append(f'{i:04d}.png')
    strip.frame_final_duration = COUNT
    scene.frame_start, scene.frame_end, scene.render.fps = 1, COUNT, FPS
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = width, height, 100
    scene.view_settings.view_transform = 'Standard'
    scene.sequencer_colorspace_settings.name = 'sRGB'
    scene.render.image_settings.file_format = 'FFMPEG'
    video = scene.render.ffmpeg
    video.format, video.codec, video.audio_codec = 'MPEG4', 'H264', 'NONE'
    video.constant_rate_factor, video.ffmpeg_preset, video.gopsize = 'MEDIUM', 'BEST', 30
    scene.render.use_file_extension = False
    scene.render.filepath = os.path.abspath(args.out or os.path.join(SITE, 'people.mp4'))
    bpy.ops.render.render(animation=True)


if __name__ == '__main__':
    chosen = options()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    {'still': still, 'probe': probe, 'people': people, 'clip': clip}[chosen.job](chosen)
    print('DONE', chosen.job)
