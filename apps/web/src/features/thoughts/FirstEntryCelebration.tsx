import * as Dialog from '@radix-ui/react-dialog';
import { ArrowRight, Heart } from 'lucide-react';
import { useRef, type CSSProperties } from 'react';
import AssetIcon from '../../components/AssetIcon';
import { Button, useReducedMotionPreference } from '../../components/ui/mimo';
import { MimoMascot, type MimoHandle } from '../mascot/MimoMascot';
import './first-entry-celebration.css';

// Alternating sides and staggered arcs keep the burst stable while the list refreshes.
const confetti = Array.from({ length: 48 }, (_, i) => ({
  '--drift': `${(i % 2 ? 1 : -1) * (14 + (i * 17) % 46)}vw`,
  '--rise': `-${16 + (i * 13) % 35}svh`,
  '--delay': `${(i * 73) % 440}ms`,
  '--duration': `${1700 + (i * 113) % 1000}ms`,
} as CSSProperties));

interface Props {
  onDismiss: () => void;
  onReturnFocus: () => void;
}

export default function FirstEntryCelebration({ onDismiss, onReturnFocus }: Props) {
  const mascot = useRef<MimoHandle>(null);
  const reducedMotion = useReducedMotionPreference();

  return <Dialog.Root open onOpenChange={open => { if (!open) onDismiss(); }}>
    <Dialog.Portal>
      <Dialog.Content className="mimo-ui journal-celebration"
        onOpenAutoFocus={() => { if (!reducedMotion) mascot.current?.celebrate(); }}
        onCloseAutoFocus={event => { event.preventDefault(); onReturnFocus(); }}>
        {!reducedMotion && <div className="journal-confetti" aria-hidden="true">
          {confetti.map((style, index) => <i key={index} style={style} />)}
        </div>}
        <div className="journal-celebration-content">
          <Dialog.Title className="journal-celebration-title">
            <AssetIcon name="glitter" size={56} />
            First entry saved!
            <AssetIcon name="glitter" size={56} />
          </Dialog.Title>
          <Dialog.Description>
            I’m glad you made time for yourself. <span className="sr-only">You earned 5 carrots.</span>
          </Dialog.Description>
          <div className="journal-celebration-art" aria-hidden="true">
            <Heart /><Heart />
            <MimoMascot ref={mascot} expression={reducedMotion ? 'celebrating' : 'happy'} />
          </div>
          <div className="journal-celebration-reward" aria-hidden="true">
            <AssetIcon name="carrot" size={40} />+5 carrots
          </div>
          <Dialog.Close asChild>
            <Button>Continue <ArrowRight aria-hidden="true" /></Button>
          </Dialog.Close>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
