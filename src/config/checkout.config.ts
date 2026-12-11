import type { CheckoutConfig } from "./schema";

// Cart drawer, checkout page and order success copy. Nothing is sent to the
// customer automatically, so no copy may promise an SMS or WhatsApp message.
export const checkoutConfig = {
  drawer: {
    title: "Your Cart",
    // {count}
    itemCount: { one: "{count} item", other: "{count} items" },
    remove: "Remove",
    unavailable: "No longer available. Remove it to continue.",
    soldOut: "Sold out. Remove it to continue.",
    // {count}
    onlyLeft: "Only {count} left. Lower the quantity to continue.",
    loadError: "We couldn't load your cart.",
    retry: "Try again",
    subtotal: "Subtotal",
    deliveryAtCheckout: "Delivery and payment are chosen at checkout.",
    checkout: { label: "Checkout", href: "/checkout" },
    continue: "Continue shopping",
    empty: {
      title: "Your cart is empty",
      text: "Find a scent you love and it will wait for you here.",
      cta: { label: "Shop all perfumes", href: "/shop" },
    },
  },

  freeDelivery: {
    // {amount}: what is still missing; {types}: the product types that
    // count (staff pick them at /admin/delivery), e.g. "decants".
    remaining: "Add {amount} more in {types} for FREE islandwide delivery",
    unlocked: "You unlocked FREE islandwide delivery!",
    // Nothing in the cart counts yet. {amount}: the minimum.
    noneCounted: "FREE islandwide delivery on {types} from {amount}",
  },

  page: {
    title: "Checkout",
    description: "Delivery details, delivery method and bank transfer.",
    breadcrumb: { cart: "Cart", details: "Details" },
    secure: "Secure checkout",
    empty: {
      title: "Your cart is empty",
      text: "Add a scent to your cart, then come back here to check out.",
      cta: { label: "Shop all perfumes", href: "/shop" },
    },
  },

  form: {
    contact: {
      title: "Contact information",
      text: "No account needed. We'll contact you about this order on WhatsApp.",
    },
    name: { label: "Full name", placeholder: "Your full name" },
    phone: { label: "Phone number", placeholder: "77 123 4567" },
    whatsappSame: "My WhatsApp number is the same as my phone number",
    whatsapp: { label: "WhatsApp number", placeholder: "77 123 4567" },
    email: { label: "Email (optional)", placeholder: "you@example.com" },
    address: { title: "Delivery address" },
    district: {
      label: "District",
      placeholder: "Type or select district",
      notInList: "Choose a district from the list",
    },
    city: { label: "City / town", placeholder: "e.g. Dehiwala" },
    street: { label: "Address", placeholder: "House no, street" },
    notes: {
      label: "Order notes (optional)",
      placeholder: "Landmark, best time to deliver…",
    },
    delivery: { title: "Delivery method" },
    payment: { title: "Payment method", required: "Choose a payment method" },
    // Saved in this browser only (`features/checkout/saved-details.ts`).
    remember: {
      label: "Save my details on this device for next time",
      filled: "We filled in your saved details.",
      forget: "Forget them",
    },
    terms: {
      text: "I have read and agree to the",
      terms: { label: "Terms & Conditions", href: "/terms" },
      and: "and",
      privacy: { label: "Privacy Policy", href: "/privacy" },
      required: "Please accept the terms to place your order",
    },
  },

  deliveryOptions: {
    courier: {
      label: "Courier delivery",
      // {days}
      text: "Island-wide delivery in {days}",
      textNoDistrict: "Island-wide delivery to your door",
    },
    flash: {
      label: "Flash delivery",
      badge: "Instant",
      // {hours}, {pickupArea}
      text: "Available {hours} · You book an Uber or PickMe to collect it from {pickupArea}",
      fee: "You pay the rider",
      // {district}
      unavailable: "Not available in {district}",
      pickDistrict: "Select your district to check",
    },
    pickup: {
      label: "Store pickup",
      badge: "Coming soon",
      text: "Collect your order from our store",
    },
  },

  // One entry per payment method (also used on the success page, Track Order
  // and the invoice PDF).
  paymentOptions: {
    cod: {
      label: "Cash on Delivery",
      text: "Pay the courier in cash when your order arrives",
    },
    bank_transfer: {
      label: "Direct bank transfer",
      text: "Transfer the total to our account, then upload the slip below.",
    },
  },

  // Flash riders are booked by the customer, so nobody collects the cash.
  codFlashNote: "Not available with Flash delivery",
  // {amount}: staff set it at /admin/delivery.
  codHandlingNote: "+ {amount} handling charges",

  bank: {
    bankName: "Bank",
    accountName: "Account name",
    accountNumber: "Account number",
    branch: "Branch",
    copy: "Copy",
    copied: "Copied",
    note: "We dispatch your order once the transfer is verified.",
  },

  slip: {
    label: "Payment slip",
    drop: "Upload your payment slip",
    hint: "Photo or screenshot (JPG, PNG, WebP) or PDF, up to 5 MB",
    change: "Change",
    remove: "Remove",
    preparing: "Preparing your slip…",
    required: "Upload your payment slip",
    invalid: "Use a JPG, PNG, WebP or PDF file",
    tooLarge: "This file is over 5 MB. Try a screenshot or a smaller photo.",
  },

  summary: {
    title: "Order summary",
    show: "Show order summary",
    hide: "Hide order summary",
    subtotal: "Subtotal",
    delivery: "Delivery",
    deliveryPending: "Select district",
    flash: "You arrange pickup",
    free: "FREE",
    handling: "Handling charges",
    total: "Total",
    savingsLabel: "Offer savings",
    // {amount}: what offers take off this order.
    savings: "You save {amount} with offers",
  },

  // {total}
  confirm: "Confirm order · {total}",
  placing: "Placing your order…",
  verifying: "Checking your browser…",
  backToCart: "Back to cart",
  footnote:
    "Your Order ID appears on the next page. Track it anytime with your phone number — no login.",

  errors: {
    INVALID_INPUT: "Please check your details and try again.",
    VARIANT_UNAVAILABLE:
      "An item in your cart is no longer available. Remove it to continue.",
    INSUFFICIENT_STOCK:
      "We don't have enough stock for an item. Lower the quantity to continue.",
    UNKNOWN_DISTRICT:
      "We can't deliver to that district online yet. Please order on WhatsApp.",
    DELIVERY_METHOD_UNAVAILABLE:
      "That delivery method isn't available for your district right now. Please choose another.",
    SLIP_REQUIRED: "Upload your payment slip to place the order.",
    SLIP_INVALID:
      "We couldn't read your payment slip. Upload a JPG, PNG, WebP or PDF up to 5 MB.",
    RATE_LIMITED:
      "Too many attempts. Please wait a few minutes and try again, or order on WhatsApp.",
    BOT_CHECK_FAILED:
      "We couldn't verify your browser. Please try again, or order on WhatsApp.",
    SERVER_ERROR:
      "Something went wrong. Please try again, or order on WhatsApp.",
  },

  success: {
    eyebrow: "Order placed",
    title: "Thank you for your order",
    orderId: "Order ID",
    total: "Total",
    payment: "Payment",
    items: "Items",
    saveNote:
      "Save your Order ID. You need it with your phone number to track the order.",
    delivery: "Delivery",
    flash: "Flash · you arrange the pickup",
    confirm: {
      title: "One last step",
      text: "Send your order to us on WhatsApp so we can confirm it. The message is ready, just tap send.",
      button: "Confirm order on WhatsApp",
    },
    verifyNote:
      "We'll confirm your order on WhatsApp and dispatch it once your bank transfer is verified.",
    // {total}
    codNote:
      "We'll confirm your order on WhatsApp. Please keep {total} ready for the courier.",
    help: "Ask us on WhatsApp",
    invoice: "Download invoice",
    track: "Track order",
    continue: "Continue shopping",
    // Shown when the page is opened without the checkout cookie (e.g. a
    // shared link): no order details, just the next steps.
    generic:
      "Your order is with us. Track it anytime with your Order ID and phone number.",
  },
} as const satisfies CheckoutConfig;
