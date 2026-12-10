
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from './Icon.jsx';
import Brand from './brand.jsx';
import ThemeToggle from './Themetoggle.jsx';

const plans = [
  {
    id: 'free',
    name: 'Free',
    price: 'UGX 0',
    period: 'Always free',
    description: 'A gentle place to begin your wellbeing journey.',
    features: [
      'AI chatbot Alex',
      '10 AI responses per day',
      'Daily mood check-ins',
      'Conversation history',
      'Crisis-support information',
    ],
  },
  {
    id: 'monthly',
    name: 'Plus Monthly',
    price: 'UGX 9,900',
    period: 'per month',
    description: 'More room to reflect, explore and understand yourself.',
    features: [
      'Everything in Free',
      'More AI conversations',
      'Advanced mood history',
      'Personalised wellbeing summaries',
      'Counselor access (planned)',
    ],
  },
  {
    id: 'annual',
    name: 'Plus Annual',
    price: 'UGX 99,000',
    period: 'per year',
    description: 'A full year of extra support at a better value.',
    features: [
      'Everything in Plus Monthly',
      'More AI conversations',
      'Advanced mood history',
      'Personalised wellbeing summaries',
      'Save UGX 19,800 per year',
      'Counselor access (planned)',
    ],
  },
  {
    id: 'student',
    name: 'Student Plan',
    price: 'UGX 5,000',
    period: 'per month',
    description: 'Affordable extra support for verified students.',
    features: [
      'Everything in Plus Monthly',
      'Student-friendly pricing',
      'Advanced mood history',
      'Personalised wellbeing summaries',
      'Student verification required',
    ],
  },
];

