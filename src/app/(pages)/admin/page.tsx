"use client";

import React, { useState, useEffect, FC } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/app/context/UserContext"; // Adjust path as needed
import { Maximize2, Plus, X, Search, ChevronDown } from "lucide-react"; // Added Search for student selection

// --- Interfaces ---
interface User {
  id: string;
  name: string;
  role: string;
  username: string; // Assuming username exists for display
}

interface OrderItemDetails {
  id: string;
  quantity: number;
  item: {
    id: string;
    name: string;
    price: number;
    stock: number;
  };
}

interface Order {
  id: string;
  user: { id: string; name: string };
  items: OrderItemDetails[];
  status: "PENDING" | 
  // "PREPARING" | 
  "READY";
  total: number;
  paymentType: "CASH" | null; // Only CASH option now
  amountPaid: number | null;
  balance: number | null;
  createdAt: string;
}

interface MenuItem {
  id: string;
  name: string;
  price: number;
  stock: number;
}

// Loan interface for dummy data purposes
interface Loan {
  id: string;
  user: { id: string; name: string };
  amount: number; // Original loan amount
  paid: number; // Amount repaid so far
  cleared: boolean; // Is the loan fully cleared
  orderId: string | null;
}

interface Revenue {
  cash: number;
  // Note: 'loan' field is omitted from revenue here as per previous request to remove loan functionality
}

// --- Reusable UI Components ---

const ExpandIcon: FC = () => (
  <Maximize2 className="text-blue-500 hover:text-blue-700 transition-colors duration-200" />
);

interface MenuItemFormProps {
  initialData?: MenuItem | null;
  onSubmit: (data: { name: string; price: number; stock: number }) => void;
  onCancel: () => void;
  isEditMode: boolean;
}

const MenuItemForm: FC<MenuItemFormProps> = ({
  initialData,
  onSubmit,
  onCancel,
  isEditMode,
}) => {
  const [name, setName] = useState(initialData?.name || "");
  const [price, setPrice] = useState(initialData?.price.toString() || "");
  const [stock, setStock] = useState(initialData?.stock || 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      name,
      price: Number(price),
      stock: Number(stock),
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-4 bg-gray-50 rounded-lg shadow-inner mt-4"
    >
      <h3 className="text-lg font-semibold mb-3">
        {isEditMode ? "Edit Menu Item" : "Add New Menu Item"}
      </h3>
      <div className="mb-3">
        <label
          htmlFor="name"
          className="block text-sm font-medium text-gray-700"
        >
          Name
        </label>
        <input
          type="text"
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
          required
        />
      </div>
      <div className="mb-3">
        <label
          htmlFor="price"
          className="block text-sm font-medium text-gray-700"
        >
          Price (₹)
        </label>
        <input
          type="text"
          id="price"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
          required
        />
      </div>
      <div className="mb-4">
        <label
          htmlFor="stock"
          className="block text-sm font-medium text-gray-700"
        >
          Available Stock
        </label>
        <input
          type="number"
          id="stock"
          value={stock}
          onChange={(e) => setStock(Number(e.target.value))}
          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
          min="0"
          required
        />
      </div>
      <div className="flex justify-end space-x-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
        >
          {isEditMode ? "Update Item" : "Add Item"}
        </button>
      </div>
    </form>
  );
};

// --- Modals ---

// Full Menu Modal
interface FullMenuModalProps {
  menuItems: MenuItem[];
  onClose: () => void;
  onAddItem: (data: {
    name: string;
    price: number;
    stock: number;
  }) => Promise<void>;
  onUpdateItem: (
    id: string,
    data: { name: string; price: number; stock: number }
  ) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
}

