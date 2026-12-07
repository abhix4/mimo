import AssetIcon from '../components/AssetIcon';
import Login from '../features/auth/Login';

const features = [
  ['journal', 'Journals', 'Write down a thought and come back to it whenever you like.'],
  ['talk', 'Talk', 'Spend a quiet moment talking things through with Mimo.'],
  ['insights', 'Insights', 'A place for reflection, still growing in the meadow.'],
];

export default function Features() {
  return <main className="mimo-ui meadow-features">
    <div className="mimo-page-container">
    <h1 className="sr-only">Features</h1>
    <div className="meadow-feature-list">
      {features.map(([Icon, name, description]) => <article key={name}>
        <AssetIcon name={Icon} size={56} /><h2>{name}</h2><p>{description}</p>
      </article>)}
    </div>
    <Login />
    </div>
  </main>;
}
