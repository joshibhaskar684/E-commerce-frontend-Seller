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

const initialState = {
    // { content, pageno, pagesize, totalElements, totalPages } from /order/seller
    orders: null,
    ordersLoading: false,
    ordersError: null,

    stats: null,
    statsLoading: false,

    orderDetails: null,
    detailsLoading: false,
    detailsError: null,

    // Id of the order a status change or cancellation is in flight for
    updatingId: "",
};

// Updated orders come back without history when listed, so keep what we had
const mergeOrder = (previous, next) =>
    previous?.id === next?.id
        ? { ...previous, ...next, statusHistory: next.statusHistory ?? previous.statusHistory }
        : previous;

const orderReducer = (state = initialState, action) => {
    switch (action.type) {
        case GET_SELLER_ORDERS_REQUEST:
            return { ...state, ordersLoading: true, ordersError: null };
        case GET_SELLER_ORDERS_SUCCESS:
            return { ...state, ordersLoading: false, orders: action.payload };
        case GET_SELLER_ORDERS_FAILURE:
            return { ...state, ordersLoading: false, ordersError: action.payload };

        case GET_SELLER_ORDER_STATS_REQUEST:
            return { ...state, statsLoading: true };
        case GET_SELLER_ORDER_STATS_SUCCESS:
            return { ...state, statsLoading: false, stats: action.payload };
        case GET_SELLER_ORDER_STATS_FAILURE:
            return { ...state, statsLoading: false };

        case GET_SELLER_ORDER_DETAILS_REQUEST:
            return {
                ...state,
                detailsLoading: true,
                detailsError: null,
                // Never show the previous order while a different one loads
                orderDetails:
                    state.orderDetails?.id === action.payload ? state.orderDetails : null,
            };
        case GET_SELLER_ORDER_DETAILS_SUCCESS:
            return { ...state, detailsLoading: false, orderDetails: action.payload };
        case GET_SELLER_ORDER_DETAILS_FAILURE:
            return { ...state, detailsLoading: false, detailsError: action.payload };

        case UPDATE_SELLER_ORDER_REQUEST:
            return { ...state, updatingId: action.payload };
        case UPDATE_SELLER_ORDER_SUCCESS: {
            const updated = action.payload;
            return {
                ...state,
                updatingId: "",
                orderDetails: mergeOrder(state.orderDetails, updated),
                orders: state.orders
                    ? {
                          ...state.orders,
                          content: (state.orders.content || []).map((order) =>
                              mergeOrder(order, updated),
                          ),
                      }
                    : state.orders,
            };
        }
        case UPDATE_SELLER_ORDER_FAILURE:
            return { ...state, updatingId: "" };

        default:
            return state;
    }
};

export default orderReducer;
