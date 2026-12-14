export type Verdict = "safe" | "caution" | "block";

export type CheckResult = {
  verdict: Verdict;
  title: string;
  reason: string;
  host: string | null;
  normalized: string | null;
  tags: string[];
};

const WAVE_HOST_PARTS = [
  "wavebrowser",
  "wave-browser",
  "wavebrowserapp",
  "installwave",
  "getwavebrowser",
  "downloadwave",
];

const WAVE_FILE_PARTS = [
  "wavebrowser",
  "wave browser",
  "wavesetup",
  "wave_setup",
  "wave-setup",
];

const BAD_SOFTWARE_PARTS = [
  "pc app store",
  "pcappstore",
  "webdiscover",
  "chromesetup",
  "browser-update",
  "update-chrome",
  "flashplayer",
  "adobe-flash",
];

const LOOKALIKES: { brand: string; legit: string[] }[] = [
  { brand: "microsoft", legit: ["microsoft.com", "microsoftonline.com", "office.com", "live.com", "outlook.com", "xbox.com", "bing.com"] },
  { brand: "apple", legit: ["apple.com", "icloud.com", "appleid.com"] },
  { brand: "google", legit: ["google.com", "googlemail.com", "gmail.com", "youtube.com", "gstatic.com"] },
  { brand: "paypal", legit: ["paypal.com", "paypalobjects.com"] },
  { brand: "amazon", legit: ["amazon.com", "amazonaws.com"] },
  { brand: "facebook", legit: ["facebook.com", "fb.com", "messenger.com"] },
  { brand: "netflix", legit: ["netflix.com"] },
  { brand: "irs", legit: ["irs.gov"] },
  { brand: "ssa", legit: ["ssa.gov"] },
];

const CAUTION_SHORTENERS = [
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "ow.ly",
  "is.gd",
  "buff.ly",
];

const NOTIFICATION_TRAP_WORDS = [
  "enable notifications",
  "allow notifications",
  "click allow",
  "don't miss",
  "complete the verification",
  "your computer is infected",
  "call microsoft",
  "your subscription expired",
];

export const DEFAULT_TRUSTED = [
  { name: "Google", url: "https://www.google.com" },
  { name: "Bing", url: "https://www.bing.com" },
  { name: "Outlook", url: "https://outlook.live.com" },
  { name: "Facebook", url: "https://www.facebook.com" },
  { name: "YouTube", url: "https://www.youtube.com" },
  { name: "Zoom", url: "https://zoom.us" },
];

function tryParse(raw: string): URL | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    return new URL(withScheme);
  } catch {
    return null;
  }
}

export function hostnameOf(url: string): string | null {
  return tryParse(url)?.hostname.replace(/^www\./, "").toLowerCase() ?? null;
}

function dnsLabels(host: string): string[] | null {
  const trimmed = host.trim().replace(/\.$/, "").toLowerCase();
  if (!trimmed) return null;
  const withoutWww = trimmed.replace(/^www\./, "");
  const labels = withoutWww.split(".");
  if (labels.length === 0 || labels.some((label) => label.length === 0)) return null;
  return labels;
}

/** Exact host, or extra labels only to the left of the trusted host (a real subdomain). */
function hostMatches(host: string, allowed: string) {
  const h = dnsLabels(host);
  const a = dnsLabels(allowed);
  if (!h || !a || h.length < a.length) return false;
  const offset = h.length - a.length;
  return a.every((label, i) => h[offset + i] === label);
}

export function isTrustedHost(host: string, allowlist: string[]) {
  return allowlist.some((item) => {
    const allowedHost = hostnameOf(item) ?? item.replace(/^www\./, "").toLowerCase();
    return hostMatches(host, allowedHost);
  });
}

function looksLikeIp(host: string) {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
}

function registrableGuess(host: string) {
  const parts = host.split(".");
  if (parts.length <= 2) return host;
  const second = parts.at(-2);
  if (second === "co" || second === "com" || second === "ac" || second === "org") {
    return parts.slice(-3).join(".");
  }
  return parts.slice(-2).join(".");
}

function isLookalike(host: string): string | null {
  const h = host.replace(/^www\./, "").toLowerCase();
  for (const { brand, legit } of LOOKALIKES) {
    if (legit.some((d) => hostMatches(h, d))) continue;
    const sld = registrableGuess(h).split(".")[0] ?? "";
    if (sld === brand || sld === `${brand}s`) continue;
    if (h.includes(brand) && sld !== brand) return brand;
    const swapped = sld.replace(/0/g, "o").replace(/1/g, "l").replace(/rn/g, "m");
    if (swapped === brand) return brand;
  }
  return null;
}

