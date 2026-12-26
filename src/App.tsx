import Header from "./Header";
import Journey from "./Journey";
import BuildBlocks from "./BuildBlocks";
import XraySwitch from "./XraySwitch";
import HeroExperience from "./HeroExperience";
import HeroPortal from "./HeroPortal";
import PortfolioSections from "./PortfolioSections";
import "./Mobile.css";

export default function App() {
  return (
    <main>
      <Header />
        <HeroPortal>
        <HeroExperience />
      </HeroPortal>
      <Journey />
      <BuildBlocks />
      <PortfolioSections />
      <XraySwitch />
    </main>
  );
}