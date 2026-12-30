import { CONTENT_OVERRIDES, STORE_SETTINGS, type GameItem, type GamePackage } from './catalog';

export type Lang = 'en' | 'ar';

export interface Translations {
  meta: {
    suffix: string;
    homeTitle: string;
    homeDesc: string;
    gamesTitle: string;
    gamesDesc: string;
    offersTitle: string;
    offersDesc: string;
    cartTitle: string;
    cartDesc: string;
    checkoutTitle: string;
    checkoutDesc: string;
    faqTitle: string;
    faqDesc: string;
    contactTitle: string;
    contactDesc: string;
    reviewsTitle: string;
    reviewsDesc: string;
    orderStatusTitle: string;
    orderStatusDesc: string;
    notFoundTitle: string;
    gameDesc: (name: string, currency: string) => string;
  };
  announce: string;
  nav: {
    home: string;
    games: string;
    popular: string;
    offers: string;
    faq: string;
    contact: string;
    main: string;
    mobile: string;
  };
  header: {
    search: string;
    openMenu: string;
    closeMenu: string;
    menu: string;
    home: string;
    cart: (n: number) => string;
    cartShort: string;
    switchTo: string;
    switchLabel: string;
    language: string;
    currencyLabel: string;
    currencySwitchLabel: string;
    skip: string;
    scrollTop: string;
    whatsapp: string;
    closeSearch: string;
  };
  search: {
    label: string;
    placeholder: string;
    submit: string;
  };
  hero: {
    badge: string;
    title: string;
    body: string;
    shop: string;
    browse: string;
    chip1: string;
    chip2: string;
  };
  home: {
    featuredTitle: string;
    featuredSub: string;
    popularTitle: string;
    popularSub: string;
    popularBadge: string;
    offersTitle: string;
    offersSub: string;
    reviewsTitle: string;
    reviewsSub: string;
    prev: string;
    next: string;
    reviewsRegion: string;
    categoriesTitle: string;
    categoriesSub: string;
    faqTitle: string;
    faqAll: string;
    socialTitle: string;
    socialSub: string;
    viewAll: string;
    statement: string;
    benefit1: string;
    benefit1d: string;
    benefit2: string;
    benefit2d: string;
    benefit3: string;
    benefit3d: string;
  };
  categories: Record<'moba' | 'rpg' | 'battle-royale' | 'romance' | 'sandbox' | 'action', string>;
  gameCount: (n: number) => string;
  price: {
    onRequest: string;
    onRequestShort: string;
    currency: string;
    from: string;
  };
  card: {
    browse: string;
    packages: (n: number) => string;
  };
  games: {
    eyebrow: string;
    title: string;
    popularTitle: string;
    sub: string;
    popularSub: string;
    all: string;
    popularOnly: string;
    sort: string;
    filters: string;
    sortFeatured: string;
    sortAz: string;
    sortZa: string;
    sortPackages: string;
    results: (n: number) => string;
    emptyTitle: string;
    emptyBody: string;
    reset: string;
  };
  game: {
    back: string;
    packages: string;
    illustrative: string;
    add: string;
    added: string;
    addedDesc: (label: string, qty: number) => string;
    viewCart: string;
    qty: string;
    dec: string;
    inc: string;
    qtyFor: (label: string) => string;
    needTitle: string;
    need: (label: string) => string;
    needServer: (label: string) => string;
    never: string;
    notFound: string;
    notFoundBody: string;
  };
  cart: {
    eyebrow: string;
    title: string;
    empty: string;
    emptyBody: string;
    browse: string;
    remove: (label: string) => string;
    removed: string;
    clear: string;
    clearTitle: string;
    clearBody: string;
    cancel: string;
    confirmClear: string;
    cleared: string;
    continue: string;
    checkout: string;
    summary: string;
    unit: string;
    items: string;
    knownSubtotal: string;
    unpriced: string;
    unpricedN: (n: number) => string;
    total: string;
    tbc: string;
    note: string;
  };
  checkout: {
    eyebrow: string;
    title: string;
    sub: string;
    details: string;
    name: string;
    namePh: string;
    nameHint: string;
    phone: string;
    phonePh: string;
    phonePrivacyNote: string;
    email: string;
    emailPh: string;
    emailHint: string;
    errEmail: string;
    accounts: string;
    accountsNote: string;
    paymentMethod: string;
    paymentMethodNote: string;
    paymentOptions: {
      baridimob: string;
      ccp: string;
      binance: string;
    };
    errPaymentMethod: string;
    choose: (label: string) => string;
    notes: string;
    optional: string;
    notesPh: string;
    privacy: string;
    channelTitle: string;
    channelHint: string;
    websiteSubmissionLabel: string;
    paymentTime: string;
    paymentTimeHint: string;
    errPaymentTime: string;
    receiptLabel: string;
    receiptChoose: string;
    receiptUploadHint: string;
    receiptOptional: string;
    receiptRemove: string;
    receiptTooLarge: string;
    receiptUnsupported: string;
    receiptUploading: string;
    receiptUploadFailed: string;
    retryReceipt: string;
    continueToTracking: string;
    paymentDetails: string;
    paymentDetailsUnavailable: string;
    paymentInstructions: string;
    baridimobNoticeTitle: string;
    baridimobNoticeBody: string;
    ccpFirstName: string;
    ccpLastName: string;
    ccpAccountNumber: string;
    binancePayId: string;
    binanceDefaultInstructions: string;
    copyPaymentDetails: string;
    copyEmail: string;
    emailCopied: string;
    paymentDetailsCopied: string;
    paymentDetailsCopyFailed: string;
    temporaryReference: string;
    copyBeforeSubmit: string;
    submitting: string;
    requestSaved: string;
    submit: string;
    summary: string;
    edit: string;
    empty: string;
    emptyBody: string;
    copy: string;
    copied: string;
    copySuccess: string;
    copyFail: string;
    errName: string;
    errNameSecret: string;
    errPhone: string;
    errId: (label: string) => string;
    errIdFormat: (fmt: string) => string;
    idFormatHint: (fmt: string) => string;
    idFormatValid: string;
    errSecret: string;
    errServer: (label: string) => string;
    errServerFormat: (fmt: string) => string;
    serverFormatHint: (fmt: string) => string;
    serverSelectHint: string;
    platformSelectHint: string;
    serverFormatValid: string;
    errNote: string;
    errSummary: string;
    msg: {
      hello: string;
      qty: string;
      unit: string;
      line: string;
      known: string;
      unpriced: (n: number) => string;
      total: string;
      tbc: string;
      status: string;
      orderId: string;
      uid: string;
      customerInfo: string;
      name: string;
      paymentMethod: string;
      paymentTime: string;
      channel: string;
      websiteChannel: string;
      paymentReceipt: string;
      phone: string;
      notes: string;
      outro: string;
    };
  };
  reviews: {
    nav: string;
    pageTitle: string;
    pageSubtitle: string;
    formTitle: string;
    formSubtitle: string;
    ratingLabel: string;
    starsLabel: (n: number) => string;
    commentLabel: string;
    commentPlaceholder: string;
    nameLabel: string;
    namePlaceholder: string;
    orderReferenceLabel: string;
    orderReferencePlaceholder: string;
    optional: string;
    submit: string;
    submitting: string;
    submittedTitle: string;
    submittedBody: string;
    validationError: string;
    submitError: string;
    empty: string;
    loading: string;
    loadError: string;
    moderationNote: string;
    anonymous: string;
    outOfFive: string;
    approvedCount: (n: number) => string;
  };
  orders: {
    orderReference: string;
    statusLinkLabel: string;
    trackingTitle: string;
    trackingMenu: string;
    trackingCenterLink: string;
    trackingCenterTitle: string;
    trackingCenterSubtitle: string;
    noSavedOrders: string;
    openOrder: string;
    copyTrackingLink: string;
    trackingLinkCopied: string;
    trackingLoadError: string;
    loading: string;
    submitted: string;
    paymentMethod: string;
    paymentMethodNotRecorded: string;
    paymentTime: string;
    paymentProof: string;
    paymentProofReceived: string;
    paymentProofMissing: string;
    playerId: string;
    server: string;
    platform: string;
    unitPrice: string;
    lineTotal: string;
    statusHistory: string;
    knownSubtotal: string;
    unpricedPackages: (n: number) => string;
    rejectionReason: string;
    pending: string;
    accepted: string;
    processing: string;
    completed: string;
    rejected: string;
  };
  offers: {
    eyebrow: string;
    title: string;
    sub: string;
    noneTitle: string;
    noneBody: string;
    browse: string;
    ask: string;
  };
  faq: {
    eyebrow: string;
    title: string;
    items: Array<{ q: string; a: string }>;
  };
  contact: {
    eyebrow: string;
    title: string;
    sub: string;
    whatsapp: string;
    instagram: string;
    facebook: string;
    open: string;
    soon: string;
  };
  footer: {
    desc: string;
    shop: string;
    games: string;
    help: string;
    contact: string;
    cart: string;
    disclaimer: string;
    rights: (year: number) => string;
  };
  notFound: {
    title: string;
    body: string;
    home: string;
  };
  error: {
    title: string;
    body: string;
    retry: string;
  };
}

