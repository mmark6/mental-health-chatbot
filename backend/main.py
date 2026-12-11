
import logging
import os
from pathlib import Path

import stripe
from firebase_admin import auth as firebase_auth
from firebase_admin import get_app as get_firebase_app
from firebase_admin import initialize_app as initialize_firebase_app
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from starlette.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from firebase_admin import auth as firebase_auth

if __package__:
    from .domain.entities import ConversationMessage
    from .models.schemas import ChatRequestDTO, ChatResponseDTO
    from .services.chat_service import (
        ChatbotConfigurationError,
        ChatbotProviderError,
        ChatbotUnavailableError,
        generate_chat_response,
    )
    from .firebase_admin_setup import app as firebase_app
    from .services.usage_service import check_and_use_message
else:
    from domain.entities import ConversationMessage
    from models.schemas import ChatRequestDTO, ChatResponseDTO
    from services.chat_service import (
        ChatbotConfigurationError,
        ChatbotProviderError,
        ChatbotUnavailableError,
        generate_chat_response,
    )
    from firebase_admin_setup import app as firebase_app
    from services.usage_service import check_and_use_message


logger = logging.getLogger(__name__)
load_dotenv(Path(__file__).with_name(".env"), override=False)
bearer_scheme = HTTPBearer(auto_error=False)

app = FastAPI(title="Kindred Mental Health Support API")

security = HTTPBearer()


    
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(origins),
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


def _get_firebase_app():
    try:
        return get_firebase_app()
    except ValueError:
        try:
            project_id = os.getenv("FIREBASE_PROJECT_ID")
            options = {"projectId": project_id} if project_id else None
            return initialize_firebase_app(options=options)
        except Exception as exc:
            logger.exception("Firebase Admin could not be initialized")
            raise HTTPException(
                status_code=503,
                detail="Premium account verification is not configured.",
            ) from exc


def _get_stripe_setting(name: str) -> str:
    value = os.getenv(name)
    if not value:
        raise HTTPException(
            status_code=503,
            detail="Secure billing is not configured yet.",
        )
    return value


def _verified_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict:
    if not credentials:
        raise HTTPException(status_code=401, detail="Sign in to continue.")

    try:
        return firebase_auth.verify_id_token(
            credentials.credentials,
            app=_get_firebase_app(),
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=401,
            detail="Your sign-in could not be verified. Please sign in again.",
        ) from exc


@app.post("/api/billing/checkout")
def create_billing_checkout(user: dict = Depends(_verified_user)) -> dict:
    if not user.get("email_verified"):
        raise HTTPException(
            status_code=403,
            detail="Verify your email before subscribing to Kindred Plus.",
        )
    if user.get("premium") is True:
        raise HTTPException(status_code=409, detail="Kindred Plus is already active.")

    stripe.api_key = _get_stripe_setting("STRIPE_SECRET_KEY")
    price_id = _get_stripe_setting("STRIPE_PRICE_ID")
    frontend_url = _get_stripe_setting("FRONTEND_URL").rstrip("/")
    user_id = user.get("uid")
    if not user_id:
        raise HTTPException(status_code=401, detail="Your sign-in could not be verified.")

    try:
        session = stripe.checkout.Session.create(
            mode="subscription",
            line_items=[{"price": price_id, "quantity": 1}],
            success_url=f"{frontend_url}/dashboard?payment=success",
            cancel_url=f"{frontend_url}/dashboard?payment=cancelled",
            client_reference_id=user_id,
            customer_email=user.get("email"),
            metadata={"firebase_uid": user_id},
            subscription_data={"metadata": {"firebase_uid": user_id}},
        )
    except stripe.error.StripeError as exc:
        logger.error("Stripe could not create a checkout session: %s", exc)
        raise HTTPException(
            status_code=502,
            detail="Secure checkout could not be started. Please try again.",
        ) from exc

    if not session.url:
        logger.error("Stripe returned a checkout session without a URL")
        raise HTTPException(
            status_code=502,
            detail="Secure checkout could not be started. Please try again.",
        )
    return {"url": session.url}


def _set_premium_claim(user_id: str, enabled: bool) -> None:
    firebase_user = firebase_auth.get_user(user_id, app=_get_firebase_app())
    claims = dict(firebase_user.custom_claims or {})
    claims["premium"] = enabled
    firebase_auth.set_custom_user_claims(user_id, claims, app=_get_firebase_app())


