import { useLibrary } from '../state/store';
import { DetailPage } from './DetailPage';
import { FlatEdition } from './FlatEdition';
import { Header } from './Header';
import { LoadingScreen } from './LoadingScreen';
import { ReadingOverlay } from './ReadingOverlay';
import { ShelfOverlay } from './ShelfOverlay';
import { Stage } from './Stage';

/** Lifts while a page fills the view, so that paper stays paper to its edges. */
function Vignette() {
  const onPage = useLibrary((s) => s.phase === 'DETAIL_TRANSITION' || s.phase === 'DETAIL_VIEW');
  return <div className={`vignette ${onPage ? 'vignette--off' : ''}`} aria-hidden="true" />;
}

export function App() {
  const flat = useLibrary((s) => !s.webgl || s.plainEdition);
  if (flat) return <FlatEdition />;
  return (
    <>
      <Stage />
      <Vignette />
      <Header />
      <main>
        <ShelfOverlay />
        <ReadingOverlay />
      </main>
      <DetailPage />
      <LoadingScreen />
    </>
  );
}
