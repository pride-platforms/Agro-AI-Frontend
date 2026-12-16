
import Login from "./Login";
import Signup from "./Signup";
import { auth, db } from "./firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { useCallback, useEffect, useReducer, useState } from "react";

import AI from "./AI";
import Weather from "./Weather";
import Notifications from "./Notifications";
import diseaseImage from "./assets/disease-check.jpg";
import plantingImage from "./assets/planting-guide.jpg";
import {
  collection,
  query,
  getDocs,
  where,
} from "firebase/firestore";

const THEME_KEY = "agro_theme_mode_v1";

const farmingCards = [
  {
    title: "Disease Check",
    description: "Upload a photo.",
    images: [diseaseImage],
    page: "ai",
  },
  {
    title: "Planting Guide",
    description: "Learn when to plant crops during unpredictable weather patterns.",
    images: [plantingImage],
    page: "ai"
  }
];

const aiPrompts = [
  "When should I plant maize?",
  "How can I improve my soil?",
  "How much water does maize need?",
  "Help me identify crop diseases",
  "How can I increase my harvest?",
];

function HomeCard({ card, setPage }) {
  return (
    <button
      className="home-card"
      onClick={() => setPage(card.page)}
      style={{
        backgroundImage: `
          linear-gradient(
            0deg,
            rgba(0,0,0,0.82),
            rgba(0,0,0,0.04)
          ),
          url("${card.images[0]}")
        `,
      }}
    >
      <span className="home-card-title">{card.title}</span>
      <span className="home-card-description">
        {card.description}
      </span>
    </button>
  );
}

// People who signed up with email and password must confirm their email
// first. Google, Facebook, phone and email-code logins are already verified.
function needsEmailVerification(user) {
  const usesPassword = user.providerData.some(
    (provider) => provider.providerId === "password"
  );

  return usesPassword && !user.emailVerified;
}

