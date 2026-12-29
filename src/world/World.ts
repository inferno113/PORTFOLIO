import gsap from 'gsap';
import * as THREE from 'three';
import { audio } from '../audio/audio';
import { BACKDROP, BOOK, COLORS, LAMP, LIGHT, PORTRAIT, PULL_RATE, READING, REFLECTED, ROW, SCROLL, TIMING } from '../config/scene';
import { books as bookData } from '../data/books';
import { locateDetail } from '../data/details';
import { getState, setState, transition, type Hotspot, type NoteBox } from '../state/store';
import { clamp, damp, lerp, smoothstep } from '../utils/math';
import { loadAssets, type SceneAssets } from './assets';
import { Backdrop } from './Backdrop';
import { CameraRig, type Pose } from './CameraRig';
import { Desk } from './desk/Desk';
import { Dust } from './Dust';
import { blankPaper, BookModel } from './library/BookModel';
import { applyLook } from './look';
import { FlipSheet } from './reading/FlipSheet';
import { ReadingLight } from './reading/readingLight';
import { SpreadCache, type SpreadTextures } from './reading/SpreadTextures';
import { setBindingTile } from './textures/bindings';
import { FONT } from './textures/canvas';

const X_AXIS = new THREE.Vector3(1, 0, 0);
const Y_AXIS = new THREE.Vector3(0, 1, 0);

/** What else stands on the desk and shades it; the books use the slots before these. */
const FOOTPRINT = { lamp: 6, frame: 7, cup: 8 } as const;

/** Paper reflects a little less than white, leaving headroom for the reading light. */
const PAPER_ALBEDO = 0.8;

const pause = (ms = 0): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Owns the scene and performs every transition. Each public async method is one
 * complete move of the state machine; the navigator awaits them in turn.
 */
export class World {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly rig = new CameraRig();
  private readonly timer = new THREE.Timer();
  private readonly raycaster = new THREE.Raycaster();
  private readonly readingLight = new ReadingLight();
  private readonly books: BookModel[] = [];
  private readonly dust: Dust;
  private backdrop!: Backdrop;
  private desk!: Desk;
  private sheet!: FlipSheet;
  private key!: THREE.SpotLight;
  private fill!: THREE.PointLight;
  /** How brightly everything but the lamp is lit. */
  private readonly room = { level: 1 };

  private readonly lowPower = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  private instant = false;
  private disposed = false;
  private frame = 0;
  /** The book driven by a timeline rather than standing in the row. */
  private held: BookModel | null = null;
  private cache: SpreadCache | null = null;
  private current: SpreadTextures | null = null;
  private timeline: gsap.core.Timeline | null = null;
  /** The opening push-in; anything the visitor does takes over from it. */
  private entrance: gsap.core.Timeline | null = null;
  /** First pages of a book the visitor is looking at, printed before they ask. */
  private prepared: { index: number; cache: SpreadCache } | null = null;
  private prepareTimer = 0;
  /** True while the cursor alone is what keeps a book out of the row. */
  private byHover = false;
  private releaseTimer = 0;
  private readonly pixelRatio = { value: 1, max: 1, slow: 0, fast: 0 };
  private fadeLightAt = Infinity;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    applyLook(this.renderer);
    // Asking the driver for shader logs is slow; only development needs them.
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV;
    this.renderer.setClearColor(COLORS.background, 1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.pixelRatio.max = Math.min(devicePixelRatio, this.lowPower ? 1.75 : 2);
    this.pixelRatio.value = this.pixelRatio.max;
    this.dust = new Dust(this.lowPower ? 60 : 170);
  }

  // ---------------------------------------------------------------- loading

  async load(): Promise<void> {
    const report = async (loadProgress: number, loadLabel: string): Promise<void> => {
      setState({ loadProgress, loadLabel });
      await pause();
    };
    await report(0.05, 'Setting the type');
    const [assets] = await Promise.all([loadAssets(), loadFonts()]);
    setBindingTile('leather', assets.leather);
    setBindingTile('linen', assets.linen);

    await report(0.3, 'Lighting the room');
    this.buildLight(assets);
    this.backdrop = new Backdrop(assets);

    for (const [i, data] of bookData.entries()) {
      await report(0.35 + (i / bookData.length) * 0.4, `Binding “${data.title}”`);
      const book = new BookModel(data, i);
      this.books.push(book);
    }

    await report(0.76, 'Polishing the desk');
    this.desk = new Desk(assets, {
      shadowSize: this.lowPower ? 1024 : 2048,
      mirrorResolution: this.lowPower ? 0.35 : 0.5,
      leatherWidth: this.lowPower ? 1024 : 1900,
    });
    const [lampX, , lampZ] = LAMP.base;
    this.desk.setFootprint(FOOTPRINT.lamp, { x: lampX, z: lampZ, halfWidth: 0.62, halfDepth: 0.62, turn: 0, strength: 0.9 });
    const { frame, cup } = PORTRAIT;
    this.desk.setFootprint(FOOTPRINT.frame, { x: frame.x, z: frame.z - 0.2, halfWidth: frame.width / 2, halfDepth: 0.2, turn: frame.turn, strength: 0.95 });
    this.desk.setFootprint(FOOTPRINT.cup, { x: cup.x, z: cup.z, halfWidth: cup.radius * 0.7, halfDepth: cup.radius * 0.7, turn: 0, strength: 0.9 });
    this.sheet = new FlipSheet(blankPaper);
    this.scene.add(this.backdrop.mesh, this.desk.group, this.sheet.group, this.dust.points, ...this.books.map((b) => b.group));

    this.desk.lamp.brightness = LIGHT.lampAtRest;
    this.desk.lamp.light.shadow.needsUpdate = true;
    this.resize();
    this.arrange(Infinity);
    this.rig.set(this.libraryPose());
    this.rig.update(0);
    await report(0.86, 'Lighting the lamps');
    await this.compile();
    this.warmUp();
    await report(1, 'Come in');

    addEventListener('resize', this.resize);
    this.canvas.addEventListener('webglcontextlost', this.onContextLost);
    this.timer.connect(document);
    this.tick();
  }

