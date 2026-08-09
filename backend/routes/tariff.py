from fastapi import APIRouter
from backend.models.schemas import TariffConfigResponse, TariffUpdateRequest
from backend.services.tariff_service import get_tariff_config, update_tariff_config

router = APIRouter(prefix="/api/tariff", tags=["Electricity Tariff"])

@router.get("", response_model=TariffConfigResponse, summary="Get Configured Electricity Tariff Structure & Slabs")
def get_tariff_endpoint():
    cfg = get_tariff_config()
    return TariffConfigResponse(**cfg)

@router.post("", response_model=TariffConfigResponse, summary="Update Configured Electricity Tariff Structure")
def post_tariff_endpoint(request: TariffUpdateRequest):
    data = request.dict(exclude_unset=True)
    updated = update_tariff_config(data)
    return TariffConfigResponse(**updated)
