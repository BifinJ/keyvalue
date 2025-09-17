"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "./context/UserContext";
import {
  ShoppingCart,
  DollarSign,
  // Removed unused icons: CreditCard, Clock, CheckCircle, XCircle
} from "lucide-react";

// --- Type Definitions ---
type MenuItem = {
  id: string;
  name: string;
  price: number;
  stock: number; // Consistent with Admin Dashboard and API
  imageUrl?: string;
};

type CartItem = {
  id: string; // MenuItem ID
  name: string;
  price: number;
  quantity: number;
};

type OrderItem = {
  id: string; // OrderItem ID
  quantity: number;
  item: MenuItem; // The actual MenuItem details
};

type Order = {
  id: string;
  userId: string;
  total: number;
  status: "PENDING" | 
  // "PREPARING" | 
  "READY"; // Aligned with your schema
  paymentType: "CASH" | "LOAN" | null; // This will be null until admin sets it
  amountPaid: number | null; // Explicitly null, not undefined
  balance: number | null; // Explicitly null, not undefined
  createdAt: string;
  items: OrderItem[];
};

// --- DashboardPage Component ---
export default function DashboardPage() {
  const router = useRouter();
  const { user } = useUser();

  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [initialLoading, setInitialLoading] = useState(true); // For initial page load
  const [isUpdatingData, setIsUpdatingData] = useState(false); // For ongoing polling/updates
  const [showOrderConfirmation, setShowOrderConfirmation] = useState(false);
  const [selectedPaymentType, setSelectedPaymentType] = useState<
    "CASH" | "LOAN"
  >("CASH");

  const totalCartPrice = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  // Redirect logic based on user role or if not logged in
  useEffect(() => {
    if (!user) return;
    if (!user.id) {
      router.push("/login");
    } else if (user.role === "ADMIN") {
      router.push("/admin");
    }
  }, [user, router]);

  // Function to fetch menu and user orders
  const fetchMenuAndOrders = async () => {
    if (!user?.id) return; // Ensure user ID is available before fetching

    setIsUpdatingData(true); // Indicate data fetching is in progress
    try {
      const [menuRes, ordersRes] = await Promise.all([
        fetch("/api/menu"),
        fetch(`/api/orders?userId=${user.id}`), // Fetch user's specific orders
      ]);

      if (!menuRes.ok) throw new Error(`Menu fetch failed: ${menuRes.status}`);
      const menuData: MenuItem[] = await menuRes.json();
      setMenu(menuData);

      if (!ordersRes.ok)
        throw new Error(`Orders fetch failed: ${ordersRes.status}`);
      const ordersData = await ordersRes.json();
      setUserOrders(ordersData.orders);
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
    } finally {
      setIsUpdatingData(false); // Data fetching complete
      setInitialLoading(false); // Initial load complete
    }
  };

  // Fetch menu and user orders initially and then periodically
  useEffect(() => {
    fetchMenuAndOrders(); // Initial fetch

    const interval = setInterval(fetchMenuAndOrders, 10000); // Poll every 10 sec

    return () => clearInterval(interval); // Cleanup on component unmount
  }, [user]); // Re-run if user changes or on component mount

  // Helper to determine if an order is considered paid (frontend inference)
  const isOrderPaid = (order: Order) => {
    return (
      order.paymentType === "LOAN" ||
      (order.paymentType === "CASH" &&
        order.balance !== null &&
        (order.balance as number) <= 0)
    );
  };

  // --- Cart Management Functions ---
  const addToCart = (item: MenuItem) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((cartItem) => cartItem.id === item.id);
      if (existingItem) {
        const currentStock = menu.find((m) => m.id === item.id)?.stock || 0;
        if (existingItem.quantity + 1 > currentStock) {
          console.warn(
            `Cannot add more "${item.name}". Only ${currentStock} available.`
          );
          // Optional: Display a non-blocking toast/message to the user
          return prevCart;
        }
        return prevCart.map((cartItem) =>
          cartItem.id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        );
      } else {
        if (item.stock === 0) {
          console.warn(`"${item.name}" is out of stock.`);
          // Optional: Display a non-blocking toast/message to the user
          return prevCart;
        }
        return [
          ...prevCart,
          { id: item.id, name: item.name, price: item.price, quantity: 1 },
        ];
      }
    });
  };

  const removeFromCart = (itemId: string) => {
    setCart((prevCart) =>
      prevCart
        .map((item) =>
          item.id === itemId ? { ...item, quantity: item.quantity - 1 } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  // --- Order Placement ---
  const handlePlaceOrder = async () => {
    if (cart.length === 0) {
      console.warn("Attempted to place an empty cart.");
      setShowOrderConfirmation(false);
      return;
    }
    if (!user?.id) {
      console.error("User not logged in when attempting to place order.");
      setShowOrderConfirmation(false);
      router.push("/login");
      return;
    }

    try {
      const orderItems = cart.map((item) => ({
        itemId: item.id,
        quantity: item.quantity,
      }));

      // Place the order (status will be PENDING by default on backend)
      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, items: orderItems }),
      });

      if (!orderRes.ok) {
        const errorData = await orderRes.json();
        console.error("Failed to place order:", errorData.error);
        throw new Error(errorData.error || "Failed to place order.");
      }

      console.log("Order placed successfully!");
      clearCart(); // Clear the local cart
      setShowOrderConfirmation(false); // Close confirmation modal

      // Manually trigger a data refresh to instantly update menu stock and user orders
      await fetchMenuAndOrders();
    } catch (error: any) {
      console.error("Order placement error:", error);
      // Optional: Display a non-blocking toast/message to the user
    }
  };

  if (!user || !user.id || user.role === "ADMIN") {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-700 bg-gray-100">
        <p className="text-lg font-semibold">Redirecting...</p>
      </div>
    );
  }

  if (initialLoading) {
    // Use initialLoading for the full page loading screen
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-700 bg-gray-100">
        <p className="text-lg font-semibold">Loading menu and your orders...</p>
      </div>
    );
  }

  const { setUser } = useUser();
  const handleLogout = () => {
    setUser(null); 
    router.push("/login"); 
  }
  
  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4 text-gray-900 flex">
      {/* Main Content Area (Menu & Orders) */}
      <div className="flex-1 max-w-4xl mx-auto pr-6">
        <div className=" flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold mb-8 text-center text-blue-700">
            User Dashboard
          </h1>
          <button className=" text-white bg-red-600 py-2 px-4 rounded" onClick={handleLogout}>Logout</button>
        </div>

        {/* Canteen Menu Section */}
        <section className="mb-10 bg-white p-6 rounded-xl shadow-lg">
          <h2 className="text-2xl font-semibold mb-6 text-gray-800 border-b pb-3">
            Available Menu
            {isUpdatingData && (
              <span className="text-sm text-gray-500 ml-3">(Updating...)</span>
            )}
          </h2>
          {menu.length === 0 ? (
            <p className="text-gray-600 text-center">
              No menu items available at the moment.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {menu.map((item) => (
                <div
                  key={item.id}
                  className={`p-4 border rounded-xl shadow-md bg-white transition-all duration-200 ${
                    item.stock <= 0 ? "opacity-60 grayscale" : "hover:shadow-lg"
                  }`}
                >
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-40 w-full object-cover rounded-lg mb-4 border border-gray-200"
                    />
                  )}
                  <h3 className="text-xl font-semibold text-gray-900">
                    {item.name}
                  </h3>
                  <p className="text-gray-700 mb-2">₹{item.price.toFixed(2)}</p>
                  <p
                    className={`text-sm font-medium ${
                      item.stock > 0 ? "text-green-600" : "text-red-600"
                    }`}
                  >
                    {item.stock > 0
                      ? `In Stock (${item.stock})`
                      : "Out of Stock"}
                  </p>
                  <button
                    onClick={() => addToCart(item)}
                    disabled={item.stock <= 0}
                    className={`mt-4 w-full py-2 rounded-md font-semibold transition-colors ${
                      item.stock <= 0
                        ? "bg-gray-400 text-gray-700 cursor-not-allowed"
                        : "bg-blue-600 text-white hover:bg-blue-700"
                    }`}
                  >
                    {item.stock <= 0 ? "Unavailable" : "Add to Cart"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Your Orders Section */}
        <section className="bg-white p-6 rounded-xl shadow-lg">
          <h2 className="text-2xl font-semibold mb-6 text-gray-800 border-b pb-3">
            Your Recent Orders
            {isUpdatingData && (
              <span className="text-sm text-gray-500 ml-3">(Updating...)</span>
            )}
          </h2>
          {userOrders.length === 0 ? (
            <p className="text-gray-600 text-center">
              You haven't placed any orders yet.
            </p>
          ) : (
            <div className="space-y-4">
              {userOrders.map((order) => (
                <div
                  key={order.id}
                  className="border border-gray-200 p-4 rounded-md shadow-sm bg-gray-50"
                >
                  <div className="flex justify-between items-center mb-2">
                    <p className="font-semibold text-lg">
                      Order #{order.id.substring(0, 8)}
                    </p>
                    <p
                      className={`px-3 py-1 rounded-full text-sm font-medium ${
                        isOrderPaid(order)
                          ? "bg-green-100 text-green-800"
                          : order.status === "READY"
                          ? "bg-purple-100 text-purple-800"
                          // : order.status === "PREPARING"
                          // ? "bg-yellow-100 text-yellow-800"
                          : "bg-blue-100 text-blue-800" // PENDING
                      }`}
                    >
                      {/* Display "PAID" if inferred from payment status, otherwise actual status */}
                      {isOrderPaid(order) ? "PAID" : order.status}
                    </p>
                  </div>
                  <p className="text-gray-700 text-sm mb-1">
                    Placed on: {new Date(order.createdAt).toLocaleString()}
                  </p>
                  <p className="font-bold text-lg mb-2">
                    Total: ₹{order.total.toFixed(2)}
                  </p>
                  <p className="text-gray-600 text-sm">
                    Payment: {order.paymentType || "Pending"}
                    {/* Safely check for order.amountPaid and order.balance before calling toFixed */}
                    {order.paymentType === "CASH" &&
                      order.amountPaid !== null &&
                      ` (Paid: ₹${order.amountPaid.toFixed(2)}, Balance: ₹${
                        order.balance !== null
                          ? order.balance.toFixed(2)
                          : "N/A"
                      })`}
                  </p>
                  <div className="mt-3">
                    <h4 className="font-medium text-gray-800">Items:</h4>
                    <ul className="list-disc list-inside text-sm text-gray-600">
                      {order.items.map((orderItem) => (
                        <li key={orderItem.id}>
                          {orderItem.item.name} x {orderItem.quantity} (₹
                          {(orderItem.item.price * orderItem.quantity).toFixed(
                            2
                          )}
                          )
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Cart & Checkout Sidebar */}
      <div className="w-80 bg-white p-6 rounded-xl shadow-lg sticky top-6 self-start">
        <h2 className="text-2xl font-semibold mb-6 text-gray-800 border-b pb-3 flex items-center">
          <ShoppingCart size={24} className="mr-2" /> Your Cart
        </h2>

        {cart.length === 0 ? (
          <p className="text-gray-600 text-center">Your cart is empty.</p>
        ) : (
          <>
            <ul className="mb-4 space-y-3">
              {cart.map((item) => (
                <li
                  key={item.id}
                  className="flex justify-between items-center bg-gray-50 p-3 rounded-md"
                >
                  <div>
                    <p className="font-medium text-gray-800">{item.name}</p>
                    <p className="text-sm text-gray-600">
                      ₹{item.price.toFixed(2)} x {item.quantity}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="text-red-500 hover:text-red-700 p-1"
                    >
                      -
                    </button>
                    <span className="font-bold">{item.quantity}</span>
                    <button
                      onClick={() =>
                        addToCart(menu.find((m) => m.id === item.id)!)
                      } // Find actual menu item to check stock
                      className="text-green-500 hover:text-green-700 p-1"
                    >
                      +
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t pt-4 mt-4">
              <p className="text-xl font-bold text-gray-900 flex justify-between items-center">
                <span>Total:</span> <span>₹{totalCartPrice.toFixed(2)}</span>
              </p>
              <button
                onClick={() => setShowOrderConfirmation(true)}
                className="mt-6 w-full py-3 bg-green-600 text-white rounded-md font-semibold text-lg hover:bg-green-700 transition-colors flex items-center justify-center"
              >
                <DollarSign size={20} className="mr-2" /> Checkout
              </button>
              <button
                onClick={clearCart}
                className="mt-3 w-full py-2 bg-gray-200 text-gray-800 rounded-md font-semibold hover:bg-gray-300 transition-colors"
              >
                Clear Cart
              </button>
            </div>
          </>
        )}
      </div>

      {/* Order Confirmation Modal */}
      {showOrderConfirmation && (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-md p-6">
            <h2 className="text-2xl font-bold mb-4 text-gray-800">
              Confirm Your Order
            </h2>
            <div className="mb-4">
              <h3 className="font-semibold text-lg mb-2">Order Summary:</h3>
              <ul className="list-disc list-inside text-gray-700 mb-2">
                {cart.map((item) => (
                  <li key={item.id}>
                    {item.name} x {item.quantity} (₹
                    {(item.price * item.quantity).toFixed(2)})
                  </li>
                ))}
              </ul>
              <p className="text-xl font-bold text-gray-900">
                Total: ₹{totalCartPrice.toFixed(2)}
              </p>
            </div>

            <div className="mb-6">
              <h3 className="font-semibold text-lg mb-2">Payment Method:</h3>
              <div className="flex space-x-4">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    value="CASH"
                    checked={selectedPaymentType === "CASH"}
                    onChange={() => setSelectedPaymentType("CASH")}
                    className="form-radio text-blue-600"
                  />
                  <span className="ml-2 text-gray-800">
                    Cash (Pay at counter)
                  </span>
                </label>
                <label className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    value="LOAN"
                    checked={selectedPaymentType === "LOAN"}
                    onChange={() => setSelectedPaymentType("LOAN")}
                    className="form-radio text-blue-600"
                  />
                  <span className="ml-2 text-gray-800">Loan</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowOrderConfirmation(false)}
                className="px-5 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handlePlaceOrder}
                className="px-5 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                Place Order
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
