import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { signOut } from 'firebase/auth';

import { auth } from './firebase.js';
import { getMoodCheckInsStorageKey, readMoodCheckIns, saveMoodCheckIn } from './moodCheckIns.js';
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

const YourInsightsDashboard = lazy(() =>
  import('./components/insights/YourInsightsDashboard.jsx')
);
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const CURRENT_HOUR = new Date().getHours();
const DAY_GREETING =
  CURRENT_HOUR < 12 ? 'Good morning' : CURRENT_HOUR < 18 ? 'Good afternoon' : 'Good evening';

function getLocalDateKey() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function getLocalDateLabel() {
  return new Intl.DateTimeFormat('en', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date()).toUpperCase();
}

export default function Dashboard({ firebaseUser, theme, onToggleTheme }) {
  const userEmail = firebaseUser.email || '';

  const userName =
    firebaseUser.displayName ||
    (userEmail
      ? userEmail
          .split('@')[0]
          .replace(/[._-]/g, ' ')
          .replace(/\b\w/g, (letter) => letter.toUpperCase())
      : 'Friend');

  const firstName = userName.split(' ')[0];

  const [todayKey, setTodayKey] = useState(getLocalDateKey);
  const [moodCheckIns, setMoodCheckIns] = useState(() => readMoodCheckIns(firebaseUser.uid));
  const [todayLabel, setTodayLabel] = useState(getLocalDateLabel);
  const todayCheckIn = moodCheckIns.find((checkIn) => checkIn.date === todayKey);
  const moodSaved = Boolean(todayCheckIn);
  const [moodSelection, setMoodSelection] = useState(() => {
    const date = getLocalDateKey();
    return {
      date,
      mood: moodCheckIns.find((checkIn) => checkIn.date === date)?.mood ?? 4,
    };
  });
  const mood =
    moodSelection.date === todayKey
      ? moodSelection.mood
      : todayCheckIn
        ? todayCheckIn.mood
        : 4;
  const selectMood = (value) => setMoodSelection({
    date: todayKey,
    mood: value,
  });
  const [moodSaveError, setMoodSaveError] = useState('');
  const [isPremium, setIsPremium] = useState(false);
  const [premiumStatusLoaded, setPremiumStatusLoaded] = useState(false);
  const [billingNotice, setBillingNotice] = useState(() =>
    new URLSearchParams(window.location.search).get('payment') === 'success'
      ? 'Confirming your Kindred Plus subscription…'
      : ''
  );
  const [upgradeError, setUpgradeError] = useState('');
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [showAccount, setShowAccount] = useState(false);
  const [activeView, setActiveView] = useState('chat');
  const [sessionId, setSessionId] = useState(() => crypto.randomUUID());
  const accountMenuRef = useRef(null);
  const premiumRetryTimeoutRef = useRef(null);
  const premiumStatusActiveRef = useRef(false);

  useEffect(() => {
    premiumStatusActiveRef.current = true;
    const paymentStatus = new URLSearchParams(window.location.search).get('payment');
    const paymentSucceeded = paymentStatus === 'success';

    async function refreshPremiumStatus(attempt = 0) {
      try {
        const tokenResult = await firebaseUser.getIdTokenResult(true);
        if (!premiumStatusActiveRef.current) return;
        const premium = tokenResult.claims.premium === true;
        setIsPremium(premium);
        setPremiumStatusLoaded(true);

        if (paymentSucceeded && premium) {
          setActiveView('insights');
          setBillingNotice('Kindred Plus is active. Your insights are ready.');
        }

        if (paymentSucceeded && !premium && attempt < 8) {
          premiumRetryTimeoutRef.current = window.setTimeout(
            () => refreshPremiumStatus(attempt + 1),
            2500
          );
        } else if (paymentStatus) {
          if (paymentSucceeded && !premium) {
            setBillingNotice(
              'Payment returned successfully, but access is still being confirmed. Refresh this page in a moment.'
            );
          }
          window.history.replaceState({}, '', window.location.pathname);
        }

        if (!premium) {
          setActiveView((currentView) =>
            currentView === 'insights' ? 'chat' : currentView
          );
        }
      } catch (error) {
        console.error('Could not verify Kindred Plus access:', error);
        if (premiumStatusActiveRef.current) {
          setPremiumStatusLoaded(true);
          if (paymentSucceeded) {
            setBillingNotice('Could not verify your subscription yet. Refresh this page to check again.');
          }
        }
      }
    }

    refreshPremiumStatus();
    return () => {
      premiumStatusActiveRef.current = false;
      window.clearTimeout(premiumRetryTimeoutRef.current);
    };
  }, [firebaseUser]);

  useEffect(() => {
    function handleStorageChange(event) {
      if (event.key === getMoodCheckInsStorageKey(firebaseUser.uid)) {
        setMoodCheckIns(readMoodCheckIns(firebaseUser.uid));
      }
    }

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [firebaseUser.uid]);

  useEffect(() => {
    let midnightTimeout;

    function updateDate() {
      const currentDate = getLocalDateKey();
      setTodayKey(currentDate);
      setTodayLabel(getLocalDateLabel());
      return currentDate;
    }

    function scheduleMidnightUpdate() {
      const now = new Date();
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      midnightTimeout = window.setTimeout(() => {
        updateDate();
        scheduleMidnightUpdate();
      }, nextMidnight.getTime() - now.getTime());
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') updateDate();
    }

    scheduleMidnightUpdate();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearTimeout(midnightTimeout);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    function closeAccountMenu(event) {
      if (!accountMenuRef.current?.contains(event.target)) setShowAccount(false);
    }

    document.addEventListener('pointerdown', closeAccountMenu);
    return () => document.removeEventListener('pointerdown', closeAccountMenu);
  }, []);

  async function handleSignOut() {
    // App.jsx notices the signed-out state and redirects to /login
    await signOut(auth);
  }

  function handleNewChat() {
    setActiveView('chat');
    setSessionId(crypto.randomUUID());
  }

  function handleMoodSubmit() {
    const date = getLocalDateKey();
    if (moodCheckIns.some((checkIn) => checkIn.date === date)) return;

    const checkIn = { date, mood };
    try {
      const updatedCheckIns = saveMoodCheckIn(firebaseUser.uid, checkIn);
      setMoodCheckIns(updatedCheckIns);
      setTodayKey(date);
      setTodayLabel(getLocalDateLabel());
      setMoodSaveError('');
    } catch (error) {
      console.error('Could not save the daily mood check-in:', error);
      setMoodSaveError('Your check-in could not be saved. Please try again.');
    }
  }

  async function handleUpgrade() {
    setCheckoutLoading(true);
    setUpgradeError('');

    try {
      const idToken = await firebaseUser.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/billing/checkout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || 'Could not start secure checkout.');
      }
      if (!result.url) throw new Error('Checkout did not return a payment link.');
      window.location.assign(result.url);
    } catch (error) {
      console.error('Could not start Kindred Plus checkout:', error);
      setUpgradeError(error.message || 'Could not start secure checkout. Please try again.');
      setCheckoutLoading(false);
    }
  }

  return (
    <div className="dashboard-shell" data-theme={theme}>
      <Sidebar
        activeView={activeView}
        isPremium={isPremium}
        setActiveView={(view) => {
          if (view === 'insights' && !premiumStatusLoaded) return;
          if (view === 'insights' && !isPremium) {
            setShowUpgrade(true);
            return;
          }
          setActiveView(view);
        }}
        onNewChat={handleNewChat}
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
                <h1>
                  {activeView === 'insights' ? 'Your Insights' : `${DAY_GREETING}, ${firstName}.`}
                </h1>
                <p>
                  {activeView === 'insights'
                    ? 'A gentle look at your wellbeing over time.'
                    : 'Take a moment for yourself. You’re in a safe, supportive space.'}
                </p>
              </>
            )}
          </div>

          {activeView !== 'mood' && (
            <div className="breath-prompt">
              <span className="breath-icon"><Icon name="leaf" size={20} /></span>
              <span><strong>Take a breath</strong><small>1 min</small></span>
            </div>
          )}

          <div className="topbar-actions">
            <span className="privacy-pill" title="Private space">
              <Icon name="shield" size={16} />
              <span>Private space</span>
            </span>

            <button type="button" className="tier-badge" onClick={() => !isPremium && setShowUpgrade(true)}>
              {isPremium ? 'Kindred Plus' : 'Free tier'} {!isPremium && <span>↗</span>}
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
                  isPremium={isPremium}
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
        {billingNotice && <p className="auth-notice" role="status">{billingNotice}</p>}

        <div className="dashboard-content">
          {activeView === 'mood' && (
            <MoodCheckInPage
              mood={mood}
              setMood={selectMood}
              saved={moodSaved}
              todayLabel={todayLabel}
              saveError={moodSaveError}
              onSubmit={handleMoodSubmit}
            />
          )}

          {activeView === 'insights' && isPremium && (
            <Suspense fallback={<p className="insights-loading" role="status">Loading your insights…</p>}>
              <YourInsightsDashboard userId={firebaseUser.uid} />
            </Suspense>
          )}

          <div className="workspace-grid" hidden={activeView !== 'chat'}>
            <Chatbot key={sessionId} sessionId={sessionId} />

            <aside className="right-rail">
              <AnalyticsCard isPremium={isPremium} onUpgrade={() => {
                if (isPremium) setActiveView('insights');
                else setShowUpgrade(true);
              }} />
              <PremiumCard isPremium={isPremium} onUpgrade={() => {
                if (isPremium) setActiveView('insights');
                else setShowUpgrade(true);
              }} />
              <blockquote className="daily-quote">
                <span className="quote-flourish"><Icon name="leaf" size={11} /></span>
                “A calmer mind<br />is a kinder tomorrow.”
              </blockquote>
            </aside>
          </div>
        </div>
      </main>

      {showUpgrade && (
        <UpgradeModal
          onClose={() => {
            setShowUpgrade(false);
            setUpgradeError('');
          }}
          onUpgrade={handleUpgrade}
          error={upgradeError}
          loading={checkoutLoading}
          theme={theme}
        />
      )}
    </div>
  );
}
