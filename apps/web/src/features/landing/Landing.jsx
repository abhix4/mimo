import meadow from '../../assets/landscape.webp';
import bunny from '../../assets/bunny.webp';
import Login from '../auth/Login';
import Footer from '../../components/Footer';

export default function Landing() {
  return (
    <div className="landing-page">
    <section id="welcome" aria-label="Welcome to Mimo" className="min-h-screen relative overflow-hidden bg-[#e6e9ff] bg-cover bg-center bg-no-repeat meadow-landing" style={{ backgroundImage: `url(${meadow})` }}>
      <div className="landing-content mimo-page-container relative pt-32 pb-20 z-10">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <div className="gap-0 flex flex-col items-center justify-center max-w-[700px] m-auto">
            <img src={bunny} alt="Mimo, your journaling companion" width="280" height="280" className="w-40 sm:w-64 h-auto object-contain" fetchPriority="high" />
            <h1 className="landing-title text-4xl md:text-6xl font-serif text-gray-800 font-Playwrite mt-6">Meet Mimo.</h1>
            <p className="landing-subtitle text-xl md:text-xl text-gray-600 font-light ">Your thoughts have a home here.</p>
          </div>
          <div className="mt-8 w-[90vw] max-w-full sm:w-[90%] sm:max-w-[400px] mx-auto"><Login showInvitation={false} /></div>
        </div>
      </div>
      <div className="landing-footer-row"><div className="landing-footer-wrap max-w-2xl mx-auto flex flex-col md:flex-row justify-center items-center gap-0 md:gap-4 opacity-50"><div className="landing-footer text-gray-600 text-xs">No perfect words needed. Just yours.</div></div></div>
    </section>
    <Footer />
    </div>
  );
}