  /** Builds all shaders at once, off the main thread: those for the screen and those for the reflection. */
  private async compile(): Promise<void> {
    const { renderer, scene, rig } = this;
    const jobs: Promise<unknown>[] = [];
    this.desk.mirror.bind(renderer);
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh && object.layers.isEnabled(REFLECTED)) jobs.push(renderer.compileAsync(object, rig.camera, scene));
    });
    renderer.setRenderTarget(null);
    jobs.push(renderer.compileAsync(scene, rig.camera));
    await Promise.all(jobs);
  }

  /**
   * Draws every object once behind the loading screen, hidden ones included, so
   * that no shader or texture is prepared in the middle of an animation.
   */
  private warmUp(): void {
    const hidden: THREE.Object3D[] = [];
    this.scene.traverse((object) => {
      if (!object.visible) hidden.push(object);
    });
    for (const object of hidden) object.visible = true;
    this.desk.mirror.render(this.renderer, this.scene, this.rig.camera);
    this.renderer.render(this.scene, this.rig.camera);
    for (const object of hidden) object.visible = false;
  }

  /** The room lights come up as the loading screen lifts. */
  enter(): void {
    const pose = this.libraryPose();
    this.rig.set({ position: pose.position.clone().add(new THREE.Vector3(0, 0.3, 1.7)), target: pose.target });
    this.room.level = 0.2;
    transition('LIBRARY_IDLE');
    const opening = gsap.timeline({ onComplete: () => (this.entrance = null) });
    this.entrance = opening;
    opening.to(this.room, { level: 1, duration: this.time(TIMING.entrance), ease: 'power2.out' }, 0);
    this.moveCamera(opening, pose, TIMING.entrance, 0, 'power3.out');
    if (!this.reducedMotion.matches) this.backdrop.begin();
  }

  private endEntrance(): void {
    this.entrance?.kill();
    this.entrance = null;
  }

  private buildLight({ surroundings }: SceneAssets): void {
    const generator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = (surroundings ? generator.fromEquirectangular(surroundings) : generator.fromScene(simpleRoom(), 0.05)).texture;
    surroundings?.dispose();
    generator.dispose();

    // A broad lantern above and to the left, softened by its size.
    this.key = new THREE.SpotLight('#ffdcae', LIGHT.key, 46, 0.58, 1, 2);
    this.key.position.set(-5.4, 12.6, 10.2);
    this.key.target.position.set(2, 0.9, 0);
    this.key.castShadow = true;
    this.key.shadow.mapSize.setScalar(this.lowPower ? 1024 : 2048);
    this.key.shadow.camera.near = 5;
    this.key.shadow.camera.far = 30;
    this.key.shadow.bias = -0.0006;
    this.key.shadow.normalBias = 0.02;
    this.key.shadow.radius = 7;
    this.fill = new THREE.PointLight('#ffc78e', LIGHT.fill, 34, 2);
    this.fill.position.set(12.5, 6, 9.5);
    for (const light of [this.key, this.fill]) light.layers.enable(REFLECTED);
    this.scene.add(this.key, this.key.target, this.fill);
  }

  // ---------------------------------------------------------------- the row

  /** Slides one book out, and any other back in. */
  choose(index: number, byHover = false): void {
    const next = clamp(index, 0, this.books.length - 1);
    const { activeIndex, pulled } = getState();
    this.byHover = byHover;
    this.keep();
    if (pulled && next === activeIndex) return;
    this.endEntrance();
    setState({ activeIndex: next, pulled: true, anchor: this.anchorOf(next) });
    audio.play('slide');
    this.prepare(next);
  }

  release(): void {
    this.keep();
    if (!getState().pulled) return;
    setState({ pulled: false });
    audio.play('slide');
  }

  /** Cancels a pending return to the row. */
  private keep(): void {
    clearTimeout(this.releaseTimer);
    this.releaseTimer = 0;
  }

  /** Prints the first pages while the visitor is still deciding. */
  private prepare(index: number): void {
    clearTimeout(this.prepareTimer);
    if (this.prepared?.index === index) return;
    this.prepareTimer = window.setTimeout(() => {
      if (this.held || this.disposed) return;
      this.prepared?.cache.dispose();
      const cache = this.newCache(this.books[index]);
      this.prepared = { index, cache };
      void cache.get(-1).then(() => cache.get(0));
    }, 260);
  }

  private newCache(book: BookModel): SpreadCache {
    return new SpreadCache(book.data, this.pageTextureWidth(), (t) => this.renderer.initTexture(t));
  }

  // ------------------------------------------------------- opening and closing

  /** The chosen book turns flat in front of the row, and opens where it lies. */
  async openBook(bookId: string, spread: number): Promise<void> {
    const book = this.books.find((b) => b.data.id === bookId);
    if (!book) throw new Error(`Unknown book: ${bookId}`);
    transition('BOOK_TRANSITIONING');
    this.endEntrance();
    this.keep();
    clearTimeout(this.prepareTimer);
    this.canvas.style.cursor = '';
    this.held = book;
    setState({ activeIndex: book.index, pulled: true, side: 'left' });

    this.cache?.dispose();
    if (this.prepared?.index === book.index) this.cache = this.prepared.cache;
    else {
      this.prepared?.cache.dispose();
      this.cache = this.newCache(book);
    }
    this.prepared = null;
    const cache = this.cache;
    void cache.get(-1);
    void cache.get(spread);

    await this.dip(async () => {
      const line = gsap.timeline();
      const lead = (1 - book.pull) * 0.22;
      const landed = lead + TIMING.layDown;
      const opens = landed - 0.08;
      const turns = opens + TIMING.openCover * 0.7;

      audio.play('slide');
      if (lead > 0.02) line.to(book, { pull: 1, duration: this.time(lead), ease: 'power2.out', onUpdate: () => this.stand(book) }, 0);
      this.driveLay(line, book, 0, 1, TIMING.layDown, lead);
      if (getState().singlePage) {
        // One page fills a phone: follow the closed book down, then pan to its first page.
        this.moveCamera(line, this.rig.reading(book.data.scale, 'right'), landed - lead, lead, 'power2.inOut');
        this.moveCamera(line, this.readingPose(book), TIMING.toReading - TIMING.layDown, landed, 'power2.inOut');
      } else this.moveCamera(line, this.readingPose(book), TIMING.toReading, lead + 0.06, 'power2.inOut');
      line.to(this.rig, { parallax: 0, duration: this.time(0.8) }, this.time(lead));

      this.when(line, landed - 0.1, -1, cache, (flyleaf) => {
        transition('BOOK_LANDING');
        audio.play('thud');
        this.show(book, flyleaf);
      });
      line.call(() => {
        transition('BOOK_OPENING');
        audio.play('cover');
      }, undefined, this.time(opens));
      this.driveOpenness(line, book, 0, 1, TIMING.openCover, opens);

      // The room falls back as the lamp takes over.
      line.to(this.room, { level: LIGHT.roomWhileReading, duration: this.time(0.75), ease: 'power1.inOut' }, this.time(lead + 0.3));
      // Lit as the book touches down, while the lamp is still in view.
      const lit = landed - 0.2;
      line.call(() => audio.play('lamp'), undefined, this.time(lit));
      this.lightLamp(line, this.time(lit));

      this.when(line, turns, spread, cache, (pages) => {
        this.stagePage(book, cache.peek(-1) as SpreadTextures, pages, true);
        audio.play('page');
      });
      this.driveTurn(line, book, 0, 1, 0, this.fractionFor(book, spread), TIMING.firstTurn, turns + 0.02);
      await this.run(line);

      this.current = await cache.get(spread);
      this.show(book, this.current);
      book.setTurn(null);
    });

    this.key.shadow.needsUpdate = true;
    setState({ bookId, spread });
    transition('READING_MODE');
    this.publishHotspots();
    void cache.prefetch(spread);
  }

  async turnTo(spread: number): Promise<void> {
    const book = this.held;
    const from = getState().spread;
    if (!book || !this.cache || !this.current) return;
    transition('PAGE_TURNING');
    setState({ hotspots: [] });
    const forward = spread > from;
    const next = this.cache.peek(spread) ?? (await this.cache.get(spread));
    this.stagePage(book, this.current, next, forward);
    audio.play('page');

    const line = gsap.timeline();
    this.driveTurn(line, book, forward ? 0 : 1, forward ? 1 : 0, this.fractionFor(book, from), this.fractionFor(book, spread), TIMING.turn, 0);
    if (getState().singlePage) {
      setState({ side: forward ? 'left' : 'right' });
      this.moveCamera(line, this.readingPose(book), TIMING.turn, 0);
    }
    await this.run(line);

    this.show(book, next);
    book.setTurn(null);
    this.current = next;
    setState({ spread });
    transition('READING_MODE');
    this.publishHotspots();
    void this.cache.prefetch(spread);
  }

  /** The same in reverse: closed, stood up, and back beside its neighbours. */
  async closeBook(): Promise<void> {
    const book = this.held;
    const { cache, current } = this;
    if (!book || !cache || !current) return;
    const { spread } = getState();
    transition('BOOK_CLOSING');
    setState({ hotspots: [], textView: false });
    this.readingLight.aim(null);
    const flyleaf = cache.peek(-1) ?? (await cache.get(-1));

    await this.dip(async () => {
      const line = gsap.timeline();
      const back = TIMING.firstTurn * 0.72;
      const rises = back + TIMING.closeCover * 0.88;
      this.stagePage(book, current, flyleaf, false);
      audio.play('page');
      this.driveTurn(line, book, 1, 0, this.fractionFor(book, spread), 0, back, 0);
      line.call(() => {
        this.show(book, flyleaf);
        book.setTurn(null);
        audio.play('cover');
      }, undefined, this.time(back + 0.01));
      this.driveOpenness(line, book, 1, 0, TIMING.closeCover, back + 0.02);
      line.call(() => {
        transition('RETURNING_TO_LIBRARY');
        setState({ bookId: null, spread: 0 });
        audio.play('slide');
      }, undefined, this.time(rises));
      this.driveLay(line, book, 1, 0, TIMING.standUp, rises);
      this.moveCamera(line, this.libraryPose(), TIMING.closeCover + TIMING.standUp, back * 0.8, 'power2.inOut');
      line.to(this.rig, { parallax: 1, duration: this.time(TIMING.standUp) }, this.time(rises));
      line.to(this.desk.lamp, { brightness: LIGHT.lampAtRest, duration: this.time(0.26), ease: 'power1.in' }, this.time(rises + TIMING.standUp * 0.62));
      line.to(this.room, { level: 1, duration: this.time(0.7), ease: 'power1.inOut' }, this.time(rises - 0.1));
      await this.run(line);
    });

    this.show(book, null);
    this.current = null;
    this.cache = null;
    // Kept in hand: this is the book the visitor is most likely to reopen.
    if (this.prepared) cache.dispose();
    else this.prepared = { index: book.index, cache };
    book.pull = 1;
    book.pullSpeed = 0;
    this.held = null;
    this.byHover = false;
    setState({ anchor: this.anchorOf(book.index) });
    transition('LIBRARY_IDLE');
  }

  // ------------------------------------------------------------- detail pages

  async enterDetail(id: string): Promise<void> {
    const book = this.held;
    const where = locateDetail(id);
    if (!book || !where || !this.current) return;
    transition('DETAIL_TRANSITION');
    setState({ hotspots: [], textView: false });
    this.readingLight.aim(null);
    await this.liftPage(book, where.side);
    audio.play('page');
    await this.dip(async () => {
      const line = gsap.timeline();
      this.driveSheet(line, 0, 1, TIMING.flipIn);
      await this.run(line);
    });
    setState({ detailId: id });
    transition('DETAIL_VIEW');
  }

  /** Re-seats the open book on another spread while a detail page covers it. */
  async jumpToSpread(spread: number): Promise<void> {
    const book = this.held;
    if (!book || !this.cache) return;
    this.current = await this.cache.get(spread);
    this.show(book, this.current);
    book.setFraction(this.fractionFor(book, spread));
    setState({ spread });
    void this.cache.prefetch(spread);
  }

  async leaveDetail(): Promise<void> {
    const book = this.held;
    const { detailId } = getState();
    const where = detailId ? locateDetail(detailId) : undefined;
    if (!book || !where || !this.current) return;
    if (getState().singlePage) {
      setState({ side: where.side });
      this.rig.set(this.readingPose(book));
      this.rig.update(0);
    }
    await this.liftPage(book, where.side);
    this.sheet.update(1, this.rig.camera);
    this.renderer.render(this.scene, this.rig.camera);
    transition('DETAIL_TRANSITION');
    // The web page dissolves into the sheet of paper beneath it.
    await pause(this.instant ? 0 : 140);
    setState({ detailId: null });
    audio.play('page');
    await this.dip(async () => {
      const line = gsap.timeline();
      this.driveSheet(line, 1, 0, TIMING.flipOut);
      await this.run(line);
    });
    this.sheet.finish();
    this.show(book, this.current);
    transition('READING_MODE');
    this.publishHotspots();
  }

  lookAtSide(side: 'left' | 'right'): void {
    const book = this.held;
    if (!book || getState().side === side) return;
    setState({ side, hotspots: [] });
    const line = gsap.timeline({ onComplete: () => this.publishHotspots() });
    this.moveCamera(line, this.readingPose(book), TIMING.acrossPage, 0);
  }

  /** Jump straight to the end of each move, used for deep links. */
  setInstant(on: boolean): void {
    this.instant = on;
  }

  /** Lets an impatient visitor fast-forward the current move. */
  hurry(): void {
    this.timeline?.timeScale(2.5);
  }

  // ---------------------------------------------------------------- pointer

  pointerMove(clientX: number, clientY: number, touch: boolean, over: 'scene' | 'caption' | 'interface'): void {
    const x = (clientX / innerWidth) * 2 - 1;
    const y = 1 - (clientY / innerHeight) * 2;
    const { phase, textView } = getState();
    if (!touch) this.rig.setPointer(x, y);
    if (phase === 'LIBRARY_IDLE' && !touch) this.browse(x, y, over);
    if (this.held && !textView && (phase === 'READING_MODE' || phase === 'PAGE_TURNING')) {
      this.readingLight.aim(this.pointOnBook(x, y));
      // A touch leaves no hover behind, so its light lingers and then fades.
      this.fadeLightAt = touch ? performance.now() + 2600 : Infinity;
    } else this.readingLight.aim(null);
  }

  /** A book slides out while hovered, and back in once the cursor has clearly moved on. */
  private browse(x: number, y: number, over: 'scene' | 'caption' | 'interface'): void {
    const index = over === 'scene' ? this.pick(x, y) : -1;
    this.canvas.style.cursor = index >= 0 ? 'pointer' : '';
    if (index >= 0) return this.choose(index, true);
    const { pulled, anchor } = getState();
    if (!pulled || !this.byHover) return;
    // The way from a book down to its button must not let go of the book.
    const below = Math.abs((x + 1) / 2 - anchor.x) < 0.13 && (1 - y) / 2 > anchor.y - 0.3;
    if (over === 'caption' || below) this.keep();
    else if (!this.releaseTimer) this.releaseTimer = window.setTimeout(() => this.release(), SCROLL.releaseMs);
  }

  pointerLeave(): void {
    this.readingLight.aim(null);
  }

  /** Index of the book under a screen position, or -1. */
  bookAt(clientX: number, clientY: number): number {
    return this.pick((clientX / innerWidth) * 2 - 1, 1 - (clientY / innerHeight) * 2);
  }

  /**
   * Books are picked by the space they occupy at rest, plus, for the chosen
   * one, the space it slid into. Testing the moving model instead would let a
   * book slide out from under the cursor and flicker.
   */
  private pick(x: number, y: number): number {
    this.raycaster.setFromCamera(new THREE.Vector2(x, y), this.rig.camera);
    const { activeIndex, pulled } = getState();
    let nearest = Infinity;
    let found = -1;
    for (const book of this.books) {
      if (book === this.held) continue;
      const { position, yaw } = this.rowPose(book.index, 0);
      const { x: across, y: up, z: thick } = book.size;
      BOX.min.set(pulled && book.index === activeIndex ? -ROW.pull : -0.08, -up / 2, 0);
      BOX.max.set(across, up / 2, thick);
      FRAME.makeRotationY(yaw).setPosition(position).invert();
      const hit = RAY.copy(this.raycaster.ray).applyMatrix4(FRAME).intersectBox(BOX, HIT);
      const distance = hit ? RAY.origin.distanceTo(hit) : Infinity;
      if (distance < nearest) [nearest, found] = [distance, book.index];
    }
    return found;
  }

  private pointOnBook(x: number, y: number): THREE.Vector3 | null {
    if (!this.held) return null;
    this.raycaster.setFromCamera(new THREE.Vector2(x, y), this.rig.camera);
    const point = this.raycaster.ray.intersectPlane(new THREE.Plane(Y_AXIS, -0.28), new THREE.Vector3());
    if (!point) return null;
    const { scale } = this.held.data;
    const inside = Math.abs(point.x - READING.x) < (BOOK.boardWidth + 0.2) * scale && Math.abs(point.z - READING.z) < (BOOK.boardHeight / 2 + 0.1) * scale;
    return inside ? point : null;
  }

  // ---------------------------------------------------------------- frame

  private tick = (): void => {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.tick);
    this.timer.update();
    const raw = this.timer.getDelta();
    const dt = Math.min(raw, 0.05);
    const time = this.timer.getElapsed();
    const { phase } = getState();
    // A detail page covers the canvas completely: nothing to draw.
    if (phase === 'DETAIL_VIEW') return this.backdrop.setActive(false);

    if (performance.now() > this.fadeLightAt) {
      this.fadeLightAt = Infinity;
      this.readingLight.aim(null);
    }
    const still = this.reducedMotion.matches;
    this.arrange(still ? Infinity : dt);
    if (phase === 'LIBRARY_IDLE' && !this.entrance) {
      const pose = this.libraryPose();
      const k = still ? 1 : damp(7, dt);
      this.rig.position.lerp(pose.position, k);
      this.rig.target.lerp(pose.target, k);
    }
    this.rig.update(dt);
    this.readingLight.update(dt);

    const { level } = this.room;
    const { lamp, mirror } = this.desk;
    this.key.intensity = LIGHT.key * level;
    this.fill.intensity = LIGHT.fill * level;
    this.scene.environmentIntensity = LIGHT.environment * lerp(0.12, 1, level);
    lamp.update(this.rig.camera, still ? 0 : time);
    this.dust.update(still ? 0 : time, lamp.brightness * (1 - smoothstep(0.7, 0.93, this.rig.steepness)));

    // Looking steeply down, neither the room nor its reflection can be seen.
    const across = this.rig.steepness < 0.8;
    this.backdrop.mesh.visible = across;
    this.backdrop.setActive(across);
    if (across) this.backdrop.update(lerp(0.3, 1, level));
    mirror.uniforms.uMirrorAmount.value = 1 - smoothstep(0.55, 0.8, this.rig.steepness);
    // Settled light needs no fresh shadows; the lamp's follow the turning page.
    this.key.shadow.autoUpdate = phase !== 'READING_MODE' && phase !== 'PAGE_TURNING';
    lamp.light.shadow.autoUpdate = lamp.brightness > 0;

    if (across) mirror.render(this.renderer, this.scene, this.rig.camera);
    this.renderer.render(this.scene, this.rig.camera);
    this.adaptResolution(raw);
  };

  /** Trades resolution for smoothness on slower machines, and back again. */
  private adaptResolution(delta: number): void {
    const ratio = this.pixelRatio;
    if (delta > 0.2) return;
    ratio.slow = delta > 0.021 ? ratio.slow + 1 : Math.max(0, ratio.slow - 2);
    ratio.fast = delta < 0.0175 ? ratio.fast + 1 : 0;
    let next = ratio.value;
    if (ratio.slow > 30) next = Math.max(Math.min(1, ratio.max), ratio.value - 0.25);
    else if (ratio.fast > 600) next = Math.min(ratio.max, ratio.value + 0.25);
    if (ratio.slow > 30 || ratio.fast > 600) ratio.slow = ratio.fast = 0;
    if (next !== ratio.value) {
      ratio.value = next;
      this.renderer.setPixelRatio(next);
      this.desk.mirror.resize(innerWidth * next, innerHeight * next);
    }
  }

  private resize = (): void => {
    this.renderer.setPixelRatio(this.pixelRatio.value);
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.desk.mirror.resize(innerWidth * this.pixelRatio.value, innerHeight * this.pixelRatio.value);
    this.rig.resize(innerWidth, innerHeight);
    this.backdrop.fit(this.rig);
    setState({ singlePage: innerWidth / innerHeight < 0.95 });
    const { phase, activeIndex } = getState();
    setState({ anchor: this.anchorOf(activeIndex), noteLinks: this.noteBoxes() });
    if (this.held && !this.timeline && (phase === 'READING_MODE' || phase === 'DETAIL_VIEW')) {
      this.rig.set(this.readingPose(this.held));
      this.rig.update(0);
      this.publishHotspots();
    }
  };

  private onContextLost = (event: Event): void => {
    event.preventDefault();
    console.warn('The 3D context was lost; showing the flat edition.');
    setState({ webgl: false });
  };

  // ---------------------------------------------------------------- helpers

  private time(seconds: number): number {
    // Scaled rather than zeroed, so steps still happen in order.
    return this.instant || this.reducedMotion.matches ? seconds * 0.001 : seconds;
  }

  private run(timeline: gsap.core.Timeline): Promise<void> {
    this.timeline = timeline;
    return new Promise((resolve) => {
      timeline.eventCallback('onComplete', () => {
        this.timeline = null;
        resolve();
      });
    });
  }

  /** With reduced motion, movement becomes a brief dip to black instead. */
  private async dip(move: () => Promise<void>): Promise<void> {
    if (!this.reducedMotion.matches || this.instant) return move();
    this.canvas.style.transition = 'opacity 140ms linear';
    this.canvas.style.opacity = '0';
    await pause(150);
    await move();
    this.canvas.style.opacity = '1';
  }

  private pageTextureWidth(): number {
    // Slightly above the size on screen: enough for sharp type, little enough
    // that fine strokes are not averaged away when the page is drawn smaller.
    const shown = Math.min(innerWidth * (getState().singlePage ? 1 : 0.42), innerHeight * 0.62) * devicePixelRatio;
    return Math.round(clamp(shown * 1.35, 760, Math.min(2300, this.renderer.capabilities.maxTextureSize / 2)));
  }

  private libraryPose(): Pose {
    const { activeIndex } = getState();
    return this.libraryPoseFor(activeIndex);
  }

  private libraryPoseFor(index: number): Pose {
    return this.rig.library(this.rowPose(index, 0.5).position.x + 0.5);
  }

  private readingPose(book: BookModel): Pose {
    const { singlePage, side } = getState();
    return this.rig.reading(book.data.scale, singlePage ? side : null);
  }

  /** Where a book stands, `pull` being how far it is slid out. Its angle never changes. */
  private rowPose(index: number, pull: number): { position: THREE.Vector3; yaw: number } {
    const x = (index - (bookData.length - 1) / 2) * ROW.spacing - 0.62 + ROW.offsetX;
    const yaw = ROW.yaw - ROW.fan * Math.atan2(x - BACKDROP.eye[0], BACKDROP.eye[2] - ROW.z);
    const slide = pull * ROW.pull;
    return {
      position: new THREE.Vector3(x - Math.cos(yaw) * slide, (BOOK.boardHeight * bookData[index].scale) / 2, ROW.z + Math.sin(yaw) * slide),
      yaw,
    };
  }

  /** Moves the standing books towards where they belong. */
  private arrange(dt: number): void {
    const { activeIndex, pulled } = getState();
    for (const book of this.books) {
      if (book === this.held) continue;
      const goal = pulled && book.index === activeIndex ? 1 : 0;
      if (dt === Infinity) [book.pull, book.pullSpeed] = [goal, 0];
      else {
        // Critically damped: starts gently, arrives without overshoot.
        const rate = PULL_RATE * 1.5;
        const away = book.pull - goal;
        const push = (book.pullSpeed + rate * away) * dt;
        const decay = Math.exp(-rate * dt);
        book.pull = goal + (away + push) * decay;
        book.pullSpeed = (book.pullSpeed - rate * push) * decay;
      }
      this.stand(book);
    }
  }

  private stand(book: BookModel): void {
    const { position, yaw } = this.rowPose(book.index, book.pull);
    book.group.position.copy(position);
    book.group.quaternion.setFromAxisAngle(Y_AXIS, yaw);
    book.setStanding(1);
    const home = this.rowPose(book.index, 0).position;
    book.setHome(home, AXIS.set(Math.cos(yaw), 0, -Math.sin(yaw)), book.index < this.books.length - 1);
    this.footprint(book, position.x, position.z, yaw, book.size.z / 2, 1);
  }

  private footprint(book: BookModel, x: number, z: number, turn: number, halfDepth: number, strength: number): void {
    const halfWidth = book.size.x / 2;
    this.desk.setFootprint(book.index, {
      x: x + Math.cos(turn) * halfWidth + Math.sin(turn) * halfDepth,
      z: z - Math.sin(turn) * halfWidth + Math.cos(turn) * halfDepth,
      halfWidth,
      halfDepth,
      turn,
      strength,
    });
  }

  /**
   * Between standing (0) and lying in front of the row (1). The book turns to
   * face the visitor while it tips onto its back, resting on the desk throughout
   * but for a slight lift in the middle, as if guided down by hand.
   */
  private lay(book: BookModel, t: number): void {
    const { position: from, yaw } = this.rowPose(book.index, 1);
    const travel = smoothstep(0, 1, t);
    const turned = yaw * (1 - smoothstep(0, 0.8, t));
    const tipped = (-Math.PI / 2) * smoothstep(0.08, 1, t);
    const { quaternion, position } = book.group;
    quaternion.setFromAxisAngle(X_AXIS, tipped).multiply(TURN.setFromAxisAngle(Y_AXIS, turned));
    const { x: across, y: up, z: thick } = book.size;
    let lowest = Infinity;
    for (const cx of [0, across]) {
      for (const cy of [-up / 2, up / 2]) {
        for (const cz of [0, thick]) lowest = Math.min(lowest, CORNER.set(cx, cy, cz).applyQuaternion(quaternion).y);
      }
    }
    const lift = Math.sin(Math.PI * smoothstep(0, 0.94, t));
    position.set(lerp(from.x, READING.x - book.openGutterX, travel), 0.006 - lowest + lift * 0.3, lerp(from.z, READING.z, travel));
    book.setStanding(1 - smoothstep(0.05, 0.5, t));
    this.lyingShadow(book, 0, smoothstep(0.55, 1, t));
  }

  /** Contact shadow of a book lying at the reading place, `openness` wide. */
  private lyingShadow(book: BookModel, openness: number, strength: number): void {
    const { x: across, y: up } = book.size;
    const halfWidth = lerp(across / 2, across, openness);
    this.desk.setFootprint(book.index, {
      x: READING.x + lerp(across / 2 - book.openGutterX, 0, openness),
      z: READING.z,
      halfWidth,
      halfDepth: up / 2,
      turn: 0,
      strength,
    });
  }

  /** Foot of a slid-out book on screen: the middle of it across, its nearest corner down. */
  private anchorOf(index: number): { x: number; y: number } {
    const { position, yaw } = this.rowPose(index, 1);
    const { x: across, z: thick } = this.books[index].size;
    const pose = this.libraryPoseFor(index);
    const feet = [[0, 0], [across, 0], [0, thick], [across, thick]].map(([a, b]) =>
      this.rig.project(new THREE.Vector3(position.x + Math.cos(yaw) * a + Math.sin(yaw) * b, 0, position.z - Math.sin(yaw) * a + Math.cos(yaw) * b), pose),
    );
    const xs = feet.map((f) => f.x);
    return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: Math.max(...feet.map((f) => f.y)) };
  }

  /** Where the card's links fall on screen. A phone frames one book at a time, so it never sees them. */
  private noteBoxes(): NoteBox[] {
    if (getState().singlePage) return [];
    const pose = this.libraryPoseFor(0);
    return this.desk.portrait.links.map(({ label, url, corners }) => {
      const points = corners.map((corner) => this.rig.project(corner, pose));
      const [xs, ys] = [points.map((p) => p.x), points.map((p) => p.y)];
      const [left, top] = [Math.min(...xs), Math.min(...ys)];
      return { label, url, left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
    });
  }

  private fractionFor(book: BookModel, spread: number): number {
    return lerp(0.12, 0.86, spread / Math.max(1, book.data.spreads.length - 1));
  }

  /** Puts one spread's artwork on the resting pages. */
  private show(book: BookModel, textures: SpreadTextures | null): void {
    setMap(book.pages.left, textures?.left ?? null);
    setMap(book.pages.right, textures?.right ?? null);
  }

  /** Dresses the turning page and what it will uncover. */
  private stagePage(book: BookModel, from: SpreadTextures, to: SpreadTextures, forward: boolean): void {
    const [near, far] = forward ? [from, to] : [to, from];
    setMap(book.pages.turnFront, near.right);
    setMap(book.pages.turnBack, far.left);
    setMap(book.pages.left, near.left);
    setMap(book.pages.right, far.right);
  }

  private async liftPage(book: BookModel, side: 'left' | 'right'): Promise<void> {
    const { spread } = getState();
    const right = side === 'right';
    const beneath = spread + (right ? 1 : -1);
    const under = this.cache && beneath >= 0 && beneath < book.data.spreads.length ? await this.cache.get(beneath) : await this.cache?.get(-1);
    const lifted = right ? this.current?.right : this.current?.left;
    book.group.updateMatrixWorld();
    // Trace the page as it lies, so the sheet peels away from its real shape.
    const binding = book.pagePoint(side, right ? 0 : 1, 0.5, new THREE.Vector3());
    const rest = Array.from({ length: FlipSheet.steps + 1 }, (_, i) => {
      const s = i / FlipSheet.steps;
      return book.pagePoint(side, right ? s : 1 - s, 0.5, new THREE.Vector3()).sub(binding);
    });
    const origin = { position: book.group.localToWorld(binding.clone()), quaternion: book.group.quaternion.clone(), scale: book.data.scale };
    this.sheet.begin({ ...origin, side: right ? 1 : -1, rest }, lifted ?? null);
    setMap(right ? book.pages.right : book.pages.left, (right ? under?.right : under?.left) ?? null);
  }

  private publishHotspots(): void {
    const book = this.held;
    if (!book || !this.current || getState().phase !== 'READING_MODE') return;
    this.rig.update(0);
    book.group.updateMatrixWorld();
    const { singlePage, side: visibleSide } = getState();
    const point = new THREE.Vector3();
    const hotspots: Hotspot[] = [];
    for (const side of ['left', 'right'] as const) {
      if (singlePage && side !== visibleSide) continue;
      this.current.links[side].forEach((link, i) => {
        const xs: number[] = [];
        const ys: number[] = [];
        for (const [px, py] of [[link.x, link.y], [link.x + link.w, link.y], [link.x, link.y + link.h], [link.x + link.w, link.y + link.h]]) {
          book.group.localToWorld(book.pagePoint(side, px / 1000, py / 1350, point)).project(this.rig.camera);
          xs.push(((point.x + 1) / 2) * innerWidth);
          ys.push(((1 - point.y) / 2) * innerHeight);
        }
        const left = Math.min(...xs);
        const top = Math.min(...ys);
        hotspots.push({ key: `${side}-${i}`, left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top });
      });
    }
    setState({ hotspots });
  }

  // ---------------------------------------------------------------- choreography

  /** Runs a step that needs a painted spread, holding the timeline only if it is not ready. */
  private when(line: gsap.core.Timeline, at: number, spread: number, cache: SpreadCache, step: (pages: SpreadTextures) => void): void {
    line.call(() => {
      const ready = cache.peek(spread);
      if (ready) return step(ready);
      line.pause();
      void cache.get(spread).then((pages) => {
        step(pages);
        line.resume();
      });
    }, undefined, this.time(at));
  }

  private moveCamera(line: gsap.core.Timeline, pose: Pose, duration: number, at: number, ease = 'power2.inOut'): void {
    const { position, target } = pose;
    line.to(this.rig.position, { x: position.x, y: position.y, z: position.z, duration: this.time(duration), ease }, this.time(at));
    line.to(this.rig.target, { x: target.x, y: target.y, z: target.z, duration: this.time(duration), ease }, this.time(at));
  }

  private driveLay(line: gsap.core.Timeline, book: BookModel, from: number, to: number, duration: number, at: number): void {
    const state = { t: from };
    const apply = (): void => this.lay(book, state.t);
    line.to(state, { t: to, duration: this.time(duration), ease: 'sine.inOut', onUpdate: apply, onComplete: apply }, this.time(at));
  }

  private driveOpenness(line: gsap.core.Timeline, book: BookModel, from: number, to: number, duration: number, at: number): void {
    const state = { value: from };
    const apply = (): void => {
      book.setOpenness(state.value);
      this.lyingShadow(book, state.value, 1);
    };
    line.to(state, { value: to, duration: this.time(duration), ease: 'power2.inOut', onUpdate: apply, onComplete: apply }, this.time(at));
  }

  private driveTurn(line: gsap.core.Timeline, book: BookModel, from: number, to: number, fractionFrom: number, fractionTo: number, duration: number, at: number): void {
    const state = { t: from };
    const apply = (): void => {
      const progress = Math.abs(state.t - from);
      book.setFraction(lerp(fractionFrom, fractionTo, progress));
      book.setTurn(state.t);
    };
    line.to(state, { t: to, duration: this.time(duration), ease: 'power1.inOut', onStart: apply, onUpdate: apply, onComplete: apply }, this.time(at));
  }

  private driveSheet(line: gsap.core.Timeline, from: number, to: number, duration: number): void {
    const state = { t: from };
    const apply = (): void => this.sheet.update(state.t, this.rig.camera);
    apply();
    line.to(state, { t: to, duration: this.time(duration), ease: 'sine.inOut', onUpdate: apply, onComplete: apply }, 0);
  }

  /** A filament catching: a flicker, a dip, then steady light. */
  private lightLamp(line: gsap.core.Timeline, at: number): void {
    const d = this.time(TIMING.lamp);
    const { lamp } = this.desk;
    line.to(lamp, { brightness: 0.7, duration: d * 0.14, ease: 'none' }, at);
    line.to(lamp, { brightness: 0.32, duration: d * 0.16, ease: 'none' }, at + d * 0.16);
    line.to(lamp, { brightness: 1, duration: d, ease: 'power2.out' }, at + d * 0.34);
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    clearTimeout(this.prepareTimer);
    this.keep();
    removeEventListener('resize', this.resize);
    this.timer.dispose();
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
    this.endEntrance();
    this.timeline?.kill();
    this.cache?.dispose();
    this.prepared?.cache.dispose();
    this.books.forEach((b) => b.dispose());
    this.backdrop?.dispose();
    this.desk?.dispose();
    this.scene.environment?.dispose();
    this.scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh || object instanceof THREE.Points)) return;
      object.geometry.dispose();
      for (const material of [object.material].flat() as THREE.MeshStandardMaterial[]) {
        for (const texture of [material.map, material.normalMap, material.roughnessMap]) texture?.dispose();
        material.dispose();
      }
    });
    this.renderer.dispose();
  }
}

