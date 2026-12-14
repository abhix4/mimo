import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useRecoilValue } from 'recoil';
import { userState } from '../../app/state';
import journalSticker from '../../assets/icons/profile/journal.webp';
import conversationSticker from '../../assets/icons/profile/conversation.webp';
import calendarSticker from '../../assets/icons/profile/calendar.webp';
import profileSticker from '../../assets/icons/profile/profile.webp';
import goalsSticker from '../../assets/icons/profile/goals.webp';
import emptyConversationsSticker from '../../assets/icons/profile/empty-conversations.webp';
import emptyJournalsSticker from '../../assets/icons/profile/empty-journals.webp';
import emptyGoalsSticker from '../../assets/icons/profile/empty-goals.webp';
import { Button } from '../../components/ui/mimo';
import api from '../../lib/api';
import { listThoughts } from '../thoughts/api';
import { useAccount } from './SessionGate';
import './profile.css';

const previewSize = 4;
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const profileViews = [
  ['activity', 'Activity', 'conversation'],
  ['about', 'About you', 'profile'],
  ['goals', 'Goals', 'goals'],
];

const profileStickers = {
  journal: journalSticker,
  conversation: conversationSticker,
  calendar: calendarSticker,
  profile: profileSticker,
  goals: goalsSticker,
};

const emptyStickers = {
  conversation: emptyConversationsSticker,
  journal: emptyJournalsSticker,
  goals: emptyGoalsSticker,
};

function ProfileEmptyState({ kind, children }) {
  return <div className="profile-empty-state">
    <img src={emptyStickers[kind]} alt="" aria-hidden="true" width="88" height="88" />
    <p className="profile-unset">{children}</p>
  </div>;
}

function ProfileSticker({ name, size = 36 }) {
  return <img className="profile-sticker" src={profileStickers[name]} alt="" aria-hidden="true"
    width={size} height={size} style={{ width: size, height: size }} />;
}

function ActivityDate({ value }) {
  if (value == null) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return <time dateTime={date.toISOString()}>{dateFormat.format(date)}</time>;
}

function ActivitySkeleton({ title, icon }) {
  return <div role="status">
    <span className="sr-only">Loading {title.toLowerCase()}…</span>
    <ul className="profile-activity-list" aria-hidden="true">
      {Array.from({ length: previewSize }, (_, index) => <li className="profile-activity-row profile-loading-row" key={index}>
        {icon === 'journal' && <span className="profile-skeleton profile-skeleton-icon" />}
        <span className="profile-skeleton profile-skeleton-title" />
        <span className="profile-skeleton profile-skeleton-date" />
        {icon === 'conversation' && <ArrowRight size={15} className="profile-skeleton-arrow" />}
      </li>)}
    </ul>
  </div>;
}

function ActivityPanel({ id, title, icon, to, activity, count, empty, onRetry, children }) {
  return <section className="profile-panel" aria-labelledby={id}>
    <header className="profile-panel-header">
      <h2 id={id}>
        <span className="profile-section-icon"><ProfileSticker name={icon} /></span>
        {title}
        {count != null && <span className="profile-activity-count">{count.toLocaleString()}<span className="sr-only"> total</span></span>}
      </h2>
      <Link className="profile-all-link" to={to} aria-label={`View all ${title.toLowerCase()}`}>View all <ArrowRight size={15} aria-hidden="true" /></Link>
    </header>
    {activity.status === 'loading' ? <ActivitySkeleton title={title} icon={icon} />
      : activity.status === 'error' ? <div className="profile-activity-error">
        <p className="profile-unset" role="status">Couldn’t load your {title.toLowerCase()}.</p>
        <Button variant="ghost" size="small" onClick={onRetry}>Try again</Button>
      </div>
      : activity.items.length ? <ul className="profile-activity-list">{activity.items.map(children)}</ul>
      : <ProfileEmptyState kind={icon}>{empty}</ProfileEmptyState>}
  </section>;
}