export const EN: Translations = {
  meta: {
    suffix: 'Celestia Store',
    homeTitle: 'Gaming top-ups in Algeria',
    homeDesc: 'Celestia Store is an independent Algerian boutique for game top-up requests.',
    gamesTitle: 'All games',
    gamesDesc: 'Browse every game available for top-up requests at Celestia Store.',
    offersTitle: 'Offers',
    offersDesc: 'Current Celestia Store offers and promotions.',
    cartTitle: 'Your cart',
    cartDesc: 'Review the top-up packages in your Celestia Store cart.',
    checkoutTitle: 'Checkout',
    checkoutDesc: 'Add your player IDs and submit your top-up order.',
    faqTitle: 'FAQ',
    faqDesc: 'Answers about ordering, IDs, prices and confirmation at Celestia Store.',
    contactTitle: 'Contact',
    contactDesc: 'Reach Celestia on WhatsApp and social media.',
    reviewsTitle: 'Customer reviews',
    reviewsDesc: 'Read approved customer reviews and share your experience.',
    orderStatusTitle: 'Order status',
    orderStatusDesc: 'Check the status of your Celestia Store order request.',
    notFoundTitle: 'Page not found',
    gameDesc: (name, currency) => `Request ${currency ? currency + ' ' : ''}for ${name} at Celestia Store.`,
  },
  announce: 'Independent top-up boutique in Algeria · Every order is confirmed personally',
  nav: {
    home: 'Home',
    games: 'All games',
    popular: 'Popular games',
    offers: 'Offers',
    faq: 'FAQ',
    contact: 'Contact',
    main: 'Main navigation',
    mobile: 'Mobile navigation',
  },
  header: {
    search: 'Search games',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    menu: 'Menu',
    home: 'Celestia home',
    cart: (n) => `Cart, ${n} ${n === 1 ? 'item' : 'items'}`,
    cartShort: 'Cart',
    switchTo: 'العربية',
    switchLabel: 'Switch to Arabic',
    language: 'Language',
    currencyLabel: 'Currency',
    currencySwitchLabel: 'Switch currency',
    skip: 'Skip to content',
    scrollTop: 'Back to top',
    whatsapp: 'Message us on WhatsApp',
    closeSearch: 'Close search',
  },
  search: {
    label: 'Search games',
    placeholder: 'Search Genshin, UC, Robux...',
    submit: 'Search',
  },
  hero: {
    badge: 'Celestia · gaming top-ups',
    title: 'Your favorite games, a little closer to you.',
    body: 'Discover a simple and reliable way to top up your favorite games. Browse available packages, choose what you need, and place your order with ease.',
    shop: 'Shop now',
    browse: 'Browse games',
    chip1: 'Personal confirmation',
    chip2: 'No passwords',
  },
  home: {
    featuredTitle: 'Featured games',
    featuredSub: 'Worlds we love, ready for your next top-up request.',
    popularTitle: 'Popular top-ups',
    popularSub: "Editor's picks — a hand-chosen selection, not a sales ranking.",
    popularBadge: "Editor's pick",
    offersTitle: 'Offers & promotions',
    offersSub: 'Only genuine offers are shown here.',
    reviewsTitle: 'What our customers say',
    reviewsSub: 'Customer reviews appear here after approval.',
    prev: 'Previous reviews',
    next: 'Next reviews',
    reviewsRegion: 'Customer reviews',
    categoriesTitle: 'Shop by category',
    categoriesSub: 'Find your kind of adventure.',
    faqTitle: 'Questions, softly answered',
    faqAll: 'See all questions',
    socialTitle: 'Stay close to Celestia',
    socialSub: 'Message us, or follow along once our pages open.',
    viewAll: 'View all',
    statement: 'Independent gaming top-up store based in Algeria. Every order is reviewed and personally confirmed before processing.',
    benefit1: 'Personal confirmation',
    benefit1d: 'We confirm package, ID and price with you through your selected message channel.',
    benefit2: 'Player ID only',
    benefit2d: 'We never ask for passwords or login codes.',
    benefit3: 'No online payment',
    benefit3d: 'Nothing is charged on this site.',
  },
  categories: {
    moba: 'MOBA',
    rpg: 'Open-world RPG',
    'battle-royale': 'Battle royale',
    romance: 'Romance',
    sandbox: 'Sandbox',
    action: 'Action & multiplayer',
  },
  gameCount: (n) => `${n} ${n === 1 ? 'game' : 'games'}`,
  price: {
    onRequest: 'Price on request',
    onRequestShort: 'On request',
    currency: 'DZD',
    from: 'From',
  },
  card: {
    browse: 'Browse packages',
    packages: (n) => `${n} packages`,
  },
  games: {
    eyebrow: 'The catalog',
    title: 'All games',
    popularTitle: 'Popular games',
    sub: 'Pick a world, then a package. Everything is confirmed with you before fulfillment.',
    popularSub: "Our editor's picks — a hand-chosen selection, not a sales ranking.",
    all: 'All',
    popularOnly: 'Popular picks',
    sort: 'Sort by',
    filters: 'Filter by category',
    sortFeatured: 'Featured',
    sortAz: 'Name A–Z',
    sortZa: 'Name Z–A',
    sortPackages: 'Most packages',
    results: (n) => `${n} ${n === 1 ? 'game' : 'games'}`,
    emptyTitle: 'Nothing matches that search',
    emptyBody: 'Try a game name, a currency like UC or Robux, or clear the filters.',
    reset: 'Clear filters',
  },
  game: {
    back: 'All games',
    packages: 'Packages',
    illustrative: 'Package amounts are illustrative and editable, subject to confirmation. Prices are shown once supplied; until then each package is price on request.',
    add: 'Add to cart',
    added: 'Added to cart',
    addedDesc: (label, qty) => `${label} × ${qty}`,
    viewCart: 'View cart',
    qty: 'Quantity',
    dec: 'Decrease quantity',
    inc: 'Increase quantity',
    qtyFor: (label) => `Quantity for ${label}`,
    needTitle: "What we'll need",
    need: (label) => `Your ${label}`,
    needServer: (label) => `Your ${label}`,
    never: 'Never a password or login code',
    notFound: 'Game not found',
    notFoundBody: "This game isn't in the catalog.",
  },
  cart: {
    eyebrow: 'Cart',
    title: 'Your selection',
    empty: 'Your cart is empty',
    emptyBody: 'Choose a game and a package to start a request.',
    browse: 'Browse games',
    remove: (label) => `Remove ${label}`,
    removed: 'Removed from cart',
    clear: 'Clear cart',
    clearTitle: 'Clear your cart?',
    clearBody: "All packages will be removed. This can't be undone.",
    cancel: 'Cancel',
    confirmClear: 'Yes, clear it',
    cleared: 'Your cart is now empty',
    continue: 'Continue shopping',
    checkout: 'Proceed to checkout',
    summary: 'Summary',
    unit: 'Unit',
    items: 'Items',
    knownSubtotal: 'Known subtotal',
    unpriced: 'Price on request',
    unpricedN: (n) => `${n} ${n === 1 ? 'package' : 'packages'}`,
    total: 'Total',
    tbc: 'To be confirmed',
    note: 'Prices and availability are reviewed before fulfillment. Payments are checked manually; no transfer is processed by this site.',
  },
  checkout: {
    eyebrow: 'Checkout',
    title: 'Almost ready',
    sub: 'Enter your player details and payment information, then submit your order on Celestia.',
    details: 'Contact details',
    name: 'Name',
    namePh: 'In-game account name',
    nameHint: 'Enter the name shown on the game account so we can verify the top-up.',
    phone: 'Phone number',
    phonePh: '05XX XX XX XX',
    phonePrivacyNote: 'We will only use your phone number to contact you if the top-up fails.',
    email: 'Email address',
    emailPh: 'you@example.com',
    emailHint: 'Optional — if enabled, receive email updates when your order is accepted and completed.',
    errEmail: 'Enter a valid email address.',
    accounts: 'Game accounts',
    accountsNote: 'Enter the in-game ID and any required server or platform. Checks validate the entered format or selection only; they do not look up or verify accounts with game servers. Never enter a password, verification code or login token.',
    paymentMethod: 'Payment method',
    paymentMethodNote: 'Choose a method and follow its payment details below. Payments are reviewed manually.',
    paymentOptions: {
      baridimob: 'BaridiMob',
      ccp: 'CCP',
      binance: 'Binance',
    },
    errPaymentMethod: 'Choose a payment method to continue.',
    choose: (label) => `Choose ${label}`,
    notes: 'Notes',
    optional: '(optional)',
    notesPh: 'Anything we should know?',
    privacy: 'Your in-game account name is used to verify the top-up. Your phone number is optional and only used if the top-up fails. Order and payment details are stored to manage your request and tracking; payments are reviewed manually.',
    channelTitle: 'Choose Order Submission Channel',
    channelHint: 'Your order is submitted and tracked inside Celestia.',
    websiteSubmissionLabel: 'Submit Top-up Order on Website',
    paymentTime: 'Payment time',
    paymentTimeHint: 'Enter the local time you made the payment.',
    errPaymentTime: 'Enter the payment time.',
    receiptLabel: 'Upload Payment Receipt',
    receiptChoose: 'Choose an image or PDF',
    receiptUploadHint: 'JPG, PNG, WEBP, or PDF · up to 10 MB.',
    receiptOptional: '(optional)',
    receiptRemove: 'Remove receipt',
    receiptTooLarge: 'The receipt must be 10 MB or smaller.',
    receiptUnsupported: 'Choose a JPG, PNG, WEBP image, or PDF file.',
    receiptUploading: 'Uploading receipt…',
    receiptUploadFailed: 'The order was saved, but the receipt could not be uploaded.',
    retryReceipt: 'Retry receipt upload',
    continueToTracking: 'Continue to order tracking',
    paymentDetails: 'Payment details',
    paymentDetailsUnavailable: 'Payment details are not configured yet. Please choose another method or contact Celestia.',
    paymentInstructions: 'Instructions',
    baridimobNoticeTitle: 'Payment receipt required',
    baridimobNoticeBody: 'You must send your BaridiMob payment receipt to our store email address as proof of payment:',
    ccpFirstName: 'First Name',
    ccpLastName: 'Last Name',
    ccpAccountNumber: 'CCP Account Number',
    binancePayId: 'Binance Pay ID / Account ID',
    binanceDefaultInstructions: 'Use the provided Binance ID. Confirm the asset and network before sending.',
    copyPaymentDetails: 'Copy',
    copyEmail: 'Copy email',
    emailCopied: 'Copied',
    paymentDetailsCopied: 'Payment details copied.',
    paymentDetailsCopyFailed: "Couldn't copy the payment details.",
    temporaryReference: '(temporary reference)',
    copyBeforeSubmit: 'Copy this message before submitting if you need it.',
    submitting: 'Submitting order…',
    requestSaved: 'Your order is recorded as Pending.',
    submit: 'Complete Order',
    summary: 'Order summary',
    edit: 'Edit',
    empty: 'Nothing to check out',
    emptyBody: 'Your cart is empty. Choose a game package first.',
    copy: 'Copy Order Message',
    copied: 'Copied',
    copySuccess: 'Order message copied successfully!',
    copyFail: "Couldn't copy — please select the text manually.",
    errName: 'Enter the in-game account name (2–80 characters).',
    errNameSecret: 'Do not enter a password or login code as your account name.',
    errPhone: 'Enter a valid Algerian mobile number, e.g. 0551 23 45 67 or +213 551 23 45 67.',
    errId: (label) => `Please enter your ${label}.`,
    errIdFormat: (fmt) => `This doesn't match the expected format: ${fmt}.`,
    idFormatHint: (fmt) => `Expected format: ${fmt}.`,
    idFormatValid: 'Format looks valid; no lookup was made against game servers.',
    errSecret: 'Only your player ID is needed. Never share a password or code.',
    errServer: (label) => `Please provide your ${label}.`,
    errServerFormat: (fmt) => `Please enter a valid value: ${fmt}.`,
    serverFormatHint: (fmt) => `Expected format: ${fmt}.`,
    serverSelectHint: 'Select the server you use in the game.',
    platformSelectHint: 'Select the platform where you use this account.',
    serverFormatValid: 'Entry recorded; no account lookup was made.',
    errNote: 'Please remove any password or code. We never need them.',
    errSummary: 'Please check the highlighted fields.',
    msg: {
      hello: 'Hello Celestia, I would like to request this top-up order:',
      qty: 'Quantity',
      unit: 'Unit price',
      line: 'Line total',
      known: 'Known subtotal',
      unpriced: (n) => `Price on request: ${n} package(s)`,
      total: 'Total',
      tbc: 'To be confirmed',
      status: 'Status: Pending — awaiting confirmation.',
      orderId: 'Order ID',
      uid: 'UID',
      customerInfo: 'Customer Information',
      name: 'Name',
      paymentMethod: 'Payment Method',
      paymentTime: 'Payment time',
      channel: 'Submission channel',
      websiteChannel: 'Celestia website',
      paymentReceipt: 'Payment receipt',
      phone: 'Phone',
      notes: 'Notes',
      outro: 'Please confirm my order. Thank you!',
    },
  },
  reviews: {
    nav: 'Customer Reviews',
    pageTitle: 'Customer Reviews',
    pageSubtitle: 'Share your experience. Reviews are checked before they appear publicly.',
    formTitle: 'Write a review',
    formSubtitle: 'Tell other players about your experience.',
    ratingLabel: 'Your rating',
    starsLabel: (n) => `${n} out of 5 stars`,
    commentLabel: 'Your comment',
    commentPlaceholder: 'Tell us about your experience...',
    nameLabel: 'Name',
    namePlaceholder: 'Name to display',
    orderReferenceLabel: 'Order reference',
    orderReferencePlaceholder: 'Optional reference to help us verify your purchase',
    optional: '(optional)',
    submit: 'Submit review',
    submitting: 'Submitting…',
    submittedTitle: 'Review received',
    submittedBody: 'Thank you for sharing your feedback with Celestia Store.',
    validationError: 'Check the rating and comment, then try again.',
    submitError: "We couldn't submit your review right now. Please try again.",
    empty: 'No approved reviews yet.',
    loading: 'Loading approved reviews…',
    loadError: 'Reviews are temporarily unavailable.',
    moderationNote: 'Reviews are checked before they appear publicly.',
    anonymous: 'Customer',
    outOfFive: 'out of 5',
    approvedCount: (n) => `${n} approved ${n === 1 ? 'review' : 'reviews'}`,
  },
  orders: {
    orderReference: 'Order ID',
    statusLinkLabel: 'Track your order',
    trackingTitle: 'Order Tracking',
    trackingMenu: 'Track Order Status',
    trackingCenterLink: 'Track orders',
    trackingCenterTitle: 'Your order tracking',
    trackingCenterSubtitle: 'Private tracking links saved in this browser appear here. Keep a copy of each private link if you need it on another device.',
    noSavedOrders: 'No saved tracking links on this device yet.',
    openOrder: 'View order',
    copyTrackingLink: 'Copy private tracking link',
    trackingLinkCopied: 'Private link copied.',
    trackingLoadError: 'Could not load this order. Please retry.',
    loading: 'Loading order requests…',
    submitted: 'Submitted',
    paymentMethod: 'Payment method',
    paymentMethodNotRecorded: 'Not recorded',
    paymentTime: 'Payment time',
    paymentProof: 'Payment receipt',
    paymentProofReceived: 'Receipt received',
    paymentProofMissing: 'No receipt uploaded',
    playerId: 'Player ID',
    server: 'Server',
    platform: 'Platform',
    unitPrice: 'Unit price',
    lineTotal: 'Line total',
    statusHistory: 'Status updates',
    knownSubtotal: 'Known subtotal',
    unpricedPackages: (n) => `${n} package(s) awaiting a price`,
    rejectionReason: 'Rejection reason',
    pending: 'Pending',
    accepted: 'Accepted',
    processing: 'Processing',
    completed: 'Completed',
    rejected: 'Rejected',
  },
  offers: {
    eyebrow: 'Offers',
    title: 'Offers & promotions',
    sub: 'When we run a real offer, it appears here.',
    noneTitle: 'No active promotions right now',
    noneBody: "We don't invent discounts. When a genuine offer is available, you'll find it here and on our socials.",
    browse: 'Browse games',
    ask: 'Ask on WhatsApp',
  },
  faq: {
    eyebrow: 'FAQ',
    title: 'Questions, softly answered',
    items: [
      {
        q: 'How can I submit an application?',
        a: 'Simply choose your game and preferred package, enter the required account information, and follow the steps to complete your order.',
      },
      {
        q: 'Do I need to provide my account password?',
        a: 'Most games do not require a password. However, some games may require account login to complete the top-up. This will be clearly indicated for each game before placing your order.',
      },
      {
        q: 'How can I track my order?',
        a: "You can track your order through the track order status section on our website. You'll receive updates whenever your order status changes to accepted or rejected.",
      },
      {
        q: 'How long does the top-up process take?',
        a: "Orders are processed as quickly as possible. You'll receive an update whenever your order status changes.",
      },
      {
        q: 'What payment methods are available?',
        a: 'We support multiple payment methods, including BaridiMob, CCP, and Binance. Simply choose your preferred method and upload payment proof when required.',
      },
    ],
  },
  contact: {
    eyebrow: 'Contact',
    title: 'Say hello',
    sub: 'Reach us on WhatsApp, Facebook or Instagram.',
    whatsapp: 'WhatsApp',
    instagram: 'Instagram',
    facebook: 'Facebook',
    open: 'Open',
    soon: 'Link coming soon',
  },
  footer: {
    desc: 'An independent Algerian boutique for game top-up requests. Every request is reviewed and confirmed personally.',
    shop: 'Shop',
    games: 'Games',
    help: 'Help',
    contact: 'Contact',
    cart: 'Your cart',
    disclaimer: 'Celestia is an independent store and is not affiliated with, endorsed or sponsored by any game publisher. Game names and trademarks belong to their owners. Artwork is original illustration, not official art.',
    rights: (year) => `© ${year} Celestia · Algeria · No online payment is taken on this site. We never ask for passwords or login codes.`,
  },
  notFound: {
    title: 'This page drifted away',
    body: "We couldn't find what you were looking for.",
    home: 'Back home',
  },
  error: {
    title: 'Something went wrong',
    body: 'This part of the page hit an error. Your cart is safe.',
    retry: 'Try again',
  },
};

