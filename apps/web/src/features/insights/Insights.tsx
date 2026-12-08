import EmptyStateSticker from '../../components/EmptyStateSticker';
import { Link } from 'react-router-dom';

export default function Insights() {
  return <main className="mimo-ui insights-page">
    <div className="mimo-page-container">
    <h1 className="sr-only">Insights</h1>
    <section className="meadow-empty-state">
      <EmptyStateSticker kind="insights" />
      <h2>Coming soon</h2>
      <p>Mimo’s Insights are on the way. A little space to discover patterns in your thoughts and days.</p>
      <Link to="/journals">Open my journal</Link>
    </section>
    </div>
  </main>;
}
