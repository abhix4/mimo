import { useAccount } from '../auth/SessionGate';
import Landing from '../landing/Landing';
import WorldHome from '../world/WorldHome';

export default function Home() {
  const { session } = useAccount();
  return session ? <WorldHome /> : <Landing />;
}