export const AR: Translations = {
  meta: {
    suffix: 'متجر سيليستيا',
    homeTitle: 'شحن الألعاب في الجزائر',
    homeDesc: 'متجر سيليستيا متجر جزائري مستقل لطلبات شحن الألعاب.',
    gamesTitle: 'كل الألعاب',
    gamesDesc: 'تصفح جميع الألعاب المتاحة لطلبات الشحن في متجر سيليستيا.',
    offersTitle: 'العروض',
    offersDesc: 'عروض وتخفيضات متجر سيليستيا الحالية.',
    cartTitle: 'السلة',
    cartDesc: 'راجع باقات الشحن المختارة في سلتك.',
    checkoutTitle: 'إتمام الطلب',
    checkoutDesc: 'أدخل معرّف اللاعب وأرسل طلب الشحن.',
    faqTitle: 'الأسئلة الشائعة',
    faqDesc: 'إجابات حول الطلب والمعرّفات والأسعار والتأكيد في سيليستيا.',
    contactTitle: 'تواصل معنا',
    contactDesc: 'تواصل مع سيليستيا عبر واتساب ووسائل التواصل.',
    reviewsTitle: 'تقييمات العملاء',
    reviewsDesc: 'اقرأ تقييمات العملاء المعتمدة وشارك تجربتك.',
    orderStatusTitle: 'حالة الطلب',
    orderStatusDesc: 'تابع حالة طلبك في متجر سيليستيا.',
    notFoundTitle: 'الصفحة غير موجودة',
    gameDesc: (name, currency) => `اطلب ${currency ? currency + ' ' : ''}للعبة ${name} من متجر سيليستيا.`,
  },
  announce: 'متجر مستقل لشحن الألعاب في الجزائر · كل طلب يُؤكَّد شخصيًا',
  nav: {
    home: 'الرئيسية',
    games: 'كل الألعاب',
    popular: 'الألعاب المميزة',
    offers: 'العروض',
    faq: 'الأسئلة الشائعة',
    contact: 'تواصل',
    main: 'التنقل الرئيسي',
    mobile: 'التنقل على الهاتف',
  },
  header: {
    search: 'ابحث عن لعبة',
    openMenu: 'فتح القائمة',
    closeMenu: 'إغلاق القائمة',
    menu: 'القائمة',
    home: 'الرئيسية - سيليستيا',
    cart: (n) => `السلة، ${n} ${n === 1 ? 'عنصر' : 'عناصر'}`,
    cartShort: 'السلة',
    switchTo: 'English',
    switchLabel: 'التبديل إلى الإنجليزية',
    language: 'اللغة',
    currencyLabel: 'العملة',
    currencySwitchLabel: 'تبديل العملة',
    skip: 'تخطي إلى المحتوى',
    scrollTop: 'العودة للأعلى',
    whatsapp: 'راسلنا على واتساب',
    closeSearch: 'إغلاق البحث',
  },
  search: {
    label: 'ابحث عن لعبة',
    placeholder: 'ابحث عن جينشين، شدات، روبوكس...',
    submit: 'بحث',
  },
  hero: {
    badge: 'سيليستيا · شحن الألعاب',
    title: 'عالم الألعاب أقرب إليك.',
    body: 'اكتشف باقات الشحن المتوفرة، اختر ما يناسبك وقدّم طلبك بسهولة. تجربة واضحة وبسيطة ومريحة.',
    shop: 'تسوّق الآن',
    browse: 'تصفح الألعاب',
    chip1: 'تأكيد شخصي',
    chip2: 'دون كلمات مرور',
  },
  home: {
    featuredTitle: 'ألعاب مميزة',
    featuredSub: 'عوالم نحبها، جاهزة لطلب الشحن القادم.',
    popularTitle: 'أبرز الباقات',
    popularSub: 'اختيارات فريق التحرير — تشكيلة منتقاة وليست ترتيبًا حسب المبيعات.',
    popularBadge: 'اختيار المحررين',
    offersTitle: 'العروض والتخفيضات',
    offersSub: 'عندما يكون لدينا عرض حقيقي، سيظهر هنا.',
    reviewsTitle: 'ماذا يقول عملاؤنا',
    reviewsSub: 'تظهر تقييمات العملاء هنا بعد المراجعة.',
    prev: 'التقييمات السابقة',
    next: 'التقييمات التالية',
    reviewsRegion: 'تقييمات العملاء',
    categoriesTitle: 'تصفح حسب الفئة',
    categoriesSub: 'اختر نوع مغامرتك.',
    faqTitle: 'أسئلة بإجابات لطيفة',
    faqAll: 'عرض كل الأسئلة',
    socialTitle: 'ابقَ قريبًا من سيليستيا',
    socialSub: 'راسلنا أو تابعنا على صفحاتنا.',
    viewAll: 'عرض الكل',
    statement: 'متجر مستقل لشحن الألعاب في الجزائر. تتم مراجعة كل طلب وتأكيد تفاصيله قبل المعالجة.',
    benefit1: 'تأكيد شخصي',
    benefit1d: 'نؤكد معك الباقة والمعرّف والسعر قبل التنفيذ.',
    benefit2: 'معرّف اللاعب فقط',
    benefit2d: 'لا نطلب أبدًا كلمات المرور أو رموز الدخول.',
    benefit3: 'لا يوجد دفع إلكتروني',
    benefit3d: 'لا يُخصم أي مبلغ على هذا الموقع.',
  },
  categories: {
    moba: 'موبا',
    rpg: 'مغامرات عالم مفتوح',
    'battle-royale': 'باتل رويال',
    romance: 'رومانسية',
    sandbox: 'عالم مفتوح للإبداع',
    action: 'ألعاب حركة ولعب جماعي',
  },
  gameCount: (n) => `${n} ${n === 1 ? 'لعبة' : n === 2 ? 'لعبتان' : 'ألعاب'}`,
  price: {
    onRequest: 'السعر عند الطلب',
    onRequestShort: 'عند الطلب',
    currency: 'د.ج',
    from: 'ابتداءً من',
  },
  card: {
    browse: 'تصفح الباقات',
    packages: (n) => `${n} باقات`,
  },
  games: {
    eyebrow: 'الكتالوج',
    title: 'كل الألعاب',
    popularTitle: 'الألعاب المميزة',
    sub: 'اختر اللعبة والباقة المناسبة. نؤكد التفاصيل قبل التنفيذ.',
    popularSub: 'اختيارات فريق التحرير — تشكيلة منتقاة، وليست ترتيبًا حسب المبيعات.',
    all: 'الكل',
    popularOnly: 'المختارات المميزة',
    sort: 'ترتيب حسب',
    filters: 'التصفية حسب الفئة',
    sortFeatured: 'المختارة',
    sortAz: 'الاسم أ–ي',
    sortZa: 'الاسم ي–أ',
    sortPackages: 'الأكثر باقات',
    results: (n) => `${n} ${n === 1 ? 'لعبة' : n === 2 ? 'لعبتان' : 'ألعاب'}`,
    emptyTitle: 'لا توجد نتائج لهذا البحث',
    emptyBody: 'يمكن البحث باسم لعبة أو عملة مثل شدات أو روبوكس، أو مسح التصفية.',
    reset: 'مسح التصفية',
  },
  game: {
    back: 'كل الألعاب',
    packages: 'الباقات',
    illustrative: 'كميات الباقات توضيحية وقابلة للتعديل، وتخضع للتأكيد. تُعرض الأسعار عند توفرها؛ وحتى ذلك الحين كل باقة سعرها عند الطلب.',
    add: 'إضافة إلى السلة',
    added: 'أُضيفت إلى السلة',
    addedDesc: (label, qty) => `${label} × ${qty}`,
    viewCart: 'عرض السلة',
    qty: 'الكمية',
    dec: 'إنقاص الكمية',
    inc: 'زيادة الكمية',
    qtyFor: (label) => `الكمية لـ ${label}`,
    needTitle: 'ما نحتاجه منك',
    need: (label) => label,
    needServer: (label) => label,
    never: 'أبدًا لا كلمة مرور ولا رمز دخول',
    notFound: 'اللعبة غير موجودة',
    notFoundBody: 'هذه اللعبة غير موجودة في الكتالوج.',
  },
  cart: {
    eyebrow: 'السلة',
    title: 'اختيارات الألعاب',
    empty: 'السلة فارغة',
    emptyBody: 'اختر لعبة وباقة لبدء الطلب.',
    browse: 'تصفح الألعاب',
    remove: (label) => `إزالة ${label}`,
    removed: 'أُزيلت من السلة',
    clear: 'إفراغ السلة',
    clearTitle: 'إفراغ السلة؟',
    clearBody: 'ستُزال كل الباقات. لا يمكن التراجع.',
    cancel: 'إلغاء',
    confirmClear: 'نعم، إفراغ السلة',
    cleared: 'السلة الآن فارغة',
    continue: 'متابعة التسوق',
    checkout: 'إتمام الطلب',
    summary: 'الملخص',
    unit: 'سعر الوحدة',
    items: 'العناصر',
    knownSubtotal: 'المجموع المعروف',
    unpriced: 'السعر عند الطلب',
    unpricedN: (n) => `${n} ${n === 1 ? 'باقة' : 'باقات'}`,
    total: 'الإجمالي',
    tbc: 'سيُحدَّد لاحقًا',
    note: 'تتم مراجعة الأسعار والتوفر قبل التنفيذ. تُراجع المدفوعات يدويًا ولا ينفذ الموقع أي تحويل.',
  },
  checkout: {
    eyebrow: 'إتمام الطلب',
    title: 'أوشكت على الانتهاء',
    sub: 'أدخل تفاصيل حسابك ومعلومات الدفع، ثم أرسل طلبك عبر سيليستيا.',
    details: 'بيانات التواصل',
    name: 'الاسم',
    namePh: 'اسم الحساب داخل اللعبة',
    nameHint: 'أدخل الاسم الظاهر على حساب اللعبة للتحقق من الشحن.',
    phone: 'رقم الهاتف',
    phonePh: '05XX XX XX XX',
    phonePrivacyNote: 'نستخدم رقم هاتفك فقط للتواصل معك إذا تعذّر الشحن.',
    email: 'البريد الإلكتروني',
    emailPh: 'you@example.com',
    emailHint: 'اختياري — لتلقي تحديثات عند قبول الطلب أو اكتماله.',
    errEmail: 'أدخل بريدًا إلكترونيًا صحيحًا.',
    accounts: 'حسابات الألعاب',
    accountsNote: 'أدخل معرّف اللعبة والسيرفر أو المنصة المطلوبة. تتحقق الفحوصات من التنسيق فقط ولا ترتبط بخوادم اللعبة. لا تشارك أبدًا كلمة المرور أو رمز التحقق.',
    paymentMethod: 'طريقة الدفع',
    paymentMethodNote: 'اختر طريقة واتبع تفاصيل الدفع أدناه. تُراجع المدفوعات يدويًا.',
    paymentOptions: {
      baridimob: 'BaridiMob',
      ccp: 'CCP',
      binance: 'Binance',
    },
    errPaymentMethod: 'اختر طريقة دفع للمتابعة.',
    choose: (label) => `اختر ${label}`,
    notes: 'ملاحظات',
    optional: '(اختياري)',
    notesPh: 'أي ملاحظات إضافية؟',
    privacy: 'يُستخدم اسم الحساب داخل اللعبة للتحقق من الشحن. تُحفظ تفاصيل الطلب والدفع لإدارة طلبك وتتبعه، وتُراجع المدفوعات يدويًا.',
    channelTitle: 'طريقة إرسال الطلب',
    channelHint: 'يُرسل طلبك ويُتابع مباشرة داخل موقع سيليستيا.',
    websiteSubmissionLabel: 'تقديم طلب الشحن على الموقع',
    paymentTime: 'وقت الدفع',
    paymentTimeHint: 'أدخل التوقيت المحلي لإجراء الدفع.',
    errPaymentTime: 'أدخل وقت الدفع.',
    receiptLabel: 'إرفاق إيصال الدفع',
    receiptChoose: 'اختر صورة أو ملف PDF',
    receiptUploadHint: 'صورة أو ملف PDF · حتى 10 ميغابايت.',
    receiptOptional: '(اختياري)',
    receiptRemove: 'إزالة الإيصال',
    receiptTooLarge: 'يجب أن يكون حجم الإيصال 10 ميغابايت أو أقل.',
    receiptUnsupported: 'يرجى اختيار صورة (JPG أو PNG أو WEBP) أو ملف PDF.',
    receiptUploading: 'جارٍ رفع الإيصال…',
    receiptUploadFailed: 'تم حفظ الطلب لكن تعذر رفع الإيصال.',
    retryReceipt: 'إعادة محاولة رفع الإيصال',
    continueToTracking: 'المتابعة لمتابعة الطلب',
    paymentDetails: 'تفاصيل الدفع',
    paymentDetailsUnavailable: 'تفاصيل الدفع غير مهيأة بعد. يرجى اختيار طريقة أخرى أو التواصل مع سيليستيا.',
    paymentInstructions: 'التعليمات',
    baridimobNoticeTitle: 'تنبيه هام: إثبات الدفع مطلوب',
    baridimobNoticeBody: 'يجب إرسال إيصال الدفع الخاص بـ BaridiMob إلى البريد الإلكتروني للمتجر كإثبات للدفع:',
    ccpFirstName: 'الاسم',
    ccpLastName: 'اللقب',
    ccpAccountNumber: 'رقم حساب CCP',
    binancePayId: 'معرّف Binance Pay / رقم الحساب',
    binanceDefaultInstructions: 'استخدم معرّف Binance المرفق، ويرجى تأكيد العملة والشبكة قبل الإرسال.',
    copyPaymentDetails: 'نسخ',
    copyEmail: 'نسخ البريد',
    emailCopied: 'تم النسخ',
    paymentDetailsCopied: 'تم نسخ تفاصيل الدفع.',
    paymentDetailsCopyFailed: 'تعذر نسخ تفاصيل الدفع.',
    temporaryReference: '(مرجع مؤقت)',
    copyBeforeSubmit: 'انسخ رسالة الطلب قبل الإرسال إذا احتجت إليها.',
    submitting: 'جارٍ إرسال الطلب…',
    requestSaved: 'تم تسجيل طلبك بحالة قيد الانتظار.',
    submit: 'إتمام الطلب',
    summary: 'ملخص الطلب',
    edit: 'تعديل',
    empty: 'السلة فارغة',
    emptyBody: 'اختر باقة لعبة أولًا قبل إتمام الطلب.',
    copy: 'نسخ رسالة الطلب',
    copied: 'تم النسخ',
    copySuccess: 'تم نسخ رسالة الطلب بنجاح!',
    copyFail: 'تعذّر النسخ — يرجى تحديد النص يدويًا.',
    errName: 'أدخل اسم الحساب داخل اللعبة (من حرفين إلى 80 حرفًا).',
    errNameSecret: 'لا تدخل كلمة مرور أو رمز دخول في حقل اسم الحساب.',
    errPhone: 'أدخل رقم جوال جزائريًا صحيحًا، مثل 0551 23 45 67 أو +213 551 23 45 67.',
    errId: (label) => `يرجى إدخال ${label}.`,
    errIdFormat: (fmt) => `التنسيق غير صحيح. التنسيق المطلوب: ${fmt}.`,
    idFormatHint: (fmt) => `التنسيق المطلوب: ${fmt}.`,
    idFormatValid: 'التنسيق صحيح؛ لم يتم البحث عن الحساب عبر خوادم الألعاب.',
    errSecret: 'معرّف اللاعب فقط مطلوب. لا تشارك كلمات المرور أو الرموز.',
    errServer: (label) => `يرجى تحديد ${label}.`,
    errServerFormat: (fmt) => `يرجى إدخال قيمة صحيحة: ${fmt}.`,
    serverFormatHint: (fmt) => `التنسيق المطلوب: ${fmt}.`,
    serverSelectHint: 'اختر السيرفر الذي تستخدمه داخل اللعبة.',
    platformSelectHint: 'اختر المنصة التي تستخدم عليها هذا الحساب.',
    serverFormatValid: 'تم تسجيل القيمة؛ لم يتم البحث عن الحساب.',
    errNote: 'يرجى حذف أي كلمة مرور أو رمز. لا نحتاجها أبدًا.',
    errSummary: 'يرجى مراجعة الحقول المحددة.',
    msg: {
      hello: 'مرحبًا سيليستيا، أود تقديم طلب الشحن التالي:',
      qty: 'الكمية',
      unit: 'سعر الوحدة',
      line: 'مجموع السطر',
      known: 'المجموع المعروف',
      unpriced: (n) => `السعر عند الطلب: ${n} باقة/باقات`,
      total: 'المجموع',
      tbc: 'سيُؤكَّد لاحقًا',
      status: 'حالة الطلب: بانتظار التأكيد.',
      orderId: 'رقم الطلب',
      uid: 'معرّف اللاعب',
      customerInfo: 'بيانات العميل',
      name: 'الاسم',
      paymentMethod: 'طريقة الدفع',
      paymentTime: 'وقت الدفع',
      channel: 'قناة الإرسال',
      websiteChannel: 'موقع سيليستيا',
      paymentReceipt: 'إيصال الدفع',
      phone: 'رقم الهاتف',
      notes: 'ملاحظات',
      outro: 'يرجى تأكيد طلبي، شكرًا!',
    },
  },
  reviews: {
    nav: 'تقييمات العملاء',
    pageTitle: 'تقييمات العملاء',
    pageSubtitle: 'شارك تجربتك. تُراجع التقييمات قبل ظهورها للعامة.',
    formTitle: 'أضف تقييمًا',
    formSubtitle: 'أخبر اللاعبين الآخرين عن تجربتك.',
    ratingLabel: 'تقييمك',
    starsLabel: (n) => `${n} من 5 نجوم`,
    commentLabel: 'تعليقك',
    commentPlaceholder: 'أخبرنا عن تجربتك...',
    nameLabel: 'الاسم',
    namePlaceholder: 'الاسم المعروض',
    orderReferenceLabel: 'رقم الطلب',
    orderReferencePlaceholder: 'مرجع اختياري لمساعدتنا في التحقق',
    optional: '(اختياري)',
    submit: 'إرسال التقييم',
    submitting: 'جارٍ الإرسال…',
    submittedTitle: 'تم استلام التقييم',
    submittedBody: 'شكرًا لمشاركتك رأيك مع متجر سيليستيا.',
    validationError: 'تحقق من التقييم والتعليق ثم حاول مجددًا.',
    submitError: 'تعذر إرسال التقييم الآن. حاول مرة أخرى.',
    empty: 'لا توجد تقييمات معتمدة بعد.',
    loading: 'جارٍ تحميل التقييمات…',
    loadError: 'التقييمات غير متاحة مؤقتًا.',
    moderationNote: 'تُراجع التقييمات قبل النشر.',
    anonymous: 'عميل',
    outOfFive: 'من 5',
    approvedCount: (n) => `${n} تقييم معتمد`,
  },
  orders: {
    orderReference: 'رقم الطلب',
    statusLinkLabel: 'متابعة حالة الطلب',
    trackingTitle: 'متابعة الطلبات',
    trackingMenu: 'متابعة حالة الطلب',
    trackingCenterLink: 'تتبع الطلبات',
    trackingCenterTitle: 'تتبع طلباتك',
    trackingCenterSubtitle: 'تظهر روابط التتبع المحفوظة في هذا المتصفح هنا.',
    noSavedOrders: 'لا توجد طلبات محفوظة على هذا الجهاز بعد.',
    openOrder: 'عرض الطلب',
    copyTrackingLink: 'نسخ رابط التتبع',
    trackingLinkCopied: 'تم نسخ رابط التتبع.',
    trackingLoadError: 'تعذر تحميل هذا الطلب.',
    loading: 'جارٍ تحميل الطلبات…',
    submitted: 'تاريخ التقديم',
    paymentMethod: 'طريقة الدفع',
    paymentMethodNotRecorded: 'غير مسجل',
    paymentTime: 'وقت الدفع',
    paymentProof: 'إيصال الدفع',
    paymentProofReceived: 'تم استلام الإيصال',
    paymentProofMissing: 'لم يُرفع إيصال',
    playerId: 'معرّف اللاعب',
    server: 'السيرفر',
    platform: 'المنصة',
    unitPrice: 'سعر الوحدة',
    lineTotal: 'مجموع السطر',
    statusHistory: 'تحديثات الحالة',
    knownSubtotal: 'المجموع المعروف',
    unpricedPackages: (n) => `${n} باقة بانتظار السعر`,
    rejectionReason: 'سبب الرفض',
    pending: 'قيد الانتظار',
    accepted: 'مقبول',
    processing: 'قيد المعالجة',
    completed: 'مكتمل',
    rejected: 'مرفوض',
  },
  offers: {
    eyebrow: 'العروض',
    title: 'العروض والتخفيضات',
    sub: 'عندما يكون لدينا عرض حقيقي، سيظهر هنا.',
    noneTitle: 'لا توجد عروض حاليًا',
    noneBody: 'لا نضيف تخفيضات غير حقيقية. عند توفر عرض حقيقي سيظهر هنا وعلى صفحاتنا.',
    browse: 'تصفح الألعاب',
    ask: 'الاستفسار عبر واتساب',
  },
  faq: {
    eyebrow: 'الأسئلة الشائعة',
    title: 'أسئلة بإجابات لطيفة',
    items: [
      {
        q: 'كيف يمكنني تقديم طلب؟',
        a: 'يمكنك اختيار اللعبة والباقة المناسبة، ثم إدخال معلومات حسابك وإتمام خطوات الطلب الموضحة على الموقع.',
      },
      {
        q: 'هل أحتاج إلى كلمة مرور حسابي؟',
        a: 'معظم الألعاب لا تتطلب كلمة مرور، لكن بعض الألعاب تحتاج إلى تسجيل الدخول للحساب لإتمام عملية الشحن. سيتم توضيح ذلك حسب اللعبة قبل الطلب.',
      },
      {
        q: 'كيف يمكنني متابعة حالة طلبي؟',
        a: 'يمكنك متابعة طلبك من خلال قسم «طلباتي» في الموقع، وستظهر لك آخر التحديثات عند قبول الطلب أو رفضه.',
      },
      {
        q: 'كم يستغرق إتمام عملية الشحن؟',
        a: 'تتم معالجة الطلبات في أقرب وقت ممكن، وستتلقى تحديثًا عند تغيير حالة طلبك.',
      },
      {
        q: 'ما هي طرق الدفع المتاحة؟',
        a: 'نوفر عدة طرق للدفع، منها BaridiMob وCCP وBinance. يمكنك اختيار الطريقة المناسبة وإرفاق إثبات الدفع عند الحاجة.',
      },
    ],
  },
  contact: {
    eyebrow: 'تواصل',
    title: 'مرحبًا',
    sub: 'تواصل معنا عبر واتساب أو فيسبوك أو إنستغرام.',
    whatsapp: 'واتساب',
    instagram: 'إنستغرام',
    facebook: 'فيسبوك',
    open: 'فتح',
    soon: 'الرابط قريبًا',
  },
  footer: {
    desc: 'متجر جزائري مستقل لطلبات شحن الألعاب. كل طلب يُراجع ويُؤكَّد شخصيًا.',
    shop: 'المتجر',
    games: 'الألعاب',
    help: 'المساعدة',
    contact: 'تواصل',
    cart: 'السلة',
    disclaimer: 'سيليستيا متجر مستقل وغير تابع أو معتمد أو مدعوم من أي ناشر ألعاب. أسماء الألعاب وعلاماتها التجارية ملك لأصحابها. الرسومات أصلية وليست رسمية.',
    rights: (year) => `© ${year} سيليستيا · الجزائر · لا يتم أي دفع إلكتروني على هذا الموقع. لا نطلب أبدًا كلمات المرور أو رموز الدخول.`,
  },
  notFound: {
    title: 'هذه الصفحة ابتعدت قليلًا',
    body: 'تعذّر العثور على الصفحة المطلوبة.',
    home: 'العودة إلى الرئيسية',
  },
  error: {
    title: 'حدث خطأ ما',
    body: 'واجه هذا الجزء من الصفحة خطأ. السلة محفوظة.',
    retry: 'إعادة المحاولة',
  },
};

