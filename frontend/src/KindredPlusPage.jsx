
import { useNavigate } from 'react-router-dom';
import Icon from './Icon.jsx';
import Brand from './brand.jsx';
import ThemeToggle from './Themetoggle.jsx';

export default function KindredPlusPage({
  firebaseUser,
  theme,
  onToggleTheme,
}) {
  const navigate = useNavigate();

  const userName =
    firebaseUser?.displayName ||
    firebaseUser?.email?.split('@')[0] ||
    'Friend';

  const firstName = userName.split(/[ ._-]/)[0];

  return (
    <div className="dashboard-shell kindred-plus-page" data-theme={theme}>
      <header className="plus-topbar">
        <Brand />
        <div className="plus-topbar-actions">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <button
            type="button"
            className="plus-back-button"
            onClick={() => navigate('/dashboard')}
          >
            <Icon name="arrow" size={16} />
            Back to Kindred
          </button>
        </div>
      </header>

      <main className="plus-content">
        <section className="plus-hero">
          <span className="card-kicker">YOUR KINDRED PLUS EXPERIENCE</span>

          <h1>
            Your journey matters,
            <br />
            {firstName}.
          </h1>

          <p>
            A deeper understanding of your wellbeing, meaningful
            reflections and support that goes beyond the conversation.
          </p>

          <span className="plus-hero-decoration">
            <Icon name="leaf" size={42} />
          </span>
        </section>

        <section className="plus-section">
          <div className="plus-section-heading">
            <div>
              <span className="card-kicker">UNDERSTAND YOURSELF</span>
              <h2>Your wellbeing overview</h2>
              <p>Your personal wellbeing information, all in one place.</p>
            </div>
          </div>

          <div className="plus-overview-grid">
            <article className="plus-feature-card">
              <span className="plus-feature-icon">
                <Icon name="heart" size={22} />
              </span>
              <h3>Mood history</h3>
              <p>
                Look back at your check-ins and see how your
                feelings have changed over time.
              </p>
              <span className="plus-card-status">
                Your personal mood record
              </span>
            </article>

            <article className="plus-feature-card">
              <span className="plus-feature-icon">
                <Icon name="chart" size={22} />
              </span>
              <h3>Mood trends</h3>
              <p>
                Discover patterns in your wellbeing through
                weekly and monthly insights.
              </p>
              <span className="plus-card-status">
                Personal wellbeing patterns
              </span>
            </article>

            <article className="plus-feature-card">
              <span className="plus-feature-icon">
                <Icon name="chat" size={22} />
              </span>
              <h3>Conversation journey</h3>
              <p>
                Reflect on your conversations with Alex and
                the topics that matter to you.
              </p>
              <span className="plus-card-status">
                Your conversation history
              </span>
            </article>
          </div>
        </section>

        <section className="plus-counselor-section">
          <div className="plus-counselor-intro">
            <span className="card-kicker">HUMAN SUPPORT</span>
            <h2>You don't have to figure everything out alone.</h2>
            <p>
              Connect with a real counselor for personal guidance,
              support and meaningful conversations.
            </p>

            <div className="plus-counselor-benefits">
              <span><Icon name="check" size={16} /> Private counselor messaging</span>
              <span><Icon name="check" size={16} /> Appointment requests</span>
              <span><Icon name="check" size={16} /> Personal support</span>
            </div>
          </div>

          <div className="plus-counselor-chat">
            <div className="plus-chat-heading">
              <span className="plus-counselor-avatar">
                <Icon name="user-round" size={22} />
              </span>
              <div>
                <strong>Counselor support</strong>
                <small>Connect with a counselor</small>
              </div>
            </div>

            <div className="plus-chat-empty">
              <Icon name="messages-square" size={30} />
              <h3>Your counselor conversations</h3>
              <p>
                Your private conversations with an assigned
                counselor will appear here.
              </p>
            </div>

            <button
              type="button"
              className="plus-contact-button"
              disabled
            >
              Counselor messaging coming soon
            </button>
          </div>
        </section>

        <section className="plus-plan-section">
          <span className="card-kicker">YOUR SUPPORT, YOUR WAY</span>
          <h2>More ways to feel supported.</h2>
          <p>
            Kindred Plus will offer personal plans and access
            through participating schools and workplaces.
          </p>

          <div className="plus-plan-options">
            <div>
              <Icon name="user-round" size={22} />
              <strong>Personal plan</strong>
              <span>Access through an individual subscription.</span>
            </div>

            <div>
              <Icon name="graduation-cap" size={22} />
              <strong>School or workplace</strong>
              <span>Access through your institution or employer.</span>
            </div>
          </div>
        </section>

        <footer className="plus-footer">
          <Icon name="leaf" size={18} />
          <p>Your wellbeing journey deserves care, patience and understanding.</p>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
          >
            Return to your conversations
          </button>
        </footer>
      </main>
    </div>
  );
}