// Reused between frames.
const TURN = new THREE.Quaternion();
const CORNER = new THREE.Vector3();
const AXIS = new THREE.Vector3();
const BOX = new THREE.Box3();
const FRAME = new THREE.Matrix4();
const RAY = new THREE.Ray();
const HIT = new THREE.Vector3();

function setMap(material: THREE.MeshStandardMaterial, map: THREE.Texture | null): void {
  material.map = map ?? blankPaper;
  material.color.setScalar(PAPER_ALBEDO);
}

/** Stand-in surroundings: a few warm panels for brass and lacquer to reflect. */
function simpleRoom(): THREE.Scene {
  const room = new THREE.Scene();
  const panel = (color: string, strength: number, w: number, h: number, x: number, y: number, z: number): void => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), side: THREE.DoubleSide }));
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  room.background = new THREE.Color('#0d0806');
  panel('#ffe0bd', 9, 5, 3, -6, 7, 5);
  panel('#ffd2a0', 3, 3, 8, 9, 2, 4);
  panel('#8ea3c8', 0.9, 8, 5, 3, 7, -9);
  panel('#ffcf9a', 2, 8, 1, 0, -2, 9);
  return room;
}

async function loadFonts(): Promise<void> {
  const faces = [`500 40px ${FONT.serif}`, `600 40px ${FONT.serif}`, `italic 500 40px ${FONT.serif}`, `italic 600 40px ${FONT.serif}`, `400 40px ${FONT.sans}`, `500 40px ${FONT.sans}`, `600 40px ${FONT.sans}`, `40px ${FONT.figures}`, `40px ${FONT.script}`, `500 40px ${FONT.mono}`];
  const loaded = Promise.all(faces.map((face) => document.fonts.load(face)));
  // Slow fonts must not hold the door shut; system serifs are a fair stand-in.
  await Promise.race([loaded.catch((e) => console.warn('Some fonts failed to load.', e)), pause(6000)]);
}