export function getContentText(key: string, fallback: string, lang: Lang): string {
  const entry = CONTENT_OVERRIDES[key];
  if (!entry) return fallback;
  const val = entry[lang]?.trim() || entry.en?.trim() || '';
  return val || fallback;
}

export function isSectionVisible(section: string): boolean {
  return CONTENT_OVERRIDES[`section.${section}`]?.visible ?? true;
}

export function getWhatsAppLink(text?: string): string {
  const base = `https://wa.me/${STORE_SETTINGS.whatsappNumber}`;
  if (text && text.trim()) {
    return `${base}?text=${encodeURIComponent(text)}`;
  }
  return base;
}

export type CurrencyCode = 'DZD' | 'USD';

export const DEFAULT_USD_TO_DZD_RATE = STORE_SETTINGS.usdToDzdRate || 250;

export function formatNumberSpace(n: number): string {
  return new Intl.NumberFormat('en-US').format(n).replaceAll(',', ' ');
}

export function convertDzdToUsd(amountDzd: number, usdToDzdRate: number = DEFAULT_USD_TO_DZD_RATE): number {
  const safeRate = Number.isFinite(usdToDzdRate) && usdToDzdRate > 0 ? usdToDzdRate : DEFAULT_USD_TO_DZD_RATE;
  return Math.round((amountDzd / safeRate) * 100) / 100;
}

