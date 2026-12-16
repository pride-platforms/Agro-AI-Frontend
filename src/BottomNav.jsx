import "./BottomNav.css";

const NAV_ITEMS = [
  {
    id: "home",
    label: "Home",
    icon: (
      <>
        <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
        <path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      </>
    ),
  },
  {
    id: "ai",
    label: "AI",
    icon: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="m10.852 14.772-.383.923" />
        <path d="m10.852 9.228-.383-.923" />
        <path d="m13.148 14.772.382.924" />
        <path d="m13.53 8.305-.382.923" />
        <path d="m14.772 10.852.923-.383" />
        <path d="m14.772 13.148.923.383" />
        <path d="M17.997 5.125a4 4 0 0 1 2.526 5.77" />
        <path d="M18 18a4 4 0 0 0 2-7.464" />
        <path d="M4.033 17.483A4 4 0 0 0 11.46 20c.184-.31.896-.31 1.076 0a4 4 0 0 0 7.43-2.517" />
        <path d="M6 18a4 4 0 0 0-2-7.464" />
        <path d="M6.002 5.125a4 4 0 0 0-2.525 5.77" />
        <path d="M6.293 6.294a3 3 0 0 0-.287-1.098l-.004-.07a3 3 0 0 1 5.968-.543c.05.02.057.01.059 0a3 3 0 0 1 5.968.542l-.004.071a3 3 0 0 0-.287 1.098" />
      </>
    ),
  },
  {
    id: "notifications",
    label: "Notifications",
    icon: (
      <>
        <path d="M10.268 21a2 2 0 0 0 3.464 0" />
        <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />
      </>
    ),
  },
  {
    id: "weather",
    label: "Weather",
    icon: (
      <>
        <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
        <path d="M16 14v2" />
        <path d="M8 14v2" />
        <path d="M16 20h.01" />
        <path d="M8 20h.01" />
        <path d="M12 16v2" />
        <path d="M12 22h.01" />
      </>
    ),
  },
];

// The bottom navigation bar used on every screen.
function BottomNav({ page, setPage }) {
  return (
    <nav className="bottom-nav">
      {NAV_ITEMS.map((item) => {
        const isActive = page === item.id;

        return (
          <button
            key={item.id}
            type="button"
            className={`bottom-nav-item ${isActive ? "active" : ""}`}
            aria-current={isActive ? "page" : undefined}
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
        );
      })}
    </nav>
  );
}

export default BottomNav;
