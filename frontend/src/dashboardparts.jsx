import Icon from './Icon.jsx';
import { useState } from 'react';
import Brand from './brand.jsx';

function formatConversationDate(value) {
  if (!value) return '';

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function MoodCheckInPage({ mood, setMood, saved, todayLabel, saveError, onSubmit }) {
  const moods = [
    { score: 1, face: '😔', label: 'Very low', description: 'I am having a difficult day.' },
    { score: 2, face: '😕', label: 'A little low', description: 'Things feel a little difficult.' },
    { score: 3, face: '😐', label: 'Okay', description: 'I am somewhere in the middle.' },
    { score: 4, face: '🙂', label: 'Pretty good', description: 'I am feeling quite positive.' },
    { score: 5, face: '😊', label: 'Good', description: 'I am feeling happy and well.' },
  ];

  const selected = moods.find((item) => item.score === mood);

  return (
    <section className="mood-page-layout">
      <div className="mood-main-panel">
        <div className="mood-page-heading">
          <div>
            <span className="card-kicker">YOUR DAILY WELLBEING</span>
            <h2>How are you feeling?</h2>
            <p>Take a moment for yourself. Every feeling deserves space.</p>
          </div>
          <span className="mood-page-icon">
            <Icon name="heart" size={25} />
          </span>
        </div>

        <div className="mood-date-label">
          <Icon name="sun" size={16} />
          {todayLabel}
        </div>

        <h3 className="mood-question">Choose the mood that feels closest to you.</h3>

        <div className="mood-page-options">
          {moods.map((item) => (
            <button
              key={item.score}
              type="button"
              className={`mood-page-option ${mood === item.score ? 'selected' : ''}`}
              onClick={() => setMood(item.score)}
              aria-pressed={mood === item.score}
              disabled={saved}
            >
              <span className="mood-page-face">{item.face}</span>
              <strong>{item.label}</strong>
              <span className="mood-page-check">
                {mood === item.score ? 'Selected' : 'Choose'}
              </span>
            </button>
          ))}
        </div>

        {selected && (
          <div className="mood-selection-note">
            <span className="selection-dot" />
            <span><strong>{selected.label}</strong> — {selected.description}</span>
          </div>
        )}

        <div className="mood-save-area">
          <button
            type="button"
            className={`primary-button mood-page-save ${saved ? 'is-saved' : ''}`}
            onClick={onSubmit}
            disabled={saved}
          >
            {saved ? 'Check-in saved ✓' : 'Save today’s check-in'}
            <Icon name="arrow" size={17} />
          </button>
          {saveError && (
            <p className="mood-page-error" role="alert">
              {saveError}
            </p>
          )}
          {saved && (
            <p className="mood-page-success" role="status">
              Thank you for taking a moment to check in with yourself.
            </p>
          )}
        </div>
      </div>

      <aside className="mood-gentle-panel">
        <span className="gentle-icon"><Icon name="leaf" size={23} /></span>
        <span className="card-kicker">A GENTLE REMINDER</span>
        <h3>There is no wrong way to feel.</h3>
        <p>
          Your feelings are part of your story. You do not have to change
          them, explain them or judge yourself for having them.
        </p>
        <div className="gentle-divider" />
        <strong>Something to remember</strong>
        <p>Small moments of self-awareness can make a meaningful difference.</p>
        <span className="gentle-decoration">✳</span>
      </aside>
    </section>
  );
}

export function PremiumCard({ onUpgrade, isPremium }) {
  return (
    <section className="premium-card">
      <span className="card-kicker">{isPremium ? 'YOUR INSIGHTS' : 'KINDRED PLUS'}</span>
      <h3>{isPremium ? <>Your progress,<br />in perspective.</> : <>More support<br />for your journey.</>}</h3>
      <p>{isPremium ? 'Review your mood history and check-in streaks.' : 'Unlock your mood history, trends, and check-in streaks.'}</p>
      <button type="button" onClick={onUpgrade}>
        {isPremium ? 'Open Your Insights' : 'Explore Kindred Plus'} <Icon name="arrow" size={15} />
      </button>
      <span className="premium-decoration" aria-hidden="true"><i /><i /><i /></span>
    </section>
  );
}

export function AccountCard({ userName, email, isPremium, onSignOut, onClose }) {
  return (
    <section className="account-card" role="dialog" aria-label="Account information" aria-live="polite">
      <div className="account-card-heading">
        <span className="card-kicker">YOUR ACCOUNT</span>
        <span className="account-plan">{isPremium ? 'KINDRED PLUS' : 'FREE PLAN'}</span>
      </div>
      <button type="button" className="account-close" onClick={onClose}>Close</button>
      <div className="account-person">
        <span className="account-avatar">{userName.slice(0, 1).toUpperCase()}</span>
        <span className="account-details">
          <strong>{userName}</strong>
          <span>{email}</span>
        </span>
      </div>
      <div className="account-includes"><Icon name="heart" size={15} /> Mood check-ins are free</div>
      <button type="button" className="account-signout" onClick={onSignOut}>Sign out</button>
    </section>
  );
}

export function AnalyticsCard({ onUpgrade, isPremium }) {
  return (
    <button type="button" className="analytics-card" onClick={onUpgrade}>
      <span className="analytics-heading"><Icon name="chart" size={15} /> YOUR WELLBEING</span>
      <div className="chart-placeholder" aria-hidden="true">
        <span className="chart-gridline gridline-one" />
        <span className="chart-gridline gridline-two" />
        <span className="chart-gridline gridline-three" />
        <svg viewBox="0 0 220 58" preserveAspectRatio="none">
          <path d="M2 42 C24 39 28 20 52 27 S83 42 105 27 S136 38 155 17 S187 29 218 7" />
          <circle cx="52" cy="27" r="3" />
          <circle cx="105" cy="27" r="3" />
          <circle cx="155" cy="17" r="3" />
          <circle cx="218" cy="7" r="3" />
        </svg>
      </div>
      <span className="analytics-lock-line">
        {!isPremium && <Icon name="lock" size={13} />}
        {isPremium ? 'Your check-in history at a glance.' : 'Insights unlock a deeper view of your progress.'}
      </span>
      <span className="analytics-foot">
        {isPremium ? 'Open your insights' : 'Explore your insights'} <Icon name="arrow" size={14} />
      </span>
    </button>
  );
}

export function UpgradeModal({ onClose, onUpgrade, error, loading, theme }) {
  return (
    <div
      className="modal-backdrop"
      data-theme={theme}
      role="presentation"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <section className="upgrade-modal" role="dialog" aria-modal="true" aria-labelledby="upgrade-title">
        <button type="button" className="modal-close" aria-label="Close dialog" onClick={onClose}>
          <Icon name="close" size={19} />
        </button>
        <div className="modal-illustration"><Icon name="leaf" size={30} /></div>
        <span className="eyebrow">MORE SUPPORT, WHEN YOU’RE READY</span>
        <h2 id="upgrade-title">You deserve support<br />that goes a little further.</h2>
        <p className="modal-intro">Subscribe to Kindred Plus to unlock your personal wellbeing insights. Secure checkout accepts Visa and other supported payment methods.</p>
        <div className="upgrade-options">
          <div>
            <span className="option-icon"><Icon name="chart" size={18} /></span>
            <span><strong>Mood trends</strong><small>See how your check-ins change over time.</small></span>
            <Icon name="lock" size={15} className="option-lock" />
          </div>
          <div>
            <span className="option-icon"><Icon name="heart" size={18} /></span>
            <span><strong>Daily check-in history</strong><small>Review your recorded moods by date.</small></span>
            <Icon name="lock" size={15} className="option-lock" />
          </div>
          <div>
            <span className="option-icon"><Icon name="leaf" size={18} /></span>
            <span><strong>Check-in streaks</strong><small>Celebrate the moments you make for yourself.</small></span>
            <Icon name="lock" size={15} className="option-lock" />
          </div>
        </div>
        <button
          type="button"
          className="primary-button modal-primary"
          onClick={onUpgrade}
          disabled={loading}
        >
          {loading ? 'Opening secure checkout…' : 'Subscribe to Kindred Plus'}
          {!loading && <Icon name="arrow" size={17} />}
        </button>
        {error && <p className="mood-page-error" role="alert">{error}</p>}
        <p className="modal-footnote">No pressure. Your free support will always be here.</p>
      </section>
    </div>
  );
}

export function Sidebar({
  activeView,
  setActiveView,
  onNewChat,
  isPremium,
  conversations = [],
  activeConversationId,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
}) {
  const [openMenuId, setOpenMenuId] = useState(null);

  const toggleMenu = (conversationId) => {
    setOpenMenuId((currentId) => (
      currentId === conversationId ? null : conversationId
    ));
  };

  const handleRename = (conversation) => {
    setOpenMenuId(null);
    onRenameConversation?.(conversation);
  };

  const handleDelete = (conversation) => {
    setOpenMenuId(null);
    onDeleteConversation?.(conversation);
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <Brand compact />
        <button
          type="button"
          className="mobile-menu"
          aria-label="Open menu"
        >
          <Icon name="menu" />
        </button>
      </div>

      <button
        type="button"
        className="new-chat-button"
        onClick={onNewChat}
      >
        <Icon name="plus" size={17} />
        New conversation
      </button>

      <nav className="side-nav" aria-label="Main navigation">
        <button
          type="button"
          className={`nav-item ${activeView === 'chat' ? 'active' : ''}`}
          onClick={() => setActiveView('chat')}
        >
          <Icon name="chat" size={18} />
          Your conversations
        </button>

        <button
          type="button"
          className={`nav-item ${activeView === 'mood' ? 'active' : ''}`}
          onClick={() => setActiveView('mood')}
        >
          <Icon name="heart" size={18} />
          Mood check-ins
        </button>

        <button
          type="button"
          className={`nav-item locked-nav ${activeView === 'insights' ? 'active' : ''}`}
          onClick={() => setActiveView('insights')}
          aria-label={isPremium ? 'Your insights' : 'Your insights, Kindred Plus required'}
        >
          <Icon name="chart" size={18} /> Your insights
          {!isPremium && <Icon name="lock" size={13} className="nav-lock" />}
        </button>

        <div className="history-heading">
          <span className="nav-label">YOUR HISTORY</span>

          <button
            type="button"
            aria-label="Add conversation"
            onClick={onNewChat}
          >
            <Icon name="plus" size={15} />
          </button>
        </div>

        <div className="chat-links">
          {conversations.length === 0 ? (
            <p className="history-empty">
              Your conversations will appear here.
            </p>
          ) : (
            conversations.map((conversation) => (
              <div
                className={`history-entry ${
                  activeConversationId === conversation.id ? 'selected' : ''
                }`}
                key={conversation.id}
              >
                <button
                  type="button"
                  className="history-link"
                  onClick={() => {
                    setOpenMenuId(null);
                    onSelectConversation(conversation.id);
                  }}
                  title={conversation.title || 'New conversation'}
                >
                  <Icon name="chat" size={15} />

                  <span>
                    <strong>
                      {conversation.title || 'New conversation'}
                    </strong>

                    <small>
                      {formatConversationDate(
                        conversation.updatedAt || conversation.createdAt
                      )}
                    </small>
                  </span>
                </button>

                <div className="history-menu-container">
                  <button
                    type="button"
                    className="history-menu-trigger"
                    aria-label="Conversation options"
                    aria-expanded={openMenuId === conversation.id}
                    title="More options"
                    onClick={() => toggleMenu(conversation.id)}
                  >
                    ⋮
                  </button>

                  {openMenuId === conversation.id && (
                    <div className="history-dropdown">
                      <button
                        type="button"
                        onClick={() => handleRename(conversation)}
                      >
                        <Icon name="edit" size={15} />
                        Rename
                      </button>

                      <button
                        type="button"
                        className="delete-option"
                        onClick={() => handleDelete(conversation)}
                      >
                        <Icon name="trash" size={15} />
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </nav>

      <div className="sidebar-bottom">
        <div className="help-note">
          <span className="help-heart">
            <Icon name="leaf" size={20} />
          </span>

          <p>
            You’re doing<br />
            a brave thing.<br />
            That matters.
          </p>
        </div>
      </div>
    </aside>
  );
}

    

