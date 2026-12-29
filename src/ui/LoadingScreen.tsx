import { useEffect, useState } from 'react';
import { profile } from '../data/profile';
import { useLibrary } from '../state/store';

/** A small book whose pages turn while the library is prepared. */
export function LoadingScreen() {
  const { phase, loadProgress, loadLabel } = useLibrary();
  const loading = phase === 'LOADING';
  const [present, setPresent] = useState(true);

  useEffect(() => {
    if (loading) return setPresent(true);
    const timer = setTimeout(() => setPresent(false), 600);
    return () => clearTimeout(timer);
  }, [loading]);

  if (!present) return null;
  const percent = Math.round(loadProgress * 100);
  return (
    <div className={`loading ${loading ? '' : 'loading--done'}`} role="status" aria-live="polite">
      <div className="loading__book" aria-hidden="true">
        <span className="loading__cover" />
        <span className="loading__page" />
        <span className="loading__page" />
        <span className="loading__page" />
      </div>
      <p className="loading__name">{profile.name}</p>
      <p className="loading__label">{loadLabel}</p>
      <div className="loading__bar" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Opening the library">
        <span style={{ transform: `scaleX(${loadProgress})` }} />
      </div>
    </div>
  );
}
