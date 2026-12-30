export interface LocalizedText {
  en: string;
  ar: string;
}

export interface ServerOption {
  value: string;
  label: LocalizedText;
}

export type ServerConfig =
  | {
      kind: "select";
      label: LocalizedText;
      options: ServerOption[];
    }
  | {
      kind: "text";
      label: LocalizedText;
      placeholder: LocalizedText;
      hint?: LocalizedText;
    };

export interface GamePackage {
  id: string;
  amount: number | null;
  priceDzd: number | null;
  regularPriceDzd: number | null;
  name: LocalizedText | null;
  image: string | null;
  order?: number;
  available?: boolean;
}

export type GameCategory = "moba" | "rpg" | "battle-royale" | "romance" | "sandbox" | "action";

export interface GameItem {
  slug: string;
  name: string;
  nameAr: string;
  aliases: string[];
  currency: LocalizedText;
  category: GameCategory;
  image: string;
  featured: boolean;
  popular: boolean;
  visible?: boolean;
  displayOrder?: number;
  tagline: LocalizedText;
  description: LocalizedText;
  accountLabel: LocalizedText;
  accountPlaceholder: LocalizedText;
  accountHint: LocalizedText;
  server: ServerConfig | null;
  platform: ServerConfig | null;
  note: LocalizedText | null;
  packageNote: LocalizedText | null;
  packages: GamePackage[];
}

export interface StoreOffer {
  id: string;
  gameSlug: string;
  packageId: string;
  title: LocalizedText;
  detail: LocalizedText;
  salePriceDzd: number;
  regularPriceDzd: number | null;
}

export interface StoreBanner {
  id: string;
  image: string;
  title: LocalizedText;
  subtitle?: LocalizedText;
  destination?: string;
}

export interface SiteImagesSettings {
  logo: string;
  heroCard1: string;
  heroCard2: string;
  heroCard3: string;
}

export interface IntroSettings {
  enabled: boolean;
  title: string;
  subtitle: string;
  durationMs: number;
  showMoon: boolean;
  showShootingStar: boolean;
}

export const STORE_SETTINGS = {
  "storeName": "Celestia Store",
  "currency": "DZD",
  "defaultCurrency": "DZD" as "DZD" | "USD",
  "usdToDzdRate": 250,
  "exchangeRates": {
    "USD": 250
  },
  "siteImages": {
    "logo": "/media/games/celestia-logo.png",
    "heroCard1": "/media/games/genshin.jpg",
    "heroCard2": "/media/games/lads.jpg",
    "heroCard3": "/media/games/hsr.jpg"
  } as SiteImagesSettings,
  "intro": {
    "enabled": true,
    "title": "Celestia",
    "subtitle": "gaming top-ups",
    "durationMs": 2500,
    "showMoon": true,
    "showShootingStar": true
  } as IntroSettings,
  "whatsappNumber": "213652069902",
  "whatsappDisplay": "0652 06 99 02",
  "instagramUrl": "https://www.instagram.com/_celestia_crystals?lqvp=cWR4ODlyM25kd2xr",
  "facebookUrl": "https://www.facebook.com/profile.php?id=61596682757767",
  "messengerUrl": "https://m.me/61596682757767",
  "contactEmail": "celestia.crystals00@gmail.com",
  "maxQty": 10
} as const;

export const CONTENT_OVERRIDES: Record<string, { en: string; ar: string; visible: boolean }> = {
  "faq.q0": {
    "en": "How can I submit an application?",
    "ar": "كيف يمكنني تقديم طلب؟",
    "visible": true
  },
  "faq.a0": {
    "en": "Simply choose your game and preferred package, enter the required account information, and follow the steps to complete your order.",
    "ar": "يمكنك اختيار اللعبة والباقة المناسبة، ثم إدخال معلومات حسابك وإتمام خطوات الطلب الموضحة على الموقع.",
    "visible": true
  },
  "faq.q1": {
    "en": "Do I need to provide my account password?",
    "ar": "هل أحتاج إلى كلمة مرور حسابي؟",
    "visible": true
  },
  "faq.a1": {
    "en": "Most games do not require a password. However, some games may require account login to complete the top-up. This will be clearly indicated for each game before placing your order.",
    "ar": "معظم الألعاب لا تتطلب كلمة مرور، لكن بعض الألعاب تحتاج إلى تسجيل الدخول للحساب لإتمام عملية الشحن. سيتم توضيح ذلك حسب اللعبة قبل الطلب.",
    "visible": true
  },
  "faq.q2": {
    "en": "How can I track my order?",
    "ar": "كيف يمكنني متابعة حالة طلبي؟",
    "visible": true
  },
  "faq.a2": {
    "en": "You can track your order through the track order status section on our website. You'll receive updates whenever your order status changes to accepted or rejected.",
    "ar": "يمكنك متابعة طلبك من خلال قسم «طلباتي» في الموقع، وستظهر لك آخر التحديثات عند قبول الطلب أو رفضه.",
    "visible": true
  },
  "faq.q3": {
    "en": "How long does the top-up process take?",
    "ar": "كم يستغرق إتمام عملية الشحن؟",
    "visible": true
  },
  "faq.a3": {
    "en": "Orders are processed as quickly as possible. You'll receive an update whenever your order status changes.",
    "ar": "تتم معالجة الطلبات في أقرب وقت ممكن، وستتلقى تحديثًا عند تغيير حالة طلبك.",
    "visible": true
  },
  "faq.q4": {
    "en": "What payment methods are available?",
    "ar": "ما هي طرق الدفع المتاحة؟",
    "visible": true
  },
  "faq.a4": {
    "en": "We support multiple payment methods, including BaridiMob, CCP, and Binance. Simply choose your preferred method and upload payment proof when required.",
    "ar": "نوفر عدة طرق للدفع، منها BaridiMob وCCP وBinance. يمكنك اختيار الطريقة المناسبة وإرفاق إثبات الدفع عند الحاجة.",
    "visible": true
  },
  "faq.q5": {
    "en": "",
    "ar": "",
    "visible": true
  },
  "hero.badge": {
    "en": "",
    "ar": "",
    "visible": true
  },
  "hero.title": {
    "en": "",
    "ar": "عالم الالعاب اقرب اليك.",
    "visible": true
  },
  "hero.body": {
    "en": "Discover a simple and reliable way to top up your favorite games. Browse available packages, choose what you need, and place your order with ease.",
    "ar": "اكتشف باقات الشحن المتوفرة، اختار ما يناسبك وقدّم طلبك بسهولة. تجربة واضحة، بسيطة ومريحة.",
    "visible": true
  },
  "home.statement": {
    "en": "Independent gaming top-up store based in Algeria. Every order is reviewed and personally confirmed before processing.",
    "ar": "متجر مستقل لشحن الألعاب في الجزائر. تتم مراجعة كل طلب وتأكيد تفاصيله قبل المعالجة.",
    "visible": true
  },
  "section.banners": {
    "en": "",
    "ar": "",
    "visible": true
  },
  "section.featured": {
    "en": "",
    "ar": "",
    "visible": true
  },
  "section.popular": {
    "en": "",
    "ar": "",
    "visible": false
  },
  "section.offers": {
    "en": "",
    "ar": "",
    "visible": true
  },
  "section.reviews": {
    "en": "",
    "ar": "",
    "visible": true
  },
  "section.categories": {
    "en": "",
    "ar": "",
    "visible": false
  },
  "section.faq": {
    "en": "",
    "ar": "",
    "visible": true
  },
  "section.statement": {
    "en": "",
    "ar": "",
    "visible": false
  },
  "faq.a5": {
    "en": "",
    "ar": "",
    "visible": true
  }
};

export const OFFERS: StoreOffer[] = [];

export const BANNERS: StoreBanner[] = [];

export const CATEGORIES: GameCategory[] = ["moba", "rpg", "battle-royale", "romance", "sandbox", "action"];

