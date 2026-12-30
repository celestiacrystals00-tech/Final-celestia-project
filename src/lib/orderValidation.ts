import type { LocalizedText, ServerConfig } from '../data/catalog';

interface FieldRule {
  pattern: RegExp;
  format: LocalizedText;
  inputMode: 'numeric' | 'text';
}

const ID_RULES = new Map<string, FieldRule>([
  [
    'genshin-impact',
    {
      pattern: /^\d+$/u,
      format: {
        en: 'digits only; copy the complete UID shown in-game (no length limit is assumed)',
        ar: 'أرقام فقط؛ انسخ رقم UID كاملًا كما يظهر داخل اللعبة (لا يُفترض طول محدد)',
      },
      inputMode: 'numeric',
    },
  ],
  [
    'mobile-legends',
    {
      pattern: /^\d+$/u,
      format: {
        en: 'digits only; enter the User ID before the brackets, not the Zone ID',
        ar: 'أرقام فقط؛ أدخل معرّف المستخدم قبل القوسين، وليس رقم المنطقة',
      },
      inputMode: 'numeric',
    },
  ],
  [
    'honkai-star-rail',
    {
      pattern: /^\d+$/u,
      format: {
        en: 'digits only; copy the complete UID shown in-game (no length limit is assumed)',
        ar: 'أرقام فقط؛ انسخ رقم UID كاملًا كما يظهر داخل اللعبة (لا يُفترض طول محدد)',
      },
      inputMode: 'numeric',
    },
  ],
  [
    'roblox',
    {
      pattern: /^(?=.{3,20}$)[A-Za-z0-9]+(?:_[A-Za-z0-9]+)?$/u,
      format: {
        en: 'username: 3–20 English letters or numbers, with at most one underscore (not at either end); no spaces',
        ar: 'اسم المستخدم: من 3 إلى 20 حرفًا إنجليزيًا أو رقمًا، مع شرطة سفلية واحدة كحد أقصى (ليست في البداية أو النهاية)، بلا مسافات',
      },
      inputMode: 'text',
    },
  ],
  [
    'love-and-deepspace',
    {
      pattern: /^\d+$/u,
      format: {
        en: 'digits only; enter the complete in-game Player/User ID (region support is confirmed separately)',
        ar: 'أرقام فقط؛ أدخل معرّف اللاعب/المستخدم كاملًا كما يظهر داخل اللعبة (يُؤكَّد دعم المنطقة بشكل منفصل)',
      },
      inputMode: 'numeric',
    },
  ],
  [
    'pubg-mobile',
    {
      pattern: /^\d+$/u,
      format: {
        en: 'digits only; copy the complete Character ID shown in-game',
        ar: 'أرقام فقط؛ انسخ معرّف الشخصية كاملًا كما يظهر داخل اللعبة',
      },
      inputMode: 'numeric',
    },
  ],
  [
    'wuthering-waves',
    {
      pattern: /^\d+$/u,
      format: {
        en: 'digits only; copy the complete UID and choose its matching server',
        ar: 'أرقام فقط؛ انسخ رقم UID كاملًا واختر السيرفر المطابق له',
      },
      inputMode: 'numeric',
    },
  ],
  [
    'free-fire',
    {
      pattern: /^\d+$/u,
      format: {
        en: 'digits only; copy the complete Player ID shown on your profile',
        ar: 'أرقام فقط؛ انسخ معرّف اللاعب كاملًا كما يظهر في ملفك الشخصي',
      },
      inputMode: 'numeric',
    },
  ],
  [
    'zenless-zone-zero',
    {
      pattern: /^\d+$/u,
      format: {
        en: 'digits only; copy the complete UID and choose its matching server',
        ar: 'أرقام فقط؛ انسخ رقم UID كاملًا واختر السيرفر المطابق له',
      },
      inputMode: 'numeric',
    },
  ],
  [
    'neverness-to-everness',
    {
      pattern: /^\d+$/u,
      format: {
        en: 'digits only; copy the complete UID (server and regional availability are confirmed separately)',
        ar: 'أرقام فقط؛ انسخ رقم UID كاملًا (يُؤكَّد السيرفر والتوفر حسب المنطقة بشكل منفصل)',
      },
      inputMode: 'numeric',
    },
  ],
  [
    'identity-v',
    {
      pattern: /^\d+$/u,
      format: {
        en: 'digits only; copy the complete in-game ID (server is confirmed separately)',
        ar: 'أرقام فقط؛ انسخ المعرّف كاملًا كما يظهر داخل اللعبة (يُؤكَّد السيرفر بشكل منفصل)',
      },
      inputMode: 'numeric',
    },
  ],
  [
    'marvel-rivals',
    {
      pattern: /^\S+$/u,
      format: {
        en: 'copy the complete in-game UID exactly; no character set or length is assumed',
        ar: 'انسخ رقم UID كاملًا كما يظهر داخل اللعبة؛ لا يُفترض نوع أحرف أو طول محدد',
      },
      inputMode: 'text',
    },
  ],
  [
    'heartopia',
    {
      pattern: /^\S+$/u,
      format: {
        en: 'copy the complete in-game UID exactly as shown',
        ar: 'انسخ رقم UID كاملًا كما يظهر داخل اللعبة',
      },
      inputMode: 'text',
    },
  ],
]);

export type AccountAuthGameSlug = 'heartopia' | 'roblox';

export const HEARTOPIA_NOTICE = {
  title: 'Safe & Fast Top-Up ✨',
  body: 'Your order will be handled carefully and securely. We aim to provide a smooth, safe, and fast top-up experience.',
  arNote:
    'شحن آمن وسريع ✨ سيتم التعامل مع طلبك بعناية وأمان. نهدف إلى توفير تجربة شحن سلسة وآمنة وسريعة.',
} as const;

