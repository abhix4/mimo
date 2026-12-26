import { useNavigate } from 'react-router-dom';
import { useAccount } from '../auth/SessionGate';
import { supabase } from '../auth/auth';
import Onboarding from './Onboarding';
import { answersToProfile } from './profile';
export default function AccountOnboarding({ onWriteJournal }: { onWriteJournal: (prompt: string) => void }) {
  const navigate = useNavigate();
  const { session, completeOnboarding } = useAccount();
  const fallbackName = session?.user.user_metadata?.given_name ?? session?.user.user_metadata?.name ?? 'Friend';
  return <Onboarding initialAnswers={{ name: fallbackName === 'Friend' ? '' : fallbackName.slice(0, 40) }}
    onSignOut={async () => {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    }}
    onComplete={async (answers, journalPrompt) => {
      await completeOnboarding(answersToProfile(answers, fallbackName));
      if (journalPrompt) onWriteJournal(journalPrompt);
      else navigate('/', { replace: true });
    }} />;
}
