import type { LegalConfig } from "./schema";

// Terms & Conditions and Privacy Policy (/terms, /privacy). Plain-language
// drafts written for the client to check; they aren't legal advice.
// {business}, {site} and {whatsapp} are filled in from `site.config.ts`.
export const legalConfig = {
  // Shown as "Last updated"; change it whenever the text changes.
  updated: "2026-12-04",
  eyebrow: "Legal",
  updatedLabel: "Last updated",
  contents: "On this page",

  terms: {
    title: "Terms & Conditions",
    description: "How ordering, payment, delivery and returns work at AYAD.",
    intro:
      "These terms explain how buying from {business} on {site} works. By placing an order you agree to them. If anything is unclear, message us on WhatsApp at {whatsapp} before you order.",
    sections: [
      {
        id: "orders",
        title: "Orders",
        paragraphs: [
          "You don't need an account. You order with your name, phone number and delivery address, and you get an Order ID on the confirmation page. Keep it: with your phone number it lets you track the order.",
          "An order is accepted once we have confirmed it with you on WhatsApp and, for bank transfers, verified your payment. We may cancel an order, with a full refund of anything you paid, if an item is out of stock, a price was shown in error, or we can't verify the payment.",
        ],
      },
      {
        id: "payment",
        title: "Prices and payment",
        paragraphs: [
          "Prices are in Sri Lankan rupees (LKR). The total at checkout includes the delivery fee for your district, if any.",
          "We accept direct bank transfer and Cash on Delivery. For a bank transfer, transfer the order total to the account shown at checkout and upload the slip with your order. We dispatch once the transfer has reached our account. If we can't match a transfer to your order, we'll contact you on WhatsApp; orders that stay unpaid may be cancelled.",
          "Cash on Delivery is available for courier orders (not Flash delivery). Pay the courier the order total in cash when the parcel arrives. If a Cash on Delivery parcel is refused or can't be delivered, we may cancel the order and ask for payment by bank transfer on future orders.",
        ],
      },
      {
        id: "delivery",
        title: "Delivery",
        paragraphs: [
          "Courier delivery: we deliver island-wide. Delivery times shown for each district are estimates from dispatch, not guarantees, and may be longer on holidays or in bad weather. Free delivery applies when it is offered and the products it covers (such as decants) reach the minimum shown at checkout.",
          "Flash delivery: where it is offered, you book an Uber or PickMe rider to collect your order from our pickup area during the pickup hours shown at checkout. You pay the rider directly. Once we hand the parcel to your rider, the delivery is between you and the ride service.",
          "Store pickup is not available yet.",
          "Please give a complete address and a phone number that you answer, so the courier can reach you.",
        ],
      },
      {
        id: "returns",
        title: "Damaged or wrong items",
        paragraphs: [
          "Check your parcel when it arrives. If a bottle is damaged, leaking or not what you ordered, message us on WhatsApp within 48 hours of delivery with your Order ID and a photo, and we will replace it.",
          "For hygiene reasons we can't take back perfumes or attars that have been opened or used, unless they arrived damaged or wrong.",
        ],
      },
      {
        id: "products",
        title: "Our products",
        paragraphs: [
          "Our oils and perfumes use natural ingredients, so colour and scent can vary slightly between batches. Photos are as accurate as we can make them, but screens differ.",
          "Fragrances can irritate sensitive skin. Test a small amount first and stop using a product if it causes irritation. Keep perfumes away from eyes, children and open flames.",
        ],
      },
      {
        id: "changes",
        title: "Changes to these terms",
        paragraphs: [
          "We may update these terms. The version on this page when you place an order applies to that order.",
        ],
      },
      {
        id: "contact",
        title: "Contact",
        paragraphs: [
          "Questions about an order or these terms: WhatsApp {whatsapp}.",
        ],
      },
    ],
  },

  privacy: {
    title: "Privacy Policy",
    description:
      "What personal information AYAD collects when you order, why, who sees it and how long we keep it.",
    intro:
      "{business} runs {site}. This policy explains what information we collect when you shop with us, how we use it and the choices you have. We only collect what we need to deliver your order.",
    sections: [
      {
        id: "collect",
        title: "What we collect",
        paragraphs: ["When you place an order, we keep:"],
        list: [
          "Your name, phone number, WhatsApp number (if different) and email (if you give one).",
          "Your delivery address, city and district, and any order notes.",
          "What you ordered, the totals, and the delivery and payment method.",
          "The bank transfer slip you upload (a photo or PDF).",
          "Reviews you choose to write, with the name you give.",
        ],
      },
      {
        id: "browser",
        title: "What stays in your browser",
        paragraphs: [
          "Your cart, recent searches and light or dark theme are saved in your own browser, not on our servers. If you tick “Save my details” at checkout, your name, contact details, address and delivery and payment choices are saved in your browser too, for your next order; “Forget them” at checkout removes them. After checkout we set one cookie for 24 hours so that only your browser can see your order confirmation page. We don't use advertising or tracking cookies.",
          "To stop abuse, we count requests from each network address for a short time. The address is stored only as a one-way code, not in a readable form.",
        ],
      },
      {
        id: "use",
        title: "How we use it",
        paragraphs: [],
        list: [
          "To process, pack and deliver your order.",
          "To check your bank transfer against your order.",
          "To contact you about your order on WhatsApp or by phone.",
          "To prepare your invoice and receipt.",
          "To keep your order history together under your phone number, so we can help you faster and understand which products sell best. Only our staff see it.",
          "To prevent fraud and misuse of the site.",
        ],
        note: "We don't sell your information, and we don't send marketing messages.",
      },
      {
        id: "share",
        title: "Who sees it",
        paragraphs: [],
        list: [
          "Our staff, who need it to handle your order. Payment slips are stored privately and only signed-in staff can open them.",
          "The courier delivering your parcel, who gets your name, phone number and address.",
          "The companies that host our website and database, who store it for us and may not use it for anything else.",
        ],
        note: "Anyone who has your Order ID and phone number can see your order status on Track Order. That page never shows your address, full phone number or email.",
      },
      {
        id: "keep",
        title: "How long we keep it",
        paragraphs: [
          "We keep order records, including slips, for as long as we need them for our accounts and for the law. Information we no longer need is deleted.",
        ],
      },
      {
        id: "rights",
        title: "Your choices",
        paragraphs: [
          "You can ask us what information we hold about you, ask us to correct it, or ask us to delete it where we don't have to keep it. Message us on WhatsApp at {whatsapp} from the number you ordered with.",
        ],
      },
      {
        id: "changes",
        title: "Changes to this policy",
        paragraphs: [
          "If we change this policy, we'll update this page and the date at the top.",
        ],
      },
    ],
  },
} as const satisfies LegalConfig;
