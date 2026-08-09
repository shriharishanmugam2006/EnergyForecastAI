from fastapi import APIRouter, Depends, HTTPException, status, Header
from sqlalchemy.orm import Session
from typing import Optional
import json

from database.database import get_db
from database.models import User, UserSettings
from database.schemas import UserRegister, UserLogin, UserResponse, UserProfileResponse, AuthTokenResponse, UserSettingsSchema
from services.auth_service import hash_password, verify_password, create_access_token, decode_access_token

router = APIRouter(prefix="/api/auth", tags=["auth"])

@router.post("/register", response_model=AuthTokenResponse)
def register_user(req: UserRegister, db: Session = Depends(get_db)):
    # Check if user email already exists
    existing = db.query(User).filter(User.email == req.email.lower().strip()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email address is already registered."
        )

    # Hash password securely
    hashed_pwd = hash_password(req.password)
    new_user = User(
        name=req.name.strip(),
        email=req.email.lower().strip(),
        password_hash=hashed_pwd
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Create default settings
    default_settings = UserSettings(
        user_id=new_user.id,
        monthly_budget=3000.0,
        currency="INR",
        tariff_configuration=json.dumps({"baseRate": 8.6, "slabEnabled": True}),
        notification_preferences=json.dumps({"emailAlerts": True, "pushNotifications": True})
    )
    db.add(default_settings)
    db.commit()
    db.refresh(default_settings)

    token = create_access_token(new_user.id, new_user.email)
    user_res = UserResponse.from_orm(new_user)
    settings_res = UserSettingsSchema.from_orm(default_settings)

    return AuthTokenResponse(token=token, user=user_res, settings=settings_res)

@router.post("/login", response_model=AuthTokenResponse)
def login_user(req: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email.lower().strip()).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    settings = db.query(UserSettings).filter(UserSettings.user_id == user.id).first()
    token = create_access_token(user.id, user.email)
    
    user_res = UserResponse.from_orm(user)
    settings_res = UserSettingsSchema.from_orm(settings) if settings else UserSettingsSchema()

    return AuthTokenResponse(token=token, user=user_res, settings=settings_res)

@router.get("/me", response_model=UserProfileResponse)
def get_current_user_profile(authorization: Optional[str] = Header(None), db: Session = Depends(get_db)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing or invalid authorization token.")
    
    token = authorization.split(" ")[1]
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired or invalid.")

    user_id = payload.get("sub")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    settings = db.query(UserSettings).filter(UserSettings.user_id == user.id).first()
    user_res = UserResponse.from_orm(user)
    settings_res = UserSettingsSchema.from_orm(settings) if settings else UserSettingsSchema()

    return UserProfileResponse(user=user_res, settings=settings_res)

@router.post("/logout")
def logout_user():
    return {"message": "Logged out successfully."}
