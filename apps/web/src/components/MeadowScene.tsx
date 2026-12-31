import './meadow-scene.css';

function Cloud({ className }: { className: string }) {
  return (
    <svg className={'meadow-cloud ' + className} viewBox="0 0 208 80" fill="white">
      <path d="M35 76C10 76-2 68 2 56c3-10 16-16 29-14C31 19 55 9 73 20 93-16 155 0 153 40c16-10 32 1 31 13 27-2 39 22-3 23Z" />
    </svg>
  );
}

export default function MeadowScene() {
  return (
    <div className="meadow-scene" aria-hidden="true">
      <Cloud className="meadow-cloud-west" />
      <Cloud className="meadow-cloud-mid" />
      <Cloud className="meadow-cloud-east" />
      <Cloud className="meadow-cloud-far" />
      <div className="meadow-hills" />
    </div>
  );
}
