
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

from firebase_admin import firestore

from firebase_admin_setup import db

FREE_DAILY_LIMIT = 10
UGANDA_TIMEZONE = ZoneInfo("Africa/Kampala")


def check_and_use_message(user_id: str):
    """
    Checks a user's subscription and daily message allowance.
    Counts one message only when access is allowed.
    """

    now = datetime.now(UGANDA_TIMEZONE)
    today = now.date().isoformat()

    user_ref = db.collection("users").document(user_id)

    transaction = db.transaction()

    @firestore.transactional
    def update_usage(transaction):
        snapshot = user_ref.get(transaction=transaction)

        user_data = snapshot.to_dict() if snapshot.exists else {}

        plan = user_data.get("plan", "free")
        subscription_status = user_data.get(
            "subscriptionStatus", "inactive"
        )

        is_plus = (
            plan == "plus"
            and subscription_status == "active"
        )

        if is_plus:
            return {
                "allowed": True,
                "plan": "plus",
                "remaining": None,
            }

        usage = user_data.get("dailyUsage", {})
        used = usage.get("count", 0)

        if usage.get("date") != today:
            used = 0

        if used >= FREE_DAILY_LIMIT:
            return {
                "allowed": False,
                "plan": "free",
                "remaining": 0,
                "limit": FREE_DAILY_LIMIT,
            }

        used += 1

        transaction.set(
            user_ref,
            {
                "plan": "free",
                "dailyUsage": {
                    "date": today,
                    "count": used,
                },
            },
            merge=True,
        )

        return {
            "allowed": True,
            "plan": "free",
            "remaining": FREE_DAILY_LIMIT - used,
            "limit": FREE_DAILY_LIMIT,
        }

    return update_usage(transaction)