export const GAMES: GameItem[] = [
  {
    "slug": "mobile-legends",
    "name": "Mobile Legends: Bang Bang",
    "nameAr": "موبايل ليجندز",
    "aliases": [
      "mlbb",
      "ml",
      "موبايل ليجند",
      "ماسات"
    ],
    "currency": {
      "en": "",
      "ar": ""
    },
    "category": "moba",
    "image": "/media/games/mlbb.jpg",
    "featured": true,
    "popular": true,
    "tagline": {
      "en": "Diamonds for skins, passes and your next climb.",
      "ar": "جواهر للسكينات والتذاكر."
    },
    "description": {
      "en": "Request Diamonds for your Mobile Legends: Bang Bang account. Share your User ID and Zone ID and we confirm the package and price with you before anything is processed.",
      "ar": "يمكن طلب الماسات لحساب Mobile Legends. أدخل معرّف المستخدم ورقم المنطقة لتأكيد الباقة والسعر قبل التنفيذ."
    },
    "accountLabel": {
      "en": "User ID",
      "ar": "معرّف المستخدم"
    },
    "accountPlaceholder": {
      "en": "e.g. 123456789",
      "ar": "مثال: 123456789"
    },
    "accountHint": {
      "en": "Copy the numeric User ID before the brackets; enter the bracketed Zone ID separately.",
      "ar": "انسخ معرّف المستخدم الرقمي قبل القوسين، وأدخل رقم المنطقة بين القوسين في الحقل المنفصل."
    },
    "server": {
      "kind": "text",
      "label": {
        "en": "Zone ID",
        "ar": "رقم المنطقة (Zone ID)"
      },
      "placeholder": {
        "en": "e.g. 2041",
        "ar": "مثال: 2041"
      },
      "hint": {
        "en": "Copy the digits in brackets next to your User ID; no fixed length is assumed.",
        "ar": "انسخ الأرقام بين القوسين بجانب معرّف المستخدم؛ لا يُفترض طول محدد."
      }
    },
    "platform": null,
    "note": null,
    "packageNote": null,
    "packages": [
      {
        "id": "mobile-legends-weeklypass",
        "amount": null,
        "priceDzd": 470,
        "regularPriceDzd": null,
        "name": {
          "en": "Weekly pass",
          "ar": "Weekly pass"
        },
        "image": "/media/pkgs/7374b7c0-d93a-4699-82b9-963a0e7aab14.png"
      },
      {
        "id": "mobile-legends-twilightpass",
        "amount": null,
        "priceDzd": 2300,
        "regularPriceDzd": null,
        "name": {
          "en": "Twilight pass",
          "ar": "Twilight pass"
        },
        "image": "/media/pkgs/5139956a-09a9-49dd-bd25-f899f8d2f47a.jpg"
      },
      {
        "id": "mobile-legends-50double",
        "amount": 50,
        "priceDzd": 300,
        "regularPriceDzd": null,
        "name": {
          "en": "50+5 diamonds (first top up bonus)",
          "ar": "50+5 diamonds (first top up bonus)"
        },
        "image": "/media/pkgs/164bc604-7ee3-4799-b7ff-816196b7bc57.png"
      },
      {
        "id": "mobile-legends-150double",
        "amount": 150,
        "priceDzd": 750,
        "regularPriceDzd": null,
        "name": {
          "en": "150+15 diamonds (first top up bonus)",
          "ar": "150+15 diamonds (first top up bonus)"
        },
        "image": "/media/pkgs/6ab219d9-14e2-4d78-9e0d-a4a5af88ab09.png"
      },
      {
        "id": "mobile-legends-250double",
        "amount": 250,
        "priceDzd": 1250,
        "regularPriceDzd": null,
        "name": {
          "en": "250+25 diamonds (first top up bonus)",
          "ar": "250+25 diamonds (first top up bonus)"
        },
        "image": "/media/pkgs/a712e912-67d3-45a6-8f88-bd5950471fbb.png"
      },
      {
        "id": "mobile-legends-500double",
        "amount": 500,
        "priceDzd": 2600,
        "regularPriceDzd": null,
        "name": {
          "en": "500+65 diamonds (first top up bonus)",
          "ar": "500+65 diamonds (first top up bonus)"
        },
        "image": "/media/pkgs/c6d9dac7-308e-4f03-9330-018994ee0ae2.png"
      },
      {
        "id": "mobile-legends-14",
        "amount": 14,
        "priceDzd": 130,
        "regularPriceDzd": null,
        "name": {
          "en": "Diamonds",
          "ar": "Diamonds"
        },
        "image": "/media/pkgs/a64558fb-4316-43be-bf27-e40b17cbb8ea.png"
      },
      {
        "id": "mobile-legends-42",
        "amount": 42,
        "priceDzd": 250,
        "regularPriceDzd": null,
        "name": {
          "en": "Diamonds",
          "ar": "Diamonds"
        },
        "image": "/media/pkgs/5ab48d15-3d6e-4947-afc3-759350271780.png"
      },
      {
        "id": "mobile-legends-70",
        "amount": 70,
        "priceDzd": 350,
        "regularPriceDzd": null,
        "name": {
          "en": "Diamonds",
          "ar": "Diamonds"
        },
        "image": "/media/pkgs/1b381e77-fc67-4330-987c-efa81e7d37f3.png"
      },
      {
        "id": "mobile-legends-86",
        "amount": 86,
        "priceDzd": 420,
        "regularPriceDzd": null,
        "name": {
          "en": "Diamonds",
          "ar": "Diamonds"
        },
        "image": "/media/pkgs/e7e0e574-587e-4af8-8470-619ab5355deb.png"
      },
      {
        "id": "mobile-legends-130",
        "amount": 130,
        "priceDzd": 680,
        "regularPriceDzd": null,
        "name": {
          "en": "Diamonds",
          "ar": "Diamonds"
        },
        "image": "/media/pkgs/ed2f24f4-b2ae-470f-848c-c840b9244011.png"
      },
      {
        "id": "mobile-legends-180",
        "amount": 180,
        "priceDzd": 760,
        "regularPriceDzd": null,
        "name": {
          "en": "Diamonds",
          "ar": "Diamonds"
        },
        "image": "/media/pkgs/68a2dfc0-b1f5-46bd-9fbc-29b79b2968cc.png"
      },
      {
        "id": "mobile-legends-234",
        "amount": 234,
        "priceDzd": 1150,
        "regularPriceDzd": null,
        "name": {
          "en": "Diamond",
          "ar": "Diamond"
        },
        "image": "/media/pkgs/7e9093c1-b811-40a7-a800-70c0b77ae469.png"
      },
      {
        "id": "mobile-legends-254",
        "amount": 254,
        "priceDzd": 1400,
        "regularPriceDzd": null,
        "name": {
          "en": "Diamonds",
          "ar": "Diamonds"
        },
        "image": "/media/pkgs/71f78c5a-e631-499b-aafb-0304b2c4d15d.png"
      },
      {
        "id": "mobile-legends-355",
        "amount": 355,
        "priceDzd": 1780,
        "regularPriceDzd": null,
        "name": {
          "en": "Diamonds",
          "ar": "Diamonds"
        },
        "image": "/media/pkgs/b1db2736-c8ee-4723-9544-2e083df7a1f3.png"
      },
      {
        "id": "mobile-legends-429",
        "amount": 429,
        "priceDzd": 2150,
        "regularPriceDzd": null,
        "name": {
          "en": "diamonds",
          "ar": "diamonds"
        },
        "image": "/media/pkgs/bf91f521-5b77-4580-aaff-ebdb49afd30e.png"
      },
      {
        "id": "mobile-legends-625",
        "amount": 625,
        "priceDzd": 2900,
        "regularPriceDzd": null,
        "name": {
          "en": "Diamonds",
          "ar": "Diamonds"
        },
        "image": "/media/pkgs/6bce1421-279b-4c68-8e0f-95688699157c.png"
      },
      {
        "id": "mobile-legends-940",
        "amount": 940,
        "priceDzd": 4850,
        "regularPriceDzd": null,
        "name": {
          "en": "Diamonds",
          "ar": "Diamonds"
        },
        "image": "/media/pkgs/92010594-300e-4db6-92aa-713c14052a1a.png"
      },
      {
        "id": "mobile-legends-1252",
        "amount": 1252,
        "priceDzd": 6700,
        "regularPriceDzd": null,
        "name": {
          "en": "Diamonds",
          "ar": "Diamonds"
        },
        "image": "/media/pkgs/c9a83f26-69ed-4dc5-a3f2-663b239bab04.png"
      },
      {
        "id": "mobile-legends-1860",
        "amount": 1860,
        "priceDzd": 8700,
        "regularPriceDzd": null,
        "name": {
          "en": "Diamonds",
          "ar": "Diamonds"
        },
        "image": "/media/pkgs/0c9510cb-7064-46da-81f4-2342b282477f.png"
      },
      {
        "id": "mobile-legends-2975",
        "amount": 2975,
        "priceDzd": 13000,
        "regularPriceDzd": null,
        "name": {
          "en": "Diamonds",
          "ar": "Diamonds"
        },
        "image": "/media/pkgs/7ff25cef-5501-44c5-b888-3a739cd166d7.png"
      }
    ]
  },
  {
    "slug": "genshin-impact",
    "name": "Genshin Impact",
    "nameAr": "جينشين إمباكت",
    "aliases": [
      "genshin",
      "gi",
      "جنشن",
      "جينشين",
      "كريستال"
    ],
    "currency": {
      "en": "",
      "ar": ""
    },
    "category": "rpg",
    "image": "/media/games/genshin.jpg",
    "featured": true,
    "popular": true,
    "tagline": {
      "en": "Genesis Crystals for wishes and Teyvat treasures.",
      "ar": "كريستالات التكوين لأمنياتك وكنوز تيفات."
    },
    "description": {
      "en": "Request Genesis Crystals for your Genshin Impact account. We need your UID and server so we can confirm availability and price with you first.",
      "ar": "يمكن طلب كريستالات التكوين لحساب Genshin Impact. يلزم رقم UID والسيرفر لتأكيد التوفر والسعر أولًا."
    },
    "accountLabel": {
      "en": "UID",
      "ar": "رقم UID"
    },
    "accountPlaceholder": {
      "en": "e.g. 712345678",
      "ar": "مثال: 712345678"
    },
    "accountHint": {
      "en": "Copy the complete numeric UID shown in-game and select the same server. No fixed UID length is enforced here.",
      "ar": "انسخ رقم UID كاملًا كما يظهر داخل اللعبة واختر السيرفر نفسه. لا نفرض طولًا محددًا للمعرّف."
    },
    "server": {
      "kind": "select",
      "label": {
        "en": "Server",
        "ar": "السيرفر"
      },
      "options": [
        {
          "value": "America",
          "label": {
            "en": "America",
            "ar": "أمريكا"
          }
        },
        {
          "value": "Europe",
          "label": {
            "en": "Europe",
            "ar": "أوروبا"
          }
        },
        {
          "value": "Asia",
          "label": {
            "en": "Asia",
            "ar": "آسيا"
          }
        },
        {
          "value": "TW, HK, MO",
          "label": {
            "en": "TW, HK, MO",
            "ar": "TW, HK, MO"
          }
        }
      ]
    },
    "platform": null,
    "note": null,
    "packageNote": null,
    "packages": [
      {
        "id": "genshin-impact-welkinmoon",
        "amount": null,
        "priceDzd": 1300,
        "regularPriceDzd": null,
        "name": {
          "en": "The blessing of the welkin moon",
          "ar": "The blessing of the welkin moon"
        },
        "image": "/media/pkgs/e0e3332f-7230-43ff-8d6c-4b716df0d223.png"
      },
      {
        "id": "genshin-impact-60",
        "amount": 60,
        "priceDzd": 300,
        "regularPriceDzd": null,
        "name": {
          "en": "Genesis Crystals",
          "ar": "Genesis Crystals"
        },
        "image": "/media/pkgs/c0e70b24-057d-47ba-b2bd-99ffae17d739.png"
      },
      {
        "id": "genshin-impact-300",
        "amount": 300,
        "priceDzd": 1400,
        "regularPriceDzd": null,
        "name": {
          "en": "Genesis Crystals",
          "ar": "Genesis Crystals"
        },
        "image": "/media/pkgs/faafeb92-68e3-4140-ad14-098f49d61608.png"
      },
      {
        "id": "genshin-impact-980-110",
        "amount": 980,
        "priceDzd": 4100,
        "regularPriceDzd": null,
        "name": {
          "en": "Genesis Crystals",
          "ar": "Genesis Crystals"
        },
        "image": "/media/pkgs/a6ca4a6f-75cb-4bbf-a79f-ce0a4ddc0ae0.png"
      },
      {
        "id": "genshin-impact-1980",
        "amount": 1980,
        "priceDzd": 8200,
        "regularPriceDzd": null,
        "name": {
          "en": "Genesis Crystals",
          "ar": "Genesis Crystals"
        },
        "image": "/media/pkgs/f653de06-c302-4977-9adf-e00f20925e9d.png"
      },
      {
        "id": "genshin-impact-3280",
        "amount": 3280,
        "priceDzd": 15000,
        "regularPriceDzd": null,
        "name": {
          "en": "Genesis Crystals",
          "ar": "Genesis Crystals"
        },
        "image": "/media/pkgs/87c9283d-ebc5-4723-8dcc-ddbace0e7fb9.png"
      },
      {
        "id": "genshin-impact-6480",
        "amount": 6480,
        "priceDzd": 28000,
        "regularPriceDzd": null,
        "name": {
          "en": "Genesis Crystals",
          "ar": "Genesis Crystals"
        },
        "image": "/media/pkgs/904b9c18-ad37-4a03-83a2-fe2b2cf9730b.png"
      }
    ]
  },
  {
    "slug": "honkai-star-rail",
    "name": "Honkai: Star Rail",
    "nameAr": "هونكاي ستار ريل",
    "aliases": [
      "hsr",
      "honkai",
      "هونكاي",
      "ستار ريل"
    ],
    "currency": {
      "en": "",
      "ar": ""
    },
    "category": "rpg",
    "image": "/media/games/hsr.jpg",
    "featured": true,
    "popular": false,
    "tagline": {
      "en": "Oneiric Shards for your next stop on the Express.",
      "ar": "شظايا حالمة لمحطتك التالية على القطار."
    },
    "description": {
      "en": "Request Oneiric Shards for your Honkai: Star Rail account. Share your UID and server; we reply with availability and price before fulfillment.",
      "ar": "يمكن طلب الشظايا الحالمة لحساب Honkai: Star Rail. أدخل UID والسيرفر لمعرفة التوفر والسعر قبل التنفيذ."
    },
    "accountLabel": {
      "en": "UID",
      "ar": "رقم UID"
    },
    "accountPlaceholder": {
      "en": "e.g. 801234567",
      "ar": "مثال: 801234567"
    },
    "accountHint": {
      "en": "Copy the complete numeric UID shown in-game and select the same server. No fixed UID length is enforced here.",
      "ar": "انسخ رقم UID كاملًا كما يظهر داخل اللعبة واختر السيرفر نفسه. لا نفرض طولًا محددًا للمعرّف."
    },
    "server": {
      "kind": "select",
      "label": {
        "en": "Server",
        "ar": "السيرفر"
      },
      "options": [
        {
          "value": "America",
          "label": {
            "en": "America",
            "ar": "أمريكا"
          }
        },
        {
          "value": "Europe",
          "label": {
            "en": "Europe",
            "ar": "أوروبا"
          }
        },
        {
          "value": "Asia",
          "label": {
            "en": "Asia",
            "ar": "آسيا"
          }
        },
        {
          "value": "TW, HK, MO",
          "label": {
            "en": "TW, HK, MO",
            "ar": "TW, HK, MO"
          }
        }
      ]
    },
    "platform": null,
    "note": null,
    "packageNote": null,
    "packages": [
      {
        "id": "honkai-star-rail-express-suply-pass",
        "amount": null,
        "priceDzd": 1300,
        "regularPriceDzd": null,
        "name": {
          "en": "Express supply pass",
          "ar": "Express supply pass"
        },
        "image": "/media/pkgs/68fbfc3d-59be-4d62-86fa-f874cd2f59be.webp"
      },
      {
        "id": "honkai-star-rail-60",
        "amount": 60,
        "priceDzd": 300,
        "regularPriceDzd": null,
        "name": {
          "en": "Oneiric shard",
          "ar": "Oneiric shard"
        },
        "image": "/media/pkgs/60dcf7c6-6e4b-4df9-8556-05ab44e441a1.png"
      },
      {
        "id": "honkai-star-rail-300",
        "amount": 300,
        "priceDzd": 1400,
        "regularPriceDzd": null,
        "name": {
          "en": "Oneiric shard",
          "ar": "Oneiric shard"
        },
        "image": "/media/pkgs/f87517de-c85c-474f-b8b3-67ef1993bfaa.png"
      },
      {
        "id": "honkai-star-rail-980",
        "amount": 980,
        "priceDzd": 4100,
        "regularPriceDzd": null,
        "name": {
          "en": "Oneiric shard",
          "ar": "Oneiric shard"
        },
        "image": "/media/pkgs/fc627181-0f52-4743-ab29-699632ddcb4a.png"
      },
      {
        "id": "honkai-star-rail-1980",
        "amount": 1980,
        "priceDzd": 8200,
        "regularPriceDzd": null,
        "name": {
          "en": "Oneiric shard",
          "ar": "Oneiric shard"
        },
        "image": "/media/pkgs/868a8967-de21-45c1-8c22-adb1f23fc125.png"
      },
      {
        "id": "honkai-star-rail-3280",
        "amount": 3280,
        "priceDzd": 15000,
        "regularPriceDzd": null,
        "name": {
          "en": "Oneiric shard",
          "ar": "Oneiric shard"
        },
        "image": "/media/pkgs/798d92da-3e04-4df3-98d6-b0ec0ef115d6.png"
      },
      {
        "id": "honkai-star-rail-6480",
        "amount": 6480,
        "priceDzd": 28000,
        "regularPriceDzd": null,
        "name": {
          "en": "Oneiric shard",
          "ar": "Oneiric shard"
        },
        "image": "/media/pkgs/5773248b-d1e9-4c08-93aa-e1914e59a2ff.png"
      }
    ]
  },
  {
    "slug": "wuthering-waves",
    "name": "Wuthering Waves",
    "nameAr": "وذرينغ ويفز",
    "aliases": [
      "wuwa",
      "ww",
      "ويذرينغ",
      "لونايت"
    ],
    "currency": {
      "en": "",
      "ar": ""
    },
    "category": "rpg",
    "image": "/media/games/wuwa.jpg",
    "featured": true,
    "popular": false,
    "tagline": {
      "en": "Lunites for convenes and resonance.",
      "ar": "لونايت للاستدعاءات والرنين."
    },
    "description": {
      "en": "Request Lunites for your Wuthering Waves account. Share your UID and server and we confirm everything on WhatsApp first.",
      "ar": "يمكن طلب اللونايت لحساب Wuthering Waves. أدخل UID والسيرفر لتأكيد التفاصيل عبر واتساب أولًا."
    },
    "accountLabel": {
      "en": "UID",
      "ar": "رقم UID"
    },
    "accountPlaceholder": {
      "en": "e.g. 900123456",
      "ar": "مثال: 900123456"
    },
    "accountHint": {
      "en": "Copy the complete numeric UID from your profile and choose its matching server; no fixed length is assumed.",
      "ar": "انسخ رقم UID كاملًا من ملفك الشخصي واختر السيرفر المطابق؛ لا يُفترض طول محدد."
    },
    "server": {
      "kind": "select",
      "label": {
        "en": "Server",
        "ar": "السيرفر"
      },
      "options": [
        {
          "value": "America",
          "label": {
            "en": "America",
            "ar": "أمريكا"
          }
        },
        {
          "value": "Europe",
          "label": {
            "en": "Europe",
            "ar": "أوروبا"
          }
        },
        {
          "value": "Asia",
          "label": {
            "en": "Asia",
            "ar": "آسيا"
          }
        },
        {
          "value": "SEA",
          "label": {
            "en": "SEA",
            "ar": "SEA"
          }
        },
        {
          "value": "HMT",
          "label": {
            "en": "HMT",
            "ar": "HMT"
          }
        }
      ]
    },
    "platform": null,
    "note": null,
    "packageNote": null,
    "packages": [
      {
        "id": "wuthering-waves-lunite-subsc",
        "amount": null,
        "priceDzd": 1300,
        "regularPriceDzd": null,
        "name": {
          "en": "Lunite subscription",
          "ar": "Lunite subscription"
        },
        "image": "/media/pkgs/b9bfecbd-d4ab-4da7-813a-d59ef2391e27.webp"
      },
      {
        "id": "wuthering-waves-60",
        "amount": 60,
        "priceDzd": 300,
        "regularPriceDzd": null,
        "name": {
          "en": "Lunite",
          "ar": "Lunite"
        },
        "image": "/media/pkgs/68d4a6ee-bbd4-48cc-a9ee-deb89896a5fa.jpg"
      },
      {
        "id": "wuthering-waves-300",
        "amount": 300,
        "priceDzd": 1400,
        "regularPriceDzd": null,
        "name": {
          "en": "Lunite",
          "ar": "Lunite"
        },
        "image": "/media/pkgs/f498fc86-60f6-4bcf-bede-311dec0c3d4a.jpg"
      },
      {
        "id": "wuthering-waves-980",
        "amount": 980,
        "priceDzd": 4100,
        "regularPriceDzd": null,
        "name": {
          "en": "Lunite",
          "ar": "Lunite"
        },
        "image": "/media/pkgs/f9ad89ab-876b-4d24-892a-6c2920df86a1.jpg"
      },
      {
        "id": "wuthering-waves-1980",
        "amount": 1980,
        "priceDzd": 8200,
        "regularPriceDzd": null,
        "name": {
          "en": "Lunite",
          "ar": "Lunite"
        },
        "image": "/media/pkgs/16ac3e1e-ca62-42e6-9dcc-f4113191af2e.jpg"
      },
      {
        "id": "wuthering-waves-3280",
        "amount": 3280,
        "priceDzd": 15000,
        "regularPriceDzd": null,
        "name": {
          "en": "Lunite",
          "ar": "Lunite"
        },
        "image": "/media/pkgs/ced14278-e4b8-4334-bca4-c8d4c92c5674.jpg"
      },
      {
        "id": "wuthering-waves-6480",
        "amount": 6480,
        "priceDzd": 28000,
        "regularPriceDzd": null,
        "name": {
          "en": "Lunite",
          "ar": "Lunite"
        },
        "image": "/media/pkgs/7f06bc9a-5b71-40af-a29f-a3fda0916d4a.jpg"
      }
    ]
  },
  {
    "slug": "love-and-deepspace",
    "name": "Love and Deepspace",
    "nameAr": "لوف آند ديب سبيس",
    "aliases": [
      "lads",
      "deepspace",
      "ديب سبيس",
      "أوروم"
    ],
    "currency": {
      "en": "",
      "ar": ""
    },
    "category": "romance",
    "image": "/media/games/lads.jpg",
    "featured": true,
    "popular": true,
    "tagline": {
      "en": "Crystals, passes, guaranteed draws and bundles.",
      "ar": "كريستالات وتذاكر وسحوبات مضمونة وباقات."
    },
    "description": {
      "en": "Request a listed Love and Deepspace item. Share your Hunter No. and game server; we confirm the exact item, price and availability before fulfillment.",
      "ar": "اطلب أحد منتجات Love and Deepspace المدرجة. أدخل رقم Hunter No. وسيرفر اللعبة؛ نؤكد المنتج والسعر والتوفر قبل التنفيذ."
    },
    "accountLabel": {
      "en": "Hunter No. (Player ID)",
      "ar": "رقم Hunter No. (معرّف اللاعب)"
    },
    "accountPlaceholder": {
      "en": "Your numeric Hunter No.",
      "ar": "رقم Hunter No. كما يظهر داخل اللعبة"
    },
    "accountHint": {
      "en": "Copy the complete numeric Hunter No. from your in-game profile. Never send your password. ID-based provider listings require this ID and the matching server.",
      "ar": "انسخ رقم Hunter No. كاملًا من ملفك الشخصي داخل اللعبة. لا ترسل كلمة المرور أبدًا. تتطلب قوائم الشحن بالمعرّف هذا الرقم والسيرفر المطابق."
    },
    "server": {
      "kind": "text",
      "label": {
        "en": "Game server / region",
        "ar": "سيرفر اللعبة / المنطقة"
      },
      "placeholder": {
        "en": "International - Asia/America/Europe",
        "ar": "International - Asia/America/Europe"
      },
      "hint": {
        "en": "Enter the server exactly as shown in-game. Other or regional servers need manual confirmation.",
        "ar": "أدخل اسم السيرفر تمامًا كما يظهر داخل اللعبة. تحتاج السيرفرات الإقليمية أو الأخرى إلى تأكيد يدوي."
      }
    },
    "platform": null,
    "note": {
      "en": "The reviewed LootBar ID-top-up listing is for the International server and asks for Hunter No. + server. These listed Crystals, passes and packs match its current product names; prices and availability still need WhatsApp confirmation. Other servers and rotating or unlisted items require manual confirmation. Never share your password.",
      "ar": "قائمة LootBar للشحن بالمعرّف التي راجعناها تخص سيرفر International وتتطلب Hunter No. والسيرفر. تطابق الكريستالات والتذاكر والباقات المدرجة أسماء منتجاتها الحالية؛ لكن يجب تأكيد الأسعار والتوفر عبر واتساب. تحتاج السيرفرات الأخرى والمنتجات المؤقتة أو غير المدرجة إلى تأكيد يدوي. لا تشارك كلمة المرور أبدًا."
    },
    "packageNote": {
      "en": "These item names and amounts match LootBar's current listing. DZD prices and availability are confirmed on WhatsApp before fulfillment.",
      "ar": "تطابق أسماء المنتجات والكميات قائمة LootBar الحالية. تُؤكَّد الأسعار بالدينار والتوفر عبر واتساب قبل التنفيذ."
    },
    "packages": [
      {
        "id": "lads-aurum-pass",
        "amount": null,
        "priceDzd": 1300,
        "regularPriceDzd": null,
        "name": {
          "en": "Aurum Pass",
          "ar": "Aurum Pass"
        },
        "image": "/media/pkgs/4eb2a1fc-cdb9-40f0-a7e0-40f05472a77e.png"
      },
      {
        "id": "lads-companionship-pack",
        "amount": null,
        "priceDzd": 4600,
        "regularPriceDzd": null,
        "name": {
          "en": "Companionship Pack",
          "ar": "Companionship Pack"
        },
        "image": "/media/pkgs/e5e54e44-9a6e-43b7-92c0-7ea29aeac11d.png"
      },
      {
        "id": "lads-60",
        "amount": 60,
        "priceDzd": 300,
        "regularPriceDzd": null,
        "name": {
          "en": "Crystals",
          "ar": "Crystals"
        },
        "image": "/media/pkgs/0eff2c88-8029-429c-87ee-25c42be2916b.png"
      },
      {
        "id": "lads-300",
        "amount": 300,
        "priceDzd": 1350,
        "regularPriceDzd": null,
        "name": {
          "en": "300 Crystals + 30 Diamonds",
          "ar": "300 Crystals + 30 Diamonds"
        },
        "image": "/media/pkgs/0a4bef8a-a79e-4526-9f52-da5f54bdb178.png"
      },
      {
        "id": "lads-450",
        "amount": 450,
        "priceDzd": 1820,
        "regularPriceDzd": null,
        "name": {
          "en": "450 Crystals + 90 Diamonds",
          "ar": "450 Crystals + 90 Diamonds"
        },
        "image": "/media/pkgs/971a77f8-b179-41d5-9f99-9a98412ea589.png"
      },
      {
        "id": "lads-980",
        "amount": 980,
        "priceDzd": 3700,
        "regularPriceDzd": null,
        "name": {
          "en": "980 Crystals + 150 Diamonds",
          "ar": "980 Crystals + 150 Diamonds"
        },
        "image": "/media/pkgs/bd898fa8-e029-46a8-9141-ae3f6f739402.png"
      },
      {
        "id": "lads-1980",
        "amount": 1980,
        "priceDzd": 7300,
        "regularPriceDzd": null,
        "name": {
          "en": "1980 Crystals + 360 Diamonds",
          "ar": "1980 Crystals + 360 Diamonds"
        },
        "image": "/media/pkgs/ce5459fc-6c38-46e9-969b-9523421e3790.png"
      },
      {
        "id": "lads-3280",
        "amount": 3280,
        "priceDzd": 13000,
        "regularPriceDzd": null,
        "name": {
          "en": "3280 Crystals + 720 Diamonds",
          "ar": "3280 Crystals + 720 Diamonds"
        },
        "image": "/media/pkgs/5987d048-e0cf-4a3a-9fe1-1ff5acb8f4a6.png"
      },
      {
        "id": "lads-6480",
        "amount": 6480,
        "priceDzd": 25000,
        "regularPriceDzd": null,
        "name": {
          "en": "6480 Crystals + 1600 Diamonds",
          "ar": "6480 Crystals + 1600 Diamonds"
        },
        "image": "/media/pkgs/ef79c27b-0532-461a-ba09-e7f7910b1a7e.png"
      }
    ]
  },
  {
    "slug": "pubg-mobile",
    "name": "PUBG Mobile",
    "nameAr": "ببجي موبايل",
    "aliases": [
      "pubg",
      "uc",
      "ببجي",
      "شدات",
      "يوسي"
    ],
    "currency": {
      "en": "",
      "ar": ""
    },
    "category": "battle-royale",
    "image": "/media/games/pubg.jpg",
    "featured": false,
    "popular": false,
    "tagline": {
      "en": "UC for Royale Pass, crates and drops.",
      "ar": "شدات للرويال باس والصناديق."
    },
    "description": {
      "en": "Request UC for your PUBG Mobile account. Share your Character ID and we confirm availability and price with you first.",
      "ar": "يمكن طلب شدات UC لحساب PUBG Mobile. أدخل معرّف الشخصية لتأكيد التوفر والسعر أولًا."
    },
    "accountLabel": {
      "en": "Character ID",
      "ar": "معرّف الشخصية"
    },
    "accountPlaceholder": {
      "en": "e.g. 5123456789",
      "ar": "مثال: 5123456789"
    },
    "accountHint": {
      "en": "Copy the complete numeric Character ID from your profile; the game version and regional availability are confirmed before fulfillment.",
      "ar": "انسخ معرّف الشخصية الرقمي كاملًا من ملفك الشخصي؛ يُؤكَّد إصدار اللعبة والتوفر حسب المنطقة قبل التنفيذ."
    },
    "server": null,
    "platform": null,
    "note": null,
    "packageNote": null,
    "packages": [
      {
        "id": "pubg-60",
        "amount": 60,
        "priceDzd": 300,
        "regularPriceDzd": null,
        "name": {
          "en": "UC",
          "ar": "UC"
        },
        "image": "/media/pkgs/548fdb17-76ac-4115-a09a-6a3357aa975e.png"
      },
      {
        "id": "pubg-325",
        "amount": 325,
        "priceDzd": 1400,
        "regularPriceDzd": null,
        "name": {
          "en": "UC",
          "ar": "UC"
        },
        "image": "/media/pkgs/5275548f-e796-4bbf-9253-33eeeca712e9.png"
      },
      {
        "id": "pubg-660",
        "amount": 660,
        "priceDzd": 2800,
        "regularPriceDzd": null,
        "name": {
          "en": "UC",
          "ar": "UC"
        },
        "image": "/media/pkgs/a98862a0-fb43-4011-b7f1-70a7e4f397ec.png"
      },
      {
        "id": "pubg-1800",
        "amount": 1800,
        "priceDzd": 6800,
        "regularPriceDzd": null,
        "name": {
          "en": "UC",
          "ar": "UC"
        },
        "image": "/media/pkgs/13925b36-b66a-4452-911d-d9e21333a34e.png"
      },
      {
        "id": "pubg-3850",
        "amount": 3850,
        "priceDzd": 14000,
        "regularPriceDzd": null,
        "name": {
          "en": "UC",
          "ar": "UC"
        },
        "image": "/media/pkgs/f3782a87-f346-4898-af12-49f32f233fcf.png"
      },
      {
        "id": "pubg-8100",
        "amount": 8100,
        "priceDzd": 27000,
        "regularPriceDzd": null,
        "name": {
          "en": "UC",
          "ar": "UC"
        },
        "image": "/media/pkgs/5ca4e531-92aa-4268-96f6-208a71344a0c.png"
      }
    ]
  },
  {
    "slug": "roblox",
    "name": "Roblox",
    "nameAr": "روبلوكس",
    "aliases": [
      "robux",
      "روبكس",
      "روبوكس"
    ],
    "currency": {
      "en": "",
      "ar": ""
    },
    "category": "sandbox",
    "image": "/media/games/roblox.jpg",
    "featured": true,
    "popular": false,
    "tagline": {
      "en": "Robux for experiences, items and style.",
      "ar": "روبوكس للتجارب والعناصر والستايل."
    },
    "description": {
      "en": "Request Robux for your Roblox account. Share your Roblox username; the method (for example a gift card) is confirmed with you on WhatsApp.",
      "ar": "يمكن طلب روبوكس لحساب Roblox. أدخل اسم المستخدم؛ وتُؤكَّد طريقة الشحن (مثل بطاقة هدية) عبر واتساب."
    },
    "accountLabel": {
      "en": "Roblox username",
      "ar": "اسم المستخدم في Roblox"
    },
    "accountPlaceholder": {
      "en": "e.g. star_player",
      "ar": "مثال: star_player"
    },
    "accountHint": {
      "en": "Enter your username, not your display name: 3–20 English letters or numbers, with at most one underscore (not at either end).",
      "ar": "أدخل اسم المستخدم لا الاسم الظاهر: من 3 إلى 20 حرفًا إنجليزيًا أو رقمًا، مع شرطة سفلية واحدة كحد أقصى (ليست في البداية أو النهاية)."
    },
    "server": null,
    "platform": null,
    "note": {
      "en": "Method and availability are confirmed on WhatsApp. We never ask for your password or login codes.",
      "ar": "تُؤكَّد الطريقة والتوفر عبر واتساب. لا نطلب أبدًا كلمة المرور أو رموز الدخول."
    },
    "packageNote": null,
    "packages": [
      {
        "id": "rbx-500",
        "amount": 500,
        "priceDzd": 1500,
        "regularPriceDzd": null,
        "name": {
          "en": "Robux",
          "ar": "Robux"
        },
        "image": "/media/pkgs/2b568b6e-5d55-4a24-9640-d8af3466ff3f.png"
      },
      {
        "id": "rbx-1000",
        "amount": 1000,
        "priceDzd": 2900,
        "regularPriceDzd": null,
        "name": {
          "en": "Robux",
          "ar": "Robux"
        },
        "image": "/media/pkgs/db3f4b6a-f323-4dcb-a4fa-04dc8e99df2a.png"
      },
      {
        "id": "rbx-2000",
        "amount": 2000,
        "priceDzd": 5000,
        "regularPriceDzd": null,
        "name": {
          "en": "Robux",
          "ar": "Robux"
        },
        "image": "/media/pkgs/13c9c796-901f-44f6-9bde-0feb5fb7d418.png"
      },
      {
        "id": "rbx-4500",
        "amount": 4500,
        "priceDzd": 13500,
        "regularPriceDzd": null,
        "name": {
          "en": "Robux",
          "ar": "Robux"
        },
        "image": "/media/pkgs/db7172ba-0d54-4dd9-9707-20ef13269e35.png"
      },
      {
        "id": "rbx-10000",
        "amount": 10000,
        "priceDzd": 27000,
        "regularPriceDzd": null,
        "name": {
          "en": "Robux",
          "ar": "Robux"
        },
        "image": "/media/pkgs/713f8541-9208-416a-8ef0-0ad0d348d324.png"
      }
    ]
  },
  {
    "slug": "free-fire",
    "name": "Free Fire",
    "nameAr": "فري فاير",
    "aliases": [
      "ff",
      "freefire",
      "فري فاير",
      "جواهر"
    ],
    "currency": {
      "en": "",
      "ar": ""
    },
    "category": "battle-royale",
    "image": "/media/games/free-fire.jpg",
    "featured": false,
    "popular": false,
    "tagline": {
      "en": "Diamonds for bundles, passes and personal style.",
      "ar": "جواهر للأطقم والتذاكر واللمسات الخاصة."
    },
    "description": {
      "en": "Request Diamonds for your Free Fire account. Share your Player ID; package availability and price are confirmed before anything is processed.",
      "ar": "يمكن طلب الجواهر لحساب Free Fire. أرسل معرّف اللاعب، وسنؤكد توفر الباقة وسعرها قبل تنفيذ أي طلب."
    },
    "accountLabel": {
      "en": "Player ID",
      "ar": "معرّف اللاعب"
    },
    "accountPlaceholder": {
      "en": "e.g. 123456789",
      "ar": "مثال: 123456789"
    },
    "accountHint": {
      "en": "Copy the complete numeric Player ID shown on your profile; no fixed length is assumed.",
      "ar": "انسخ معرّف اللاعب الرقمي كاملًا كما يظهر في ملفك الشخصي؛ لا يُفترض طول محدد."
    },
    "server": null,
    "platform": null,
    "note": null,
    "packageNote": null,
    "packages": [
      {
        "id": "free-fire-100",
        "amount": 100,
        "priceDzd": 280,
        "regularPriceDzd": null,
        "name": {
          "en": "Diamond",
          "ar": "Diamond"
        },
        "image": "/media/pkgs/bc0ab9e4-248e-4748-a0c4-de979621d6e1.png"
      },
      {
        "id": "free-fire-210",
        "amount": 210,
        "priceDzd": 560,
        "regularPriceDzd": null,
        "name": {
          "en": "Diamond",
          "ar": "Diamond"
        },
        "image": "/media/pkgs/feffe1dc-ac7f-4e25-9f83-31212803423b.png"
      },
      {
        "id": "free-fire-520",
        "amount": 520,
        "priceDzd": 1400,
        "regularPriceDzd": null,
        "name": {
          "en": "Diamond",
          "ar": "Diamond"
        },
        "image": "/media/pkgs/ba277035-9463-4226-9ded-b3de1ae7bc71.png"
      },
      {
        "id": "free-fire-1060",
        "amount": 1060,
        "priceDzd": 2700,
        "regularPriceDzd": null,
        "name": {
          "en": "Diamond",
          "ar": "Diamond"
        },
        "image": "/media/pkgs/fddd0d3c-2730-4e9b-bc0d-4bc5af1c78d5.png"
      },
      {
        "id": "free-fire-2180",
        "amount": 2180,
        "priceDzd": 5400,
        "regularPriceDzd": null,
        "name": {
          "en": "Diamond",
          "ar": "Diamond"
        },
        "image": "/media/pkgs/fde6f4d8-f63d-47d7-a311-22bc5a737cfd.png"
      },
      {
        "id": "free-fire-weekly",
        "amount": null,
        "priceDzd": 500,
        "regularPriceDzd": null,
        "name": {
          "en": "Weekly membership",
          "ar": "Weekly membership"
        },
        "image": "/media/pkgs/32860eff-7020-4e18-984e-1059ca0c7f63.png"
      },
      {
        "id": "free-fire-monthly",
        "amount": null,
        "priceDzd": 2450,
        "regularPriceDzd": null,
        "name": {
          "en": "Monthly membership",
          "ar": "Monthly membership"
        },
        "image": "/media/pkgs/795af17b-5b88-4d2d-af8a-98acff71b2a9.png"
      }
    ]
  },
  {
    "slug": "zenless-zone-zero",
    "name": "Zenless Zone Zero",
    "nameAr": "زينليس زون زيرو",
    "aliases": [
      "zzz",
      "zenless",
      "زنلس زون زيرو"
    ],
    "currency": {
      "en": "",
      "ar": ""
    },
    "category": "rpg",
    "image": "/media/games/zenless-zone-zero.jpg",
    "featured": false,
    "popular": false,
    "tagline": {
      "en": "Monochrome for your next mission in New Eridu.",
      "ar": "مونوكروم لمهمتك التالية في نيو إيريدو."
    },
    "description": {
      "en": "Request Monochrome for your Zenless Zone Zero account. Share your UID and server; availability and price are confirmed with you first.",
      "ar": "يمكن طلب مونوكروم لحساب Zenless Zone Zero. أرسل UID والسيرفر، وسنؤكد التوفر والسعر معك أولًا."
    },
    "accountLabel": {
      "en": "UID",
      "ar": "رقم UID"
    },
    "accountPlaceholder": {
      "en": "Your in-game UID",
      "ar": "رقم UID داخل اللعبة"
    },
    "accountHint": {
      "en": "Copy the complete numeric UID from your profile and select its matching server; no fixed length is assumed.",
      "ar": "انسخ رقم UID كاملًا من ملفك الشخصي واختر السيرفر المطابق؛ لا يُفترض طول محدد."
    },
    "server": {
      "kind": "select",
      "label": {
        "en": "Server",
        "ar": "السيرفر"
      },
      "options": [
        {
          "value": "America",
          "label": {
            "en": "America",
            "ar": "أمريكا"
          }
        },
        {
          "value": "Europe",
          "label": {
            "en": "Europe",
            "ar": "أوروبا"
          }
        },
        {
          "value": "Asia",
          "label": {
            "en": "Asia",
            "ar": "آسيا"
          }
        }
      ]
    },
    "platform": null,
    "note": null,
    "packageNote": null,
    "packages": [
      {
        "id": "zenless-zone-zero-inter-knot",
        "amount": null,
        "priceDzd": 1300,
        "regularPriceDzd": null,
        "name": {
          "en": "Inter knot membership",
          "ar": "Inter knot membership"
        },
        "image": "/media/pkgs/bfca6b53-11f0-4e70-982c-ea53cdce85e8.png"
      },
      {
        "id": "zenless-zone-zero-60",
        "amount": 60,
        "priceDzd": 300,
        "regularPriceDzd": null,
        "name": {
          "en": "Monochrome",
          "ar": "Monochrome"
        },
        "image": "/media/pkgs/02223bc8-18dd-43ee-8687-b8f2f8d7c0c8.png"
      },
      {
        "id": "zenless-zone-zero-300",
        "amount": 300,
        "priceDzd": 1400,
        "regularPriceDzd": null,
        "name": {
          "en": "Monochrome",
          "ar": "Monochrome"
        },
        "image": "/media/pkgs/df0ab895-6c07-44e9-bba3-e68bbb569ee9.png"
      },
      {
        "id": "zenless-zone-zero-980",
        "amount": 980,
        "priceDzd": 4100,
        "regularPriceDzd": null,
        "name": {
          "en": "Monochrome",
          "ar": "Monochrome"
        },
        "image": "/media/pkgs/d7c1854a-9469-404c-8a67-1d412422dec3.png"
      },
      {
        "id": "zenless-zone-zero-1980",
        "amount": 1980,
        "priceDzd": 8200,
        "regularPriceDzd": null,
        "name": {
          "en": "Monochrome",
          "ar": "Monochrome"
        },
        "image": "/media/pkgs/c32d9d0c-01fb-45e0-a450-2b7d927eea3a.png"
      },
      {
        "id": "zenless-zone-zero-3280",
        "amount": 3280,
        "priceDzd": 15000,
        "regularPriceDzd": null,
        "name": {
          "en": "Monochrome",
          "ar": "Monochrome"
        },
        "image": "/media/pkgs/fe042dff-0733-4084-be3e-040c70525c2c.png"
      },
      {
        "id": "zenless-zone-zero-6480",
        "amount": 6480,
        "priceDzd": 28000,
        "regularPriceDzd": null,
        "name": {
          "en": "Monochrome",
          "ar": "Monochrome"
        },
        "image": "/media/pkgs/ee21184d-66d3-4a41-b0a0-b63cb73c5cf1.png"
      }
    ]
  },
  {
    "slug": "neverness-to-everness",
    "name": "Neverness to Everness",
    "nameAr": "نيفرنس تو إيفرنس",
    "aliases": [
      "nte",
      "neverness",
      "neverness to everness"
    ],
    "currency": {
      "en": "",
      "ar": ""
    },
    "category": "rpg",
    "image": "/media/games/neverness-to-everness.jpg",
    "featured": false,
    "popular": false,
    "tagline": {
      "en": "Annulith for your next journey through Hethereau.",
      "ar": "أنوليث لرحلتك التالية في هيثيرو."
    },
    "description": {
      "en": "Request Annulith for your Neverness to Everness account. Share your UID; package availability and price are confirmed before anything is processed.",
      "ar": "يمكن طلب أنوليث لحساب Neverness to Everness. أرسل UID، وسنؤكد توفر الباقة وسعرها قبل تنفيذ أي طلب."
    },
    "accountLabel": {
      "en": "UID",
      "ar": "رقم UID"
    },
    "accountPlaceholder": {
      "en": "Your in-game UID",
      "ar": "رقم UID داخل اللعبة"
    },
    "accountHint": {
      "en": "Copy the complete numeric UID from your profile. Server and regional availability are confirmed before fulfillment.",
      "ar": "انسخ رقم UID كاملًا من ملفك الشخصي. يُؤكَّد السيرفر والتوفر حسب المنطقة قبل التنفيذ."
    },
    "server": null,
    "platform": null,
    "note": {
      "en": "UID top-ups and server support depend on region. We confirm the available method before fulfillment.",
      "ar": "يعتمد الشحن عبر UID ودعم السيرفر على المنطقة. نؤكد طريقة التنفيذ المتاحة قبل إتمام الطلب."
    },
    "packageNote": null,
    "packages": []
  },
  {
    "slug": "identity-v",
    "name": "Identity V",
    "nameAr": "آيدنتيتي فايف",
    "aliases": [
      "identity v",
      "idv",
      "آيدنتيتي"
    ],
    "currency": {
      "en": "",
      "ar": ""
    },
    "category": "action",
    "image": "/media/games/identity-v.jpg",
    "featured": true,
    "popular": true,
    "tagline": {
      "en": "Echoes for costumes, clues and manor moments.",
      "ar": "أصداء للأزياء والقرائن ولحظات القصر."
    },
    "description": {
      "en": "Request Echoes for your Identity V account. Share your in-game ID; availability and price are confirmed with you before anything is processed.",
      "ar": "يمكن طلب الأصداء لحساب Identity V. أرسل معرّفك داخل اللعبة، وسنؤكد التوفر والسعر قبل تنفيذ أي طلب."
    },
    "accountLabel": {
      "en": "Game ID",
      "ar": "معرّف اللعبة"
    },
    "accountPlaceholder": {
      "en": "Your numeric in-game ID",
      "ar": "المعرّف الرقمي داخل اللعبة"
    },
    "accountHint": {
      "en": "Copy the complete numeric Game ID from your profile. The official top-up route also asks for a server; enter its exact name as shown in your game.",
      "ar": "انسخ معرّف اللعبة الرقمي كاملًا من ملفك الشخصي. تطلب طريقة الشحن الرسمية السيرفر أيضًا؛ أدخل اسمه تمامًا كما يظهر في اللعبة."
    },
    "server": {
      "kind": "text",
      "label": {
        "en": "Server",
        "ar": "السيرفر"
      },
      "placeholder": {
        "en": "Enter the server name shown in-game",
        "ar": "أدخل اسم السيرفر كما يظهر داخل اللعبة"
      },
      "hint": {
        "en": "Copy the exact server name from your account. We confirm whether it is supported.",
        "ar": "انسخ اسم السيرفر كما يظهر في حسابك. نؤكد مدى دعمه."
      }
    },
    "platform": null,
    "note": {
      "en": "The official route requires a server, and its available choices may vary. Enter the exact name shown for your account; we confirm compatibility before fulfillment. Entering an ID does not verify the account.",
      "ar": "تتطلب الطريقة الرسمية سيرفرًا، وقد تختلف الخيارات المتاحة. أدخل الاسم المطابق لما يظهر لحسابك؛ نؤكد التوافق قبل التنفيذ. إدخال المعرّف لا يعني التحقق من الحساب."
    },
    "packageNote": null,
    "packages": [
      {
        "id": "identity-v-60",
        "amount": 60,
        "priceDzd": 300,
        "regularPriceDzd": null,
        "name": {
          "en": "Echoes",
          "ar": "Echoes"
        },
        "image": "/media/pkgs/278be1f6-2612-4366-b40e-6aa3652abe09.jpg"
      },
      {
        "id": "identity-v-185",
        "amount": 185,
        "priceDzd": 900,
        "regularPriceDzd": null,
        "name": {
          "en": "Echoes",
          "ar": "Echoes"
        },
        "image": "/media/pkgs/cb4e83e6-fc94-40b3-b5a1-bd9b4242e04f.jpg"
      },
      {
        "id": "identity-v-350",
        "amount": 350,
        "priceDzd": 1400,
        "regularPriceDzd": null,
        "name": {
          "en": "Echoes",
          "ar": "Echoes"
        },
        "image": "/media/pkgs/f7a17b94-a2fa-4c0d-ae7f-a830983d9146.jpg"
      },
      {
        "id": "identity-v-690",
        "amount": 690,
        "priceDzd": 2600,
        "regularPriceDzd": null,
        "name": {
          "en": "Echoes",
          "ar": "Echoes"
        },
        "image": "/media/pkgs/4b51b240-47fb-4ad1-930e-61fb55b8d2f2.jpg"
      },
      {
        "id": "identity-v-2025",
        "amount": 2025,
        "priceDzd": 3500,
        "regularPriceDzd": null,
        "name": {
          "en": "Echoes",
          "ar": "Echoes"
        },
        "image": "/media/pkgs/2010f35b-55b3-4fb6-9c2b-a8dcc2cead09.webp"
      },
      {
        "id": "identity-v-3330",
        "amount": 3330,
        "priceDzd": 16000,
        "regularPriceDzd": null,
        "name": {
          "en": "Echoes",
          "ar": "Echoes"
        },
        "image": "/media/pkgs/0687dfec-18ef-4ea4-bff4-203397510e7e.webp"
      }
    ]
  },
  {
    "slug": "marvel-rivals",
    "name": "Marvel Rivals",
    "nameAr": "مارفل رايفلز",
    "aliases": [
      "marvel rivals",
      "rivals",
      "مارفل"
    ],
    "currency": {
      "en": "",
      "ar": ""
    },
    "category": "action",
    "image": "/media/games/marvel-rivals.jpg",
    "featured": false,
    "popular": false,
    "tagline": {
      "en": "Lattice for your favorite heroes and looks.",
      "ar": "لاتيس لأبطالك المفضلين وإطلالاتهم."
    },
    "description": {
      "en": "Request Lattice for your Marvel Rivals account. Share your account ID; availability and price are confirmed with you before anything is processed.",
      "ar": "يمكن طلب لاتيس لحساب Marvel Rivals. أرسل معرّف الحساب، وسنؤكد التوفر والسعر معك قبل تنفيذ أي طلب."
    },
    "accountLabel": {
      "en": "Player UID",
      "ar": "رقم UID اللاعب"
    },
    "accountPlaceholder": {
      "en": "Your in-game UID",
      "ar": "رقم UID داخل اللعبة"
    },
    "accountHint": {
      "en": "Copy the complete UID from your in-game profile exactly. Choose the platform where this account is used; account progress does not transfer between platforms.",
      "ar": "انسخ رقم UID كاملًا كما يظهر في ملفك الشخصي داخل اللعبة. اختر المنصة التي تستخدم عليها هذا الحساب؛ لا ينتقل التقدم بين المنصات."
    },
    "server": {
      "kind": "select",
      "label": {
        "en": "Server",
        "ar": "السيرفر"
      },
      "options": [
        {
          "value": "11001",
          "label": {
            "en": "11001",
            "ar": "11001"
          }
        }
      ]
    },
    "platform": {
      "kind": "select",
      "label": {
        "en": "Platform",
        "ar": "المنصة"
      },
      "options": [
        {
          "value": "Steam",
          "label": {
            "en": "Steam",
            "ar": "Steam"
          }
        },
        {
          "value": "PlayStation",
          "label": {
            "en": "PlayStation",
            "ar": "PlayStation"
          }
        },
        {
          "value": "Xbox",
          "label": {
            "en": "Xbox",
            "ar": "Xbox"
          }
        },
        {
          "value": "Epic Store",
          "label": {
            "en": "Epic Store",
            "ar": "Epic Store"
          }
        },
        {
          "value": "Loading Bay",
          "label": {
            "en": "Loading Bay (NetEase)",
            "ar": "Loading Bay (NetEase)"
          }
        }
      ]
    },
    "note": {
      "en": "The official GamesClub route displays server 11001. The game has one shared server; platform accounts are separate. We confirm top-up availability before fulfillment, and entering an ID does not verify the account.",
      "ar": "تعرض طريقة GamesClub الرسمية السيرفر 11001. للعبة سيرفر مشترك واحد، لكن حسابات المنصات منفصلة. نؤكد توفر الشحن قبل التنفيذ؛ إدخال المعرّف لا يعني التحقق من الحساب."
    },
    "packageNote": null,
    "packages": [
      {
        "id": "marvel-rivals-100",
        "amount": 100,
        "priceDzd": 300,
        "regularPriceDzd": null,
        "name": {
          "en": "Lattices",
          "ar": "Lattices"
        },
        "image": "/media/pkgs/a2cde755-95c4-415c-830a-dab34d388791.webp"
      },
      {
        "id": "marvel-rivals-500",
        "amount": 500,
        "priceDzd": 1350,
        "regularPriceDzd": null,
        "name": {
          "en": "Lattices",
          "ar": "Lattices"
        },
        "image": "/media/pkgs/8c256949-aa27-4116-a229-47b5b6698a38.webp"
      },
      {
        "id": "marvel-rivals-1000",
        "amount": 1000,
        "priceDzd": 2500,
        "regularPriceDzd": null,
        "name": {
          "en": "Lattices",
          "ar": "Lattices"
        },
        "image": "/media/pkgs/2a14b801-0ee0-4128-8645-e5788a0fa0cc.webp"
      },
      {
        "id": "marvel-rivals-2180",
        "amount": 2180,
        "priceDzd": 4900,
        "regularPriceDzd": null,
        "name": {
          "en": "Lattices",
          "ar": "Lattices"
        },
        "image": "/media/pkgs/2424851a-6a98-4e21-a893-b8052b25af45.webp"
      },
      {
        "id": "marvel-rivals-5680",
        "amount": 5680,
        "priceDzd": 12200,
        "regularPriceDzd": null,
        "name": {
          "en": "Lattices",
          "ar": "Lattices"
        },
        "image": "/media/pkgs/8bf6b835-1936-4a47-9b59-9639e73d51c7.webp"
      }
    ]
  },
  {
    "slug": "heartopia",
    "name": "Heartopia",
    "nameAr": "هارتوبيا",
    "aliases": [],
    "currency": {
      "en": "",
      "ar": ""
    },
    "category": "sandbox",
    "image": "/media/pkgs/49b4164d-3cc7-4a11-9a76-36af032ab00d.jpg",
    "featured": true,
    "popular": true,
    "tagline": {
      "en": "A cozy world of creativity and adventure.",
      "ar": "عالم من الإبداع والمغامرات."
    },
    "description": {
      "en": "Build, explore, decorate, and create your own story in Heartopia. Enjoy a relaxing world full of creativity and endless possibilities.",
      "ar": "ابني، استكشف، زيّن واصنع قصتك الخاصة في هارتوبيا. عش تجربة مليئة بالإبداع والاستكشاف."
    },
    "accountLabel": {
      "en": "Player ID",
      "ar": "معرّف اللاعب"
    },
    "accountPlaceholder": {
      "en": "Your in-game player ID",
      "ar": "معرّف اللاعب داخل اللعبة"
    },
    "accountHint": {
      "en": "Copy the complete ID from your in-game profile. We confirm everything before fulfillment.",
      "ar": "انسخ المعرّف كاملًا من ملفك داخل اللعبة. نؤكد كل التفاصيل قبل التنفيذ."
    },
    "server": null,
    "platform": null,
    "note": null,
    "packageNote": null,
    "packages": [
      {
        "id": "heartopia-junior-membership",
        "amount": null,
        "priceDzd": 300,
        "regularPriceDzd": null,
        "name": {
          "en": "Junior membership",
          "ar": "Junior membership"
        },
        "image": "/media/pkgs/fffba2ea-2a3b-4279-9b2b-44fb2560ebc7.png"
      },
      {
        "id": "heartopia-full-mebership",
        "amount": null,
        "priceDzd": 900,
        "regularPriceDzd": null,
        "name": {
          "en": "Full membership",
          "ar": "Full membership"
        },
        "image": "/media/pkgs/e547d109-123c-418d-a8f5-7984b06dbff4.png"
      },
      {
        "id": "heartopia-festival-membership",
        "amount": null,
        "priceDzd": 1500,
        "regularPriceDzd": null,
        "name": {
          "en": "Festival membership",
          "ar": "Festival membership"
        },
        "image": "/media/pkgs/9df8c857-87e7-481a-bf2a-1c1c51f2b5b9.jpg"
      },
      {
        "id": "heartopia-deluxe-festival",
        "amount": null,
        "priceDzd": 3000,
        "regularPriceDzd": null,
        "name": {
          "en": "Deluxe Festival Package",
          "ar": "Deluxe Festival Package"
        },
        "image": "/media/pkgs/6bd72454-34a6-42c1-9399-414dfb7d630f.jpg"
      },
      {
        "id": "heartopia-heart20",
        "amount": 20,
        "priceDzd": 150,
        "regularPriceDzd": null,
        "name": {
          "en": "Heart",
          "ar": "قلب"
        },
        "image": "/media/pkgs/f3bba248-da0a-4328-9c94-aad9a1d9d4bd.webp"
      },
      {
        "id": "heartopia-heart60",
        "amount": 60,
        "priceDzd": 300,
        "regularPriceDzd": null,
        "name": {
          "en": "Heart",
          "ar": "قلب"
        },
        "image": "/media/pkgs/6f531d19-c625-45f4-a34f-8a232c2eb004.webp"
      },
      {
        "id": "heartopia-heart300",
        "amount": 300,
        "priceDzd": 1500,
        "regularPriceDzd": null,
        "name": {
          "en": "Heart",
          "ar": "قلب"
        },
        "image": "/media/pkgs/5dfd7d02-6315-4da9-a2d8-ad6fe3a88f0c.webp"
      },
      {
        "id": "heartopia-heart680",
        "amount": 680,
        "priceDzd": 3200,
        "regularPriceDzd": null,
        "name": {
          "en": "Heart",
          "ar": "قلب"
        },
        "image": "/media/pkgs/644cd8bf-0b58-4594-834a-eeabc4d405af.webp"
      },
      {
        "id": "heartopia-heart1280",
        "amount": 1280,
        "priceDzd": 5400,
        "regularPriceDzd": null,
        "name": {
          "en": "Heart",
          "ar": "قلب"
        },
        "image": "/media/pkgs/7d50d98a-bef8-492c-9318-b76332e91f8c.webp"
      },
      {
        "id": "heartopia-heart1980",
        "amount": 1980,
        "priceDzd": 8400,
        "regularPriceDzd": null,
        "name": {
          "en": "Heart",
          "ar": "قلب"
        },
        "image": "/media/pkgs/403f0c14-2579-4862-95e6-e299d10d3149.webp"
      },
      {
        "id": "heartopia-heart3280",
        "amount": 3280,
        "priceDzd": 13800,
        "regularPriceDzd": null,
        "name": {
          "en": "Heart",
          "ar": "قلب"
        },
        "image": "/media/pkgs/17137596-e2a6-4c1e-a1ec-2bbacd43f6ae.webp"
      },
      {
        "id": "heartopia-heart6480",
        "amount": 6480,
        "priceDzd": 27000,
        "regularPriceDzd": null,
        "name": {
          "en": "Heart",
          "ar": "قلب"
        },
        "image": "/media/pkgs/62f42c12-8857-4e14-b56a-f903e311e78f.webp"
      }
    ]
  }
];