export function inspectLink(raw: string, allowlist: string[]): CheckResult {
  const url = tryParse(raw);
  if (!url) {
    return {
      verdict: "block",
      title: "This does not look like a real web address",
      reason: "A safe link usually looks like www.example.com. If someone typed this in an email, do not visit it.",
      host: null,
      normalized: null,
      tags: ["invalid"],
    };
  }

  if (url.protocol === "javascript:" || url.protocol === "data:") {
    return {
      verdict: "block",
      title: "Blocked: this is not a normal website",
      reason: "This kind of link can run hidden code. Close it and stay here.",
      host: null,
      normalized: null,
      tags: ["dangerous-scheme"],
    };
  }

  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  const lower = `${host}${url.pathname}${url.search}`.toLowerCase();
  const tags: string[] = [];

  if (WAVE_HOST_PARTS.some((part) => host.replace(/[-.]/g, "").includes(part.replace(/[-]/g, ""))) ||
      WAVE_FILE_PARTS.some((part) => lower.includes(part))) {
    return {
      verdict: "block",
      title: "Blocked: Wave Browser",
      reason:
        "Wave Browser is not the usual Edge, Chrome, or Safari. It often arrives with extra ads, new toolbars, and surprise notifications. You already have a browser. Do not install another one.",
      host,
      normalized: url.toString(),
      tags: ["wave-browser", "alternate-browser"],
    };
  }

  if (BAD_SOFTWARE_PARTS.some((part) => lower.includes(part))) {
    return {
      verdict: "block",
      title: "Blocked: extra software installer",
      reason:
        "This looks like a page that tries to put another browser or toolbar on the computer. Use only the blue or colorful browser icon already on the desktop.",
      host,
      normalized: url.toString(),
      tags: ["pup", "installer"],
    };
  }

  if (/\.(exe|msi|bat|cmd|scr|js|vbs|apk)(\?|$)/i.test(url.pathname)) {
    return {
      verdict: "block",
      title: "Blocked: this wants to download a program",
      reason:
        "Websites should not install programs on this computer. If a page says “download Chrome” or “update Flash,” ignore it. Updates come from the computer’s own Settings app.",
      host,
      normalized: url.toString(),
      tags: ["executable"],
    };
  }

  if (looksLikeIp(host)) {
    return {
      verdict: "block",
      title: "Blocked: numbers instead of a name",
      reason:
        "Real sites use names like microsoft.com. A bunch of numbers in the address is a common trick. Do not continue.",
      host,
      normalized: url.toString(),
      tags: ["ip-address"],
    };
  }

  if (host.includes("xn--")) {
    return {
      verdict: "block",
      title: "Blocked: disguised website name",
      reason: "This address hides letters to look like a famous company. It is not safe.",
      host,
      normalized: url.toString(),
      tags: ["punycode"],
    };
  }

  const fakeBrand = isLookalike(host);
  if (fakeBrand) {
    return {
      verdict: "block",
      title: `Blocked: fake ${fakeBrand} site`,
      reason: `The name looks like ${fakeBrand}, but it is not the real one. Scam pages copy logos and then ask you to call, pay, or click Allow.`,
      host,
      normalized: url.toString(),
      tags: ["lookalike", fakeBrand],
    };
  }

  const blob = `${decodeURIComponent(url.pathname)} ${url.search}`.toLowerCase();
  if (NOTIFICATION_TRAP_WORDS.some((w) => blob.includes(w))) {
    tags.push("notification-trap");
    return {
      verdict: "block",
      title: "Blocked: notification trap",
      reason:
        "Pages like this nag you to click Allow so they can send scare messages all day. You never need to click Allow on a random site.",
      host,
      normalized: url.toString(),
      tags,
    };
  }

  if (isTrustedHost(host, allowlist)) {
    return {
      verdict: "safe",
      title: "This is on the trusted list",
      reason: "A family helper marked this site as OK for this computer. You can open it.",
      host,
      normalized: url.toString(),
      tags: ["allowlist"],
    };
  }

  if (CAUTION_SHORTENERS.some((d) => hostMatches(host, d))) {
    return {
      verdict: "caution",
      title: "Short link — check with family first",
      reason:
        "Short links hide the real destination. Paste them here only if a person you know sent them, and wait until you see where they go.",
      host,
      normalized: url.toString(),
      tags: ["shortener"],
    };
  }

  if (url.protocol === "http:") {
    return {
      verdict: "caution",
      title: "Not locked (http)",
      reason:
        "This site is not using the lock. Do not type passwords, card numbers, or Social Security numbers here.",
      host,
      normalized: url.toString(),
      tags: ["insecure"],
    };
  }

  return {
    verdict: "caution",
    title: "Not on the trusted list",
    reason:
      "This might be fine, but it is not one of the sites saved for this computer. Ask a family helper before opening it, especially if it arrived in email or a text.",
    host,
    normalized: url.toString(),
    tags: ["unknown"],
  };
}

export function waveSignals(text: string) {
  const t = text.toLowerCase();
  return (
    WAVE_HOST_PARTS.some((p) => t.replace(/[\s.-]/g, "").includes(p.replace(/-/g, ""))) ||
    WAVE_FILE_PARTS.some((p) => t.includes(p)) ||
    t.includes("wave browser")
  );
}