export function formatUsdAmount(amountUsd: number): string {
  const formatted = (Number.isFinite(amountUsd) ? amountUsd : 0).toFixed(2);
  return `\u2066$${formatted}\u2069`;
}

export function formatDzd(n: number, lang: Lang): string {
  const num = formatNumberSpace(Math.round(n));
  return lang === 'ar' ? `\u2067\u2066${num}\u2069 د.ج\u2069` : `\u2066${num} DZD\u2069`;
}

export function formatCurrencyAmount(
  amountDzd: number,
  currency: CurrencyCode,
  lang: Lang,
  usdToDzdRate: number = DEFAULT_USD_TO_DZD_RATE
): string {
  if (currency === 'USD') {
    return formatUsdAmount(convertDzdToUsd(amountDzd, usdToDzdRate));
  }
  return formatDzd(amountDzd, lang);
}

export function formatPackagePrice(
  priceDzd: number | null,
  lang: Lang,
  t: Translations,
  currency: CurrencyCode = 'DZD',
  usdToDzdRate: number = DEFAULT_USD_TO_DZD_RATE
): string {
  if (priceDzd === null || !(priceDzd > 0)) return t.price.onRequest;
  return formatCurrencyAmount(priceDzd, currency, lang, usdToDzdRate);
}

export function formatPkgLabel(game: GameItem, pkg: GamePackage, lang: Lang): string {
  if (pkg.name) return pkg.name[lang] || pkg.name.en;
  if (pkg.amount !== null) {
    const curr = game.currency[lang] || game.currency.en;
    return `${formatNumberSpace(pkg.amount)}${curr ? ` ${curr}` : ''}`;
  }
  return pkg.id;
}

export function normalizeAlgerianPhone(raw: string): string | null {
  const cleaned = raw
    .replaceAll(/[\s.\-()]/gu, '')
    .replaceAll(/[٠-٩۰-۹]/gu, (ch) => {
      const code = ch.codePointAt(0) ?? 0;
      return String(code - (code >= 1776 ? 1776 : 1632));
    });
  const m = cleaned.match(/^(?:\+213|00213|213|0)([567]\d{8})$/u);
  return m ? `0${m[1]}` : null;
}

export function normalizeSearch(str: string): string {
  return str
    .toLowerCase()
    .replaceAll(/[\u064B-\u0652\u0640]/gu, '')
    .replaceAll(/[أإآ]/gu, 'ا')
    .replaceAll('ى', 'ي')
    .replaceAll('ة', 'ه')
    .replaceAll(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}