function App() {
  const [page, setPage] = useState("home");
  const [menu, setMenu] = useState(false);
  const [drawerView, setDrawerView] = useState("menu");

  const [user, setUser] = useState(null);
  const [authPage, setAuthPage] = useState("signup");
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiChatId, setAiChatId] = useState(null);

  // user.reload() changes the user without telling React, so the
  // verification screen calls this to redraw the app.
  const [, refreshUser] = useReducer((count) => count + 1, 0);

  const clearAiPrompt = useCallback(() => setAiPrompt(""), []);
  const clearAiChatId = useCallback(() => setAiChatId(null), []);

  const [themeMode, setThemeMode] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);

      return ["light", "dark", "system"].includes(saved)
        ? saved
        : "system";
    } catch {
      return "system";
    }
  });

  const [systemDark, setSystemDark] = useState(() => {
    return window.matchMedia
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
      : false;
  });

  const [farmingNotifications, setFarmingNotifications] = useState(true);

  const darkMode =
    themeMode === "dark" ||
    (themeMode === "system" && systemDark);

  // YOUTUBE-STYLE DARK THEME
  const pageBackground = darkMode ? "#0F0F0F" : "#FFFFFF";
  const mainText = darkMode ? "#F1F1F1" : "#183D24";
  const secondaryText = darkMode ? "#AAAAAA" : "#78847B";

  const surfaceColor = darkMode ? "#181818" : "#FFFFFF";
  const cardColor = darkMode ? "#212121" : "#FFFFFF";
  const borderColor = darkMode ? "#303030" : "#E1EAE2";

  const accentColor = "#2E7D32";

  // SAVE THEME PREFERENCE
  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, themeMode);
    } catch (error) {
      console.warn("Unable to save theme preference:", error);
    }
  }, [themeMode]);

  // FOLLOW THE PHONE'S SYSTEM THEME
  useEffect(() => {
    const media = window.matchMedia(
      "(prefers-color-scheme: dark)"
    );

    function updateSystemTheme(event) {
      setSystemDark(event.matches);
    }

    setSystemDark(media.matches);

    if (media.addEventListener) {
      media.addEventListener("change", updateSystemTheme);

      return () => {
        media.removeEventListener("change", updateSystemTheme);
      };
    }

    media.addListener(updateSystemTheme);

    return () => {
      media.removeListener(updateSystemTheme);
    };
  }, []);

  // APPLY THE ACTIVE THEME TO THE DOCUMENT
  useEffect(() => {
    document.documentElement.dataset.theme = darkMode
      ? "dark"
      : "light";

    document.documentElement.style.colorScheme = darkMode
      ? "dark"
      : "light";
  }, [darkMode]);

  function closeDrawer() {
    setMenu(false);
    setDrawerView("menu");
  }

  function openAIPrompt(prompt) {
    setAiPrompt(prompt);
    setAiChatId(null);
    setPage("ai");
    closeDrawer();
  }

  function openChat(chatId) {
    setAiPrompt("");
    setAiChatId(chatId);
    setPage("ai");
  }

  function navigateTo(targetPage) {
    setPage(targetPage);
    closeDrawer();
  }

  async function handleSignOut() {
    try {
      await signOut(auth);
      closeDrawer();
      setPage("home");
    } catch (error) {
      console.error("Sign out error:", error);
      alert("Unable to sign out. Please try again.");
    }
  }

  // FIREBASE AUTHENTICATION LISTENER
  useEffect(() => {
    let active = true;

    const timeout = setTimeout(() => {
      if (active) {
        setAuthError(
          "Firebase authentication is taking too long. Check your internet connection."
        );
        setLoading(false);
      }
    }, 12000);

    const unsubscribe = onAuthStateChanged(
      auth,
      (currentUser) => {
        if (!active) return;

        clearTimeout(timeout);
        setUser(currentUser);
        setAuthError("");
        setLoading(false);
      },
      (error) => {
        if (!active) return;

        clearTimeout(timeout);
        console.error("Firebase authentication error:", error);
        setAuthError(error.message);
        setLoading(false);
      }
    );

    return () => {
      active = false;
      clearTimeout(timeout);
      unsubscribe();
    };
  }, []);

  // LOADING SCREEN
  if (loading) {
    return (
      <div style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        background: pageBackground,
        color: mainText,
        fontFamily: "Outfit, sans-serif",
      }}>
        <h1 style={{
          fontSize: "30px",
          fontWeight: 800,
          margin: 0
        }}>
          AGRO <span style={{ color: accentColor }}>AI</span>
        </h1>

        <p style={{ color: secondaryText, fontSize: "13px" }}>
          Loading your farming companion...
        </p>
      </div>
    );
  }

  // AUTHENTICATION ERROR SCREEN
  if (authError && !user) {
    return (
      <div style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        padding: "25px",
        boxSizing: "border-box",
        fontFamily: "Outfit, sans-serif",
        textAlign: "center",
        background: pageBackground,
        color: mainText,
      }}>
        <h2>Unable to connect</h2>

        <p style={{
          color: secondaryText,
          fontSize: "14px"
        }}>
          {authError}
        </p>

        <button
          onClick={() => window.location.reload()}
          style={{
            background: accentColor,
            color: "white",
            padding: "12px 22px",
            border: "none",
            borderRadius: "10px",
            fontWeight: 700,
          }}
        >
          Try again
        </button>
      </div>
    );
  }

  // AUTHENTICATION
  if (!user) {
    if (authPage === "phone") {
      return <PhoneLogin onBack={() => setAuthPage("login")} />;
    }

    if (authPage === "emailCode") {
      return <EmailCodeLogin onBack={() => setAuthPage("login")} />;
    }

    if (authPage === "signup") {
      return (
        <Signup
          onSwitchToLogin={() => setAuthPage("login")}
          onChooseMethod={setAuthPage}
        />
      );
    }

    return (
      <Login
        onSwitchToSignup={() => setAuthPage("signup")}
        onChooseMethod={setAuthPage}
      />
    );
  }

  if (needsEmailVerification(user)) {
    return <EmailVerification user={user} onVerified={refreshUser} />;
  }

  return (
    <>
      {page === "home" && (
        <div
          style={{
            background: pageBackground,
            minHeight: "100vh",
            width: "100%",
            fontFamily: "Outfit, sans-serif",
            paddingBottom: "180px",
            overflowX: "clip",
            transition: "background 0.25s ease",
            color: mainText,
          }}
        >
          <style>{`
            .home-top-nav {
              display: flex;
              align-items: center;
              background: ${surfaceColor};
              padding: 15px 20px;
              gap: 15px;
              position: sticky;
              top: 0;
              z-index: 2500;
              box-shadow: 0 3px 12px rgba(0,0,0,0.12);
            }

            .home-card-row {
              display: flex;
              gap: 12px;
              overflow-x: auto;
              padding: 5px 20px 15px;
              scrollbar-width: none;
              -webkit-overflow-scrolling: touch;
            }

            .home-card-row::-webkit-scrollbar {
              display: none;
            }

            .home-card {
              flex: 0 0 calc(50% - 6px);
              min-width: 0;
              height: 232px;
              border-radius: 20px;
              position: relative;
              overflow: hidden;
              background-size: cover;
              background-position: center;
              background-repeat: no-repeat;
              display: flex;
              flex-direction: column;
              justify-content: flex-end;
              padding: 15px;
              box-sizing: border-box;
              color: white;
              cursor: pointer;
              border: none;
              text-align: left;
              transition: transform 0.25s ease;
            }

            .home-card:active {
              transform: scale(0.97);
            }

            .home-card-title {
              font-size: 17px;
              font-weight: 800;
              margin: 0 0 7px;
              line-height: 1.2;
            }

            .home-card-description {
              font-size: 11px;
              line-height: 1.5;
              margin: 0;
              opacity: 0.95;
            }

            .home-section-title {
              font-size: 19px;
              font-weight: 800;
              margin: 22px 20px 10px;
              color: ${mainText};
            }

            .ai-floating-container {
              position: fixed;
              bottom: 78px;
              left: 0;
              width: 100%;
              z-index: 1500;
              overflow: hidden;
              padding: 12px 0;
              background: transparent;
            }

            .ai-prompt-track {
              display: flex;
              width: max-content;
              gap: 10px;
              animation: promptMarquee 28s linear infinite;
            }

            .ai-prompt-track:hover {
              animation-play-state: paused;
            }

            .ai-prompt-group {
              display: flex;
              flex-shrink: 0;
              gap: 10px;
              padding-right: 10px;
            }

            .ai-prompt {
              flex: 0 0 auto;
              border: 1px solid ${darkMode ? "#383838" : "#C8E6C9"};
              background: ${darkMode ? "#212121" : "rgba(255,255,255,0.97)"};
              color: ${darkMode ? "#F1F1F1" : "#303030"};
              padding: 13px 17px;
              border-radius: 30px;
              font-family: Outfit, sans-serif;
              font-size: 12px;
              font-weight: 700;
              white-space: nowrap;
              box-shadow: 0 5px 18px rgba(0,0,0,0.12);
              cursor: pointer;
            }

            @keyframes promptMarquee {
              from { transform: translateX(0); }
              to { transform: translateX(-50%); }
            }

            @media (prefers-reduced-motion: reduce) {
              .ai-prompt-track { animation: none; }
            }

            .drawer-button {
              width: 100%;
              display: flex;
              align-items: center;
              gap: 13px;
              padding: 14px;
              border: none;
              border-radius: 13px;
              background: transparent;
              color: inherit;
              font-family: Outfit, sans-serif;
              font-size: 14px;
              font-weight: 600;
              text-align: left;
              cursor: pointer;
            }

            .drawer-icon {
              width: 22px;
              text-align: center;
              font-size: 18px;
            }

            .theme-options {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 7px;
              margin-top: 12px;
            }

            .theme-option {
              border: 1px solid ${darkMode ? "#383838" : "#DCE7DE"};
              border-radius: 11px;
              padding: 11px 5px;
              background: ${darkMode ? "#212121" : "#F6F9F6"};
              color: ${mainText};
              font-family: Outfit, sans-serif;
              font-size: 12px;
              font-weight: 700;
              cursor: pointer;
            }

            .theme-option.active {
              border: 2px solid ${darkMode ? "#2E7D32" : "#2E7D32"};
              background: ${darkMode ? "#383838" : "#E8F5E9"};
              color: ${mainText};
            }
          `}</style>

          <div className="home-top-nav">
            <button
              style={{
                background: "transparent",
                color: darkMode ? "#F1F1F1" : "black",
                border: "none",
                fontSize: "26px",
                cursor: "pointer",
                padding: "5px",
              }}
              onClick={() => {
                setMenu(!menu);
                setDrawerView("menu");
              }}
            >
              &#9776;
            </button>

            <p style={{
              fontWeight: 800,
              fontSize: 28,
              color: darkMode ? "#F1F1F1" : "black",
              margin: 0,
              letterSpacing: "-1px",
            }}>
              AGRO
              <span style={{
                background: darkMode ? "#303030" : "#E8F5E9",
                color: darkMode ? "#2E7D32" : "#2E7D32",
                borderRadius: 12,
                padding: "3px 8px",
                marginLeft: 4,
              }}>
                AI
              </span>
            </p>
          </div>

          <div style={{ padding: "10px 20px 5px" }}>
            <p style={{
              fontSize: 25,
              fontWeight: 800,
              color: mainText,
              margin: "5px 0",
            }}>
              Smart Farming Starts Here
            </p>

            <p style={{
              color: secondaryText,
              fontSize: 13,
              margin: "5px 0",
            }}>
              Your intelligent farming companion.
            </p>
          </div>

          <p className="home-section-title">Farming Tools</p>

          <div className="home-card-row">
            {farmingCards.map((card, index) => (
              <HomeCard
                key={index}
                card={card}
                setPage={setPage}
              />
            ))}
          </div>

          <p className="home-section-title">Recent AI Chats</p>

          <RecentChats
            user={user}
            secondaryText={secondaryText}
            darkMode={darkMode}
            onOpenChat={openChat}
          />

          <div className="ai-floating-container">
            <div className="ai-prompt-track">
              {[0, 1].map((group) => (
                <div
                  className="ai-prompt-group"
                  key={group}
                  aria-hidden={group === 1}
                  style={group === 1 ? { pointerEvents: "none" } : {}}
                >
                  {aiPrompts.map((prompt, index) => (
                    <button
                      key={`${group}-${index}`}
                      className="ai-prompt"
                      tabIndex={group === 1 ? -1 : 0}
                      onClick={() => openAIPrompt(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <BottomNav
            page={page}
            setPage={setPage}
            darkMode={darkMode}
          />
        </div>
      )}

      {page === "ai" && (
        <AI
          user={user}
          setPage={setPage}
          initialPrompt={aiPrompt}
          onPromptUsed={clearAiPrompt}
          initialChatId={aiChatId}
          onChatOpened={clearAiChatId}
        />
      )}

      {page === "weather" && (
        <Weather
          setPage={setPage}
          darkMode={darkMode}
        />
      )}

      {page === "notifications" && (
        <Notifications setPage={setPage} />
      )}

      {menu && (
        <>
          <div
            onClick={closeDrawer}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.65)",
              zIndex: 3000,
            }}
          />

          <div style={{
            position: "fixed",
            top: 0,
            left: 0,
            bottom: 0,
            width: "min(300px, 85vw)",
            zIndex: 4000,
            background: surfaceColor,
            color: mainText,
            boxShadow: "5px 0 25px rgba(0,0,0,0.3)",
            padding: "25px 18px",
            boxSizing: "border-box",
            overflowY: "auto",
            fontFamily: "Outfit, sans-serif",
          }}>
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 25,
            }}>
              <div>
                <div style={{ fontSize: 23, fontWeight: 800 }}>
                  AGRO <span style={{ color: accentColor }}>AI</span>
                </div>

                <div style={{
                  fontSize: 11,
                  color: secondaryText,
                }}>
                  Your farming companion
                </div>
              </div>

              <button onClick={closeDrawer} style={{
                border: "none",
                background: "transparent",
                color: "inherit",
                fontSize: 25,
                cursor: "pointer",
              }}>
                ×
              </button>
            </div>

            {drawerView === "menu" && (
              <>
                <p style={{
                  ...drawerHeadingStyle,
                  color: darkMode ? "#AAAAAA" : drawerHeadingStyle.color
                }}>MENU</p>

                <button className="drawer-button" onClick={() => navigateTo("home")}>
                  <span className="drawer-icon"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/>
              <path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></span> Home
                </button>

                <button className="drawer-button" onClick={() => openAIPrompt("How can you help me with farming?")}>
                  <span className="drawer-icon">✧</span> Ask Agro AI
                </button>

                <button className="drawer-button" onClick={() => navigateTo("weather")}>
                  <span className="drawer-icon"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/>
              <path d="M16 14v2"/>
              <path d="M8 14v2"/>
              <path d="M16 20h.01"/>
              <path d="M8 20h.01"/>
              <path d="M12 16v2"/>
              <path d="M12 22h.01"/></span> Weather
                </button>

                <button className="drawer-button" onClick={() => navigateTo("notifications")}>
                  <span className="drawer-icon"><path d="M10.268 21a2 2 0 0 0 3.464 0"/>
              <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/></span> Notifications
                </button>

                <div style={{
                  ...drawerDividerStyle,
                  background: darkMode ? "#303030" : drawerDividerStyle.background
                }} />

                <p style={{
                  ...drawerHeadingStyle,
                  color: darkMode ? "#AAAAAA" : drawerHeadingStyle.color
                }}>PREFERENCES</p>

                <button className="drawer-button" onClick={() => setDrawerView("settings")}>
                  <span className="drawer-icon">⚙</span>
                  Settings
                  <span style={{ marginLeft: "auto" }}>›</span>
                </button>

                <button className="drawer-button" onClick={() => setDrawerView("more")}>
                  <span className="drawer-icon">•••</span>
                  More
                  <span style={{ marginLeft: "auto" }}>›</span>
                </button>

                <div style={{
                  ...drawerDividerStyle,
                  background: darkMode ? "#303030" : drawerDividerStyle.background
                }} />

                <div style={{
                  padding: 12,
                  background: darkMode ? "#212121" : "#F1F7F1",
                  borderRadius: 13,
                  marginTop: 15,
                  border: darkMode ? "1px solid #303030" : "none",
                }}>
                  <div style={{
                    fontSize: 11,
                    color: darkMode ? "#AAAAAA" : "#4CAF50"
                  }}>
                    SIGNED IN AS
                  </div>

                  <div style={{
                    fontSize: 13,
                    fontWeight: 700,
                    marginTop: 5,
                    overflowWrap: "anywhere",
                  }}>
                    {user?.email || user?.phoneNumber || "Signed in"}
                  </div>
                </div>
              </>
            )}

            {drawerView === "settings" && (
              <>
                <button
                  className="drawer-button"
                  onClick={() => setDrawerView("menu")}
                  style={{ paddingLeft: 0 }}
                >
                  ← Back
                </button>

                <h2 style={{ margin: "12px 0 5px", fontSize: 23 }}>
                  Settings
                </h2>

                <p style={{
                  fontSize: 12,
                  color: secondaryText,
                  marginBottom: 22,
                }}>
                  Personalise your Agro AI experience.
                </p>

                <div style={{
                  ...settingRowStyle,
                  display: "block",
                  borderBottom: darkMode ? "1px solid #303030" : settingRowStyle.borderBottom,
                }}>
                  <div>
                    <div style={settingTitleStyle}>Appearance</div>

                    <div style={settingDescriptionStyle}>
                      Choose how Agro AI looks on your device.
                    </div>
                  </div>

                  <div className="theme-options">
                    {["light", "dark", "system"].map((mode) => (
                      <button
                        key={mode}
                        className={`theme-option ${
                          themeMode === mode ? "active" : ""
                        }`}
                        onClick={() => setThemeMode(mode)}
                        aria-pressed={themeMode === mode}
                      >
                        {mode === "light"
                          ? "Light"
                          : mode === "dark"
                          ? "Dark"
                          : "System"}
                      </button>
                    ))}
                  </div>

                  <p style={{
                    color: secondaryText,
                    fontSize: 11,
                    margin: "10px 0 0",
                    lineHeight: 1.5,
                  }}>
                    {themeMode === "system"
                      ? `Following your phone's ${
                          systemDark ? "dark" : "light"
                        } appearance.`
                      : `Agro AI is using ${themeMode} appearance.`}
                  </p>
                </div>

                <div style={{
                  ...settingRowStyle,
                  borderBottom: darkMode ? "1px solid #303030" : settingRowStyle.borderBottom,
                }}>
                  <div>
                    <div style={settingTitleStyle}>Farming notifications</div>

                    <div style={settingDescriptionStyle}>
                      Recomended for farming updates.
                    </div>
                  </div>

                  <button
                    onClick={() => setFarmingNotifications(!farmingNotifications)}
                    aria-label="Toggle farming notifications"
                    style={switchStyle(farmingNotifications, darkMode)}
                  >
                    <span style={switchKnobStyle()} />
                  </button>
                </div>

                <div style={{
                  ...drawerDividerStyle,
                  background: darkMode ? "#303030" : drawerDividerStyle.background
                }} />

                <p style={{
                  ...drawerHeadingStyle,
                  color: darkMode ? "#AAAAAA" : drawerHeadingStyle.color
                }}>ACCOUNT</p>

                <div style={{
                  padding: 12,
                  borderRadius: 12,
                  background: darkMode ? "#212121" : "#F1F7F1",
                  border: darkMode ? "1px solid #303030" : "none",
                  fontSize: 12,
                  overflowWrap: "anywhere",
                }}>
                  <div style={{
                    color: darkMode ? "#AAAAAA" : "#4CAF50",
                    marginBottom: 5
                  }}>
                    EMAIL ADDRESS
                  </div>

                  {user?.email || user?.phoneNumber || "Signed in"}
                </div>

                <button
                  className="drawer-button"
                  onClick={handleSignOut}
                  style={{ color: "#E05252", marginTop: 18 }}
                >
                  <span className="drawer-icon">↪</span>
                  Sign out
                </button>
              </>
            )}

            {drawerView === "more" && (
              <>
                <button
                  className="drawer-button"
                  onClick={() => setDrawerView("menu")}
                  style={{ paddingLeft: 0 }}
                >
                  ← Back
                </button>

                <h2 style={{ margin: "12px 0 5px", fontSize: 23 }}>
                  More
                </h2>

                <p style={{
                  fontSize: 12,
                  color: secondaryText,
                  marginBottom: 20,
                }}>
                  Explore more of Agro AI.
                </p>

                <button className="drawer-button" onClick={() => openAIPrompt("Tell me about the features of Agro AI.")}>
                  <span className="drawer-icon">✧</span>
                  Explore Agro AI
                </button>

                <button className="drawer-button" onClick={() => openAIPrompt("Give me some general farming tips for maize farmers in Zambia.")}>
                  <span className="drawer-icon">🌱</span>
                  Farming tips
                </button>

                <button className="drawer-button" onClick={() => navigateTo("weather")}>
                  <span className="drawer-icon">☀</span>
                  Weather information
                </button>

                <div style={{
                  ...drawerDividerStyle,
                  background: darkMode ? "#303030" : drawerDividerStyle.background
                }} />

                <div style={{
                  padding: 14,
                  borderRadius: 13,
                  background: cardColor,
                  border: darkMode ? "1px solid #303030" : "none",
                }}>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>
                    About Agro AI
                  </div>

                  <p style={{
                    fontSize: 12,
                    lineHeight: 1.6,
                    color: secondaryText,
                  }}>
                    Agro AI helps farmers make informed decisions using
                    weather information and AI-powered farming assistance.
                  </p>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}

// Newest first. Works for Firestore timestamps and plain dates.
function getChatTime(chat) {
  const stamp = chat.updatedAt || chat.createdAt;
  if (!stamp) return 0;

  if (typeof stamp.toMillis === "function") return stamp.toMillis();

  const time = new Date(stamp).getTime();
  return Number.isNaN(time) ? 0 : time;
}

// RECENT CHATS
function RecentChats({ user, secondaryText, darkMode, onOpenChat }) {
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadChats() {
      if (!user?.uid) {
        setChats([]);
        setLoading(false);
        return;
      }

      try {
        const q = query(
          collection(db, "chats"),
          where("ownerUid", "==", user.uid)
        );

        const snap = await getDocs(q);

        if (active) {
          setChats(
            snap.docs
              .map((doc) => ({
                id: doc.id,
                ...doc.data(),
              }))
              .sort((a, b) => getChatTime(b) - getChatTime(a))
              .slice(0, 6)
          );
        }
      } catch (error) {
        console.warn("Recent chats load failed:", error);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadChats();

    return () => {
      active = false;
    };
  }, [user?.uid]);

  if (loading) {
    return (
      <p style={{
        fontSize: 13,
        color: secondaryText,
        margin: "0 20px 14px",
      }}>
        Loading...
      </p>
    );
  }

  if (chats.length === 0) return null;

  function formatTS(ts) {
    if (!ts) return "";

    const date = typeof ts.toDate === "function"
      ? ts.toDate()
      : ts.seconds
        ? new Date(ts.seconds * 1000)
        : new Date(ts);

    if (Number.isNaN(date.getTime())) return "";

    const diffMs = Date.now() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffMs < 86400000) return `${Math.floor(diffMins / 60)}h ago`;

    return date.toLocaleDateString("en", {
      month: "short",
      day: "numeric",
    });
  }

  function getTitle(chat) {
    if (chat.summary) return chat.summary;

    const messages = chat.messages || [];
    const first = messages.find((message) => message.role === "user");

    if (!first) return "Chat";

    const text = first.text || "";
    return text.substring(0, 40) + (text.length > 40 ? "…" : "");
  }

  return (
    <div className="home-card-row" style={{ marginBottom: 18, gap: 10 }}>
      {chats.map((chat) => (
        <button
          key={chat.id}
          onClick={() => onOpenChat(chat.id)}
          style={{
            flex: "0 0 calc(50% - 5px)",
            minWidth: 0,
            height: 90,
            borderRadius: 16,
            background: darkMode ? "#212121" : "white",
            border: `1px solid ${darkMode ? "#303030" : "#E1EAE2"}`,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: 14,
            boxSizing: "border-box",
            cursor: "pointer",
            alignItems: "flex-start",
          }}
        >
          <div style={{
            width: 32,
            height: 32,
            borderRadius: 10,
            background: darkMode ? "#303030" : "#E5F4E9",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 16,
            marginBottom: 8,
            color: darkMode ? "#F1F1F1" : "inherit",
          }}>
            ✿
          </div>

          <span style={{
            fontSize: 12,
            fontWeight: 700,
            color: darkMode ? "#F1F1F1" : "#173B25",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            maxWidth: "100%",
          }}>
            {getTitle(chat)}
          </span>

          <span style={{
            fontSize: 10,
            color: darkMode ? "#AAAAAA" : "#A0ADA3",
            marginTop: "auto",
          }}>
            {formatTS(chat.updatedAt || chat.createdAt)}
          </span>
        </button>
      ))}
    </div>
  );
}

const drawerHeadingStyle = {
  fontSize: 10,
  fontWeight: 800,
  letterSpacing: "1.5px",
  color: "#7D9481",
  margin: "15px 10px 8px",
};

const drawerDividerStyle = {
  height: 1,
  background: "rgba(130,150,130,0.25)",
  margin: "15px 5px",
};

const settingRowStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  padding: "15px 0",
  borderBottom: "1px solid rgba(130,150,130,0.2)",
};

const settingTitleStyle = {
  fontSize: 14,
  fontWeight: 700,
};

const settingDescriptionStyle = {
  fontSize: 11,
  color: "#89978C",
  lineHeight: 1.5,
  marginTop: 4,
};

function switchStyle(active, darkMode) {
  return {
    width: 45,
    minWidth: 45,
    height: 25,
    borderRadius: 20,
    border: "none",
    background: active
      ? darkMode ? "#2E7D32" : "#4CAF50"
      : darkMode ? "#505050" : "#AAB4AC",
    padding: 3,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: active ? "flex-end" : "flex-start",
  };
}

function switchKnobStyle() {
  return {
    width: 19,
    height: 19,
    borderRadius: "50%",
    background: "white",
    display: "block",
  };
}

// BOTTOM NAVIGATION
function BottomNav({ page, setPage, darkMode }) {
  const navStyle = {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 4,
    background: "transparent",
    border: "none",
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
    padding: 5,
  };

  const activeColor = darkMode ? "#2E7D32" : "#2E7D32";
  const inactiveColor = darkMode ? "#AAAAAA" : "#8A948D";

  return (
    <div style={{
      position: "fixed",
      bottom: 0,
      left: 0,
      width: "100%",
      background: darkMode ? "#181818" : "white",
      color: darkMode ? "#F1F1F1" : "black",
      display: "flex",
      justifyContent: "space-around",
      alignItems: "center",
      padding: "12px 0",
      boxShadow: "0 -3px 12px rgba(0,0,0,0.12)",
      borderTop: `1px solid ${darkMode ? "#303030" : "#EEEEEE"}`,
      zIndex: 2000,
    }}>
      {[
        {
          id: "home",
          label: "Home",
          icon: (
            <>
              <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/>
              <path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
            </>
          ),
        },
        {
          id: "ai",
          label: "AI",
          icon: (
            <>
              <circle cx="12" cy="12" r="3"/>
              <path d="m10.852 14.772-.383.923"/>
              <path d="m10.852 9.228-.383-.923"/>
              <path d="m13.148 14.772.382.924"/>
              <path d="m13.53 8.305-.382.923"/>
              <path d="m14.772 10.852.923-.383"/>
              <path d="m14.772 13.148.923.383"/>
              <path d="M17.997 5.125a4 4 0 0 1 2.526 5.77"/>
              <path d="M18 18a4 4 0 0 0 2-7.464"/>
              <path d="M4.033 17.483A4 4 0 0 0 11.46 20c.184-.31.896-.31 1.076 0a4 4 0 0 0 7.43-2.517"/>
              <path d="M6 18a4 4 0 0 0-2-7.464"/>
              <path d="M6.002 5.125a4 4 0 0 1-2.525 5.77"/>
              <path d="M6.293 6.294a3 3 0 0 0-.287-1.098l-.004-.07a3 3 0 0 1 5.968-.543c.05.02.057.01.059 0a3 3 0 0 1 5.968.542l-.004.071a3 3 0 0 0-.287 1.098"/>
            </>
          ),
        },
        {
          id: "notifications",
          label: "Notifications",
          icon: (
            <>
              <path d="M10.268 21a2 2 0 0 0 3.464 0"/>
              <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>
            </>
          ),
        },
        {
          id: "weather",
          label: "Weather",
          icon: (
            <>
              <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/>
              <path d="M16 14v2"/>
              <path d="M8 14v2"/>
              <path d="M16 20h.01"/>
              <path d="M8 20h.01"/>
              <path d="M12 16v2"/>
              <path d="M12 22h.01"/>
            </>
          ),
        },
      ].map((item) => (
        <button
          key={item.id}
          style={{
            ...navStyle,
            color: page === item.id ? activeColor : inactiveColor,
          }}
          onClick={() => setPage(item.id)}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {item.icon}
          </svg>

          {item.label}
        </button>
      ))}
    </div>
  );
}

export default App;
