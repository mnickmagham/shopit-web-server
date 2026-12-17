// Mock data — no admin API exists yet. Replace when the endpoints land.
export const mockStats = { orders: 3, products: 120, users: 8 };

// status keys must exist in STATUS_STYLES in PanelPanes.tsx
export const mockOrders = [
  { id: "1001", customer: "علی رضایی", total: "۱,۲۰۰,۰۰۰ تومان", status: "new" },
  { id: "1002", customer: "سارا محمدی", total: "۸۵۰,۰۰۰ تومان", status: "shipped" },
  { id: "1003", customer: "رضا کریمی", total: "۳,۴۰۰,۰۰۰ تومان", status: "done" },
];