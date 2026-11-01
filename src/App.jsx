import React, { Suspense, lazy, useState } from 'react';
import { Toaster } from 'react-hot-toast';
import { SpeedInsights } from "@vercel/speed-insights/react";
import SkeletonLoader from './components/SkeletonLoader';

const Header = lazy(() => import('./components/Header'));
const ScrollProgress = lazy(() => import('./components/ScrollProgress'));
const Hero = lazy(() => import('./components/Hero'));
const ParticleField = lazy(() => import('./components/ParticleField'));
const BackToTop = lazy(() => import('./components/BackToTop'));
const Chatbot = lazy(() => import('./components/Chatbot'));
const IntroSequence = lazy(() => import('./components/IntroSequence'));
const ScrollWarpDivider = lazy(() => import('./components/ScrollWarpDivider'));
const Services = lazy(() => import('./components/Services'));
const Skills = lazy(() => import('./components/Skills'));
const CodeCanvas = lazy(() => import('./components/CodeCanvas'));
const Projects = lazy(() => import('./components/Projects'));
const AILab = lazy(() => import('./components/AILab'));
const AlgorithmObservatory = lazy(() => import('./components/AlgorithmObservatory'));
const InteractiveCV = lazy(() => import('./components/InteractiveCV'));
const DevArcade = lazy(() => import('./components/DevArcade'));
const DevOpsMissionControl = lazy(() => import('./components/DevOpsMissionControl'));
const Certifications = lazy(() => import('./components/Certifications'));
const CallToAction = lazy(() => import('./components/CallToAction'));
const Contact = lazy(() => import('./components/Contact'));
const Footer = lazy(() => import('./components/Footer'));
const Telemetry = lazy(() => import('./components/Telemetry'));

function CollapsibleLabSection({ id, title, subtitle, icon, isRecruiterMode, children }) {
    const [expanded, setExpanded] = useState(false);

    if (isRecruiterMode && !expanded) {
        return (
            <section id={id} className="py-6 px-4 max-w-5xl mx-auto w-full relative z-10">
                <div 
                    className="p-6 rounded-2xl border transition-all duration-300 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl shadow-black/20"
                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                >
                    <div className="flex items-center gap-4 text-left w-full sm:w-auto">
                        <div className="w-12 h-12 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center text-accent shrink-0 text-xl">
                            <i className={`fa ${icon}`} />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="font-bold text-lg text-primary">{title}</h3>
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent/15 text-accent font-semibold border border-accent/30 uppercase tracking-wider">
                                    Interactive Lab
                                </span>
                            </div>
                            <p className="text-xs sm:text-sm text-secondary mt-0.5">{subtitle}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setExpanded(true)}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-accent text-black font-bold text-xs hover:opacity-90 transition flex items-center justify-center gap-2 shrink-0 shadow-md shadow-accent/20"
                    >
                        <span>Launch Simulation</span>
                        <i className="fa fa-play text-[10px]" />
                    </button>
                </div>
            </section>
        );
    }

    return (
        <div className="relative">
            {isRecruiterMode && (
                <div className="flex justify-center pt-3 pb-1">
                    <button
                        type="button"
                        onClick={() => setExpanded(false)}
                        className="text-xs text-secondary hover:text-accent transition inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-border bg-black/40 backdrop-blur-sm"
                    >
                        <i className="fa fa-compress" />
                        <span>Collapse Lab (Fast-Track)</span>
                    </button>
                </div>
            )}
            {children}
        </div>
    );
}

export default function App() {
    const [_introDone, setIntroDone] = useState(
        () => typeof sessionStorage !== 'undefined' && sessionStorage.getItem('intro-played') === '1'
    );
    const [recruiterMode, setRecruiterMode] = useState(() => {
        return typeof localStorage !== 'undefined' && localStorage.getItem('recruiter-mode') === 'true';
    });

    React.useEffect(() => {
        const handler = (e) => setRecruiterMode(e.detail.active);
        window.addEventListener('toggle-recruiter-mode', handler);
        return () => window.removeEventListener('toggle-recruiter-mode', handler);
    }, []);

    return (
        <>
            <div className="section-dark min-h-screen flex flex-col overflow-x-hidden w-full relative">
            <Suspense fallback={null}>
                <IntroSequence onComplete={() => setIntroDone(true)} />
            </Suspense>

            <Suspense fallback={null}>
                <ParticleField />
            </Suspense>

            <a
                href="#home"
                className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-black focus:font-semibold"
            >
                Skip to content
            </a>

            <Toaster
                position="top-right"
                toastOptions={{
                    duration: 4000,
                    style: {
                        background: 'var(--bg-card)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-color)',
                    },
                    success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
                    error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
                }}
            />

            <Suspense fallback={null}>
                <ScrollProgress />
                <BackToTop />
                <Chatbot />
                <Telemetry />
            </Suspense>
            <Suspense fallback={<SkeletonLoader />}>
                <Header />
            </Suspense>
            <main className="flex-grow relative z-10">
                <Suspense fallback={<SkeletonLoader />}>
                    <Hero />
                </Suspense>
                <Suspense fallback={<SkeletonLoader />}>
                    <ScrollWarpDivider />
                    <Services />
                    <ScrollWarpDivider />
                    <Skills />
                    <ScrollWarpDivider flip />
                    <CollapsibleLabSection id="code-canvas" title="Code Canvas Shaders" subtitle="Real-time generative shaders, fractals, and particle physics" icon="fa-laptop-code" isRecruiterMode={recruiterMode}>
                        <CodeCanvas />
                    </CollapsibleLabSection>
                    <ScrollWarpDivider />
                    <Projects />
                    <ScrollWarpDivider flip />
                    <CollapsibleLabSection id="ai-lab" title="AI & Deep Learning Neural Lab" subtitle="In-browser backpropagation, neural decision boundaries & MNIST digit classification" icon="fa-brain" isRecruiterMode={recruiterMode}>
                        <AILab />
                    </CollapsibleLabSection>
                    <ScrollWarpDivider />
                    <CollapsibleLabSection id="algo-observatory" title="Algorithm Observatory" subtitle="Interactive sorting algorithms, pathfinding, and ML visualizers (KNN, DBSCAN, SVM)" icon="fa-network-wired" isRecruiterMode={recruiterMode}>
                        <AlgorithmObservatory />
                    </CollapsibleLabSection>
                    <ScrollWarpDivider flip />
                    <InteractiveCV />
                    <ScrollWarpDivider />
                    <CollapsibleLabSection id="dev-arcade" title="Developer Retro Arcade" subtitle="Interactive mini-games: Vaporwave Snake, Minimax AI Tic-Tac-Toe, and Bug Invaders" icon="fa-gamepad" isRecruiterMode={recruiterMode}>
                        <DevArcade />
                    </CollapsibleLabSection>
                    <ScrollWarpDivider flip />
                    <DevOpsMissionControl />
                    <ScrollWarpDivider />
                    <Certifications />
                    <ScrollWarpDivider />
                    <CallToAction />
                    <ScrollWarpDivider flip />
                    <Contact />
                </Suspense>
            </main>
            <Suspense fallback={null}>
                <Footer />
            </Suspense>
        </div>
        <SpeedInsights />
        </>
    );
}