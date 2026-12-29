import { bookById } from '../data/books';
import { audio } from '../audio/audio';
import type { World } from '../world/World';
import { formatRoute, LIBRARY, parseRoute, sameRoute, type Route } from './router';
import { getState, isInteractive, setState } from './store';

/**
 * The URL is the single source of truth for where the visitor should be. The
 * navigator walks the world towards it one animated step at a time, so links,
 * keys, buttons and the browser's Back button all share one code path and
 * transitions can never overlap.
 */
class Navigator {
  private world: World | null = null;
  private running = false;

  attach(world: World): void {
    this.world = world;
    window.addEventListener('hashchange', this.onHashChange);
  }

  detach(): void {
    window.removeEventListener('hashchange', this.onHashChange);
    this.world = null;
  }

  /** Opens whatever the address bar asks for, without the animation. */
  async restore(): Promise<void> {
    const target = parseRoute(location.hash);
    if (!target.bookId || !this.world) return;
    this.world.setInstant(true);
    await this.reconcile();
    this.world.setInstant(false);
  }

  go(route: Route): void {
    const hash = formatRoute(route);
    if (location.hash === hash) void this.reconcile();
    else location.hash = hash;
  }

  // --- Visitor intents. Ignored while something is animating. ---------------

  /** Slides a book out of the row. */
  choose(index: number): void {
    if (this.browsing()) this.world?.choose(index);
  }

  /** Moves along the row. The first step brings out the current book. */
  stepBook(delta: number): void {
    const { activeIndex, pulled } = getState();
    this.choose(pulled ? activeIndex + delta : activeIndex);
  }

  /** Slides the chosen book back in. */
  release(): void {
    if (this.browsing()) this.world?.release();
  }

  read(bookId: string, spread = 0): void {
    if (!this.canAct()) return;
    this.go({ bookId, spread, detailId: null });
  }

  turn(delta: 1 | -1): void {
    const { bookId, spread, singlePage, side, phase } = getState();
    if (phase !== 'READING_MODE' || !bookId || !this.canAct()) return;
    // On narrow screens, cross the gutter before turning the page.
    if (singlePage && ((delta === 1 && side === 'left') || (delta === -1 && side === 'right'))) {
      this.world?.lookAtSide(delta === 1 ? 'right' : 'left');
      return;
    }
    const next = spread + delta;
    const count = bookById(bookId)?.spreads.length ?? 0;
    if (next < 0 || next >= count) return;
    this.go({ bookId, spread: next, detailId: null });
  }

  toSpread(spread: number): void {
    const { bookId } = getState();
    if (bookId && this.canAct()) this.go({ bookId, spread, detailId: null });
  }

  openDetail(id: string): void {
    const { bookId, spread } = getState();
    if (bookId && this.canAct()) this.go({ bookId, spread, detailId: id });
  }

  closeDetail(): void {
    const { bookId, spread } = getState();
    if (bookId && this.canAct()) this.go({ bookId, spread, detailId: null });
  }

  toLibrary(): void {
    if (this.canAct()) this.go(LIBRARY);
  }

  // --------------------------------------------------------------------------

  private browsing(): boolean {
    return !this.running && getState().phase === 'LIBRARY_IDLE';
  }

  private canAct(): boolean {
    return !this.running && isInteractive(getState().phase);
  }

  private onHashChange = (): void => {
    void this.reconcile();
  };

  private async reconcile(): Promise<void> {
    if (this.running || !this.world || getState().phase === 'LOADING') return;
    this.running = true;
    try {
      // Bounded: the longest legal journey is detail -> close -> open -> turn -> detail.
      for (let steps = 0; steps < 12; steps++) {
        const target = parseRoute(location.hash);
        const { bookId, spread, detailId } = getState();
        if (sameRoute(target, { bookId, spread: bookId ? spread : 0, detailId })) break;
        await this.step(this.world, target);
      }
      const { bookId, spread, detailId } = getState();
      const settled = formatRoute({ bookId, spread, detailId });
      if (location.hash !== settled && !(location.hash === '' && settled === '#/')) history.replaceState(null, '', settled);
    } catch (error) {
      console.error('Navigation failed; showing the flat edition.', error);
      setState({ webgl: false });
    } finally {
      this.running = false;
    }
  }

  private async step(world: World, target: Route): Promise<void> {
    const { bookId, spread, detailId } = getState();

    if (detailId && detailId !== target.detailId) {
      if (target.detailId && target.bookId === bookId) {
        // Moving between detail pages: re-seat the book underneath unseen.
        await world.jumpToSpread(target.spread);
        setState({ detailId: target.detailId });
        audio.play('page');
        return;
      }
      return world.leaveDetail();
    }
    if (bookId && bookId !== target.bookId) return world.closeBook();
    if (!bookId && target.bookId) return world.openBook(target.bookId, target.spread);
    if (spread !== target.spread) return world.turnTo(target.spread);
    if (target.detailId) return world.enterDetail(target.detailId);
  }
}

export const navigator = new Navigator();