export const SECRET_KEYWORD_RE =
  /password|passwd|passcode|mot de passe|secret\s*code|otp|2fa\s*code|recovery\s*code|backup\s*code|token|كلمة (?:ال)?(?:مرور|سر)|رمز التحقق|رمز الأمان|رمز الاسترداد/iu;

export function containsSecretKeyword(value: string): boolean {
  return SECRET_KEYWORD_RE.test(value);
}

export function isValidAccountEmail(value: string): boolean {
  const v = value.trim();
  return v.length >= 5 && v.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(v);
}

export function isAccountAuthGame(slug: string): slug is AccountAuthGameSlug {
  return slug === 'heartopia' || slug === 'roblox';
}

export const HEARTOPIA_FIELDS = {
  uidLabel: { en: 'UID', ar: 'معرّف اللاعب' },
  uidPlaceholder: { en: 'Your in-game UID', ar: 'أدخل معرّفك داخل اللعبة' },
  uidHint: {
    en: 'Copy the complete UID from your Heartopia profile.',
    ar: 'انسخ المعرّف كاملًا من ملفك داخل لعبة هارتوبيا.',
  },
  serverLabel: { en: 'Server', ar: 'السيرفر' },
  serverPlaceholder: { en: 'e.g. Europe, America, Asia', ar: 'مثال: أوروبا، أمريكا، آسيا' },
  serverHint: {
    en: 'Enter the server or region linked to your Heartopia account.',
    ar: 'أدخل السيرفر أو المنطقة المرتبطة بحسابك في هارتوبيا.',
  },
  emailLabel: { en: 'Account Email', ar: 'البريد الإلكتروني للحساب' },
  emailPlaceholder: { en: 'name@example.com', ar: 'name@example.com' },
  emailHint: {
    en: 'Never enter your password. Official secure authorization will be used if account access is required.',
    ar: 'لا تدخل كلمة المرور أبدًا. سيتم استخدام تفويض رسمي آمن عند الحاجة للدخول إلى الحساب.',
  },
} as const;

export const ROBLOX_FIELDS = {
  usernameLabel: { en: 'Username', ar: 'اسم المستخدم' },
  usernamePlaceholder: { en: 'e.g. star_player', ar: 'مثال: star_player' },
  usernameHint: {
    en: 'Enter your Roblox @username (3–20 English letters or numbers, max one underscore). We never collect Roblox passwords.',
    ar: 'أدخل اسم المستخدم في روبلوكس (من 3 إلى 20 حرفًا إنجليزيًا أو رقمًا، مع شرطة سفلية واحدة كحد أقصى). لا نطلب كلمات المرور أبدًا.',
  },
} as const;

const TEXT_SERVER_RULES = new Map<string, FieldRule>([
  [
    'mobile-legends',
    {
      pattern: /^\d+$/u,
      format: {
        en: 'digits only; enter the Zone ID shown in brackets beside your User ID',
        ar: 'أرقام فقط؛ أدخل رقم المنطقة الظاهر بين القوسين بجانب معرّف المستخدم',
      },
      inputMode: 'numeric',
    },
  ],
  [
    'love-and-deepspace',
    {
      pattern: /^[A-Za-z0-9][A-Za-z0-9 ,/-]{1,39}$/u,
      format: {
        en: '2–40 letters, numbers, spaces or , / -',
        ar: 'من 2 إلى 40 حرفًا أو رقمًا أو مسافة أو , / -',
      },
      inputMode: 'text',
    },
  ],
  [
    'identity-v',
    {
      pattern: /^[\s\S]+$/u,
      format: {
        en: 'enter the server name exactly as shown in your game; compatibility is confirmed separately',
        ar: 'أدخل اسم السيرفر تمامًا كما يظهر في اللعبة؛ يُؤكَّد التوافق بشكل منفصل',
      },
      inputMode: 'text',
    },
  ],
]);

export function getIdRule(slug: string): FieldRule {
  return (
    ID_RULES.get(slug) ?? {
      pattern: /^\S+$/u,
      format: { en: 'enter your valid in-game ID', ar: 'أدخل معرّف اللاعب الصحيح' },
      inputMode: 'text',
    }
  );
}

export function normalizeDigits(value: string): string {
  return value
    .replaceAll(/[٠-٩]/gu, (c) => String((c.codePointAt(0) ?? 0) - 1632))
    .replaceAll(/[۰-۹]/gu, (c) => String((c.codePointAt(0) ?? 0) - 1776));
}

export function cleanPlayerId(_slug: string, value: string): string {
  return normalizeDigits(value.trim());
}

export function isPlayerIdValid(slug: string, value: string): boolean {
  return getIdRule(slug).pattern.test(cleanPlayerId(slug, value));
}

export function getServerRule(slug: string): FieldRule {
  return (
    TEXT_SERVER_RULES.get(slug) ?? {
      pattern: /^.+$/u,
      format: { en: 'enter a valid server', ar: 'أدخل اسم السيرفر' },
      inputMode: 'text',
    }
  );
}

export function isServerValid(slug: string, config: ServerConfig | null, value: string): boolean {
  if (!config || !value.trim()) return false;
  if (config.kind === 'select') {
    return config.options.some((o) => o.value === value);
  }
  return getServerRule(slug).pattern.test(normalizeDigits(value.trim()));
}

export function cleanServerValue(slug: string, config: ServerConfig | null, value: string): string {
  if (config?.kind === 'text' && slug === 'mobile-legends') {
    return normalizeDigits(value.trim());
  }
  return value.trim();
}
