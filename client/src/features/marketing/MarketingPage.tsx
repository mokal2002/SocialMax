import Lenis from "lenis";
import { lazy, Suspense, useEffect } from "react";
import { Hero } from "./components/Hero";
import { LogoMarquee } from "./components/LogoMarquee";
import { Navbar } from "./components/Navbar";
import { useReducedMotion } from "./hooks/useReducedMotion";
import "./styles/marketing.css";
import { CustomCursor } from "./ui/CustomCursor";

const BentoGrid = lazy(() =>
  import("./components/BentoGrid").then((m) => ({ default: m.BentoGrid })),
);
const HowItWorks = lazy(() =>
  import("./components/HowItWorks").then((m) => ({ default: m.HowItWorks })),
);
const AiShowcase = lazy(() =>
  import("./components/AiShowcase").then((m) => ({ default: m.AiShowcase })),
);
const AnalyticsShowcase = lazy(() =>
  import("./components/AnalyticsShowcase").then((m) => ({ default: m.AnalyticsShowcase })),
);
const WorkflowSection = lazy(() =>
  import("./components/WorkflowSection").then((m) => ({ default: m.WorkflowSection })),
);
const Faq = lazy(() => import("./components/Faq").then((m) => ({ default: m.Faq })));
const FinalCta = lazy(() => import("./components/FinalCta").then((m) => ({ default: m.FinalCta })));
const Footer = lazy(() => import("./components/Footer").then((m) => ({ default: m.Footer })));

export function MarketingPage() {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [reduced]);

  return (
    <div className="marketing-root relative min-h-dvh overflow-x-clip">
      <CustomCursor />
      <Navbar />
      <main>
        <Hero />
        <LogoMarquee />
        <Suspense fallback={null}>
          <BentoGrid />
          <HowItWorks />
          <AiShowcase />
          <AnalyticsShowcase />
          <WorkflowSection />
          <Faq />
          <FinalCta />
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </div>
  );
}

export default MarketingPage;
