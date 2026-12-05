import { useRecoilValue } from 'recoil';
import { loginState } from '../../app/state';
import Landing from '../landing/Landing';
import WorldHome from '../world/WorldHome';

export default function Home() {
  const isLogged = useRecoilValue(loginState);
  return isLogged ? <WorldHome /> : <Landing />;
}
