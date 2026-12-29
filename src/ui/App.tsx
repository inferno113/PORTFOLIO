import { useLibrary } from '../state/store';
import { DetailPage } from './DetailPage';
import { FlatEdition } from './FlatEdition';
import { Header } from './Header';
import { LoadingScreen } from './LoadingScreen';
import { ReadingOverlay } from './ReadingOverlay';
import { ShelfOverlay } from './ShelfOverlay';
import { Stage } from './Stage';

export function App() {
  const flat = useLibrary((s) => !s.webgl || s.plainEdition);
  if (flat) return <FlatEdition />;
  return (
    <>
      <Stage />
      <div className="vignette" aria-hidden="true" />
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
