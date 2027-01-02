from getpass import getpass

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from backend.app.core.database import SessionLocal
from backend.app.core.security import hash_password
from backend.app.models import User
from backend.app.schemas import LoginRequest


def main() -> None:
    print("\nAURELIA - CREATE HR ACCOUNT")
    print("---------------------------")

    email = input("HR email: ").strip().lower()
    password = getpass("Create password (minimum 12 characters): ")
    confirmation = getpass("Confirm password: ")

    if len(password) < 12:
        print("ERROR: Password must contain at least 12 characters.")
        return

    if password != confirmation:
        print("ERROR: Passwords do not match.")
        return

    try:
        validated = LoginRequest(email=email, password=password)
        email = str(validated.email).strip().lower()
    except Exception as exc:
        print(f"ERROR: Invalid account details: {exc}")
        return

    db = SessionLocal()

    try:
        existing_user = db.scalar(
            select(User).where(User.email == email)
        )

        if existing_user is not None:
            print("ERROR: An account with this email already exists.")
            return

        user = User(
            email=email,
            password_hash=hash_password(password),
            role="hr",
            is_active=True,
        )

        db.add(user)
        db.commit()

        print("\nHR account created successfully.")
        print(f"Account email: {user.email}")
        print("Role: HR")
        print("Password stored as an Argon2 hash.")

    except IntegrityError:
        db.rollback()
        print("ERROR: Account could not be created. The email may already exist.")

    finally:
        db.close()


if __name__ == "__main__":
    main()
