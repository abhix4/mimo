import { useEffect, useRef, useState } from 'react';
import type { CheckInId } from '@wishper/contracts';
import { useAccount } from '../auth/SessionGate';
import { journalInsights, periodStart } from '../insights/journalInsights';
import { listThoughts } from '../thoughts/api';
import { canCheckIn, chooseCheckIn, followUpFor, markOffered, offeredToday } from './checkIns';
import type { SavedMessage } from './usePersistentConversation';

interface Options {
  room: string;
  ready: boolean;
  messages: SavedMessage[];
  fromHistory: boolean;
  fromHome?: CheckInId;
  drafting: boolean;
}

export function useTalkCheckIn({ room, ready, messages, fromHistory, fromHome, drafting }: Options) {
  const { profile, session } = useAccount();
  const [offer, setOffer] = useState<{ room: string; question?: CheckInId }>();
  const previous = useRef<CheckInId>();
  const home = useRef(fromHome);
  const decided = offer?.room === room;
  const key = 'mimo.talk.checkIn.' + session?.user.id;

  useEffect(() => {
    if (!ready || decided) return;
    function show(question?: CheckInId) {
      if (question) previous.current = question;
      setOffer({ room, question });
    }

    if (drafting) return show();
    if (home.current) {
      show(home.current);
      home.current = undefined;
      return;
    }
    const last = messages.at(-1);
    if (last) {
      const question = !fromHistory && canCheckIn(last) && !offeredToday(key) ? followUpFor(messages) : undefined;
      if (question) {
        markOffered(key);
        show(question);
      }
      return;
    }

    // Only new chats consult recent journal themes. Give slow or unavailable
    // journals a short deadline and never replace a question once it is shown.
    const controller = new AbortController();
    let disposed = false;
    const timer = window.setTimeout(() => controller.abort(), 800);
    listThoughts(0, 12, controller.signal).then(({ data }) => {
      if (disposed) return;
      const recent = data.filter(entry => entry.createdAt >= periodStart(14));
      const { themes, showWords } = journalInsights(recent);
      const interests = showWords ? [] : themes.filter(theme => theme.passages.length >= 2).map(theme => theme.label);
      show(chooseCheckIn(profile, previous.current, interests));
    }).catch(() => {
      if (!disposed) show(chooseCheckIn(profile, previous.current));
    }).finally(() => window.clearTimeout(timer));
    return () => {
      disposed = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [ready, room, decided, messages, fromHistory, drafting, key, profile]);

  return {
    question: ready && decided ? offer.question : undefined,
    choosing: ready && !decided && !messages.length,
    dismiss: () => setOffer({ room }),
  };
}
