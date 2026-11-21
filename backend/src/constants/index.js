export const ROLES = ['admin', 'manager', 'stylist', 'cashier', 'customer'];
export const STAFF_ROLES = ['admin', 'manager', 'stylist', 'cashier'];

// Permission map (server-side RBAC). Admin has everything.
export const PERMISSIONS = {
  'products:write': ['admin', 'manager'],
  'inventory:manage': ['admin', 'manager'],
  'orders:manage': ['admin', 'manager', 'cashier'],
  'pos:sell': ['admin', 'manager', 'cashier'],
  'bookings:manage': ['admin', 'manager', 'stylist', 'cashier'],
  'services:write': ['admin', 'manager'],
  'clients:read': ['admin', 'manager', 'stylist', 'cashier'],
  'staff:manage': ['admin'],
  'finance:read': ['admin', 'manager'],
  'dashboard:read': ['admin', 'manager', 'stylist', 'cashier'],
};

export const ORDER_STATUS = ['pending', 'paid', 'packed', 'shipped', 'delivered', 'completed', 'cancelled'];
export const BOOKING_STATUS = ['booked', 'checked_in', 'in_service', 'completed', 'cancelled', 'no_show'];
export const PAYMENT_METHODS = ['card', 'cash', 'cod', 'wallet'];
export const PRODUCT_CATEGORIES = ['Hair', 'Skin', 'Nails', 'Body', 'Tools', 'Gifts'];
export const SERVICE_CATEGORIES = ['Hair', 'Colour', 'Skin', 'Nails', 'Spa'];
export const EXPENSE_CATEGORIES = ['Rent', 'Salaries', 'Supplies', 'Utilities', 'Marketing', 'Other'];
