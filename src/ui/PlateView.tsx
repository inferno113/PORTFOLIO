import { useEffect, useRef } from 'react';
import type { PlateId } from '../data/types';
import { drawPlate, PLATE_BOX } from '../world/textures/plates';

const SCALE = 2;

/** One of the books' line illustrations, in gilt. Decorative: whatever it stands for is said in words nearby. */
export function PlateView({ plate }: { plate: PlateId }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.clearRect(0, 0, PLATE_BOX.width, PLATE_BOX.height);
    ctx.strokeStyle = ctx.fillStyle = '#d9ab62';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    drawPlate(ctx, plate);
  }, [plate]);
  return <canvas ref={canvas} width={PLATE_BOX.width * SCALE} height={PLATE_BOX.height * SCALE} aria-hidden="true" />;
}
