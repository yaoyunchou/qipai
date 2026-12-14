from fastapi import HTTPException

from app.models.user import SysUser, UserRole


class PagePerm:
    """页面操作权限码。股东看全店订单和台位，这四项都不给。"""

    FLOOR_OPEN = "floor.open"
    FLOOR_CLOSE = "floor.close"
    ORDER_ADJUST_PRICE = "order.adjust_price"
    ORDER_RESET = "order.reset"


_ROLE_PERMS: dict[UserRole, frozenset[str]] = {
    UserRole.CASHIER: frozenset({PagePerm.FLOOR_OPEN, PagePerm.FLOOR_CLOSE}),
    UserRole.MANAGER: frozenset({PagePerm.FLOOR_OPEN, PagePerm.FLOOR_CLOSE}),
    UserRole.ADMIN: frozenset(
        {
            PagePerm.FLOOR_OPEN,
            PagePerm.FLOOR_CLOSE,
            PagePerm.ORDER_ADJUST_PRICE,
            PagePerm.ORDER_RESET,
        }
    ),
    UserRole.SHAREHOLDER: frozenset(),
    UserRole.COMPANION: frozenset(),
}

_DENIED = {
    PagePerm.FLOOR_OPEN: "没有开单权限",
    PagePerm.FLOOR_CLOSE: "没有清台权限",
    PagePerm.ORDER_ADJUST_PRICE: "没有改价权限",
    PagePerm.ORDER_RESET: "没有重置权限",
}


def has_page_perm(role: UserRole, code: str) -> bool:
    return code in _ROLE_PERMS.get(role, frozenset())


def require_page_perm(user: SysUser, code: str) -> None:
    if not has_page_perm(user.role, code):
        raise HTTPException(status_code=403, detail=_DENIED.get(code, "权限不足"))
