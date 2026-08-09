from typing import Optional, List, Dict, Any
from pydantic import BaseModel, EmailStr
from datetime import datetime

# --- Auth Schemas ---
class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class UserSettingsSchema(BaseModel):
    monthly_budget: float = 3000.0
    tariff_configuration: Optional[str] = None
    currency: str = "INR"
    notification_preferences: Optional[str] = None

    class Config:
        from_attributes = True

class UserProfileResponse(BaseModel):
    user: UserResponse
    settings: Optional[UserSettingsSchema] = None

class AuthTokenResponse(BaseModel):
    token: str
    user: UserResponse
    settings: Optional[UserSettingsSchema] = None

# --- Energy Schemas ---
class EnergyDataCreate(BaseModel):
    timestamp: str
    energy_kwh: float
    voltage: Optional[float] = None
    current: Optional[float] = None
    power: Optional[float] = None
    appliance: Optional[str] = None

class EnergyDataResponse(EnergyDataCreate):
    id: str
    user_id: str
    created_at: datetime

    class Config:
        from_attributes = True

# --- Bill Schemas ---
class BillCreate(BaseModel):
    billing_period: str
    consumption: float
    bill_amount: float
    status: Optional[str] = "Paid"

class BillResponse(BillCreate):
    id: str
    user_id: str
    created_at: datetime

    class Config:
        from_attributes = True

# --- Appliance Schemas ---
class ApplianceCreate(BaseModel):
    name: str
    category: Optional[str] = "General"
    power_rating: Optional[float] = 100.0
    usage_hours: Optional[float] = 1.0
    daily_consumption: Optional[float] = 1.0
    monthly_consumption: Optional[float] = 30.0
    status: Optional[str] = "Active"

class ApplianceResponse(ApplianceCreate):
    id: str
    user_id: str

    class Config:
        from_attributes = True

# --- Alert Schemas ---
class AlertCreate(BaseModel):
    alert_type: str
    severity: Optional[str] = "info"
    title: str
    message: str

class AlertResponse(AlertCreate):
    id: str
    user_id: str
    read_status: bool
    created_at: datetime

    class Config:
        from_attributes = True

# --- Recommendation Schemas ---
class RecommendationCreate(BaseModel):
    title: str
    message: str
    priority: Optional[str] = "medium"
    estimated_saving_kwh: Optional[float] = 0.0
    estimated_saving_cost: Optional[float] = 0.0

class RecommendationResponse(RecommendationCreate):
    id: str
    user_id: str
    created_at: datetime

    class Config:
        from_attributes = True
