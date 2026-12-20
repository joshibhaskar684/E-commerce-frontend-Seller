import Cookies from "js-cookie";

/**
 * Reads the claims out of a JWT without verifying it. Only for UX decisions
 * (redirect to login, hide seller-only screens); the backend verifies the
 * signature and enforces every rule.
 */
export function decodeJwtPayload(token) {
    try {
        const part = String(token).split(".")[1];
        if (!part) return null;
        const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
        const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
        return JSON.parse(atob(padded));
    } catch {
        return null;
    }
}

export function isJwtExpired(payload, skewSeconds = 30) {
    if (!payload?.exp) return false;
    return payload.exp * 1000 <= Date.now() + skewSeconds * 1000;
}

/** A token the proxy should let through: well-formed and not expired. */
export function isUsableToken(token) {
    if (!token) return false;
    const payload = decodeJwtPayload(token);
    return Boolean(payload) && !isJwtExpired(payload);
}

/**
 * status: "ok" | "missing" | "expired" | "forbidden"
 * "forbidden" means signed in, but not as a seller with a linked seller account.
 */
export function getSellerSession() {
    const token = Cookies.get("sellerToken");
    if (!token) return { status: "missing" };

    const payload = decodeJwtPayload(token);
    if (!payload || isJwtExpired(payload)) return { status: "expired" };

    const roles = Array.isArray(payload.roles) ? payload.roles : [];
    if (!roles.includes("ROLE_SELLER") || payload.sellerId == null) {
        return { status: "forbidden", token };
    }

    return { status: "ok", token, sellerId: payload.sellerId };
}

/** Same cleanup as the sidebar's log out, without the navigation. */
export async function clearSellerSession() {
    Cookies.remove("sellerToken");
    Cookies.remove("sellerToken", { path: "/" });
    try {
        await fetch("/api/logout-seler", { method: "POST" });
    } catch {
        // Cookie is already gone client-side; the server call is best effort
    }
}
