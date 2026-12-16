import { useState } from "react";

const THEME_OPTIONS = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "system", label: "System" },
];

function DrawerButton({ icon, onClick, danger = false, showArrow = false, children }) {
  return (
    <button
      type="button"
      className={`drawer-button ${danger ? "danger" : ""}`}
      onClick={onClick}
    >
      <span className="drawer-icon">{icon}</span>
      {children}
      {showArrow && <span className="drawer-arrow">›</span>}
    </button>
  );
}

function MenuView({ user, onNavigate, onAskAI, onShowView }) {
  return (
    <>
      <p className="drawer-heading">MENU</p>

      <DrawerButton icon="⌂" onClick={() => onNavigate("home")}>Home</DrawerButton>
      <DrawerButton icon="✧" onClick={() => onAskAI("How can you help me with farming?")}>
        Ask Agro AI
      </DrawerButton>
      <DrawerButton icon="☁" onClick={() => onNavigate("weather")}>Weather</DrawerButton>
      <DrawerButton icon="♧" onClick={() => onNavigate("notifications")}>
        Notifications
      </DrawerButton>

      <div className="drawer-divider" />

      <p className="drawer-heading">PREFERENCES</p>

      <DrawerButton icon="⚙" showArrow onClick={() => onShowView("settings")}>
        Settings
      </DrawerButton>
      <DrawerButton icon="•••" showArrow onClick={() => onShowView("more")}>
        More
      </DrawerButton>

      <div className="drawer-divider" />

      <div className="drawer-info-box">
        <div className="drawer-info-label">SIGNED IN AS</div>
        <div className="drawer-info-value">{user?.email || "Signed in"}</div>
      </div>
    </>
  );
}

function SettingsView({
  user,
  themeMode,
  setThemeMode,
  systemDark,
  farmingNotifications,
  setFarmingNotifications,
  onSignOut,
  onBack,
}) {
  const themeDescription =
    themeMode === "system"
      ? `Following your phone's ${systemDark ? "dark" : "light"} appearance.`
      : `Agro AI is using ${themeMode} appearance.`;

  return (
    <>
      <button type="button" className="drawer-back" onClick={onBack}>
        ← Back
      </button>

      <h2 className="drawer-title">Settings</h2>
      <p className="drawer-subtitle">Personalise your Agro AI experience.</p>

      <div className="setting-row stacked">
        <div className="setting-title">Appearance</div>
        <div className="setting-description">Choose how Agro AI looks on your device.</div>

        <div className="theme-options">
          {THEME_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`theme-option ${themeMode === option.id ? "active" : ""}`}
              aria-pressed={themeMode === option.id}
              onClick={() => setThemeMode(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <p className="setting-note">{themeDescription}</p>
      </div>

      <div className="setting-row">
        <div>
          <div className="setting-title">Farming notifications</div>
          <div className="setting-description">Your preference for farming updates.</div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={farmingNotifications}
          aria-label="Toggle farming notifications"
          className={`switch ${farmingNotifications ? "on" : ""}`}
          onClick={() => setFarmingNotifications(!farmingNotifications)}
        >
          <span className="switch-knob" />
        </button>
      </div>

      <div className="drawer-divider" />

      <p className="drawer-heading">ACCOUNT</p>

      <div className="drawer-info-box">
        <div className="drawer-info-label">EMAIL ADDRESS</div>
        <div className="drawer-info-value">{user?.email || "Signed in"}</div>
      </div>

      <DrawerButton icon="↪" danger onClick={onSignOut}>
        Sign out
      </DrawerButton>
    </>
  );
}

function MoreView({ onNavigate, onAskAI, onBack }) {
  return (
    <>
      <button type="button" className="drawer-back" onClick={onBack}>
        ← Back
      </button>

      <h2 className="drawer-title">More</h2>
      <p className="drawer-subtitle">Explore more of Agro AI.</p>

      <DrawerButton icon="✧" onClick={() => onAskAI("Tell me about the features of Agro AI.")}>
        Explore Agro AI
      </DrawerButton>
      <DrawerButton
        icon="🌱"
        onClick={() => onAskAI("Give me some general farming tips for maize farmers in Zambia.")}
      >
        Farming tips
      </DrawerButton>
      <DrawerButton icon="☀" onClick={() => onNavigate("weather")}>
        Weather information
      </DrawerButton>

      <div className="drawer-divider" />

      <div className="drawer-about">
        <div className="drawer-about-title">About Agro AI</div>
        <p>
          Agro AI helps farmers make informed decisions using weather information and
          AI-powered farming assistance.
        </p>
      </div>
    </>
  );
}

// The side menu. It is only rendered while open, so it always starts on the
// main menu view.
function Drawer({
  user,
  themeMode,
  setThemeMode,
  systemDark,
  farmingNotifications,
  setFarmingNotifications,
  onNavigate,
  onAskAI,
  onSignOut,
  onClose,
}) {
  const [view, setView] = useState("menu");

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />

      <aside className="drawer themed">
        <div className="drawer-header">
          <div>
            <div className="drawer-brand">
              AGRO <span>AI</span>
            </div>
            <div className="drawer-tagline">Your farming companion</div>
          </div>

          <button type="button" className="drawer-close" aria-label="Close menu" onClick={onClose}>
            ×
          </button>
        </div>

        {view === "menu" && (
          <MenuView
            user={user}
            onNavigate={onNavigate}
            onAskAI={onAskAI}
            onShowView={setView}
          />
        )}

        {view === "settings" && (
          <SettingsView
            user={user}
            themeMode={themeMode}
            setThemeMode={setThemeMode}
            systemDark={systemDark}
            farmingNotifications={farmingNotifications}
            setFarmingNotifications={setFarmingNotifications}
            onSignOut={onSignOut}
            onBack={() => setView("menu")}
          />
        )}

        {view === "more" && (
          <MoreView onNavigate={onNavigate} onAskAI={onAskAI} onBack={() => setView("menu")} />
        )}
      </aside>
    </>
  );
}

export default Drawer;
