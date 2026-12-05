import { Hero } from "./components/Hero";
import { Navbar } from "./components/Navbar";
import "./styles/marketing.css";

export function MarketingPage() {
  return (
    <div className="marketing-root relative min-h-dvh overflow-x-clip bg-[#0E0918]">
      <Navbar />
      <main>
        <Hero />
      </main>
    </div>
  );
}

export default MarketingPage;
