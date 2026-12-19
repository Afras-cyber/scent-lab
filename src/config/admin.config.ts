import type { AdminConfig } from "./schema";

// Copy and navigation for the staff area (/admin).
export const adminConfig = {
  title: "Admin",

  login: {
    eyebrow: "Staff only",
    title: "Sign in",
    email: "Email",
    password: "Password",
    submit: "Sign in",
    submitting: "Signing in…",
    errors: {
      INVALID:
        "Wrong email or password. After 5 wrong tries the account locks for 15 minutes.",
      RATE_LIMITED:
        "Too many sign-in attempts from this network. Please wait 15 minutes.",
      SERVER_ERROR: "Something went wrong. Please try again.",
    },
  },

  // Sidebar and drawer menu, in groups. Items with an `area` show only to
  // roles that can open it (`canAccess`); empty groups are hidden.
  navGroups: [
    {
      label: "Operations",
      items: [
        { label: "Dashboard", href: "/admin", icon: "dashboard" },
        {
          label: "Orders",
          href: "/admin/orders",
          icon: "orders",
          area: "orders",
        },
      ],
    },
    {
      label: "Catalog",
      items: [
        {
          label: "Products",
          href: "/admin/products",
          icon: "products",
          area: "catalog",
        },
        {
          label: "Collections",
          href: "/admin/collections",
          icon: "collections",
          area: "catalog",
        },
        {
          label: "Banners",
          href: "/admin/banners",
          icon: "banners",
          area: "catalog",
        },
        {
          label: "Offers",
          href: "/admin/offers",
          icon: "offers",
          area: "catalog",
        },
        {
          label: "Menus",
          href: "/admin/menus",
          icon: "menus",
          area: "catalog",
        },
      ],
    },
    {
      label: "Customers",
      items: [
        {
          label: "Customers",
          href: "/admin/customers",
          icon: "customers",
          area: "customers",
        },
        {
          label: "Reviews",
          href: "/admin/reviews",
          icon: "reviews",
          area: "reviews",
        },
      ],
    },
    {
      label: "Admin",
      items: [
        {
          label: "Delivery",
          href: "/admin/delivery",
          icon: "delivery",
          area: "settings",
        },
        {
          label: "Settings",
          href: "/admin/settings",
          icon: "settings",
          area: "settings",
        },
        { label: "Staff", href: "/admin/staff", icon: "staff", area: "staff" },
      ],
    },
  ],
  // Phone tab bar: Home, Orders, the search button, Products (Reviews for
  // roles without the catalog) and More, which opens the menu.
  bottomNav: { home: "Home", more: "More" },
  menu: {
    open: "Open menu",
    close: "Close menu",
    collapse: "Collapse menu",
    expand: "Expand menu",
    account: "My account",
  },
  search: {
    placeholder: "Find an order…",
    pagePlaceholder: "Search orders by ID, name or phone…",
    label: "Search orders",
    cancel: "Cancel",
    help: "Order ID (10482), phone (077 123 4567) or customer name.",
    quick: "Quick filters",
    newOrders: "New orders",
    toVerify: "Bank transfers to verify",
    // The popup's results. {query}
    results: "Matching orders",
    noResults: "No orders match “{query}”.",
    seeAll: "See all results for “{query}”",
    // The phone sheet's bottom button.
    seeAllShort: "See all results",
    browse: "View all orders",
    error: "Search isn't working right now. Please try again.",
    clear: "Clear search",
    keys: { move: "to move", open: "to open", close: "to close" },
  },
  // {count}: pending orders / reviews, shown as badges in the menu.
  newOrders: "{count} new orders",
  newReviews: "{count} reviews to moderate",

  roles: { admin: "Admin", staff: "Staff" },
  pagination: {
    previous: "Previous",
    next: "Next",
    // {from}, {to}, {total}
    summary: "{from}–{to} of {total}",
  },
  signOut: "Sign out",
  viewStore: "View store",

  dashboard: {
    // By the hour in Sri Lanka. {name}
    greetings: {
      morning: "Good morning, {name}",
      afternoon: "Good afternoon, {name}",
      evening: "Good evening, {name}",
    },
    text: "Here is what needs attention today.",
    stats: {
      pendingOrders: "New orders to confirm",
      awaitingPayment: "Bank transfers to verify",
      ordersToday: "Orders today",
      pendingReviews: "Reviews to moderate",
    },
    actions: {
      pendingOrders: "Review now",
      awaitingPayment: "Verify now",
      ordersToday: "View all",
      pendingReviews: "Moderate",
    },
    attention: {
      title: "Needs attention",
      viewAll: "View all orders",
      empty: "All caught up. New orders and transfers to check show up here.",
      newOrder: "New order",
      verifyTransfer: "Verify transfer",
      confirm: "Confirm",
      confirmAgain: "Tap again",
      confirmed: "Confirmed",
      verify: "Verify",
      slip: "Slip",
      // In the slip window: payments are recorded on the order page.
      recordPayment: "Open order to record the payment",
    },
    recent: {
      title: "Recent orders",
      empty: "No other orders yet.",
    },
    topCustomers: {
      title: "Top customers",
      text: "By delivered orders.",
      month: "This month",
      allTime: "All time",
      viewAll: "All customers",
      empty: "No delivered orders yet.",
      // {count}
      orders: { one: "{count} order", other: "{count} orders" },
    },
    today: {
      title: "Today",
      revenue: "Revenue",
      orders: "Orders",
      pendingPayments: "Pending payments",
      lowStock: "Low stock items",
      viewOrders: "View all orders",
    },
  },

  orders: {
    title: "Orders",
    text: "Newest first. This page refreshes every 30 seconds.",
    all: "All",
    // Tab and badge labels. Track Order has its own customer-facing ones.
    statuses: {
      pending: "New",
      confirmed: "Confirmed",
      packed: "Packed",
      dispatched: "Dispatched",
      delivered: "Delivered",
      cancelled: "Cancelled",
      returned: "Returned",
    },
    awaitingPayment: "Bank transfers to verify",
    search: {
      label: "Search orders",
      placeholder: "Order ID, phone or name",
      clear: "Clear search",
    },
    columns: {
      order: "Order",
      customer: "Customer",
      items: "Items",
      total: "Total",
      payment: "Payment",
      status: "Status",
    },
    itemCount: { one: "1 item", other: "{count} items" },
    empty: "No orders yet. New orders appear here as soon as they are placed.",
    emptyFiltered: "No orders match these filters.",
    paymentStatuses: {
      unpaid: "Unpaid",
      awaiting_verification: "Verify transfer",
      paid: "Paid",
      refunded: "Refunded",
    },
    paymentMethods: { cod: "Cash on delivery", bank_transfer: "Bank transfer" },
    deliveryMethods: {
      courier: "Courier",
      flash: "Flash",
      pickup: "Store pickup",
    },

    // New-order alerts on every panel page: pop-up cards, a chime, the tab
    // title and (once turned on) the computer's own notifications.
    alerts: {
      // How often an open panel page checks for new orders.
      pollSeconds: 20,
      label: "New order",
      view: "View order",
      dismiss: "Dismiss",
      // {count}
      more: "+ {count} more new orders",
      // The bell beside the order search.
      bell: "Order alerts",
      sound: "Sound",
      soundHint: "A short chime when an order arrives.",
      notifications: "Desktop notifications",
      notificationsHint:
        "Shows new orders even while you are in another tab or app.",
      turnOn: "Turn on",
      on: "On",
      blocked:
        "Blocked. Allow notifications for this site in your browser settings.",
      unsupported: "This browser can't show notifications.",
      note: "Alerts come while a panel page is open.",
      // The computer's notification. {code} {name} {total} {payment}
      notificationTitle: "New order {code}",
      notificationBody: "{name} · {total} · {payment}",
      // Web Push: alerts on this phone or computer while the panel is closed.
      push: {
        label: "Alerts on this device",
        hint: "Phone or computer notifications for new orders, even when the panel is closed.",
        turnOn: "Turn on",
        turnOff: "Turn off",
        working: "Turning on…",
        on: "On",
        failed: "Couldn't turn on alerts. Try again.",
        iosInstall:
          "On iPhone: tap Share, then Add to Home Screen. Open AYAD Admin from your Home Screen and turn this on there.",
        signOutNote: "Signing out turns alerts off on this device.",
      },
    },

    detail: {
      back: "All orders",
      // {date}
      placed: "Placed {date}",
      customer: "Customer",
      whatsappNumber: "WhatsApp",
      delivery: "Delivery",
      flashNote: "The customer books an Uber or PickMe rider to collect it.",
      address: "Delivery address",
      email: "Email",
      notes: "Customer note",
      items: "Items",
      qty: "Qty",
      subtotal: "Subtotal",
      deliveryFee: "Delivery",
      handlingFee: "Handling charges",
      free: "Free",
      total: "Total",
      paid: "Paid",
      balance: "Balance due",
      timeline: "Timeline",
      // {name}
      by: "by {name}",
      payments: "Payments",
      noPayments: "No payments recorded yet.",
      printSlip: "Print slip",
      summary: "Summary",
      // Phone action bar above the tab bar.
      bar: {
        label: "Order actions",
        call: "Call",
        whatsapp: "WhatsApp",
        status: "Update status",
        payment: "Record payment",
        review: "Ask for review",
      },
      // The banner on dispatched and delivered orders, so nobody forgets to
      // send the review link. {name}: first name.
      review: {
        eyebrow: "Next step",
        title: "Ask {name} for a review",
        text: "Send the review link on WhatsApp while the order is fresh. It takes them less than a minute, and every review helps the next customer choose.",
        send: "Send review request",
        // {date}; {by}: the staff member
        sent: "Review request sent {date}",
        sentBy: "Review request sent {date} by {by}",
        again: "Send again",
        received: "{name} left a review",
        viewReviews: "Open reviews",
      },
      status: {
        title: "Update status",
        to: "New status",
        choose: "Choose a status",
        note: "Note for the team (optional)",
        notePlaceholder: "e.g. Courier tracking number",
        submit: "Update status",
        closed: "This order is closed. Its status can't change any more.",
        cancelWarning:
          "Cancelling puts the items back in stock. Customers see the new status on Track Order.",
      },
      payment: {
        title: "Record payment",
        amount: "Amount received (Rs)",
        method: "Method",
        reference: "Reference (optional)",
        referencePlaceholder: "Bank reference or receipt number",
        submit: "Record payment",
        paidInFull: "Paid in full.",
        viewSlip: "View payment slip",
        slipTitle: "Payment slip",
        // {orderCode}
        slipText: "Uploaded by the customer at checkout for {orderCode}.",
        openSlip: "Open in new tab",
        downloadSlip: "Download",
        slipError:
          "The slip couldn't be loaded. Refresh the page and try again.",
        noSlip: "No payment slip was uploaded.",
        cancelled: "Cancelled orders take no payments.",
      },
      whatsapp: {
        title: "WhatsApp the customer",
        chat: "Chat",
        invoice: "Send invoice",
        receipt: "Send receipt",
        hint: "Opens WhatsApp with the message ready. Check it, then tap send.",
      },
      documents: {
        invoice: "Download invoice",
        receipt: "Download receipt",
      },
      errors: {
        INVALID_INPUT: "Please check the form and try again.",
        ORDER_NOT_FOUND: "This order no longer exists.",
        STATUS_CHANGED:
          "Someone else just changed this order. The page now shows its latest status.",
        INVALID_TRANSITION: "The order can't move to that status.",
        ORDER_CANCELLED: "Cancelled orders take no payments.",
        AMOUNT_EXCEEDS_BALANCE:
          "That is more than the balance due. Refresh the page and check the payments.",
        SERVER_ERROR: "Something went wrong. Please try again.",
      },
    },

    // The A5 slip packed with the parcel; the courier reads it.
    slip: {
      title: "Packing slip",
      print: "Print slip",
      // The A6 / A5 switch.
      paperSize: "Paper size",
      // {size}: A6 or A5
      printHint:
        "In the print dialog, choose paper size {size}. The slip prints in black only.",
      printList: "Print full item list",
      // The last item row when not all fit. {lines}, {pieces}
      more: "+ {lines} more ({pieces})",
      listTitle: "Item list",
      // The full item list: who it's for, row numbers, total row, sign-off.
      listFor: "For",
      index: "#",
      total: "Total",
      date: "Date",
      backToSlip: "Back to slip",
      // Until fonts, the logo and the page CSS are in.
      loading: {
        preparing: "Preparing the slip…",
        failed: "The slip didn't load properly.",
        reload: "Reload",
        printWait: "Preparing…",
      },
      // Screen only, when the content is taller than the sheet.
      fit: {
        tooLongA6: "This slip is too long for A6.",
        switchToA5: "Switch to A5",
        tooLong: "Some text doesn't fit on the slip. Check it before printing.",
      },
      deliverTo: "Deliver to",
      whatsapp: "WhatsApp",
      from: "From",
      note: "Note from customer",
      // {lines}, {pieces}: filled from the two below.
      items: "Items · {lines}, {pieces}",
      lines: { one: "1 item", other: "{count} items" },
      // The item count cell on the A6 label.
      itemsLabel: "Items",
      pieces: { one: "1 pc", other: "{count} pcs" },
      item: "Item",
      size: "Size",
      sku: "SKU",
      qty: "Qty",
      packed: "Packed",
      packedBy: "Packed by",
      checkedBy: "Checked by",
      qrCaption: "Scan to track your order",
      // The heavy box the courier reads first.
      money: {
        cod: { title: "Cash on delivery", label: "Collect" },
        paid: { title: "Paid", label: "Do not collect any money" },
        bankPending: {
          title: "Bank transfer",
          label: "Do not collect cash",
        },
        cancelled: { title: "Cancelled", label: "Do not ship" },
      },
      flash: {
        title: "Flash pickup",
        label: "The customer's rider collects this order",
      },
      // Shown on screen only, above the slip.
      warnings: {
        bankPending:
          "Payment not confirmed yet. Check the bank transfer before you send this order.",
        cancelled: "This order is cancelled. Don't ship it.",
      },
      thanks: "Thank you for shopping with AYAD SCENT LAB.",
      // {whatsapp}, {site}
      questions: "Questions? WhatsApp {whatsapp} · {site}",
    },
  },

  products: {
    title: "Products",
    text: "Everything in the shop. Archived products are hidden from customers but keep their orders and reviews.",
    add: "New product",
    search: { label: "Search products", placeholder: "Search by name" },
    all: "All",
    active: "Active",
    archived: "Archived",
    featured: "Featured",
    columns: {
      product: "Product",
      price: "Price",
      stock: "Stock",
      status: "Status",
    },
    // {count}
    sizes: { one: "1 size", other: "{count} sizes" },
    soldOut: "Sold out",
    lowStock: "Low stock",
    // {count}: units across sizes, on the phone cards.
    inStock: "{count} in stock",
    noPrice: "No active size",
    empty: "No products yet.",
    emptyFiltered: "No products match.",

    form: {
      newTitle: "New product",
      back: "All products",
      viewInStore: "View in store",
      save: "Save product",
      create: "Create product",
      saving: "Saving…",
      saved: "Saved. The shop shows the changes now.",
      unsaved: "You have unsaved changes.",
      basics: "Basics",
      name: "Name",
      slug: "URL name",
      // {url}
      slugHint: "The product page address: {url}",
      shortDescription: "Short description",
      shortDescriptionHint:
        "One or two lines on the product card and under the name.",
      description: "Full description",
      sizes: "Sizes and prices",
      sizesHint:
        "Customers pick one of these. Stock goes down with every order.",
      variant: {
        label: "Size",
        labelPlaceholder: "e.g. 12ml attar",
        sku: "SKU",
        price: "Price (Rs)",
        compareAt: "Was (Rs)",
        compareAtHint: "Optional; shows as a sale price.",
        stock: "Stock",
        active: "On sale",
        add: "Add size",
        remove: "Remove size",
        moveUp: "Move up",
        moveDown: "Move down",
      },
      organise: "Visibility and collections",
      isActive: "Active",
      isActiveHint: "Shown in the shop. Turn off to archive.",
      isFeatured: "Featured",
      isFeaturedHint: "Shown in Trending on the home page.",
      productType: "Type",
      productTypeHint:
        "Types ticked on the Delivery page count towards free delivery. Decants also get the decant badge.",
      gender: "For",
      genderNone: "Not set",
      genders: { men: "Men", women: "Women", unisex: "Unisex" },
      collections: "Collections",
      hiddenCollection: "hidden",
      occasions: "Occasions",
      occasionLabels: {
        everyday: "Everyday",
        office: "Office",
        party: "Party",
        wedding: "Wedding",
        "date-night": "Date night",
        festive: "Eid & festivals",
      },
      scent: "Scent profile",
      notes: "Notes",
      notesHint:
        "In order of importance. Top, heart and base notes build the pyramid on the product page.",
      notePick: "Add a note…",
      noteNew: "New note name",
      noteCreate: "Add",
      noteTier: "Tier",
      noteNoTier: "No tier",
      noteRemove: "Remove note",
      tiers: { top: "Top", heart: "Heart", base: "Base" },
      concentration: "Concentration",
      concentrationPlaceholder: "e.g. Attar oil",
      longevity: "Longevity",
      longevityPlaceholder: "e.g. 8–12 hours",
      projection: "Projection",
      sweetness: "Sweetness",
      freshness: "Freshness",
      levelNone: "Not shown",
      seasons: "Seasons",
      seasonLabels: {
        spring: "Spring",
        summer: "Summer",
        autumn: "Autumn",
        winter: "Winter",
      },
      scentStory: "Scent story",
      scentStoryHint: "The paragraph under the notes pyramid.",
    },

    images: {
      title: "Photos",
      hint: "The first photo is the main one. JPG, PNG, WebP or AVIF, up to 5 MB; stored as WebP.",
      saveFirst: "Save the product first, then add photos.",
      upload: "Add photos",
      uploading: "Uploading…",
      alt: "Description (for screen readers and Google)",
      moveUp: "Move earlier",
      moveDown: "Move later",
      remove: "Delete photo",
      confirmRemove: "Delete this photo?",
      empty: "No photos yet. The shop shows a placeholder bottle.",
    },

    delete: {
      button: "Delete product",
      confirm: "Delete this product for good? This can't be undone.",
      inUse:
        "This product has orders or reviews, so it can't be deleted. Turn off Active to archive it instead.",
    },

    errors: {
      INVALID_INPUT: "Please check the highlighted fields.",
      PRODUCT_NOT_FOUND: "This product no longer exists.",
      SLUG_TAKEN: "Another product already uses this URL name.",
      SKU_TAKEN: "Another size already uses one of these SKUs.",
      STOCK_CONFLICT:
        "Orders came in while you edited, and stock would go below zero. Reload the page and try again.",
      PRODUCT_IN_USE:
        "This product has orders or reviews, so it can't be deleted. Archive it instead.",
      IMAGE_INVALID:
        "That file isn't a supported image (JPG, PNG, WebP or AVIF up to 5 MB).",
      IMAGE_LIMIT: "A product can have up to 10 photos.",
      SERVER_ERROR: "Something went wrong. Please try again.",
    },
  },

  collections: {
    title: "Collections",
    text: "Groups of products in the shop menu, on the home page and at /collections. The order here is the order customers see.",
    add: "New collection",
    active: "Shown",
    hidden: "Hidden",
    // {count}
    products: {
      zero: "No products",
      one: "1 product",
      other: "{count} products",
    },
    moveUp: "Move up",
    moveDown: "Move down",
    empty: "No collections yet.",

    form: {
      newTitle: "New collection",
      back: "All collections",
      viewInStore: "View in store",
      save: "Save collection",
      create: "Create collection",
      saving: "Saving…",
      saved: "Saved. The shop shows the changes now.",
      unsaved: "You have unsaved changes.",
      details: "Details",
      name: "Name",
      slug: "URL name",
      // {url}
      slugHint: "The collection page address: {url}",
      description: "Description",
      descriptionHint:
        "One line under the name on the collection page and cards.",
      isActive: "Shown in the shop",
      isActiveHint:
        "Turn off to hide the collection, its page and its links in the header menus.",
    },

    image: {
      title: "Image",
      hint: "Shown on collection cards and at the top of the collection page. JPG, PNG, WebP or AVIF, up to 5 MB; stored as WebP.",
      saveFirst: "Save the collection first, then add an image.",
      upload: "Upload image",
      replace: "Replace image",
      uploading: "Uploading…",
      remove: "Remove image",
      confirmRemove:
        "Remove this image? The shop shows the default bottle instead.",
      empty: "No image yet. The shop shows the default bottle.",
    },

    productList: {
      title: "Products in this collection",
      hint: "Add or remove products from each product's page, under Visibility and collections.",
      empty: "No products yet.",
      archived: "Archived",
    },

    delete: {
      button: "Delete collection",
      confirm:
        "Delete this collection for good? Its products stay in the shop; only the grouping goes.",
    },

    errors: {
      INVALID_INPUT: "Please check the highlighted fields.",
      COLLECTION_NOT_FOUND: "This collection no longer exists.",
      SLUG_TAKEN: "Another collection already uses this URL name.",
      IMAGE_INVALID:
        "That file isn't a supported image (JPG, PNG, WebP or AVIF up to 5 MB).",
      SERVER_ERROR: "Something went wrong. Please try again.",
    },
  },

  banners: {
    title: "Banners",
    text: "The big banner at the top of the home page. It shows the first live banner in this list, so schedule a sale banner and move it to the top.",
    add: "New banner",
    statuses: {
      live: "Live",
      scheduled: "Scheduled",
      ended: "Ended",
      off: "Off",
    },
    showing: "Showing now",
    // {date}
    from: "From {date}",
    until: "Until {date}",
    endedOn: "Ended {date}",
    moveUp: "Move up",
    moveDown: "Move down",
    empty: "No banners yet. The home page starts with the collections.",

    form: {
      newTitle: "New banner",
      back: "All banners",
      save: "Save banner",
      create: "Create banner",
      saving: "Saving…",
      saved: "Saved. The home page shows the changes now.",
      unsaved: "You have unsaved changes.",
      artwork: "Artwork",
      artworkHint:
        "The artwork carries its own text, so put the words in the image. JPG, PNG, WebP or AVIF, up to 5 MB each; stored as WebP.",
      desktop: "Desktop image",
      desktopHint: "1440 × 548 shape; upload 2880 × 1096 for sharp screens.",
      mobile: "Phone image (optional)",
      mobileHint:
        "390 × 172 shape; upload 1170 × 516. Without it, phones get the desktop image.",
      choose: "Choose image",
      change: "Change image",
      removeMobile: "Remove phone image",
      confirmRemoveMobile:
        "Remove the phone image? Phones then show the desktop image.",
      details: "Details",
      title: "Name",
      titleHint: "For your list, and read out by screen readers.",
      alt: "Image description",
      altHint: "What the banner says and shows, for screen readers and Google.",
      ctaHref: "Link (optional)",
      ctaHrefHint:
        "Where a tap goes, e.g. /shop?sale=true or /collections/oud. Leave empty for no link.",
      schedule: "Schedule",
      scheduleHint:
        "Sri Lanka time. Leave empty to start now or never end. Scheduled changes reach the home page within a few minutes.",
      isActive: "On",
      isActiveHint: "Turn off to take the banner down whatever the dates.",
      startsAt: "Starts",
      endsAt: "Ends",
      uploadFailed:
        "The banner was saved, but the phone image didn't upload. Try it again here.",
    },

    delete: {
      button: "Delete banner",
      confirm: "Delete this banner and its images for good?",
    },

    errors: {
      INVALID_INPUT: "Please check the highlighted fields.",
      BANNER_NOT_FOUND: "This banner no longer exists.",
      IMAGE_REQUIRED: "Add the desktop image.",
      IMAGE_INVALID:
        "That file isn't a supported image (JPG, PNG, WebP or AVIF up to 5 MB).",
      SERVER_ERROR: "Something went wrong. Please try again.",
    },
  },

  offers: {
    title: "Offers",
    text: "Time-limited discounts. When several live offers cover a product, it gets the lowest price; offers never add up. The offer bar shows the first live offer marked for it, so move a new sale to the top.",
    add: "New offer",
    statuses: {
      live: "Live",
      scheduled: "Scheduled",
      ended: "Ended",
      off: "Off",
    },
    inBar: "In the offer bar",
    // What the offer covers. {count}
    scopes: {
      all: "All products",
      collections: { one: "{count} collection", other: "{count} collections" },
      products: { one: "{count} product", other: "{count} products" },
    },
    // {date}
    from: "From {date}",
    until: "Until {date}",
    endedOn: "Ended {date}",
    moveUp: "Move up",
    moveDown: "Move down",
    empty: "No offers yet. Create one to put products on sale for a while.",

    form: {
      newTitle: "New offer",
      back: "All offers",
      save: "Save offer",
      create: "Create offer",
      saving: "Saving…",
      saved: "Saved. The shop shows the new prices now.",
      unsaved: "You have unsaved changes.",
      details: "Details",
      title: "Name",
      titleHint:
        "Shown to customers in the offer bar, cart and invoice, e.g. Avurudu Sale.",
      slug: "URL name",
      // {url}
      slugHint: "The offer bar links to {url}",
      discount: "Discount",
      discountHint:
        "Taken off the price of each size. Prices are rounded to whole rupees.",
      discountType: "Type",
      discountTypes: { percent: "Percent off", fixed: "Rupees off" },
      percentValue: "Percent",
      fixedValue: "Amount (Rs)",
      // {price}
      fixedTooLarge:
        "Must be below {price}, the lowest price this offer covers.",
      // {from} {to}: an example price before and after.
      example: "Example: {from} becomes {to}",
      scope: "Products",
      scopeHint: "Archived products and sizes are never discounted.",
      scopeType: "Applies to",
      scopeTypes: {
        all: "Everything",
        collections: "Collections",
        products: "Picked products",
      },
      collections: "Collections",
      hiddenCollection: "hidden",
      products: "Products",
      searchProducts: "Search products",
      archivedProduct: "archived",
      noProducts: "No products match.",
      // {count}
      picked: { one: "{count} picked", other: "{count} picked" },
      covers: {
        none: "Covers no products on sale yet.",
        one: "Covers {count} product on sale.",
        other: "Covers {count} products on sale.",
      },
      schedule: "Schedule",
      scheduleHint:
        "Sri Lanka time. Leave the start empty to begin as soon as you save. Prices switch on time; the shop checks again within 5 minutes at most.",
      isActive: "On",
      isActiveHint: "Turn off to stop the offer whatever the dates.",
      startsAt: "Starts (optional)",
      endsAt: "Ends",
      showInBar: "Show in the offer bar",
      showInBarHint:
        "The strip at the top of the shop, with a countdown to the end.",
    },

    delete: {
      button: "Delete offer",
      confirm:
        "Delete this offer for good? Past orders keep the prices they were charged.",
    },

    errors: {
      INVALID_INPUT: "Please check the highlighted fields.",
      OFFER_NOT_FOUND: "This offer no longer exists.",
      SLUG_TAKEN: "Another offer already uses this URL name.",
      EMPTY_SCOPE: "Pick at least one collection or product.",
      DISCOUNT_TOO_LARGE:
        "The amount must be below the lowest price this offer covers.",
      SERVER_ERROR: "Something went wrong. Please try again.",
    },
  },

  customers: {
    title: "Customers",
    text: "Everyone who has ordered, one per phone number. Spend and orders count delivered orders only.",
    search: {
      label: "Search customers",
      placeholder: "Search by phone or name…",
      clear: "Clear search",
    },
    sort: {
      label: "Sort by",
      options: {
        spend: "Top spend",
        orders: "Most orders",
        recent: "Latest order",
        name: "Name",
      },
    },
    tags: { label: "Tag", all: "All" },
    export: "Export CSV",
    columns: {
      customer: "Customer",
      orders: "Delivered orders",
      spend: "Spend",
      lastOrder: "Last order",
    },
    // {delivered}, {all}
    ordersOf: "{delivered} of {all}",
    // {count}
    orderCount: { one: "{count} order", other: "{count} orders" },
    empty: "No customers yet. They appear here with their first order.",
    emptyFiltered: "No customers match these filters.",

    detail: {
      back: "All customers",
      stats: {
        spend: "Total spend",
        delivered: "Delivered orders",
        open: "Open orders",
        average: "Average order",
      },
      // {date}
      since: "Customer since {date}",
      lastOrder: "Last order {date}",
      contact: "Contact",
      phone: "Phone",
      whatsapp: "WhatsApp",
      email: "Email",
      address: "Latest address",
      chat: "Chat on WhatsApp",
      // {name}
      chatMessage: "Hello {name},\nThis is AYAD SCENT LAB.",
      orders: "Orders",
      noOrders: "No orders linked.",
    },

    notes: {
      title: "Notes and tags",
      text: "Only staff with access to customers see these.",
      notes: "Notes",
      notesPlaceholder: "e.g. Prefers oud. Usually orders for Eid.",
      tags: "Tags",
      tagsPlaceholder: "Add a tag and press Enter",
      addTag: "Add",
      removeTag: "Remove tag",
      suggestions: "Suggestions",
      suggested: ["vip", "wholesale", "gift buyer", "repeat"],
      save: "Save notes",
      // {date}, {name}
      changed: "Last changed {date} by {name}",
      // {date}
      changedNoName: "Last changed {date}",
      neverChanged: "No notes yet.",
    },

    errors: {
      INVALID_INPUT: "Please check the highlighted fields.",
      CUSTOMER_NOT_FOUND:
        "This customer no longer exists. Go back to the list and try again.",
      SERVER_ERROR: "Something went wrong. Please try again.",
    },
  },

  menus: {
    title: "Menus",
    text: "The links in the header: the row next to Shop All (also the phone menu) and the Shop All menu itself. Changes show on the site as soon as you save.",
    usingDefaults:
      "These are the menus from setup. Save to make them your own.",
    nav: {
      title: "Header links",
      text: "The row next to Shop All on computers, and the list in the phone menu.",
      badge: "Badge",
      badgePlaceholder: "e.g. Sale",
      add: "Add link",
      empty: "No links yet. Only Shop All shows.",
    },
    groups: {
      title: "Shop All menu",
      text: "The columns in the Shop All menu. A column whose links are all hidden collections is left out.",
      column: "Column",
      columnTitle: "Column title",
      columnTitlePlaceholder: "e.g. By Category",
      viewAll: "View all link",
      viewAllHint: "Optional. A page path, e.g. /collections",
      addLink: "Add link",
      add: "Add column",
      remove: "Remove column",
      empty: "No columns yet. The Shop All button is hidden until you add one.",
    },
    featured: {
      title: "Featured card",
      text: "The dark card at the right of the Shop All menu.",
      enabled: "Show the featured card",
      enabledHint: "It's also left out when its link is a hidden collection.",
      eyebrow: "Small label",
      eyebrowPlaceholder: "e.g. Featured",
      heading: "Title",
      headingPlaceholder: "e.g. The Oud Edit",
      body: "Text",
      bodyPlaceholder: "e.g. Rich, smoky, regal.",
      button: "Button",
    },
    link: {
      kind: "Links to",
      kinds: { collection: "Collection", path: "Page" },
      collection: "Collection",
      choose: "Choose a collection",
      hidden: "hidden",
      hiddenNote:
        "This collection is hidden, so this link doesn't show on the site.",
      path: "Page path",
      pathPlaceholder: "/shop?sale=true",
      label: "Label",
      buttonLabel: "Button text",
      labelFromCollection: "Collection name",
    },
    // Suggested page paths in the link picker.
    paths: [
      { label: "All perfumes", href: "/shop" },
      { label: "New & Trending", href: "/shop?sort=trending" },
      { label: "Men", href: "/shop?gender=men" },
      { label: "Women", href: "/shop?gender=women" },
      { label: "Offers", href: "/shop?sale=true" },
      { label: "All collections", href: "/collections" },
      { label: "Track Order", href: "/track-order" },
    ],
    moveUp: "Move up",
    moveDown: "Move down",
    remove: "Remove",
    reset: {
      button: "Use the setup menus",
      confirm:
        "Replace your menus with the ones from setup? Your changes here will be lost.",
    },
    save: "Save menus",
    errors: {
      INVALID_INPUT: "Please check the highlighted fields.",
      UNKNOWN_COLLECTION:
        "A collection in these menus was deleted. Reload the page and try again.",
      SERVER_ERROR: "Something went wrong. Please try again.",
    },
  },

  delivery: {
    title: "Delivery",
    text: "How orders reach customers. Changes reach checkout as soon as you save.",
    free: {
      title: "Free delivery",
      text: "Courier delivery is free once the products of the ticked types reach the minimum. Other products in the same order ride free with them, but don't count towards it.",
      enabled: "Offer free delivery",
      enabledHint: "When off, every courier order pays its district's fee.",
      threshold: "Minimum order (Rs)",
      thresholdHint:
        "Use 0 to make delivery free for any order with a ticked type.",
      types: "Counts towards free delivery",
    },
    flash: {
      title: "Flash delivery",
      text: "The customer books an Uber or PickMe rider to collect the order from you, so checkout charges no delivery fee. It is offered only in the districts ticked under Flash below.",
      enabled: "Offer Flash delivery",
      enabledHint: "When off, checkout doesn't show Flash at all.",
      hours: "Pickup hours",
      hoursPlaceholder: "e.g. 11 AM – 6:30 PM",
      pickupArea: "Pickup area",
      pickupAreaPlaceholder: "e.g. Dehiwala",
      pickupAreaHint: "Shown at checkout. Give the area, not the full address.",
      // {count}
      districtsOn: {
        one: "Offered in {count} district",
        other: "Offered in {count} districts",
      },
      noDistricts: "Tick at least one district under Flash below.",
    },
    handling: {
      title: "Handling charges",
      text: "An extra amount added to every Cash on Delivery order, on top of delivery. Free delivery doesn't remove it.",
      enabled: "Add handling charges to Cash on Delivery",
      enabledHint: "When off, Cash on Delivery orders pay no extra.",
      fee: "Amount (Rs)",
      feeHint: "Shown at checkout when the customer picks Cash on Delivery.",
    },
    pickup: {
      title: "Store pickup",
      text: 'Shown at checkout as "Coming soon". Customers can\'t choose it yet.',
      badge: "Coming soon",
    },
    zones: "Districts",
    zonesHint:
      "Customers can only pick districts that are on. The delivery time shows at checkout and in the product page checker.",
    district: "District",
    fee: "Fee (Rs)",
    estimatedDays: "Delivery time",
    estimatedDaysPlaceholder: "e.g. 2–4 days",
    isActive: "Deliver here",
    flashColumn: "Flash",
    // {on}, {total}
    activeCount: "{on} of {total} districts on",
    save: "Save delivery settings",
  },

  settings: {
    title: "Settings",
    text: "Bank details for customers who pay by bank transfer. Delivery fees and methods are on the Delivery page.",
    // {date}, {name}
    changed: "Last changed {date} by {name}",
    // {date}
    changedNoName: "Last changed {date}",
    neverChanged: "Using the defaults from setup.",
    saving: "Saving…",
    saved: "Saved.",
    unsaved: "You have unsaved changes.",

    bank: {
      title: "Bank transfer details",
      text: "Shown at checkout next to the slip upload. Leave a field empty to use the value from setup (shown in grey).",
      bankName: "Bank",
      accountName: "Account name",
      accountNumber: "Account number",
      branch: "Branch",
      save: "Save bank details",
    },

    errors: {
      INVALID_INPUT: "Please check the highlighted fields.",
      ZONE_NOT_FOUND:
        "The district list changed. Reload the page and try again.",
      NO_ACTIVE_ZONE: "Keep at least one district on, or nobody can check out.",
      SERVER_ERROR: "Something went wrong. Please try again.",
    },
  },

  reviews: {
    title: "Reviews",
    text: "Customers review delivered orders from Track Order or the review link you send on WhatsApp; those wait for your approval. Reviews you add yourself go live at once.",
    statuses: {
      pending: "To moderate",
      approved: "Published",
      rejected: "Hidden",
    },
    empty: {
      pending: "All caught up. New reviews appear here.",
      approved: "No published reviews yet.",
      rejected: "No hidden reviews.",
    },
    verified: "Verified order",
    order: "Order",
    // {count}
    stars: "{count} out of 5 stars",
    // {name}, {date}
    moderated: "{date} by {name}",
    approve: "Publish",
    reject: "Hide",
    unpublish: "Unpublish",
    delete: "Delete",
    confirmDelete: "Delete this review for good? This can't be undone.",
    add: "Add review",
    edit: "Edit",
    shopReview: "Shop review",
    sources: { website: "Website", whatsapp: "WhatsApp" },
    voiceNote: "Voice note",
    screenshot: "Screenshot",
    errors: {
      INVALID_INPUT: "That didn't work. Refresh the page and try again.",
      NOT_FOUND: "This review no longer exists.",
      SERVER_ERROR: "Something went wrong. Please try again.",
    },
    form: {
      newTitle: "Add a review from WhatsApp",
      editTitle: "Edit review",
      back: "All reviews",
      about: "The review",
      aboutHint:
        "Copy what the customer wrote, or type what they said in a voice note. It goes live on the website when you save.",
      product: "Perfume",
      shopOption: "Shop review (service, delivery, packing)",
      archived: "archived",
      customerName: "Customer name",
      customerNameHint: "First name and an initial is enough, e.g. Fathima R.",
      location: "City",
      locationPlaceholder: "e.g. Kandy (optional)",
      rating: "Stars",
      body: "Review",
      bodyHint: "At least 10 characters. Fix spelling, keep their words.",
      receivedOn: "Received on",
      proof: "Proof (optional)",
      proofHint:
        "Link the order to show “Verified order”, and attach the chat screenshot customers can open.",
      orderCode: "Order ID",
      orderCodeHint: "Must be a delivered order.",
      screenshot: "Chat screenshot",
      screenshotHint:
        "Crop out the phone number and anything private before uploading. JPG, PNG or WebP, up to 5 MB.",
      choose: "Choose screenshot",
      change: "Change",
      remove: "Remove",
      consent: "The customer agreed to share this on the website",
      consentHint: "Needed while a screenshot or voice note is attached.",
      save: "Save changes",
      create: "Publish review",
      saving: "Saving…",
      saved: "Saved. It's live on the website.",
      unsaved: "Unsaved changes",
      errors: {
        INVALID_INPUT: "Please check the highlighted fields.",
        NOT_FOUND: "This review no longer exists.",
        ORDER_NOT_FOUND: "No order with that ID.",
        ORDER_NOT_DELIVERED:
          "That order isn't delivered yet. Leave the Order ID empty or mark it delivered first.",
        PRODUCT_NOT_IN_ORDER: "That perfume isn't in this order.",
        ALREADY_REVIEWED: "This order already has a review for that perfume.",
        CONSENT_REQUIRED:
          "Tick the box to confirm the customer agreed to share the screenshot or voice note.",
        IMAGE_INVALID: "Use a JPG, PNG or WebP image up to 5 MB.",
        SERVER_ERROR: "Something went wrong. Please try again.",
      },
    },
  },
  staff: {
    title: "Staff",
    text: "Everyone who can sign in here. Staff handle orders and reviews; admins can also change products, banners, settings and accounts.",
    add: "New account",
    you: "You",
    inactive: "Switched off",
    locked: "Locked",
    // {date}
    lastLogin: "Last signed in {date}",
    neverSignedIn: "Never signed in",
    empty: "No accounts yet.",

    form: {
      newTitle: "New account",
      back: "All staff",
      details: "Account",
      name: "Name",
      email: "Email",
      emailHint: "They sign in with this address.",
      role: "Role",
      roleHints: {
        staff: "Orders and reviews only.",
        admin: "Everything, including products, settings and staff accounts.",
      },
      isActive: "Can sign in",
      isActiveHint:
        "Turn off when someone leaves. They are signed out at once; their name stays on past changes.",
      selfHint: "You can't remove your own admin role or switch yourself off.",
      password: "Password",
      confirm: "Repeat password",
      passwordHint: "At least 12 characters.",
      passwordText:
        "Choose their first password and give it to them in person, not over chat.",
      save: "Save account",
      create: "Create account",
      saving: "Saving…",
      saved: "Saved.",
      unsaved: "You have unsaved changes.",
    },

    password: {
      title: "Password",
      text: "Set a new password when someone forgets theirs. It ends the lockout and signs them out on every device.",
      selfText:
        "Change your own password on My account, with your current one.",
      selfLink: "Go to My account",
      // {date}
      changed: "Last changed {date}",
      save: "Set new password",
      saved: "Password changed. They can sign in with it now.",
    },

    signIn: {
      title: "Sign-in",
      created: "Account created",
      lastLogin: "Last signed in",
      never: "Never",
      // {date}
      lockedText:
        "Locked after 5 wrong passwords until {date}. Unlock it if you know it's them.",
      unlock: "Unlock now",
    },

    errors: {
      INVALID_INPUT: "Please check the highlighted fields.",
      NOT_FOUND: "This account no longer exists.",
      EMAIL_TAKEN: "Another account already uses this email.",
      SELF_CHANGE:
        "You can't remove your own admin role or switch yourself off.",
      LAST_ADMIN:
        "The shop needs at least one active admin. Make someone else an admin first.",
      SERVER_ERROR: "Something went wrong. Please try again.",
    },
  },

  // Panel pages that don't exist or failed to load.
  notFound: {
    title: "Not found",
    heading: "This page doesn't exist",
    text: "It may have been deleted, or the link is wrong.",
    back: "Back to dashboard",
  },
  error: {
    heading: "This page didn't load",
    text: "Something went wrong on our side. Try again; if it keeps failing, note the time and tell the developer.",
    retry: "Try again",
    back: "Back to dashboard",
  },

  account: {
    title: "My account",
    text: "Your sign-in details. Ask an admin to change your name, email or role.",
    details: "Account",
    name: "Name",
    email: "Email",
    role: "Role",
    password: {
      title: "Change password",
      text: "You'll be signed out everywhere, this browser included, and sign in again with the new password.",
      current: "Current password",
      new: "New password",
      newHint: "At least 12 characters.",
      confirm: "Repeat new password",
      // {date}
      changed: "Last changed {date}",
      save: "Change password",
      saving: "Changing…",
    },
    errors: {
      INVALID_INPUT: "Please check the highlighted fields.",
      WRONG_PASSWORD: "Your current password is wrong.",
      RATE_LIMITED: "Too many tries. Please wait 15 minutes and try again.",
      SERVER_ERROR: "Something went wrong. Please try again.",
    },
  },
} as const satisfies AdminConfig;
