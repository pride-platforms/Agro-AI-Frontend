import BottomNav from "./BottomNav";
import "./Notifications.css";

function Notifications({ setPage }) {
  return (
    <>
      <div className="notifications-page">
        <h1>Notifications</h1>

        <div className="notifications-empty">
          <div className="notifications-empty-icon">🔔</div>
          <h2>You're all caught up</h2>
          <p>Weather alerts and farming reminders will appear here.</p>
        </div>
      </div>

      <BottomNav page="notifications" setPage={setPage} />
    </>
  );
}

export default Notifications;
