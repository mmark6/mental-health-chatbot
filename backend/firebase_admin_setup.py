
import os
from pathlib import Path

import firebase_admin
from dotenv import load_dotenv
from firebase_admin import credentials, firestore

load_dotenv(Path(__file__).with_name(".env"))

def get_firebase_app():
    if firebase_admin._apps:
        return firebase_admin.get_app()

    key_path = os.getenv("FIREBASE_SERVICE_ACCOUNT")

    if not key_path:
        raise RuntimeError(
            "FIREBASE_SERVICE_ACCOUNT is not configured."
        )

    if not os.path.isabs(key_path):
        key_path = os.path.join(
            os.path.dirname(__file__),
            key_path
        )

    credential = credentials.Certificate(key_path)

    return firebase_admin.initialize_app(credential)


app = get_firebase_app()
db = firestore.client(app)
