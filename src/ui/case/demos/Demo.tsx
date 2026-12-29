import type { ComponentType } from 'react';
import type { DemoId } from '../../../data/types';
import { Certificate } from './Certificate';
import { ComplianceCycle } from './ComplianceCycle';
import { MatchScore } from './MatchScore';
import { ReplyCleaner } from './ReplyCleaner';
import { ResumePreview } from './ResumePreview';
import { Shortlist } from './Shortlist';
import { StageLine } from './StageLine';
import { TerminalRelay } from './TerminalRelay';

/** Add a working model here, and to DemoId, and any chapter can show it. */
const DEMOS: Record<DemoId, ComponentType> = {
  'match-score': MatchScore,
  'stage-line': StageLine,
  certificate: Certificate,
  'resume-preview': ResumePreview,
  'reply-cleaner': ReplyCleaner,
  terminal: TerminalRelay,
  'compliance-cycle': ComplianceCycle,
  shortlist: Shortlist,
};

export function Demo({ id }: { id: DemoId }) {
  const Shown = DEMOS[id];
  return <Shown />;
}