@app.post("/api/billing/webhook")
async def stripe_billing_webhook(request: Request) -> dict:
    webhook_secret = _get_stripe_setting("STRIPE_WEBHOOK_SECRET")
    payload = await request.body()
    signature = request.headers.get("stripe-signature")
    if not signature:
        raise HTTPException(status_code=400, detail="Missing Stripe signature.")

    try:
        event = stripe.Webhook.construct_event(payload, signature, webhook_secret)
    except (ValueError, stripe.error.SignatureVerificationError) as exc:
        raise HTTPException(status_code=400, detail="Invalid Stripe webhook.") from exc

    event_type = event["type"]
    event_data = event["data"]["object"]
    try:
        if event_type == "checkout.session.completed":
            user_id = event_data.get("client_reference_id") or event_data.get(
                "metadata", {}
            ).get("firebase_uid")
            subscription_id = event_data.get("subscription")
            if subscription_id and user_id:
                stripe.api_key = _get_stripe_setting("STRIPE_SECRET_KEY")
                subscription = await run_in_threadpool(
                    stripe.Subscription.retrieve,
                    subscription_id,
                )
                await run_in_threadpool(
                    _set_premium_claim,
                    user_id,
                    subscription.status == "active",
                )
        elif event_type in {"customer.subscription.updated", "customer.subscription.deleted"}:
            user_id = event_data.get("metadata", {}).get("firebase_uid")
            subscription_id = event_data.get("id")
            if user_id and subscription_id:
                if event_type == "customer.subscription.deleted":
                    is_active = False
                else:
                    stripe.api_key = _get_stripe_setting("STRIPE_SECRET_KEY")
                    subscription = await run_in_threadpool(
                        stripe.Subscription.retrieve,
                        subscription_id,
                    )
                    is_active = subscription.status == "active"
                await run_in_threadpool(_set_premium_claim, user_id, is_active)
    except stripe.error.StripeError as exc:
        logger.exception("Could not verify Stripe subscription status")
        raise HTTPException(
            status_code=502,
            detail="Subscription status could not be verified yet.",
        ) from exc
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Could not update the premium account claim")
        raise HTTPException(
            status_code=500,
            detail="Subscription status could not be updated.",
        ) from exc

    return {"received": True}


@app.post("/api/chat", response_model=ChatResponseDTO)
async def chat_endpoint(
    request: ChatRequestDTO,
    user: dict = Depends(_verified_user),
) -> ChatResponseDTO:
    user_id = user.get("uid")
    # Check the user's subscription and daily message allowance.
    try:
        usage = await run_in_threadpool(
            check_and_use_message,
            user_id,
        )
    except Exception:
        logger.exception("Could not check daily message usage")
        raise HTTPException(
            status_code=503,
            detail="We couldn't check your account allowance. Please try again.",
        )

    # Stop free users who have reached their daily limit.
    if not usage["allowed"]:
        raise HTTPException(
            status_code=429,
            detail={
                "code": "DAILY_LIMIT_REACHED",
                "message": "You've used all 10 of your free AI responses today.",
                "limit": 10,
                "remaining": 0,
            },
        )

    # Generate Alex's response.
    try:
        reply = await run_in_threadpool(
            generate_chat_response,
            request.message,
            [
                ConversationMessage(
                    role=message.role,
                    content=message.content,
                )
                for message in request.history
            ],
        )

    except ChatbotConfigurationError as exc:
        logger.error("Chat provider is not configured: %s", exc)
        raise HTTPException(
            status_code=503,
            detail="The support service is taking a break. Please try again later.",
        ) from exc

    except ChatbotUnavailableError as exc:
        logger.warning("Chat provider is temporarily unavailable: %s", exc)
        raise HTTPException(
            status_code=503,
            detail="The support service is taking a break. Please try again shortly.",
        ) from exc

    except ChatbotProviderError as exc:
        logger.error("Chat provider request failed: %s", exc)
        raise HTTPException(
            status_code=503,
            detail="The support service is taking a break. Please try again shortly.",
        ) from exc

    except Exception:
        logger.exception("Unexpected error while generating a chat response")
        raise HTTPException(
            status_code=500,
            detail="We couldn't prepare a response just now. Please try again.",
        ) from None

    return ChatResponseDTO(
        session_id=request.session_id,
        reply=reply,
    )
