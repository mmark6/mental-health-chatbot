# Mental Health Self-Help & Peer-Support Chatbot

A full-stack, lightweight mental health chatbot designed to provide immediate peer-style support, coping mechanisms, and local resource referrals based on user emotional states. This project employs a custom Machine Learning intent classification model to analyze user text and deliver empathetic, context-aware responses alongside a daily mood-tracking system.

Built with a freemium business model in mind, the platform provides general coping strategies for public users while offering exclusive, tiered resources for institutional licenses (universities, workplaces, and NGOs).

## 🚀 Key Features

*   **AI-Powered Intent Classification**: Uses a Scikit-Learn TF-IDF and Multi-Layer Perceptron (MLP) pipeline trained on Kaggle mental health datasets to instantly detect user emotional states (e.g., anxiety, depression, stress, suicidal intent).
*   **Dynamic Resource Referral**: Automatically surfaces relevant local hotlines, grounding exercises, or premium institutional 1-on-1 counseling links based on the user's detected intent and account tier.
*   **Daily Mood Tracking**: A built-in sliding scale interface (1-5) that stores one check-in per local calendar day in the signed-in user's browser. Check-in history powers mood trends, counts, and streaks in Your Insights.
*   **Kindred Plus**: Stripe subscription checkout (including Visa card payments) unlocks Your Insights after the server verifies an active subscription.
*   **Domain-Driven Design (DDD)**: The backend is cleanly structured into Domain (DTOs/Schemas), Service (Business Logic & ML Inference), and Controller (API Routing) layers.
*   **Hardware Efficient**: Bypasses the massive RAM requirements of generative LLMs by utilizing a lightweight, highly accurate custom NLP classifier that runs effortlessly on standard hardware.

## 🛠️ Technology Stack

**Frontend**
*   React
*   Vite
*   Standard CSS (Responsive Grid Layout)

**Backend & Machine Learning**
*   FastAPI & Uvicorn (Python API Framework)
*   Pydantic (Data Validation & DTOs)
*   Scikit-Learn (TF-IDF Vectorizer, MLP Classifier)
*   Pandas & Joblib (Data processing and model serialization)

## 📂 Repository Structure

This is a monorepo containing both the React frontend and the FastAPI backend.

```text
mental-health-chatbot/
│
├── frontend/                 # React UI application
│   ├── src/                  # React components, App.jsx, App.css, main.jsx
│   ├── package.json          # Node dependencies
│   └── vite.config.js        # Vite bundler configuration
│
├── backend/                  # FastAPI server & ML pipeline
│   ├── main.py               # API Server, DDD layers, and Model Inference
│   ├── train_model.py        # Offline ML training script
│   ├── requirements.txt      # Python dependencies (fastapi, scikit-learn, etc.)
│   └── intent_model.pkl      # Serialized ML weights (Generated locally/Kaggle)
│
└── .gitignore                # Excludes node_modules, venv, and large datasets
```

## Kindred Plus billing setup

The backend must be configured before subscription checkout is available:

1. Create a Stripe account, complete its business verification, and connect a bank account for payouts. Create a recurring subscription Price and enable card payments (Visa is supported by Stripe).
2. Set these backend environment variables; never expose Stripe secrets in frontend variables:
   - `STRIPE_SECRET_KEY`
   - `STRIPE_PRICE_ID`
   - `STRIPE_WEBHOOK_SECRET`
   - `FRONTEND_URL` (the deployed frontend origin)
   - `FIREBASE_PROJECT_ID`
3. Configure Firebase Admin credentials for the backend using Application Default Credentials or `GOOGLE_APPLICATION_CREDENTIALS`. The service account needs permission to manage Firebase Authentication users and custom claims.
4. Configure a Stripe webhook to `https://<backend-host>/api/billing/webhook` for `checkout.session.completed`, `customer.subscription.updated`, and `customer.subscription.deleted`. Use its signing secret for `STRIPE_WEBHOOK_SECRET`.
5. Set the frontend's `VITE_API_BASE_URL` to the backend origin and include the frontend origin in backend `CORS_ORIGINS`.

The backend grants the `premium` Firebase custom claim only while the subscription is active. The browser checks that server-issued claim before rendering insights. Daily mood check-in history is currently stored locally per signed-in user and browser, so it is not synchronized between devices.
