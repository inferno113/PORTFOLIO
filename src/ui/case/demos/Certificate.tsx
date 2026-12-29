import { useEffect, useRef, useState } from 'react';
import { profile } from '../../../data/profile';

const [WIDTH, HEIGHT] = [1000, 700];
const SERIF = '"Cormorant Garamond", Georgia, serif';

/** A keepsake for the visitor, drawn and saved in the browser. The name goes on canvas as text, never into the page as markup. */
export function Certificate() {
  const [name, setName] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null);
  const shown = name.trim() || 'A curious visitor';

  useEffect(() => {
    let gone = false;
    const paint = (): void => {
      if (!gone && canvas.current) draw(canvas.current, shown);
    };
    paint();
    // Once more when the typefaces have arrived.
    void document.fonts.ready.then(paint);
    return () => {
      gone = true;
    };
  }, [shown]);

  const save = (): void => {
    canvas.current?.toBlob((blob) => {
      if (!blob) return;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `library-certificate-${shown.toLowerCase().match(/[a-z0-9]+/g)?.join('-') ?? 'visitor'}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 2000);
    }, 'image/png');
  };

  return (
    <div className="demo demo--certificate mat">
      <canvas ref={canvas} width={WIDTH * 2} height={HEIGHT * 2} role="img" aria-label={`Certificate of visit for ${shown}`} />
      <form
        className="demo__controls"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <label>
          <span>Your name</span>
          <input value={name} maxLength={36} placeholder="A curious visitor" autoComplete="off" onChange={(event) => setName(event.target.value)} />
        </label>
        <button type="submit" className="button">
          Save as a picture
        </button>
        <p className="demo__note">Drawn at 1000 by 700 and saved at twice that, like the real ones. Nothing you type leaves this page.</p>
      </form>
    </div>
  );
}

function draw(target: HTMLCanvasElement, name: string): void {
  const ctx = target.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  const glow = ctx.createRadialGradient(WIDTH * 0.32, 60, 40, WIDTH / 2, HEIGHT / 2, 720);
  glow.addColorStop(0, '#43231a');
  glow.addColorStop(0.55, '#271510');
  glow.addColorStop(1, '#150c09');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.strokeStyle = ctx.fillStyle = '#d9ab62';
  for (const [inset, weight] of [[26, 2.5], [38, 1]]) {
    ctx.lineWidth = weight;
    ctx.strokeRect(inset, inset, WIDTH - inset * 2, HEIGHT - inset * 2);
  }
  for (const [x, y] of [[32, 32], [WIDTH - 32, 32], [32, HEIGHT - 32], [WIDTH - 32, HEIGHT - 32]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-8, -8, 16, 16);
    ctx.restore();
  }

  ctx.textAlign = 'center';
  const line = (text: string, y: number, font: string, color: string, most = 800): void => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(text, WIDTH / 2, y, most);
  };
  line('CERTIFICATE OF VISIT', 138, '500 19px "JetBrains Mono", monospace', '#d9ab62');
  line('This is to say that', 214, `italic 500 32px ${SERIF}`, '#c9b99b');
  line(name, 306, `600 84px ${SERIF}`, '#f1e6cf', 820);
  ctx.fillStyle = '#d9ab62';
  ctx.fillRect(WIDTH / 2 - 60, 338, 120, 1.5);
  line(`came to ${profile.name}’s library after dark,`, 398, `italic 500 32px ${SERIF}`, '#e3d5ba');
  line('and read as far as the certificates.', 440, `italic 500 32px ${SERIF}`, '#e3d5ba');
  line(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), 580, `500 26px ${SERIF}`, '#c9b99b');
  ctx.fillStyle = 'rgba(217,171,98,0.5)';
  ctx.fillRect(WIDTH / 2 - 130, 594, 260, 1);
  line('A keepsake, not a qualification', 622, `italic 500 20px ${SERIF}`, '#a8926c');
}