export function getGameBySlug(slug: string): GameItem | undefined {
  return GAMES.find((g) => g.slug === slug);
}

export function getPackageById(game: GameItem, pkgId: string): GamePackage | undefined {
  return game.packages.find((p) => p.id === pkgId);
}

export function hasFixedPrice(pkg: GamePackage): pkg is GamePackage & { priceDzd: number } {
  return typeof pkg.priceDzd === "number" && Number.isFinite(pkg.priceDzd) && pkg.priceDzd > 0;
}

export function getPackageDisplayName(game: GameItem, pkg: GamePackage, lang: "en" | "ar"): string {
  if (pkg.name) return pkg.name[lang] || pkg.name.en;
  if (pkg.amount !== null) {
    return `${pkg.amount.toLocaleString("en-US")} ${game.currency[lang] || game.currency.en}`.trim();
  }
  return pkg.id;
}

const CANONICAL_GAME_MAP = new Map<string, GameItem>(GAMES.map((g) => [g.slug, g]));

export function repairCatalogGames(list: GameItem[]): GameItem[] {
  return list.map((game) => {
    const canonicalGame = CANONICAL_GAME_MAP.get(game.slug);
    const canonicalPkgMap = canonicalGame
      ? new Map<string, GamePackage>(canonicalGame.packages.map((p) => [p.id, p]))
      : null;

    const repairedImage =
      typeof game.image === "string" && game.image.trim()
        ? game.image
        : canonicalGame?.image || "";

    const rawPackages = Array.isArray(game.packages) ? game.packages : canonicalGame?.packages || [];
    const repairedPackages = rawPackages.map((pkg) => {
      const canonicalPkg = canonicalPkgMap?.get(pkg.id);
      let nextPkg: GamePackage = pkg;

      const pkgImg =
        typeof pkg.image === "string" && pkg.image.trim()
          ? pkg.image
          : canonicalPkg?.image || "";

      if (pkgImg !== pkg.image) {
        nextPkg = { ...nextPkg, image: pkgImg };
      }

      if (
        nextPkg.id === "mobile-legends-70" &&
        (nextPkg.priceDzd === null || nextPkg.priceDzd === undefined) &&
        nextPkg.name?.ar === "350"
      ) {
        nextPkg = {
          ...nextPkg,
          priceDzd: 350,
          name: {
            en: nextPkg.name?.en || "Diamonds",
            ar: "Diamonds",
          },
        };
      }

      if (
        nextPkg.id === "mobile-legends-weeklypass" &&
        nextPkg.priceDzd === 400 &&
        nextPkg.regularPriceDzd === 470
      ) {
        nextPkg = {
          ...nextPkg,
          priceDzd: 470,
          regularPriceDzd: null,
        };
      }

      if (
        nextPkg.id === "mobile-legends-twilightpass" &&
        nextPkg.priceDzd === 2000 &&
        nextPkg.regularPriceDzd === 2300
      ) {
        nextPkg = {
          ...nextPkg,
          priceDzd: 2300,
          regularPriceDzd: null,
        };
      }

      return nextPkg;
    });

    return {
      ...game,
      image: repairedImage,
      packages: repairedPackages,
    };
  });
}
