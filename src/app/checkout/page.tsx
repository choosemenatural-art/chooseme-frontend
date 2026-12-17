"use client";

import { API_BASE, warnFetchFailed } from "../../lib/api";
import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import axios from "axios";
import { Check, CreditCard, ShieldCheck, MapPin, X, Banknote } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useToast } from "../../context/ToastContext";

export default function CheckoutPage() {
  const { cartItems, clearCart } = useCart();
  const { showToast } = useToast();
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [newAddressForm, setNewAddressForm] = useState({
    street: "",
    city: "",
    state: "",
    zip: "",
    country: "India",
  });
  const [addressErrors, setAddressErrors] = useState<Record<string, string>>({});


  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"razorpay" | "cod">("razorpay");
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  useEffect(() => {
    const fetchAddresses = async () => {
      try {
        const userStr = localStorage.getItem("chooseme_user");
        if (!userStr) return;
        const { token } = JSON.parse(userStr);
        if (!token) return;

        const baseUrl = API_BASE;
        const API_URL = `${baseUrl}/api`;
        const res = await axios.get(`${API_URL}/v1/users/addresses`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.data.success && res.data.data) {
          const mappedAddresses = res.data.data.map((addr: any) => ({
            id: addr._id,
            name: addr.city?.toLowerCase() || 'Address',
            line1: `${addr.street ? addr.street + ", " : ""}${addr.state?.toLowerCase() || ''}`,
            line2: addr.zipCode,
            raw: addr,
          }));
          setAddresses(mappedAddresses);
          if (mappedAddresses.length > 0) {
            setSelectedAddressId(mappedAddresses[0].id);
          }
        }
      } catch (err) {
        warnFetchFailed("addresses", err);
      }
    };
    fetchAddresses();
  }, []);

  const validateAddressForm = () => {
    const errors: Record<string, string> = {};
    if (!newAddressForm.city.trim()) errors.city = "City is required.";
    if (!newAddressForm.state.trim()) errors.state = "State is required.";
    if (!newAddressForm.zip.trim()) errors.zip = "ZIP code is required.";
    else if (!/^\d{5,6}$/.test(newAddressForm.zip.trim())) errors.zip = "Enter a valid 5-6 digit ZIP code.";
    if (newAddressForm.street.trim() && newAddressForm.street.trim().length < 3) errors.street = "Street must be at least 3 characters.";
    setAddressErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveAddress = async () => {
    if (!validateAddressForm()) return;
    setIsSavingAddress(true);

    try {
      const userStr = localStorage.getItem("chooseme_user");
      if (!userStr) {
        showToast("Please login to save your address.", "warning");
        setIsSavingAddress(false);
        return;
      }

      const { token } = JSON.parse(userStr);
      const baseUrl = API_BASE;
      const API_URL = `${baseUrl}/api`;

      const payload = {
        street: newAddressForm.street,
        city: newAddressForm.city,
        state: newAddressForm.state,
        zipCode: newAddressForm.zip,
        country: newAddressForm.country
      };

      const res = await axios.post(`${API_URL}/v1/users/addresses`, payload, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (res.data.success) {
        const newAddrs = res.data.data;
        const mappedAddresses = newAddrs.map((addr: any) => ({
          id: addr._id,
          name: addr.city?.toLowerCase() || 'Address',
          line1: `${addr.street ? addr.street + ", " : ""}${addr.state?.toLowerCase() || ''}`,
          line2: addr.zipCode,
          raw: addr,
        }));
        setAddresses(mappedAddresses);
        if (mappedAddresses.length > 0) {
          setSelectedAddressId(mappedAddresses[mappedAddresses.length - 1].id);
        }
        setIsAddressModalOpen(false);
        setNewAddressForm({ street: "", city: "", state: "", zip: "", country: "India" });
        setAddressErrors({});
      } else {
        showToast(res.data.message || "Failed to save address", "error");
      }
    } catch (err: any) {
      console.error(err);
      showToast(err.response?.data?.message || "Error saving address", "error");
    } finally {
      setIsSavingAddress(false);
    }
  };

  const subtotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const shipping = 0;
  const total = subtotal + shipping;


  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleCheckout = async () => {
    if (!selectedAddressId) {
      showToast("Please select a shipping address.", "warning");
      return;
    }

    if (cartItems.length === 0) {
      showToast("Your cart is empty.", "warning");
      return;
    }

    try {
      const userStr = localStorage.getItem("chooseme_user");
      if (!userStr) {
        showToast("Please login to proceed.", "warning");
        return;
      }
      const currentUser = JSON.parse(userStr);
      const { token } = currentUser;

      const baseUrl = API_BASE;
      const API_URL = `${baseUrl}/api`;

      const selectedAddress = addresses.find(a => a.id === selectedAddressId);

      // Format items for backend
      const orderItems = cartItems.map(item => ({
        product: item.id,
        quantity: item.quantity,
        price: item.price,
        size: item.size,
      }));

      const raw = selectedAddress?.raw || {};
      const orderShippingAddress = {
        street: raw.street || raw.city || '',
        city: raw.city || '',
        state: raw.state || '',
        zipCode: raw.zipCode || '',
        country: raw.country || "India"
      };

      if (paymentMethod === "cod") {
        setIsPlacingOrder(true);
        try {
          const codRes = await axios.post(`${API_URL}/v1/payments/cod`, {
            items: orderItems,
            shippingAddress: orderShippingAddress,
          }, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (codRes.data.success) {
            clearCart();
            window.location.href = "/order-success";
            return;
          }
          showToast(codRes.data.message || "Could not place your order.", "error");
        } finally {
          setIsPlacingOrder(false);
        }
        return;
      }

      // Call backend to create Razorpay order only (no DB save yet)
      const createOrderRes = await axios.post(`${API_URL}/v1/payments/create-order`, {
        items: orderItems
      }, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!createOrderRes.data.success) {
        showToast("Failed to create order.", "error");
        return;
      }

      const { razorpayOrder, key_id } = createOrderRes.data.data;

      const isLoaded = await loadRazorpayScript();
      if (!isLoaded) {
        showToast("Razorpay SDK failed to load. Are you online?", "error");
        return;
      }

      const options = {
        key: key_id || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_test_YourTestKey", // Use backend key first to guarantee match
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        name: "Choose me natural soap",
        description: "Order Payment",
        order_id: razorpayOrder.id,
        handler: async function (response: any) {
          setIsVerifyingPayment(true);
          try {
            // Verify payment
            const verifyRes = await axios.post(`${API_URL}/v1/payments/verify`, {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              // Pass order details so backend saves to DB
              items: orderItems,
              shippingAddress: orderShippingAddress,
              subtotal,
              shippingFee: shipping,
              total,
            }, {
              headers: { 'Authorization': `Bearer ${token}` }
            });

            if (verifyRes.data.success) {
              clearCart();
              window.location.href = "/order-success";
            } else {
              setIsVerifyingPayment(false);
              window.location.href = "/order-failure";
            }
          } catch (err) {
            console.error(err);
            setIsVerifyingPayment(false);
            window.location.href = "/order-failure";
          }
        },
        prefill: {
          name: currentUser.name || "",
          email: currentUser.email || "",
          contact: currentUser.phone || ""
        },
        theme: {
          color: "#073419" // brand-800; Razorpay needs a literal hex
        }
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', function (response: any) {
        window.location.href = "/order-failure";
      });
      rzp.open();

    } catch (err: any) {
      console.error(err);
      setIsVerifyingPayment(false);
      showToast(err.response?.data?.message || "An error occurred during checkout.", "error");
    }
  };

  if (isVerifyingPayment) {
    return (
      <div className="flex-1 bg-cream flex flex-col items-center justify-center">
        <div className="w-16 h-16 border-4 border-ink-200 border-t-brand-900 rounded-full animate-spin mb-6"></div>
        <h2 className="font-sans font-bold text-2xl text-ink-900 mb-2">Verifying Payment</h2>
        <p className="text-ink-500">Please wait while we confirm your order. Do not close this window.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-cream pt-24 pb-16">
      <div className="max-w-7xl mx-auto px-6 md:px-12 lg:px-20 pt-8">

        {/* Main Title */}
        <h1 className="font-sans font-bold text-3xl md:text-4xl text-ink-900 mb-12">
          Secure Checkout
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-start">

          {/* ── Left Column (Steps) ── */}
          <div className="lg:col-span-8 flex flex-col gap-12">

            {/* Step 1: SHIPPING DESTINATION */}
            <div className="flex flex-col gap-6">
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-brand-900 text-white flex items-center justify-center text-sm font-bold flex-shrink-0 mt-1">
                  1
                </div>
                <h2 className="font-serif font-normal text-[clamp(2rem,5vw,3rem)] text-brand-900 text-left w-full leading-[1.1]">
                  Shipping<br />Destination
                </h2>
              </div>

              <div className="flex flex-col sm:flex-row flex-wrap gap-6 ml-0 sm:ml-12 mt-4">
                {addresses.map((addr) => {
                  const isSelected = selectedAddressId === addr.id;
                  return (
                    <button
                      key={addr.id}
                      onClick={() => setSelectedAddressId(addr.id)}
                      className={`relative border rounded-2xl sm:rounded-[2rem] p-6 sm:p-8 w-full max-w-sm bg-cream text-left transition-colors ${isSelected ? "border-ink-300" : "border-ink-200 hover:border-ink-300"
                        }`}
                    >
                      {isSelected && (
                        <div className="absolute -top-3 right-8 w-6 h-6 bg-brand-900 text-white rounded-full flex items-center justify-center border-4 border-cream box-content">
                          <Check size={12} strokeWidth={4} />
                        </div>
                      )}
                      <div className="flex items-start gap-3">
                        <MapPin size={20} className="text-ink-500 flex-shrink-0 mt-1" />
                        <div>
                          <p className="font-sans font-bold text-ink-900 mb-2">{addr.name}</p>
                          <p className="font-sans text-ink-500 leading-relaxed text-sm">
                            {addr.line1}<br />
                            {addr.line2}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}

                {/* New Address Button */}
                <button
                  onClick={() => setIsAddressModalOpen(true)}
                  className="border border-ink-200 rounded-2xl sm:rounded-[2rem] p-6 sm:p-8 w-full sm:w-40 flex flex-col items-center justify-center gap-2 bg-cream hover:bg-ink-50 transition-colors text-ink-900 font-bold text-sm"
                >
                  <span className="text-xl font-normal">+</span>
                  <span className="text-center">New<br />Address</span>
                </button>
              </div>
            </div>

            {/* Step 2: PAYMENT METHOD */}
            <div className="flex flex-col gap-6">
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-brand-900 text-white flex items-center justify-center text-sm font-bold flex-shrink-0 mt-1">
                  2
                </div>
                <h2 className="font-serif font-normal text-[clamp(2rem,5vw,3rem)] text-brand-900 text-left w-full leading-[1.1]">
                  Payment<br />Method
                </h2>
              </div>

              <div role="radiogroup" aria-label="Payment method" className="flex flex-col sm:flex-row flex-wrap gap-6 ml-0 sm:ml-12 mt-4">
                {([
                  { id: "razorpay", icon: CreditCard, title: "Pay Online", note: "UPI, cards, net banking via Razorpay" },
                  { id: "cod", icon: Banknote, title: "Cash on Delivery", note: "Pay in cash when your order arrives" },
                ] as const).map(({ id, icon: Icon, title, note }) => {
                  const isSelected = paymentMethod === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setPaymentMethod(id)}
                      className={`relative border rounded-2xl sm:rounded-[2rem] p-6 sm:p-8 w-full max-w-sm bg-cream text-left transition-colors ${isSelected ? "border-ink-300" : "border-ink-200 hover:border-ink-300"}`}
                    >
                      {isSelected && (
                        <div className="absolute -top-3 right-8 w-6 h-6 bg-brand-900 text-white rounded-full flex items-center justify-center border-4 border-cream box-content">
                          <Check size={12} strokeWidth={4} />
                        </div>
                      )}
                      <div className="flex items-start gap-3">
                        <Icon size={20} className="text-ink-500 flex-shrink-0 mt-1" />
                        <div>
                          <p className="font-sans font-bold text-ink-900 mb-2">{title}</p>
                          <p className="font-sans text-ink-500 leading-relaxed text-sm">{note}</p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

          </div>

          {/* ── Right Column (Order Bag) ── */}
          <div className="lg:col-span-4 bg-cream p-8 rounded-3xl shadow-sm border border-ink-100 sticky top-32">
            <h2 className="font-sans font-bold text-xl text-ink-900 mb-8">Order Bag</h2>

            {/* Cart Items List */}
            <div className="flex flex-col gap-6 mb-8 max-h-[400px] overflow-y-auto pr-2">
              {cartItems.length === 0 ? (
                <p className="text-ink-500 font-sans text-sm">Your order bag is empty.</p>
              ) : (
                cartItems.map((item) => (
                  <div key={item.id} className="flex gap-4">
                    <div className="relative w-16 h-20 bg-ink-50 rounded-lg overflow-hidden flex-shrink-0 border border-ink-100">
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                      <div className="absolute top-0 right-0 bg-brand-900 text-white text-[10px] font-bold w-4 h-4 flex items-center justify-center rounded-bl-lg">
                        {item.quantity}
                      </div>
                    </div>
                    <div className="flex flex-col flex-1">
                      <h3 className="font-sans font-bold text-sm text-ink-900 leading-snug line-clamp-2 pr-4">
                        {item.name}
                      </h3>
                      {item.size && (
                        <p className="font-sans text-xs text-ink-500 mt-1">
                          {item.size}
                        </p>
                      )}
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-sans font-bold text-sm text-ink-900">
                        {item.currency}{item.price * item.quantity}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-4 mb-6">
              <div className="flex justify-between items-center text-ink-500 font-sans text-sm">
                <span>Subtotal</span>
                <span className="text-ink-900">₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-ink-500 font-sans text-sm">
                <span>Shipping</span>
                <span>
                  <span className="text-brand-600 font-bold tracking-wide">Free</span>
                </span>
              </div>
            </div>

            <div className="h-px border-t border-dashed border-ink-200 mb-6" />

            <div className="flex justify-between items-end mb-8">
              <span className="font-sans font-bold text-lg text-ink-900">Total</span>
              <span className="font-sans font-black text-2xl text-ink-900">₹{total.toFixed(2)}</span>
            </div>

            <button
              onClick={handleCheckout}
              disabled={isPlacingOrder}
              className="w-full bg-brand-600 text-white font-bold text-base py-4 sm:py-5 rounded-xl hover:bg-brand-700 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 mb-4 disabled:opacity-50"
            >
              {paymentMethod === "cod" ? (isPlacingOrder ? "Placing Order..." : "Place Order (Cash on Delivery)") : "Secure Checkout"}
            </button>

            <div className="flex items-center justify-center gap-2 text-ink-400">
              <ShieldCheck size={14} />
              <p className="font-sans text-[10px] uppercase tracking-widest">
                256-bit SSL Secured Connection
              </p>
            </div>
          </div>

        </div>
      </div>

      {/* ── New Address Modal ── */}
      {isAddressModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-ink-900/40 backdrop-blur-sm"
            onClick={() => setIsAddressModalOpen(false)}
          />
          <div className="relative bg-cream rounded-[2rem] w-full max-w-lg shadow-xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between p-6 sm:p-8 border-b border-ink-100">
              <h2 className="font-serif font-normal text-2xl text-ink-900">
                New Shipping Address
              </h2>
              <button
                onClick={() => setIsAddressModalOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-ink-100 text-ink-500 hover:bg-ink-200 transition-colors focus:outline-none"
              >
                <X size={16} />
              </button>
            </div>

            {/* Form */}
            <div className="p-6 sm:p-8 flex flex-col gap-5">
              <div>
                <label className="block font-sans font-bold text-sm text-ink-700 mb-2">Street Address</label>
                <input
                  type="text"
                  value={newAddressForm.street}
                  onChange={(e) => { setNewAddressForm({ ...newAddressForm, street: e.target.value }); setAddressErrors(prev => ({ ...prev, street: '' })); }}
                  placeholder="e.g. 123 Luxury Lane"
                  className={`w-full border rounded-xl px-4 py-3 text-base text-ink-900 focus:outline-none focus:border-brand-500 placeholder:text-ink-400 ${addressErrors.street ? 'border-red-400 ring-1 ring-red-400' : 'border-ink-200'}`}
                />
                {addressErrors.street && <p className="text-red-500 text-xs mt-1.5 font-medium">{addressErrors.street}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block font-sans font-bold text-sm text-ink-700 mb-2">City <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={newAddressForm.city}
                    onChange={(e) => { setNewAddressForm({ ...newAddressForm, city: e.target.value }); setAddressErrors(prev => ({ ...prev, city: '' })); }}
                    placeholder="Mumbai"
                    className={`w-full border rounded-xl px-4 py-3 text-base text-ink-900 focus:outline-none focus:border-brand-500 placeholder:text-ink-400 ${addressErrors.city ? 'border-red-400 ring-1 ring-red-400' : 'border-ink-200'}`}
                  />
                  {addressErrors.city && <p className="text-red-500 text-xs mt-1.5 font-medium">{addressErrors.city}</p>}
                </div>
                <div>
                  <label className="block font-sans font-bold text-sm text-ink-700 mb-2">State <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={newAddressForm.state}
                    onChange={(e) => { setNewAddressForm({ ...newAddressForm, state: e.target.value }); setAddressErrors(prev => ({ ...prev, state: '' })); }}
                    placeholder="Maharashtra"
                    className={`w-full border rounded-xl px-4 py-3 text-base text-ink-900 focus:outline-none focus:border-brand-500 placeholder:text-ink-400 ${addressErrors.state ? 'border-red-400 ring-1 ring-red-400' : 'border-ink-200'}`}
                  />
                  {addressErrors.state && <p className="text-red-500 text-xs mt-1.5 font-medium">{addressErrors.state}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block font-sans font-bold text-sm text-ink-700 mb-2">ZIP Code <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={newAddressForm.zip}
                    onChange={(e) => { setNewAddressForm({ ...newAddressForm, zip: e.target.value }); setAddressErrors(prev => ({ ...prev, zip: '' })); }}
                    placeholder="123456"
                    className={`w-full border rounded-xl px-4 py-3 text-base text-ink-900 focus:outline-none focus:border-brand-500 placeholder:text-ink-400 ${addressErrors.zip ? 'border-red-400 ring-1 ring-red-400' : 'border-ink-200'}`}
                  />
                  {addressErrors.zip && <p className="text-red-500 text-xs mt-1.5 font-medium">{addressErrors.zip}</p>}
                </div>
                <div>
                  <label className="block font-sans font-bold text-sm text-ink-700 mb-2">Country</label>
                  <input
                    type="text"
                    value={newAddressForm.country}
                    onChange={(e) => setNewAddressForm({ ...newAddressForm, country: e.target.value })}
                    placeholder="India"
                    className="w-full border border-ink-200 rounded-xl px-4 py-3 text-base text-ink-900 focus:outline-none focus:border-brand-500 placeholder:text-ink-400"
                  />
                </div>
              </div>

              <button
                onClick={handleSaveAddress}
                disabled={isSavingAddress}
                className="w-full bg-brand-600 text-white font-bold text-base py-4 rounded-xl mt-4 hover:bg-brand-700 transition-colors focus:outline-none disabled:opacity-50"
              >
                {isSavingAddress ? "Saving..." : "Save & Deliver Here"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
