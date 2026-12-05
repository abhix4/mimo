import { useRecoilValue } from 'recoil';
import { userState } from '../../app/state';
import { useAccount } from './SessionGate';
import './profile.css';

export default function Profile() {
  const user = useRecoilValue(userState);
  const { profile } = useAccount();
  const reason = {
    calm: 'A little calm',
    feelings: 'Understanding my feelings',
    memories: 'Keeping memories',
  }[profile?.visitReason];
  const expression = {
    writing: 'Writing',
    conversation: 'Conversation',
    both: 'Writing and conversation',
  }[profile?.expressionStyle];
  const tone = {
    playful: 'Playful',
    gentle: 'Gentle',
    thoughtful: 'Thoughtful',
  }[profile?.conversationTone];
  const details = [
    ['Age', profile?.age ?? 'Not shared'],
    ['Gender', profile?.gender === 'Self-describe' ? profile.genderDescription : profile?.gender || 'Not shared'],
    ['Here for', reason || 'Not chosen'],
    ['Expression', expression || 'Not chosen'],
    ['Conversation style', tone || 'Not chosen'],
  ];

  return <main className="mimo-ui profile-page" aria-label="Your profile">
    <div className="profile-sheet">
      <header className="profile-person">
        <img
          className="profile-photo"
          src={user.imageUrl || '/mimo.png'}
          alt=""
          referrerPolicy="no-referrer"
        />
        <div>
          <h1>{profile?.name || user.name || 'Your profile'}</h1>
          <p>{user.email}</p>
        </div>
      </header>
      <div className="profile-sections">
        <section aria-labelledby="profile-about">
          <h2 id="profile-about">About you</h2>
          <dl className="profile-information">
            {details.map(([label, value]) => <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>)}
          </dl>
        </section>
        <section className="profile-goals-section" aria-labelledby="profile-goals">
          <h2 id="profile-goals">Your goals</h2>
          {profile?.goals?.length
            ? <ul className="profile-goals-list">{profile.goals.map(goal => <li key={goal}>{goal}</li>)}</ul>
            : <p className="profile-unset">No goals chosen.</p>}
        </section>
      </div>
    </div>
  </main>;
}
