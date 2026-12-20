import axios from "axios";
import { toast } from "react-toastify";
import { getSellerSession } from "@/lib/sellerSession";
import {
    GET_SELLER_ORDERS_REQUEST,
    GET_SELLER_ORDERS_SUCCESS,
    GET_SELLER_ORDERS_FAILURE,
    GET_SELLER_ORDER_STATS_REQUEST,
    GET_SELLER_ORDER_STATS_SUCCESS,
    GET_SELLER_ORDER_STATS_FAILURE,
    GET_SELLER_ORDER_DETAILS_REQUEST,
    GET_SELLER_ORDER_DETAILS_SUCCESS,
    GET_SELLER_ORDER_DETAILS_FAILURE,
    UPDATE_SELLER_ORDER_REQUEST,
    UPDATE_SELLER_ORDER_SUCCESS,
    UPDATE_SELLER_ORDER_FAILURE,
} from "./actiontype";

const backend_url = process.env.NEXT_PUBLIC_BACKEND_URL;

// Every call here goes to /order/seller/**, which the backend scopes to the
// seller id inside the JWT. Nothing the client sends can widen that scope.
const sellerOrdersUrl = (path = "") => `${backend_url}/order/seller${path}`;

/**
 * Checks the cookie before calling the API so an expired session goes
 * straight to login instead of surfacing as a failed request.
 */
function requireSellerSession() {
    const session = getSellerSession();
    if (session.status === "ok") return { token: session.token };
    if (session.status === "forbidden") {
        return {
            error: {
                status: 403,
                forbidden: true,
                message: "This account is not linked to a seller profile.",
            },
        };
    }
    return {
        error: {
            status: 401,
            sessionExpired: true,
            message: "Your session has expired. Please sign in again.",
        },
    };
}

/**
 * The seller endpoints answer business refusals (wrong status, shared order,
 * missing reason) with a JSON `message`. A 401, or a 403 without one, comes
 * from Spring Security itself, which means the token was rejected.
 */
function toOrderError(error, fallback) {
    const status = error?.response?.status;
    const serverMessage = error?.response?.data?.message;
    const sessionExpired = status === 401 || (status === 403 && !serverMessage);
    return {
        status,
        sessionExpired,
        message: sessionExpired
            ? "Your session is no longer valid. Please sign in again."
            : serverMessage || (status === 404 ? "Order not found." : fallback),
    };
}

// Typing in the search box fires several list requests; only the newest may land
let latestOrdersRequest = 0;

export const getSellerOrders = (data = {}) => async (dispatch) => {
    const auth = requireSellerSession();
    if (auth.error) {
        dispatch({ type: GET_SELLER_ORDERS_FAILURE, payload: auth.error });
        return { success: false, error: auth.error };
    }

    const requestId = ++latestOrdersRequest;
    dispatch({ type: GET_SELLER_ORDERS_REQUEST });

    const statuses = Array.isArray(data.statuses) ? data.statuses : [];
    const search = data.search?.trim();
    try {
        const response = await axios.get(sellerOrdersUrl(), {
            headers: { Authorization: `Bearer ${auth.token}` },
            params: {
                pageno: Math.max((data.pageno || 1) - 1, 0),
                pagesize: data.pagesize || 10,
                status: statuses.length ? statuses.join(",") : undefined,
                search: search || undefined,
            },
        });
        if (requestId === latestOrdersRequest) {
            dispatch({ type: GET_SELLER_ORDERS_SUCCESS, payload: response.data });
        }
        return { success: true, data: response.data };
    } catch (error) {
        const err = toOrderError(error, "Failed to load orders.");
        if (requestId === latestOrdersRequest) {
            dispatch({ type: GET_SELLER_ORDERS_FAILURE, payload: err });
        }
        return { success: false, error: err };
    }
};

export const getSellerOrderStats = () => async (dispatch) => {
    const auth = requireSellerSession();
    if (auth.error) {
        dispatch({ type: GET_SELLER_ORDER_STATS_FAILURE, payload: auth.error });
        return { success: false, error: auth.error };
    }

    dispatch({ type: GET_SELLER_ORDER_STATS_REQUEST });
    try {
        const response = await axios.get(sellerOrdersUrl("/stats"), {
            headers: { Authorization: `Bearer ${auth.token}` },
        });
        dispatch({ type: GET_SELLER_ORDER_STATS_SUCCESS, payload: response.data });
        return { success: true, data: response.data };
    } catch (error) {
        const err = toOrderError(error, "Failed to load order summary.");
        dispatch({ type: GET_SELLER_ORDER_STATS_FAILURE, payload: err });
        return { success: false, error: err };
    }
};

export const getSellerOrderDetails = (data) => async (dispatch) => {
    const orderId = data?.orderId;
    const auth = requireSellerSession();
    if (auth.error) {
        dispatch({ type: GET_SELLER_ORDER_DETAILS_FAILURE, payload: auth.error });
        return { success: false, error: auth.error };
    }

    dispatch({ type: GET_SELLER_ORDER_DETAILS_REQUEST, payload: orderId });
    try {
        const response = await axios.get(sellerOrdersUrl(`/${encodeURIComponent(orderId)}`), {
            headers: { Authorization: `Bearer ${auth.token}` },
        });
        dispatch({ type: GET_SELLER_ORDER_DETAILS_SUCCESS, payload: response.data });
        return { success: true, data: response.data };
    } catch (error) {
        const err = toOrderError(error, "Failed to load order details.");
        dispatch({ type: GET_SELLER_ORDER_DETAILS_FAILURE, payload: err });
        return { success: false, error: err };
    }
};

async function mutateOrder(dispatch, orderId, request, successMessage) {
    const auth = requireSellerSession();
    if (auth.error) {
        return { success: false, error: auth.error };
    }

    dispatch({ type: UPDATE_SELLER_ORDER_REQUEST, payload: orderId });
    try {
        const response = await request({ Authorization: `Bearer ${auth.token}` });
        dispatch({ type: UPDATE_SELLER_ORDER_SUCCESS, payload: response.data });
        toast.success(successMessage);
        return { success: true, data: response.data };
    } catch (error) {
        const err = toOrderError(error, "Could not update the order. Please try again.");
        dispatch({ type: UPDATE_SELLER_ORDER_FAILURE, payload: err });
        return { success: false, error: err };
    }
}

export const updateSellerOrderStatus = (data) => async (dispatch) => {
    const { orderId, newStatus, remarks, successMessage } = data || {};
    return mutateOrder(
        dispatch,
        orderId,
        (headers) =>
            axios.patch(
                sellerOrdersUrl(`/${encodeURIComponent(orderId)}/status`),
                { newStatus, remarks: remarks?.trim() || undefined },
                { headers },
            ),
        successMessage || "Order status updated",
    );
};

export const cancelSellerOrder = (data) => async (dispatch) => {
    const { orderId, reason } = data || {};
    return mutateOrder(
        dispatch,
        orderId,
        (headers) =>
            axios.post(
                sellerOrdersUrl(`/${encodeURIComponent(orderId)}/cancel`),
                { reason: reason?.trim() },
                { headers },
            ),
        "Order cancelled",
    );
};
