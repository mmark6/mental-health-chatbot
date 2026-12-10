
import logging
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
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

load_dotenv(Path(__file__).with_name(".env"))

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
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
):
    try:
        decoded_token = firebase_auth.verify_id_token(
            credentials.credentials,
            app=firebase_app,
        )
        return decoded_token["uid"]

    except Exception:
        raise HTTPException(
            status_code=401,
            detail="Your login session is invalid. Please sign in again.",
        )


@app.post("/api/chat", response_model=ChatResponseDTO)
async def chat_endpoint(
    request: ChatRequestDTO,
    user_id: str = Depends(get_current_user),
) -> ChatResponseDTO:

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