export default function KindredPlusPage({
  firebaseUser,
  theme,
  onToggleTheme,
}) {
  const navigate = useNavigate();

  const [selectedPlan, setSelectedPlan] = useState('monthly');
  const [paymentMethod, setPaymentMethod] = useState('mtn');
  const [studentEmail, setStudentEmail] = useState('');
  const [institution, setInstitution] = useState('');
  const [studentVerified, setStudentVerified] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [paymentComplete, setPaymentComplete] = useState(false);

  const userName =
    firebaseUser?.displayName ||
    firebaseUser?.email?.split('@')[0] ||
    'Friend';

  const firstName = userName.split(/[ ._-]/)[0];

  const currentPlan = plans.find((plan) => plan.id === selectedPlan);

  const choosePlan = (planId) => {
    setSelectedPlan(planId);
    setShowCheckout(false);
    setPaymentComplete(false);
    setStudentVerified(false);
  };

  const continueToCheckout = () => {
    if (selectedPlan === 'free') return;

    if (selectedPlan === 'student' && !studentVerified) {
      return;
    }

    setShowCheckout(true);
  };

  const simulatePayment = () => {
    setPaymentComplete(true);
  };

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

      <main className="plus-content subscription-content">
        <section className="plus-hero subscription-hero">
          <span className="card-kicker">A LITTLE MORE SUPPORT</span>

          <h1>
            Your wellbeing matters,
            <br />
            {firstName}.
          </h1>

          <p>
            Choose the Kindred plan that works for you.
            Take things at your own pace, with support that
            meets you where you are.
          </p>

          <span className="plus-hero-decoration">
            <Icon name="leaf" size={42} />
          </span>
        </section>

        <section className="subscription-plans-section">
          <div className="subscription-heading">
            <span className="card-kicker">SIMPLE, STUDENT-FRIENDLY PRICING</span>
            <h2>Choose your plan</h2>
            <p>
              Start free or get more room for your wellbeing journey
              with Kindred Plus.
            </p>
          </div>

          <div className="subscription-plans-grid">
            {plans.map((plan) => (
              <article
                key={plan.id}
                className={`subscription-plan-card ${
                  selectedPlan === plan.id ? 'selected-plan' : ''
                } ${plan.id === 'annual' ? 'annual-plan-card' : ''}`}
              >
                {plan.id === 'annual' && (
                  <span className="plan-popular-label">BEST VALUE</span>
                )}

                {plan.id === 'student' && (
                  <span className="plan-student-label">FOR STUDENTS</span>
                )}

                <h3>{plan.name}</h3>

                <div className="plan-price">
                  {plan.price}
                </div>

                <span className="plan-period">{plan.period}</span>

                <p className="plan-description">{plan.description}</p>

                <ul className="plan-features">
                  {plan.features.map((feature) => (
                    <li key={feature}>
                      <Icon name="check" size={16} />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  className={
                    selectedPlan === plan.id
                      ? 'plan-select-button plan-selected-button'
                      : 'plan-select-button'
                  }
                  onClick={() => choosePlan(plan.id)}
                >
                  {selectedPlan === plan.id
                    ? 'Selected'
                    : plan.id === 'free'
                      ? 'Choose Free'
                      : 'Choose Plan'}
                </button>
              </article>
            ))}
          </div>
        </section>

        {selectedPlan === 'student' && (
          <section className="subscription-checkout-section">
            <div className="checkout-heading">
              <span className="card-kicker">STUDENT VERIFICATION</span>
              <h2>Let's confirm your student status</h2>
              <p>
                Enter your student details before continuing
                with the introductory student plan.
              </p>
            </div>

            <div className="student-verification-form">
              <label htmlFor="institution">Institution name</label>
              <input
                id="institution"
                type="text"
                placeholder="Enter your university or institution"
                value={institution}
                onChange={(event) => {
                  setInstitution(event.target.value);
                  setStudentVerified(false);
                }}
              />

              <label htmlFor="student-email">Student email</label>
              <input
                id="student-email"
                type="email"
                placeholder="Enter your student email"
                value={studentEmail}
                onChange={(event) => {
                  setStudentEmail(event.target.value);
                  setStudentVerified(false);
                }}
              />

              <button
                type="button"
                className="subscription-primary-button"
                disabled={!institution.trim() || !studentEmail.trim()}
                onClick={() => setStudentVerified(true)}
              >
                Verify student details
              </button>

              {studentVerified && (
                <p className="student-verification-notice">
                  Demo verification complete. Real student
                  verification will be connected before launch.
                </p>
              )}
            </div>
          </section>
        )}

        {selectedPlan === 'free' && (
          <section className="free-plan-notice">
            <h3>You're welcome to stay with Free.</h3>
            <p>
              Your free plan includes 10 AI responses each day.
              You can upgrade whenever you're ready.
            </p>
            <button
              type="button"
              className="subscription-primary-button"
              onClick={() => navigate('/dashboard')}
            >
              Return to Kindred
            </button>
          </section>
        )}

        {selectedPlan !== 'free' && (
          <section className="subscription-checkout-section">
            <div className="checkout-heading">
              <span className="card-kicker">SECURE PAYMENT OPTIONS</span>
              <h2>Choose how to pay</h2>
              <p>
                Select your preferred payment method for your
                {` ${currentPlan.name}`} subscription.
              </p>
            </div>

            <div className="payment-methods">
              <label className={paymentMethod === 'mtn' ? 'payment-option active-payment' : 'payment-option'}>
                <input
                  type="radio"
                  name="payment"
                  value="mtn"
                  checked={paymentMethod === 'mtn'}
                  onChange={() => setPaymentMethod('mtn')}
                />
                <span className="payment-method-icon">📱</span>
                <span>
                  <strong>MTN Mobile Money</strong>
                  <small>Pay using your MTN number</small>
                </span>
              </label>

              <label className={paymentMethod === 'airtel' ? 'payment-option active-payment' : 'payment-option'}>
                <input
                  type="radio"
                  name="payment"
                  value="airtel"
                  checked={paymentMethod === 'airtel'}
                  onChange={() => setPaymentMethod('airtel')}
                />
                <span className="payment-method-icon">📲</span>
                <span>
                  <strong>Airtel Money</strong>
                  <small>Pay using your Airtel number</small>
                </span>
              </label>

              <label className={paymentMethod === 'card' ? 'payment-option active-payment' : 'payment-option'}>
                <input
                  type="radio"
                  name="payment"
                  value="card"
                  checked={paymentMethod === 'card'}
                  onChange={() => setPaymentMethod('card')}
                />
                <span className="payment-method-icon">💳</span>
                <span>
                  <strong>Visa / Mastercard</strong>
                  <small>Pay using a debit or credit card</small>
                </span>
              </label>
            </div>

            {!showCheckout && !paymentComplete && (
              <div className="checkout-summary">
                <div>
                  <span>{currentPlan.name}</span>
                  <strong>{currentPlan.price}</strong>
                </div>
                <small>{currentPlan.period}</small>

                <button
                  type="button"
                  className="subscription-primary-button"
                  disabled={
                    selectedPlan === 'student' && !studentVerified
                  }
                  onClick={continueToCheckout}
                >
                  Continue to checkout
                </button>
              </div>
            )}

            {showCheckout && !paymentComplete && (
              <div className="checkout-summary">
                <h3>Review your subscription</h3>
                <div>
                  <span>Selected plan</span>
                  <strong>{currentPlan.name}</strong>
                </div>
                <div>
                  <span>Amount</span>
                  <strong>{currentPlan.price}</strong>
                </div>
                <div>
                  <span>Payment method</span>
                  <strong>
                    {paymentMethod === 'mtn'
                      ? 'MTN Mobile Money'
                      : paymentMethod === 'airtel'
                        ? 'Airtel Money'
                        : 'Visa / Mastercard'}
                  </strong>
                </div>

                <p className="demo-payment-notice">
                  This is a presentation demonstration.
                  No real payment will be taken.
                </p>

                <button
                  type="button"
                  className="subscription-primary-button"
                  onClick={simulatePayment}
                >
                  Simulate successful payment
                </button>

                <button
                  type="button"
                  className="checkout-back-button"
                  onClick={() => setShowCheckout(false)}
                >
                  Go back
                </button>
              </div>
            )}

            {paymentComplete && (
              <div className="payment-success">
                <div className="payment-success-icon">✓</div>
                <h2>You're all set!</h2>
                <p>
                  Your {currentPlan.name} checkout demonstration
                  was successful.
                </p>
                <small>
                  This is a simulated payment. Your account has
                  not been charged and your subscription has not
                  been activated.
                </small>

                <button
                  type="button"
                  className="subscription-primary-button"
                  onClick={() => navigate('/dashboard')}
                >
                  Return to Kindred
                </button>
              </div>
            )}
          </section>
        )}

        <footer className="plus-footer">
          <Icon name="leaf" size={18} />
          <p>
            Your wellbeing journey deserves care, patience and understanding.
          </p>
          <small>
            Kindred is a wellbeing support tool, not a replacement
            for professional or emergency care. Crisis-support
            information remains free.
          </small>
        </footer>
      </main>
    </div>
  );
}
