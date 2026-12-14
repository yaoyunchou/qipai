from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field

from app.models.order import OrderStatus


class OrderOpenRequest(BaseModel):
    table_id: int
    actual_price: Decimal | None = None
    remark: str | None = Field(default=None, max_length=500)
    opened_at: datetime | None = None


class OrderCloseRequest(BaseModel):
    actual_price: Decimal | None = Field(default=None, ge=0)


class OrderPriceAdjustRequest(BaseModel):
    """超管修正订单实收金额（含已归档订单）。"""

    actual_price: Decimal = Field(ge=0)
    note: str | None = Field(default=None, max_length=200)


class OrderOut(BaseModel):
    id: int
    order_no: str
    table_id: int
    table_name: str | None = None
    base_price: Decimal
    actual_price: Decimal
    billing_minutes: int | None = None
    status: OrderStatus
    remark: str | None
    opened_by: int
    opened_by_name: str | None = None
    opened_at: datetime
    closed_by: int | None
    closed_at: datetime | None

    model_config = {"from_attributes": True}


class OperationsResetOut(BaseModel):
    deleted_orders: int
    deleted_expense_claims: int
    deleted_price_logs: int
    deleted_play_companion: int = 0
    deleted_loan_records: int = 0
