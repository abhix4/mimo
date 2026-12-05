import { useNavigate } from 'react-router-dom';
import { useRecoilValue } from 'recoil';
import { userState } from '../../app/state';
import { supabase } from '../auth/auth';
import LittleWorld from './LittleWorld';

export default function WorldHome() {
  const navigate = useNavigate();
  const user = useRecoilValue(userState) as { name?: string };
  return <LittleWorld onSendThought={text => navigate("/talk", { state: { thought: text } })} name={user.name || 'friend'} onSignOut={async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }} />;
}