const FullMenuModal: FC<FullMenuModalProps> = ({
  menuItems,
  onClose,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
}) => {
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState<MenuItem | null>(null);

  const handleFormSubmit = async (data: {
    name: string;
    price: number;
    stock: number;
  }) => {
    if (editingMenuItem) {
      await onUpdateItem(editingMenuItem.id, data);
      setEditingMenuItem(null);
    } else {
      await onAddItem(data);
    }
    setIsAddingItem(false);
  };

  const handleFormCancel = () => {
    setIsAddingItem(false);
    setEditingMenuItem(null);
  };

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-lg w-full max-w-4xl h-[90vh] flex flex-col">
        <div className="flex justify-between items-center p-4 border-b">
          <h2 className="text-2xl font-bold text-gray-800">
            Complete Menu Management
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors"
          >
            <X size={28} />
          </button>
        </div>

        <div className="p-6 flex-grow overflow-y-auto">
          <div className="flex justify-end mb-4">
            <button
              onClick={() => {
                setIsAddingItem(true);
                setEditingMenuItem(null);
              }}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              <Plus size={20} className="mr-2" /> Add New Item
            </button>
          </div>

          {(isAddingItem || editingMenuItem) && (
            <MenuItemForm
              initialData={editingMenuItem}
              onSubmit={handleFormSubmit}
              onCancel={handleFormCancel}
              isEditMode={!!editingMenuItem}
            />
          )}

          <h3 className="text-xl font-semibold mt-6 mb-4">
            Current Menu Items
          </h3>
          {menuItems.length === 0 ? (
            <p className="text-gray-600">No menu items available.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {menuItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-gray-50 p-4 rounded-lg shadow-sm border border-gray-200"
                >
                  <h4 className="text-lg font-bold text-gray-800">
                    {item.name}
                  </h4>
                  <p className="text-gray-700">
                    Price: ₹{item.price.toFixed(2)}
                  </p>
                  <p className="text-gray-700">Stock: {item.stock}</p>
                  <div className="mt-3 flex space-x-2">
                    <button
                      onClick={() => {
                        setEditingMenuItem(item);
                        setIsAddingItem(true);
                      }}
                      className="px-3 py-1 bg-yellow-500 text-white text-sm rounded-md hover:bg-yellow-600 transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        if (
                          window.confirm(
                            `Are you sure you want to delete "${item.name}"?`
                          )
                        ) {
                          onDeleteItem(item.id);
                        }
                      }}
                      className="px-3 py-1 bg-red-500 text-white text-sm rounded-md hover:bg-red-600 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Full Orders Modal
interface FullOrdersModalProps {
  orders: Order[];
  onClose: () => void;
  onUpdateStatus: (
    orderId: string,
    status: "PENDING" | 
    // "PREPARING" | 
    "READY"
  ) => Promise<void>;
  onMarkPaid: (
    orderId: string,
    amount: number,
    paymentType: "CASH"
  ) => Promise<void>;
  adminId: string;
}

const FullOrdersModal: FC<FullOrdersModalProps> = ({
  orders,
  onClose,
  onUpdateStatus,
  onMarkPaid,
  adminId,
}) => {
  const [activeTab, setActiveTab] = useState("pending");

  const isOrderPaid = (order: Order) => {
    return (
      order.paymentType === "CASH" &&
      order.balance !== null &&
      (order.balance as number) <= 0
    );
  };

  const pendingOrders = orders.filter(
    (o) => !isOrderPaid(o) && o.status === "PENDING"
  );
  // const preparingOrders = orders.filter(
  //   (o) => !isOrderPaid(o) && o.status === "PREPARING"
  // );
  const completedUnpaidOrders = orders.filter(
    (o) => o.status === "READY" && !isOrderPaid(o)
  );
  const allOrdersSorted = [...orders].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const renderOrderList = (
    orderList: Order[],
    showPaymentActions: boolean = false
  ) => {
    if (orderList.length === 0) {
      return (
        <p className="text-gray-600 text-center mt-4">
          No orders in this category.
        </p>
      );
    }
    return (
      <div className="space-y-4 mt-4">
        {orderList.map((order: Order) => (
          <div
            key={order.id}
            className="border border-gray-200 p-4 rounded-md shadow-sm bg-gray-50"
          >
            <p className="font-semibold text-lg">
              Order #{order.id.substring(0, 8)} by {order.user.name}
            </p>
            <p className="text-sm text-gray-600">
              Placed on: {new Date(order.createdAt).toLocaleString()}
            </p>
            <p className="text-gray-700">
              <strong>Status:</strong>{" "}
              <span
                className={`px-2 py-0.5 rounded text-xs font-semibold ${
                  isOrderPaid(order)
                    ? "bg-green-100 text-green-800"
                    : order.status === "READY"
                    ? "bg-purple-100 text-purple-800"
                    // : order.status === "PREPARING"
                    // ? "bg-yellow-100 text-yellow-800"
                    : "bg-blue-100 text-blue-800"
                }`}
              >
                {isOrderPaid(order) ? "PAID" : order.status}
              </span>
            </p>
            <p className="font-bold text-lg mb-2">
              Total: ₹{order.total.toFixed(2)}
            </p>
            <p className="text-gray-600 text-sm">
              Payment Type: {order.paymentType || "Not Set"}
              {order.paymentType === "CASH" &&
                order.amountPaid !== null &&
                ` (Paid: ₹${order.amountPaid.toFixed(2)}, Balance: ₹${
                  order.balance !== null ? order.balance.toFixed(2) : "N/A"
                })`}
            </p>
            <div className="mt-3">
              <h4 className="font-medium text-gray-800">Items:</h4>
              <ul className="list-disc list-inside text-sm text-gray-600">
                {order.items.map((orderItem) => (
                  <li key={orderItem.id}>
                    {orderItem.item.name} x {orderItem.quantity} (₹
                    {(orderItem.item.price * orderItem.quantity).toFixed(2)})
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {!isOrderPaid(order) && (
                <>
                  {/* {order.status === "PENDING" && (
                    <button
                      onClick={() => onUpdateStatus(order.id, "PREPARING")}
                      className="px-3 py-1 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 text-sm"
                    >
                      Mark Preparing
                    </button>
                  )} */}
                  {(order.status === "PENDING" 
                    // || order.status === "PREPARING"
                  ) && (
                    <button
                      onClick={() => onUpdateStatus(order.id, "READY")}
                      className="px-3 py-1 bg-orange-600 text-white rounded-md hover:bg-orange-700 text-sm"
                    >
                      Mark Ready
                    </button>
                  )}
                </>
              )}

              {showPaymentActions &&
                order.status === "READY" &&
                !isOrderPaid(order) && (
                  <div className="flex items-center mt-2 w-full">
                    <input
                      type="number"
                      placeholder="Amount Paid (Cash)"
                      className="border border-gray-300 rounded-md p-1 w-32 focus:ring-blue-500 focus:border-blue-500"
                      id={`pay-${order.id}`}
                      min="0"
                      defaultValue={order.total}
                    />
                    <button
                      onClick={() =>
                        onMarkPaid(
                          order.id,
                          Number(
                            (
                              document.getElementById(
                                `pay-${order.id}`
                              ) as HTMLInputElement
                            ).value
                          ),
                          "CASH"
                        )
                      }
                      className="ml-2 px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                    >
                      Mark Cash Paid
                    </button>
                  </div>
                )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-lg w-full max-w-6xl h-[90vh] flex flex-col">
        <div className="flex justify-between items-center p-4 border-b">
          <h2 className="text-2xl font-bold text-gray-800">Order Management</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors"
          >
            <X size={28} />
          </button>
        </div>

        <div className="flex-grow flex flex-col p-6 overflow-hidden">
          <div className="flex border-b mb-4">
            <button
              className={`py-2 px-4 text-lg font-medium ${
                activeTab === "pending"
                  ? "border-b-2 border-blue-600 text-blue-600"
                  : "text-gray-600 hover:text-blue-500"
              }`}
              onClick={() => setActiveTab("pending")}
            >
              Pending ({pendingOrders.length})
            </button>
            {/* <button
              className={`py-2 px-4 text-lg font-medium ${
                activeTab === "preparing"
                  ? "border-b-2 border-blue-600 text-blue-600"
                  : "text-gray-600 hover:text-blue-500"
              }`}
              onClick={() => setActiveTab("preparing")}
            >
              Preparing ({preparingOrders.length})
            </button> */}
            <button
              className={`py-2 px-4 text-lg font-medium ${
                activeTab === "unpaid"
                  ? "border-b-2 border-blue-600 text-blue-600"
                  : "text-gray-600 hover:text-blue-500"
              }`}
              onClick={() => setActiveTab("unpaid")}
            >
              Unpaid Ready ({completedUnpaidOrders.length})
            </button>
            <button
              className={`py-2 px-4 text-lg font-medium ${
                activeTab === "all"
                  ? "border-b-2 border-blue-600 text-blue-600"
                  : "text-gray-600 hover:text-blue-500"
              }`}
              onClick={() => setActiveTab("all")}
            >
              All Orders ({allOrdersSorted.length})
            </button>
          </div>

          <div className="flex-grow overflow-y-auto pr-2">
            {activeTab === "pending" && renderOrderList(pendingOrders, false)}
            {/* {activeTab === "preparing" &&
              renderOrderList(preparingOrders, false)} */}
            {activeTab === "unpaid" &&
              renderOrderList(completedUnpaidOrders, true)}
            {activeTab === "all" && renderOrderList(allOrdersSorted, false)}
          </div>
        </div>
      </div>
    </div>
  );
};

// Full Loans Modal (Dummy)
interface FullLoansModalProps {
  loanData: Loan[]; // Will hold dummy data or empty array
  onClose: () => void;
  onRepayLoan: (loanId: string, amount: number) => Promise<void>; // Stubbed out
  adminId: string;
}

const FullLoansModal: FC<FullLoansModalProps> = ({
  loanData,
  onClose,
  onRepayLoan,
  adminId,
}) => {
  const [repaymentAmount, setRepaymentAmount] = useState<{
    [key: string]: number;
  }>({});

  const handleAmountChange = (loanId: string, value: string) => {
    setRepaymentAmount((prev) => ({
      ...prev,
      [loanId]: Number(value) || 0,
    }));
  };

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-lg w-full max-w-3xl h-[80vh] flex flex-col">
        <div className="flex justify-between items-center p-4 border-b">
          <h2 className="text-2xl font-bold text-gray-800">
            Loan Management (Display Only)
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors"
          >
            <X size={28} />
          </button>
        </div>

        <div className="p-6 flex-grow overflow-y-auto">
          {loanData.length === 0 ? (
            <p className="text-gray-600 text-center">
              No outstanding loans to display (dummy data).
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {loanData.map((loan: Loan) => {
                const outstanding = loan.amount - loan.paid;
                if (outstanding <= 0 && loan.cleared) return null;

                return (
                  <div
                    key={loan.id}
                    className="border border-gray-200 p-4 rounded-md shadow-sm bg-gray-50"
                  >
                    <p className="font-semibold text-lg">{loan.user.name}</p>
                    <p className="text-gray-700">
                      Original Loan: ₹{loan.amount.toFixed(2)}
                    </p>
                    <p className="text-gray-700">
                      Amount Paid: ₹{loan.paid.toFixed(2)}
                    </p>
                    <p className="text-gray-800 font-bold">
                      Outstanding: ₹{outstanding.toFixed(2)}
                    </p>
                    {loan.orderId && (
                      <p className="text-sm text-gray-500">
                        Related Order: #{loan.orderId.substring(0, 8)}
                      </p>
                    )}
                    <div className="flex items-center mt-3">
                      <input
                        type="number"
                        placeholder="Amount to Repay (Dummy)"
                        className="border border-gray-300 rounded-md p-1 w-32 focus:ring-blue-500 focus:border-blue-500"
                        value={repaymentAmount[loan.id] || ""}
                        onChange={(e) =>
                          handleAmountChange(loan.id, e.target.value)
                        }
                        min="0"
                        max={outstanding}
                      />
                      <button
                        onClick={() => {
                          console.log(
                            `[DUMMY ACTION] Recording repayment of ₹${
                              repaymentAmount[loan.id]
                            } for loan ${loan.id} (user: ${loan.user.name})`
                          );
                          setRepaymentAmount((prev) => {
                            const newAmounts = { ...prev };
                            delete newAmounts[loan.id];
                            return newAmounts;
                          });
                        }}
                        disabled={
                          !repaymentAmount[loan.id] ||
                          repaymentAmount[loan.id] <= 0 ||
                          repaymentAmount[loan.id] > outstanding
                        }
                        className="ml-2 px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm disabled:bg-gray-400 disabled:cursor-not-allowed"
                      >
                        Record Repayment (Dummy)
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface AdminCartItem {
  id: string; // MenuItem ID
  name: string;
  price: number;
  quantity: number;
  availableStock: number; // To track current stock for admin
}

interface TakeOrderInHandModalProps {
  adminId: string;
  onClose: () => void;
  onOrderPlaced: () => void; // Callback to refresh data after order
  menuItems: MenuItem[];
}

const TakeOrderInHandModal: FC<TakeOrderInHandModalProps> = ({
  adminId,
  onClose,
  onOrderPlaced,
  menuItems,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [students, setStudents] = useState<User[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<User | null>(null);
  const [adminCart, setAdminCart] = useState<AdminCartItem[]>([]);
  const [isSearchingStudents, setIsSearchingStudents] = useState(false);

  const totalAdminCartPrice = adminCart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  // Fetch students based on search term
  useEffect(() => {
    const fetchStudents = async () => {
      if (searchTerm.length < 3) {
        setStudents([]);
        return;
      }
      setIsSearchingStudents(true);
      try {
        // This assumes you have a /api/users endpoint for searching users by role
        const res = await fetch(`/api/users?search=${searchTerm}&role=STUDENT`);
        if (!res.ok) throw new Error("Failed to fetch students");
        const data = await res.json();
        setStudents(data.users || []);
      } catch (error) {
        console.error("Error fetching students:", error);
        setStudents([]);
      } finally {
        setIsSearchingStudents(false);
      }
    };
    const handler = setTimeout(() => {
      fetchStudents();
    }, 300); // Debounce search to reduce API calls
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const addMenuItemToAdminCart = (item: MenuItem) => {
    setAdminCart((prevCart) => {
      const existingItem = prevCart.find((cartItem) => cartItem.id === item.id);
      if (existingItem) {
        if (existingItem.quantity + 1 > item.stock) {
          console.warn(
            `Cannot add more "${item.name}". Only ${item.stock} available.`
          );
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
          return prevCart;
        }
        return [
          ...prevCart,
          {
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: 1,
            availableStock: item.stock,
          },
        ];
      }
    });
  };

  const removeMenuItemFromAdminCart = (itemId: string) => {
    setAdminCart((prevCart) =>
      prevCart
        .map((item) =>
          item.id === itemId ? { ...item, quantity: item.quantity - 1 } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handlePlaceAdminOrder = async () => {
    if (!selectedStudent) {
      console.warn("Please select a student for this order.");
      return;
    }
    if (adminCart.length === 0) {
      console.warn("Cart is empty for this order.");
      return;
    }

    try {
      const orderItems = adminCart.map((item) => ({
        itemId: item.id,
        quantity: item.quantity,
      }));

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminId: adminId,
          studentId: selectedStudent.id,
          items: orderItems,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error("Failed to place admin order:", errorData.error);
        throw new Error(errorData.error || "Failed to place order.");
      }

      console.log(
        `Admin placed order successfully for ${selectedStudent.name}!`
      );
      onOrderPlaced();
      onClose();
    } catch (error: any) {
      console.error("Error placing admin order:", error);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-lg w-full max-w-4xl h-[90vh] flex flex-col">
        <div className="flex justify-between items-center p-4 border-b">
          <h2 className="text-2xl font-bold text-gray-800">
            Take New Order
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors"
          >
            <X size={28} />
          </button>
        </div>

        <div className="p-6 flex-grow overflow-y-auto">
          {/* Step 1: Select Student */}
          <section className="mb-6 pb-4 border-b">
            <h3 className="text-xl font-semibold mb-3">1. Select Student</h3>
            {!selectedStudent ? (
              <>
                <div className="relative mb-3">
                  <input
                    type="text"
                    placeholder="Search student by name or email..."
                    className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <Search
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    size={20}
                  />
                  {isSearchingStudents && searchTerm.length >= 3 && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                      Searching...
                    </span>
                  )}
                </div>
                {searchTerm.length >= 3 && students.length > 0 && (
                  <ul className="bg-white border border-gray-200 rounded-md shadow-lg max-h-40 overflow-y-auto">
                    {students.map((student) => (
                      <li
                        key={student.id}
                        className="p-3 hover:bg-blue-50 cursor-pointer border-b last:border-b-0"
                        onClick={() => {
                          setSelectedStudent(student);
                          setSearchTerm("");
                          setStudents([]);
                        }}
                      >
                        <p className="font-medium text-gray-800">
                          {student.name}
                        </p>
                        <p className="text-sm text-gray-600">
                          {student.username}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
                {searchTerm.length >= 3 &&
                  !isSearchingStudents &&
                  students.length === 0 && (
                    <p className="text-gray-500 text-sm text-center">
                      No students found matching "{searchTerm}"
                    </p>
                  )}
              </>
            ) : (
              <div className="bg-blue-50 border border-blue-200 p-3 rounded-md flex justify-between items-center">
                <div>
                  <p className="font-semibold text-blue-800">
                    Selected Student:
                  </p>
                  <p className="text-blue-700">
                    {selectedStudent.name} ({selectedStudent.username})
                  </p>
                </div>
                <button
                  onClick={() => setSelectedStudent(null)}
                  className="text-red-500 hover:text-red-700"
                >
                  Change
                </button>
              </div>
            )}
          </section>

          {/* Step 2: Add Menu Items */}
          <section className="mb-6 pb-4 border-b">
            <h3 className="text-xl font-semibold mb-3">2. Add Menu Items</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {menuItems.length === 0 ? (
                <p className="text-gray-600 col-span-full text-center">
                  No menu items available.
                </p>
              ) : (
                menuItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 border rounded-md bg-gray-50 flex justify-between items-center"
                  >
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-gray-600">
                        ₹{item.price.toFixed(2)}
                      </p>
                      <p
                        className={`text-xs ${
                          item.stock > 0 ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {item.stock > 0
                          ? `Stock: ${item.stock}`
                          : "Out of Stock"}
                      </p>
                    </div>
                    <button
                      onClick={() => addMenuItemToAdminCart(item)}
                      disabled={item.stock <= 0}
                      className="px-3 py-1 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed"
                    >
                      Add
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Step 3: Review Cart & Place Order */}
          <section>
            <h3 className="text-xl font-semibold mb-3">3. Review Order</h3>
            {adminCart.length === 0 ? (
              <p className="text-gray-600 text-center">
                No items added to order yet.
              </p>
            ) : (
              <>
                <ul className="mb-4 space-y-2">
                  {adminCart.map((item) => (
                    <li
                      key={item.id}
                      className="flex justify-between items-center bg-white p-3 rounded-md shadow-sm"
                    >
                      <div>
                        <p className="font-medium">{item.name}</p>
                        <p className="text-sm text-gray-600">
                          ₹{item.price.toFixed(2)} x {item.quantity}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => removeMenuItemFromAdminCart(item.id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          -
                        </button>
                        <span className="font-bold">{item.quantity}</span>
                        <button
                          onClick={() =>
                            addMenuItemToAdminCart(
                              menuItems.find((m) => m.id === item.id)!
                            )
                          }
                          className="text-green-500 hover:text-green-700"
                        >
                          +
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="text-lg font-bold text-gray-900 flex justify-between items-center mt-4">
                  <span>Total:</span>{" "}
                  <span>₹{totalAdminCartPrice.toFixed(2)}</span>
                </p>
                <button
                  onClick={handlePlaceAdminOrder}
                  disabled={!selectedStudent || adminCart.length === 0}
                  className="mt-6 w-full py-3 bg-green-600 text-white rounded-md font-semibold text-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  Place Order for{" "}
                  {selectedStudent ? selectedStudent.name : "Student"}
                </button>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default function AdminDashboard() {
  const { user } = useUser();
  const router = useRouter();

  const [ordersData, setOrdersData] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  // LoanData state re-introduced with dummy data
  const [loanData, setLoanData] = useState<Loan[]>([
    {
      id: "dummy_loan_1",
      user: { id: "dummy_user_1", name: "Alice Loaner" },
      amount: 500,
      paid: 150,
      cleared: false,
      orderId: "dummy_order_A",
    },
    {
      id: "dummy_loan_2",
      user: { id: "dummy_user_2", name: "Bob Borrower" },
      amount: 200,
      paid: 200,
      cleared: true,
      orderId: "dummy_order_B",
    },
    {
      id: "dummy_loan_3",
      user: { id: "dummy_user_3", name: "Charlie Credit" },
      amount: 350,
      paid: 0,
      cleared: false,
      orderId: "dummy_order_C",
    },
  ]);
  const [revenue, setRevenue] = useState<Revenue>({ cash: 0 });
  const [loading, setLoading] = useState(true);

  // States for all modals
  const [showFullMenuModal, setShowFullMenuModal] = useState(false);
  const [showFullOrdersModal, setShowFullOrdersModal] = useState(false);
  const [showFullLoansModal, setShowFullLoansModal] = useState(false);
  const [showTakeOrderModal, setShowTakeOrderModal] = useState(false); // State for the new modal

  // Redirect logic based on user role
  useEffect(() => {
    if (!user) return;
    if (!user.id) {
      router.push("/login");
    } else if (user.role !== "ADMIN") {
      router.push("/");
    }
  }, [user, router]);

  // Function to fetch all dashboard data (no loan API calls for real data)
  const fetchData = async () => {
    if (!user || user.role !== "ADMIN") {
      setLoading(false);
      return;
    }

    try {
      const [ordersRes, menuRes, revenueRes] = await Promise.all([
        fetch(`/api/orders?userId=${user.id}`),
        fetch("/api/menu"),
        // No fetch for real loans data; loanData state uses dummy data
        fetch("/api/admin/revenue"), // Assuming this API only returns cash revenue now
      ]);

      const orders: Order[] = (await ordersRes.json()).orders;
      setOrdersData(orders);

      const menu: MenuItem[] = await menuRes.json();
      setMenuItems(menu);

      const rev: Revenue = await revenueRes.json();
      setRevenue(rev);
    } catch (err) {
      console.error("Error fetching admin data:", err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch all dashboard data initially and then periodically
  useEffect(() => {
    fetchData();

    const interval = setInterval(fetchData, 10000);

    return () => clearInterval(interval);
  }, [user]);

  // Function to refresh specific data (no loan API calls for real data)
  const refetchSpecificData = async (
    type: "orders" | "menu" | "revenue" // No 'loans' option as it's dummy data
  ) => {
    if (!user || user.role !== "ADMIN") return;

    try {
      if (type === "orders") {
        const ordersRes = await fetch(`/api/orders?userId=${user.id}`);
        const orders: Order[] = (await ordersRes.json()).orders;
        setOrdersData(orders);
      } else if (type === "menu") {
        const menuRes = await fetch("/api/menu");
        const menu: MenuItem[] = await menuRes.json();
        setMenuItems(menu);
      } else if (type === "revenue") {
        const revenueRes = await fetch("/api/admin/revenue");
        const rev: Revenue = await revenueRes.json();
        setRevenue(rev);
      }
    } catch (err) {
      console.error(`Error refetching ${type} data:`, err);
    }
  };

  // --- Order Action Handlers ---
  const handleMarkPaid = async (
    orderId: string,
    amount: number,
    paymentType: "CASH"
  ) => {
    try {
      const response = await fetch("/api/orders/payment", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id,
          orderId,
          paymentType,
          amountPaid: amount,
        }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error || `HTTP error! status: ${response.status}`
        );
      }
      console.log(
        `Order ${orderId.substring(
          0,
          8
        )} marked as ${paymentType} paid successfully!`
      );
      await refetchSpecificData("orders");
      await refetchSpecificData("revenue");
    } catch (error: any) {
      console.error("Failed to mark order as paid:", error);
    }
  };

  const handleUpdateStatus = async (
    orderId: string,
    status: "PENDING" | 
    // "PREPARING" | 
    "READY"
  ) => {
    try {
      const response = await fetch("/api/orders/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user?.id, orderId, newStatus: status }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error || `HTTP error! status: ${response.status}`
        );
      }
      console.log(
        `Order ${orderId.substring(0, 8)} status updated to ${status}!`
      );
      await refetchSpecificData("orders");
    } catch (error: any) {
      console.error("Failed to update order status:", error);
    }
  };

  // Dummy handleRepayLoan function for the dummy Loan Panel
  const handleRepayLoan = async (loanId: string, amount: number) => {
    console.log(
      `[DUMMY ACTION] Admin user ${
        user?.name || "Unknown"
      } attempting to record repayment of ₹${amount} for loan ID ${loanId}`
    );
    // No actual API call will be made here.
    // Simulating state change for visual feedback on dummy data:
    setLoanData((prevLoans) =>
      prevLoans.map((loan) => {
        if (loan.id === loanId) {
          const newPaid = loan.paid + amount;
          return {
            ...loan,
            paid: newPaid,
            cleared: newPaid >= loan.amount,
          };
        }
        return loan;
      })
    );
  };

  // Menu Item Management Handlers
  const handleAddItem = async (data: {
    name: string;
    price: number;
    stock: number;
  }) => {
    try {
      const response = await fetch("/api/menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, userId: user?.id }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error || `HTTP error! status: ${response.status}`
        );
      }
      console.log("Menu item added successfully!");
      await refetchSpecificData("menu");
    } catch (error: any) {
      console.error("Failed to add menu item:", error);
    }
  };
  const handleUpdateItem = async (
    id: string,
    data: { name: string; price: number; stock: number }
  ) => {
    try {
      const response = await fetch(`/api/menu/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, userId: user?.id }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error || `HTTP error! status: ${response.status}`
        );
      }
      console.log("Menu item updated successfully!");
      await refetchSpecificData("menu");
    } catch (error: any) {
      console.error("Failed to update menu item:", error);
    }
  };
  const handleDeleteItem = async (id: string) => {
    try {
      const response = await fetch(`/api/menu/${id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user?.id }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error || `HTTP error! status: ${response.status}`
        );
      }
      console.log("Menu item deleted successfully!");
      await refetchSpecificData("menu");
    } catch (error: any) {
      console.error("Failed to delete menu item:", error);
    }
  };

  const isOrderPaid = (order: Order) => {
    return (
      order.paymentType === "CASH" &&
      order.balance !== null &&
      (order.balance as number) <= 0
    );
  };

  const { setUser } = useUser();
  const handleLogout = () => {
    setUser(null);
    router.push("/login");
  };

  // --- Conditional Rendering for Loading/Unauthorized ---
  if (!user || user.role !== "ADMIN") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 text-gray-800">
        <p className="text-lg font-semibold">Redirecting...</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 text-gray-800">
        <p className="text-lg font-semibold">Loading dashboard data...</p>
      </div>
    );
  }

  // --- Main Admin Dashboard JSX ---
  return (
    <div className="min-h-screen bg-gray-100 p-6 text-gray-900">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">
          Welcome, {user.name} 
          {/* <span onClick={}><ChevronDown /></span> */}
        </h1>
        <button
          className=" text-white bg-red-600 py-2 px-4 rounded"
          onClick={handleLogout}
        >
          Logout
        </button>

        {/* Button to open Take Order modal */}
        <button
          onClick={() => setShowTakeOrderModal(true)}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md font-semibold hover:bg-blue-700 transition-colors"
        >
          <Plus size={20} className="mr-2" /> Take New Order
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Orders Panel */}
        <div className="bg-white p-4 rounded-xl shadow">
          <div
            className="flex justify-between items-center cursor-pointer"
            onClick={() => setShowFullOrdersModal(true)}
          >
            <h2 className="text-xl font-semibold">Orders Panel</h2>
            <ExpandIcon />
          </div>
          <div className="mt-2 text-gray-600">
            <p>
              {
                ordersData.filter(
                  (o) =>
                    !isOrderPaid(o) &&
                    o.status !== "READY" 
                    // && o.status !== "PREPARING"
                ).length
              }{" "}
              pending orders
            </p>
            <p>
              {
                ordersData.filter(
                  (o) => o.status === "READY" && !isOrderPaid(o)
                ).length
              }{" "}
              unpaid ready orders
            </p>
          </div>
        </div>

        {/* Menu Items Panel */}
        <div className="bg-white p-4 rounded-xl shadow">
          <div
            className="flex justify-between items-center cursor-pointer"
            onClick={() => setShowFullMenuModal(true)}
          >
            <h2 className="text-xl font-semibold">Menu Items</h2>
            <ExpandIcon />
          </div>
          <div className="mt-2">
            {menuItems.length === 0 ? (
              <p className="text-gray-600">No menu items available.</p>
            ) : (
              <ul className="text-base space-y-1">
                {menuItems.map((item: MenuItem) => (
                  <li key={item.id} className="text-gray-700">
                    {item.name}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Loan Panel (Dummy) */}
        <div className="bg-white p-4 rounded-xl shadow">
          <div
            className="flex justify-between items-center cursor-pointer"
            onClick={() => setShowFullLoansModal(true)}
          >
            <h2 className="text-xl font-semibold">Loan Panel (Dummy)</h2>
            <ExpandIcon />
          </div>
          <p className="mt-2 text-gray-600">
            {loanData.filter((loan) => loan.amount - loan.paid > 0).length}{" "}
            users with outstanding loans (static data)
          </p>
          <p className="text-gray-600">
            Total Outstanding Loan Amount: ₹
            {loanData
              .reduce((sum, loan) => sum + (loan.amount - loan.paid), 0)
              .toFixed(2)}{" "}
            (static)
          </p>
        </div>

        {/* Revenue Summary */}
        <div className="bg-white p-4 rounded-xl shadow">
          <h2 className="text-xl font-semibold mb-2">Total Revenue</h2>
          <p className="text-gray-700">
            <strong>Cash:</strong> ₹{revenue.cash.toFixed(2)}
          </p>
          <p className="text-gray-800 font-bold mt-2">
            <strong>Total:</strong> ₹{revenue.cash.toFixed(2)}
          </p>
        </div>
      </div>

      {/* --- Modals Rendered Conditionally --- */}
      {showFullMenuModal && (
        <FullMenuModal
          menuItems={menuItems}
          onClose={() => setShowFullMenuModal(false)}
          onAddItem={handleAddItem}
          onUpdateItem={handleUpdateItem}
          onDeleteItem={handleDeleteItem}
        />
      )}

      {showFullOrdersModal && (
        <FullOrdersModal
          orders={ordersData}
          onClose={() => setShowFullOrdersModal(false)}
          onUpdateStatus={handleUpdateStatus}
          onMarkPaid={handleMarkPaid}
          adminId={user.id}
        />
      )}

      {showFullLoansModal && (
        <FullLoansModal
          loanData={loanData}
          onClose={() => setShowFullLoansModal(false)}
          onRepayLoan={handleRepayLoan}
          adminId={user.id}
        />
      )}

      {/* Take Order Modal */}
      {showTakeOrderModal && (
        <TakeOrderInHandModal
          adminId={user.id}
          onClose={() => setShowTakeOrderModal(false)}
          onOrderPlaced={async () => {
            // After an order is placed, refresh core dashboard data
            await refetchSpecificData("orders");
            await refetchSpecificData("menu"); // Stock might have changed
          }}
          menuItems={menuItems} // Pass available menu items
        />
      )}
    </div>
  );
}
