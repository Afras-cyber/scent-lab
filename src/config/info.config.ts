import type { InfoConfig } from "./schema";

// Footer help pages: /delivery-returns, /faq and /about. Drafts written from
// what the site already says (terms, checkout, home page); the client should
// check them, especially "About" and "Authenticity". Tokens filled in by the
// pages: {business}, {site}, {whatsapp}, {colombo} and {other} (delivery
// estimates), {decantSize} and {decantDetail} (the decant badge).
export const infoConfig = {
  eyebrow: "Help",
  whatsappCta: {
    title: "Still have a question?",
    text: "Message us on WhatsApp at {whatsapp} and we'll help you choose, order or sort out a problem.",
    button: "Chat on WhatsApp",
    message: "Hello AYAD,\nI have a question.",
  },

  delivery: {
    title: "Delivery & Returns",
    description:
      "Delivery fees and times for every district in Sri Lanka, how to pay, and what to do if an item arrives damaged.",
    intro:
      "We deliver island-wide from our shop in Sri Lanka. Here is what delivery costs, how long it takes and what happens if something goes wrong.",
    highlights: {
      courier: {
        title: "Island-wide courier",
        text: "Colombo {colombo}, other districts {other} after dispatch.",
      },
      // {amount}: the free delivery minimum staff set at /admin/delivery;
      // {types}: the product types that count towards it, e.g. "decants".
      free: {
        title: "Free delivery from {amount}",
        text: "Courier orders ship free once the {types} in them reach the minimum. Anything else in the same order rides free too.",
      },
      flash: {
        title: "Flash delivery",
        text: "Book an Uber or PickMe rider to collect from {area}, {hours}.",
      },
    },
    fees: {
      title: "Delivery fees by district",
      text: "The fee for your district is added at checkout. Free delivery applies to courier orders only.",
      district: "District",
      fee: "Courier fee",
      time: "Delivery time",
      flash: "Flash",
      free: "Free",
      flashYes: "Available",
      flashNo: "—",
    },
    sections: [
      {
        id: "flash",
        title: "Flash delivery",
        paragraphs: [
          "Where Flash delivery is offered, you book an Uber or PickMe rider to collect your order from our pickup area during the pickup hours shown at checkout. You pay the rider directly, and Flash orders have no delivery fee from us.",
          "Flash orders are paid by bank transfer. Once we hand the parcel to your rider, the delivery is between you and the ride service.",
        ],
      },
      {
        id: "payment",
        title: "Paying for your order",
        paragraphs: [
          "Cash on Delivery: pay the courier the order total in cash when the parcel arrives. It is available for courier orders, not Flash.",
          "Bank transfer: transfer the total to the account shown at checkout and upload the slip with your order. We dispatch once the transfer reaches our account.",
        ],
      },
      {
        id: "tracking",
        title: "Tracking your order",
        paragraphs: [
          "Your Order ID is on the confirmation page. Enter it with your phone number on Track Order to see where your order is. You don't need an account.",
        ],
        link: { label: "Track your order", href: "/track-order" },
      },
      {
        id: "returns",
        title: "Returns & refunds",
        paragraphs: [
          "Check your parcel when it arrives. If a bottle is damaged, leaking or not what you ordered, message us on WhatsApp at {whatsapp} within 48 hours of delivery with your Order ID and a photo, and we will replace it.",
          "For hygiene reasons we can't take back perfumes or attars that have been opened or used, unless they arrived damaged or wrong.",
          "If we have to cancel an order, for example because an item is out of stock, we refund everything you paid to your bank account.",
        ],
        link: { label: "Read the full terms", href: "/terms" },
      },
    ],
  },

  faq: {
    title: "Frequently asked questions",
    description:
      "Answers about ordering, payment, delivery, our perfumes and returns at AYAD.",
    intro:
      "Quick answers to what customers ask us most. Can't find yours? Message us on WhatsApp.",
    topics: "Topics",
    groups: [
      {
        id: "ordering",
        title: "Ordering",
        items: [
          {
            q: "Do I need an account to order?",
            a: "No. Add perfumes to your cart and check out with your name, phone number and address. You get an Order ID on the confirmation page.",
          },
          {
            q: "How do I know my order went through?",
            a: "You see a confirmation page with your Order ID. Tap “Confirm order on WhatsApp” there to send us the details, and we confirm your order in the chat.",
          },
          {
            q: "Can I order on WhatsApp instead?",
            a: "Ordering on the website is quickest: add to cart and check out. If you need help choosing or ordering, message us on WhatsApp and we will help.",
          },
          {
            q: "How do I track my order?",
            a: "Go to Track Order and enter your Order ID with the phone number you used at checkout.",
            link: { label: "Track your order", href: "/track-order" },
          },
        ],
      },
      {
        id: "payment",
        title: "Payment",
        items: [
          {
            q: "How can I pay?",
            a: "Cash on Delivery (pay the courier when the parcel arrives) or direct bank transfer. Card payments aren't available yet.",
          },
          {
            q: "How does bank transfer work?",
            a: "Transfer the order total to the account shown at checkout, then upload a photo or PDF of the slip with your order. We dispatch once the money reaches our account.",
          },
          {
            q: "Can I get an invoice or receipt?",
            a: "Yes. Track Order has download links for your invoice, and for the receipt once your payment is recorded.",
          },
        ],
      },
      {
        id: "delivery",
        title: "Delivery",
        items: [
          {
            q: "How long does delivery take?",
            a: "Colombo usually takes {colombo} and other districts {other} after dispatch. Holidays and bad weather can add time.",
          },
          {
            q: "How much is delivery?",
            a: "It depends on your district, and the fee is shown at checkout before you order. When free delivery is running, courier orders whose decants reach the minimum ship free, together with anything else in the order.",
            link: { label: "See fees by district", href: "/delivery-returns" },
          },
          {
            q: "What is Flash delivery?",
            a: "In some districts you can book an Uber or PickMe rider to collect your order from us during pickup hours. You pay the rider directly. Flash orders are paid by bank transfer.",
          },
        ],
      },
      {
        id: "products",
        title: "Our perfumes",
        items: [
          {
            q: "Are your perfumes authentic?",
            a: "Yes. Our oils and perfumes are what their labels say, with real, concentrated notes.",
            link: { label: "About authenticity", href: "/about#authenticity" },
          },
          {
            q: "How long does the scent last?",
            a: "Most of our perfumes last 8 to 12 hours on skin. Many product pages show how long that scent lasts and how far it projects.",
          },
          {
            q: "Can I try a scent before buying a full bottle?",
            a: "Yes. Perfumes marked “{decantSize}” are decants: {decantDetail} of the same perfume, a good way to try it first.",
          },
          {
            q: "Do scents vary between batches?",
            a: "Slightly. Natural ingredients can change colour and scent a little from batch to batch.",
          },
        ],
      },
      {
        id: "returns",
        title: "Returns",
        items: [
          {
            q: "My bottle arrived damaged. What do I do?",
            a: "Message us on WhatsApp within 48 hours of delivery with your Order ID and a photo, and we will replace it.",
          },
          {
            q: "Can I return a perfume I don't like?",
            a: "We can't take back perfumes that have been opened or used, for hygiene reasons. If we sent the wrong item, we replace it.",
            link: {
              label: "Delivery & Returns",
              href: "/delivery-returns#returns",
            },
          },
        ],
      },
    ],
  },

  about: {
    title: "About AYAD",
    eyebrow: "Our story",
    description:
      "AYAD brings Arabic-inspired perfumes and attars to Sri Lanka: long-lasting, authentic and affordable.",
    heading: "Luxury, without the price tag",
    intro:
      "{business} is a Sri Lankan perfume house for Arabic-inspired perfumes and attars. We believe a rich, long-lasting scent shouldn't cost a fortune, so we keep our range focused and our prices fair.",
    values: [
      {
        icon: "drop",
        title: "Premium oils",
        text: "Rich, concentrated perfume oils with real notes.",
      },
      {
        icon: "clock",
        title: "Long lasting",
        text: "Most of our scents stay 8 to 12 hours on skin.",
      },
      {
        icon: "cash",
        title: "Fair prices",
        text: "Pay by Cash on Delivery or bank transfer, no card needed.",
      },
      {
        icon: "truck",
        title: "Island-wide",
        text: "Delivered to every district in Sri Lanka.",
      },
    ],
    sections: [
      {
        id: "authenticity",
        title: "Authenticity",
        paragraphs: [
          "Every perfume and attar we sell is genuine: what is on the label is what is in the bottle.",
          "If anything you receive doesn't look or smell right, message us on WhatsApp at {whatsapp} with your Order ID. We will look into it and make it right.",
        ],
      },
      {
        id: "how-we-work",
        title: "How we work",
        paragraphs: [
          "You don't need an account to shop with us. Order on {site} or on WhatsApp, pay the way that suits you, and track your parcel with your Order ID and phone number.",
          "WhatsApp is where we talk to customers: questions, order confirmations and help after delivery all happen there.",
        ],
      },
    ],
    links: [
      { label: "Shop all perfumes", href: "/shop" },
      { label: "Delivery & Returns", href: "/delivery-returns" },
    ],
  },
} as const satisfies InfoConfig;