export default function Profile() {
  const user = useRecoilValue(userState);
  const { profile, session } = useAccount();
  const accountId = session?.user.id;
  const [journals, setJournals] = useState({ status: 'loading', items: [] });
  const [conversations, setConversations] = useState({ status: 'loading', items: [] });
  const [journalRetry, setJournalRetry] = useState(0);
  const [conversationRetry, setConversationRetry] = useState(0);
  const [totals, setTotals] = useState(null);
  const [view, setView] = useState('activity');

  useEffect(() => {
    if (!accountId) return;
    const request = new AbortController();
    api.get('/api/profile/counts', { signal: request.signal }).then(({ data }) => {
      if (!request.signal.aborted) setTotals({ accountId, ...data });
    }).catch(() => { if (!request.signal.aborted) setTotals(null); });
    return () => request.abort();
  }, [accountId, journalRetry, conversationRetry]);

  const counts = totals?.accountId === accountId ? totals : null;

  useEffect(() => {
    if (!accountId) return;
    let active = true;
    setJournals({ status: 'loading', items: [] });
    listThoughts(0, previewSize).then(({ data }) => {
      if (active) setJournals({ status: 'ready', items: data });
    }).catch(() => { if (active) setJournals({ status: 'error', items: [] }); });
    return () => { active = false; };
  }, [accountId, journalRetry]);

  useEffect(() => {
    if (!accountId) return;
    const request = new AbortController();
    setConversations({ status: 'loading', items: [] });
    api.get('/api/conversations', { signal: request.signal }).then(({ data }) => {
      if (!request.signal.aborted) setConversations({ status: 'ready', items: data.conversations.slice(0, previewSize) });
    }).catch(() => { if (!request.signal.aborted) setConversations({ status: 'error', items: [] }); });
    return () => request.abort();
  }, [accountId, conversationRetry]);
  const reason = {
    calm: 'A little calm',
    feelings: 'Understanding my feelings',
    memories: 'Keeping memories',
  }[profile?.visitReason];
  const expression = {
    writing: 'Writing',
    conversation: 'Conversation',
    visuals: 'Visuals',
    both: 'A bit of everything',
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

  return <main className="mimo-ui profile-page mimo-page-container" aria-label="Your profile">
    <div className="profile-sheet">
      <header className="profile-person">
        <img
          className="profile-photo"
          src={user.imageUrl || '/mimo.webp'}
          alt=""
          referrerPolicy="no-referrer"
        />
        <div>
          <h1>{profile?.name || user.name || 'Your profile'}</h1>
          {user.email && <p>{user.email}</p>}
        </div>
        {session?.user.created_at && <p className="profile-joined">
          <ProfileSticker name="calendar" size={28} />
          <span>Member since <ActivityDate value={session.user.created_at} /></span>
        </p>}
      </header>
      <div className="profile-view-switch" role="group" aria-label="Profile sections">
        {profileViews.map(([id, label, sticker]) => (
          <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}><ProfileSticker name={sticker} size={26} />{label}</button>
        ))}
      </div>
      {view === 'activity' && <div className="profile-sections">
        <ActivityPanel id="profile-conversations" title="Conversations" icon="conversation" to="/conversations" activity={conversations} count={counts?.conversations} empty="No conversations yet." onRetry={() => setConversationRetry(value => value + 1)}>
          {conversation => <li key={conversation.id}>
            <Link className="profile-activity-row profile-conversation-link" to={`/talk/${encodeURIComponent(conversation.id)}`}>
              <span>{conversation.title || 'Untitled conversation'}</span>
              <ActivityDate value={conversation.updated_at} />
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </li>}
        </ActivityPanel>
        <ActivityPanel id="profile-journals" title="Journals" icon="journal" to="/journals" activity={journals} count={counts?.journals} empty="No journal entries yet." onRetry={() => setJournalRetry(value => value + 1)}>
          {journal => <li className="profile-activity-row" key={journal.id}>
            <span className="profile-journal-title"><span aria-hidden="true">{journal.emoji || '📔'}</span>{journal.title?.trim() || 'Untitled entry'}</span>
            <ActivityDate value={journal.createdAt} />
          </li>}
        </ActivityPanel>
      </div>}
      {view === 'about' && <section className="profile-panel profile-details-panel" aria-labelledby="profile-about">
          <h2 id="profile-about"><ProfileSticker name="profile" />About you</h2>
          <dl className="profile-information">
            {details.map(([label, value]) => <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>)}
          </dl>
      </section>}
      {view === 'goals' && <section className="profile-panel profile-details-panel" aria-labelledby="profile-goals">
          <h2 id="profile-goals"><ProfileSticker name="goals" />Your goals</h2>
          {profile?.goals?.length
            ? <ul className="profile-goals-list">{profile.goals.map(goal => <li key={goal}>{goal}</li>)}</ul>
            : <ProfileEmptyState kind="goals">No goals chosen.</ProfileEmptyState>}
      </section>}
    </div>
  </main>;
}
