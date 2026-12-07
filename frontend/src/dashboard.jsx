
import { useEffect, useRef, useState } from 'react';
import { signOut } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { auth } from './firebase.js';
import Chatbot from './Chatbot.jsx';
import Icon from './Icon.jsx';
import ThemeToggle from './Themetoggle.jsx';

import {
  MoodCheckInPage,
  PremiumCard,
  AccountCard,
  AnalyticsCard,
  UpgradeModal,
  Sidebar,
} from './dashboardparts.jsx';

import {
  createConversation,
  subscribeToConversations,
  renameConversation,
  deleteConversation,
} from './services/conversationService.js';

const CURRENT_HOUR = new Date().getHours();

const DAY_GREETING =
  CURRENT_HOUR < 12
    ? 'Good morning'
    : CURRENT_HOUR < 18
      ? 'Good afternoon'
      : 'Good evening';

export default function Dashboard({ firebaseUser, theme, onToggleTheme }) {
  const navigate = useNavigate();
  const userEmail = firebaseUser.email || '';
  const userId = firebaseUser.uid;

  const userName =
    firebaseUser.displayName ||
    (userEmail
      ? userEmail
          .split('@')[0]
          .replace(/[._-]/g, ' ')
          .replace(/\b\w/g, (letter) => letter.toUpperCase())
      : 'Friend');

  const firstName = userName.split(' ')[0];

  const [mood, setMood] = useState(4);
  const [moodSaved, setMoodSaved] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [showAccount, setShowAccount] = useState(false);
  const [activeView, setActiveView] = useState('chat');

  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [conversationError, setConversationError] = useState('');

  const accountMenuRef = useRef(null);
  const creatingInitialConversation = useRef(false);

  // Load the signed-in user's conversations in real time.
  useEffect(() => {
    if (!userId) return undefined;

    const unsubscribe = subscribeToConversations(
      userId,
      async (items) => {
        setConversations(items);
        setConversationError('');

        if (items.length === 0 && !creatingInitialConversation.current) {
          creatingInitialConversation.current = true;

          try {
            const newId = await createConversation(userId);
            setActiveConversationId(newId);
          } catch (error) {
            console.error('Could not create initial conversation:', error);
            setConversationError('Could not create a conversation. Please try again.');
            creatingInitialConversation.current = false;
          }

          return;
        }

        if (items.length > 0) {
          setActiveConversationId((currentId) => {
            if (currentId && items.some((item) => item.id === currentId)) {
              return currentId;
            }

            return items[0].id;
          });
        }
      },
      (error) => {
        console.error('Conversation loading error:', error);
        setConversationError('Your conversations could not be loaded.');
      }
    );

    return unsubscribe;
  }, [userId]);

  useEffect(() => {
    function closeAccountMenu(event) {
      if (!accountMenuRef.current?.contains(event.target)) {
        setShowAccount(false);
      }
    }

    document.addEventListener('pointerdown', closeAccountMenu);

    return () => {
      document.removeEventListener('pointerdown', closeAccountMenu);
    };
  }, []);

  async function handleSignOut() {
    await signOut(auth);
  }

  async function handleNewChat() {
    try {
      setActiveView('chat');
      const newId = await createConversation(userId);
      setActiveConversationId(newId);
    } catch (error) {
      console.error('Could not create conversation:', error);
      setConversationError('Could not start a new conversation. Please try again.');
    }
  }

  function handleSelectConversation(conversationId) {
    setActiveConversationId(conversationId);
    setActiveView('chat');
  }

  async function handleRenameConversation(conversation) {
    const newTitle = window.prompt(
      'Enter a new conversation title:',
      conversation.title
    );

    if (newTitle === null || !newTitle.trim()) return;

    try {
      await renameConversation(userId, conversation.id, newTitle);
    } catch (error) {
      console.error('Could not rename conversation:', error);
      window.alert('The conversation could not be renamed. Please try again.');
    }
  }

  async function handleDeleteConversation(conversation) {
    const confirmed = window.confirm(
      `Delete "${conversation.title || 'this conversation'}" and all its messages? This cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await deleteConversation(userId, conversation.id);

      if (activeConversationId === conversation.id) {
        setActiveConversationId(null);
      }
    } catch (error) {
      console.error('Could not delete conversation:', error);
      window.alert('The conversation could not be deleted. Please try again.');
    }
  }

  function handleMoodSubmit() {
    setMoodSaved(true);
  }

  return (
    <div className="dashboard-shell" data-theme={theme}>
      <Sidebar
        activeView={activeView}
        setActiveView={(view) => {
          setActiveView(view);

          if (view === 'insights') {
            setShowUpgrade(true);
          }
        }}
        onNewChat={handleNewChat}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={handleSelectConversation}
        onRenameConversation={handleRenameConversation}
        onDeleteConversation={handleDeleteConversation}
      />

      <main className="main-panel">
        <header className={`topbar ${activeView === 'mood' ? 'mood-topbar' : ''}`}>
          <div className="dashboard-greeting">
            {activeView === 'mood' ? (
              <>
                <h1>A moment to check in.</h1>
                <p>Take a moment for yourself. Every feeling deserves space.</p>
              </>
            ) : (
              <>
                <h1>{DAY_GREETING}, {firstName}.</h1>
                <p>Take a moment for yourself. You’re in a safe, supportive space.</p>
              </>
            )}
          </div>

          {activeView !== 'mood' && (
            <div className="breath-prompt">
              <span className="breath-icon">
                <Icon name="leaf" size={20} />
              </span>
              <span>
                <strong>Take a breath</strong>
                <small>1 min</small>
              </span>
            </div>
          )}

          <div className="topbar-actions">
            <span className="privacy-pill" title="Private space">
              <Icon name="shield" size={16} />
              <span>Private space</span>
            </span>

            <button
              type="button"
              className="tier-badge"
              onClick={() => setShowUpgrade(true)}
            >
              Free tier <span>↗</span>
            </button>

            <ThemeToggle theme={theme} onToggle={onToggleTheme} />

            <div className="account-menu" ref={accountMenuRef}>
              <button
                type="button"
                className="top-avatar"
                aria-label="Open account"
                aria-expanded={showAccount}
                aria-haspopup="dialog"
                onClick={() => setShowAccount((open) => !open)}
              >
                {firstName.slice(0, 1).toUpperCase()}
              </button>

              {showAccount && (
                <AccountCard
                  userName={userName}
                  email={userEmail}
                  onSignOut={handleSignOut}
                  onClose={() => setShowAccount(false)}
                />
              )}
            </div>
          </div>
        </header>

        {!firebaseUser.emailVerified && (
          <p className="auth-notice" role="status">
            Please verify your email. We sent a link to {userEmail}.
          </p>
        )}

        {conversationError && (
          <p className="chat-error" role="alert">
            {conversationError}
          </p>
        )}

        <div className="dashboard-content">
          {activeView === 'mood' && (
            <MoodCheckInPage
              mood={mood}
              setMood={(value) => {
                setMood(value);
                setMoodSaved(false);
              }}
              saved={moodSaved}
              onSubmit={handleMoodSubmit}
            />
          )}

          <div className="workspace-grid" hidden={activeView === 'mood'}>
            {activeConversationId ? (
              <Chatbot
                key={activeConversationId}
                sessionId={activeConversationId}
                firstName={firstName}
              />
            ) : (
              <section className="chat-card">
                <p>Preparing your conversation...</p>
              </section>
            )}

            <aside className="right-rail">
              <AnalyticsCard onUpgrade={() => setShowUpgrade(true)} />
              <PremiumCard onUpgrade={() => setShowUpgrade(true)} />
              <blockquote className="daily-quote">
                <span className="quote-flourish">
                  <Icon name="leaf" size={11} />
                </span>
                “A calmer mind<br />is a kinder tomorrow.”
              </blockquote>
            </aside>
          </div>
        </div>
      </main>
{showUpgrade && (
  
    
  <UpgradeModal
    onClose={() => setShowUpgrade(false)}
    onExplore={() => {
      setShowUpgrade(false);
      navigate('/kindred-plus');
    }}
    theme={theme}
  />
)}
  
   
    </div>
  );
}
