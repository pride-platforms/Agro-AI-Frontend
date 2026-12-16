import BottomNav from "./BottomNav";
import RecentChats from "./RecentChats";
import weatherImage from "./assets/Weather.jpg";
import cropImage from "./assets/Crop.jpg";

const FARMING_CARDS = [
  {
    title: "Weather Forecast",
    description: "Stay updated with changing weather conditions.",
    image: weatherImage,
    page: "weather",
  },
  {
    title: "Crop Management",
    description: "Learn how to manage and care for your crops.",
    image: cropImage,
    page: "ai",
  },
  {
    title: "Rain Forecast",
    description: "Explore rainfall forecasts and planting conditions.",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Spraying%20Maize.jpg",
    page: "weather",
  },
  {
    title: "Irrigation Planner",
    description: "Make smarter decisions about watering your crops.",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Inspecting%20Insect%20Damage%20in%20Maize.jpg",
    page: "ai",
  },
];

const AI_PROMPTS = [
  "When should I plant maize?",
  "How can I improve my soil?",
  "How much water does maize need?",
  "Help me identify crop diseases",
  "How can I increase my harvest?",
];

function HomeCard({ card, onOpen }) {
  const background = `linear-gradient(0deg, rgba(0,0,0,0.82), rgba(0,0,0,0.04)), url("${card.image}")`;

  return (
    <button
      type="button"
      className="home-card"
      style={{ backgroundImage: background }}
      onClick={() => onOpen(card.page)}
    >
      <span className="home-card-title">{card.title}</span>
      <span className="home-card-description">{card.description}</span>
    </button>
  );
}

// Scrolling row of suggested questions. The list is shown twice so the
// animation can loop without a gap; the copy is hidden from screen readers.
function PromptMarquee({ prompts, onSelect }) {
  return (
    <div className="ai-floating-container">
      <div className="ai-prompt-track">
        {[0, 1].map((copy) => (
          <div
            key={copy}
            className="ai-prompt-group"
            aria-hidden={copy === 1}
            style={copy === 1 ? { pointerEvents: "none" } : undefined}
          >
            {prompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="ai-prompt"
                tabIndex={copy === 1 ? -1 : 0}
                onClick={() => onSelect(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function HomeScreen({ user, setPage, onOpenMenu, onAskAI, onOpenChat }) {
  return (
    <div className="home-screen themed">
      <header className="home-top-nav">
        <button
          type="button"
          className="home-menu-button"
          aria-label="Open menu"
          onClick={onOpenMenu}
        >
          &#9776;
        </button>

        <p className="home-logo">
          AGRO <span>AI</span>
        </p>
      </header>

      <section className="home-intro">
        <h1>Smart Farming Starts Here</h1>
        <p>Your intelligent farming companion.</p>
      </section>

      <h2 className="home-section-title">Farming Tools</h2>

      <div className="home-card-row">
        {FARMING_CARDS.map((card) => (
          <HomeCard key={card.title} card={card} onOpen={setPage} />
        ))}
      </div>

      <RecentChats user={user} onOpenChat={onOpenChat} />

      <PromptMarquee prompts={AI_PROMPTS} onSelect={onAskAI} />

      <BottomNav page="home" setPage={setPage} />
    </div>
  );
}

export default HomeScreen;
