import { useEffect } from "react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import StrategyAgent from "@/components/strategy/StrategyAgent";

/** Full Strategy Agent UI — multi-step research, reports, Hype Engine, simulator */
const StrategyAgentPage = () => {
  useEffect(() => {
    document.title = "Strategy Agent | ShadowTalk AI";
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navigation />
      <main className="flex-1 pt-20">
        <StrategyAgent />
      </main>
      <Footer />
    </div>
  );
};

export default StrategyAgentPage;
