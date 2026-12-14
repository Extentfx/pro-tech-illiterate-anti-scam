import { useCallback, useSyncExternalStore } from "react";
import { DEFAULT_TRUSTED } from "@/lib/safety";

const SITES_KEY = "front-door-trusted-sites";
const NAME_KEY = "front-door-person-name";
const LOCK_KEY = "front-door-helper-word";
const EVENT = "front-door-store";

export type TrustedSite = { name: string; url: string };

const emptyName = "";
const emptyWord = "";
let cachedSites: TrustedSite[] = [...DEFAULT_TRUSTED];
let cachedName = emptyName;
let cachedWord = emptyWord;
let cacheReady = false;

function readCache() {
  if (typeof window === "undefined") {
    return { sites: DEFAULT_TRUSTED, name: emptyName, word: emptyWord };
  }
  if (!cacheReady) {
    cachedSites = readSites();
    cachedName = localStorage.getItem(NAME_KEY) ?? emptyName;
    cachedWord = localStorage.getItem(LOCK_KEY) ?? emptyWord;
    cacheReady = true;
  }
  return { sites: cachedSites, name: cachedName, word: cachedWord };
}

function notify() {
  cacheReady = false;
  readCache();
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onStoreChange: () => void) {
  const onChange = () => {
    cacheReady = false;
    readCache();
    onStoreChange();
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readSites(): TrustedSite[] {
  try {
    const raw = localStorage.getItem(SITES_KEY);
    if (!raw) return [...DEFAULT_TRUSTED];
    const parsed = JSON.parse(raw) as TrustedSite[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [...DEFAULT_TRUSTED];
    return parsed.filter((s) => s && typeof s.name === "string" && typeof s.url === "string");
  } catch {
    return [...DEFAULT_TRUSTED];
  }
}

export function saveTrustedSites(sites: TrustedSite[]) {
  localStorage.setItem(SITES_KEY, JSON.stringify(sites));
  notify();
}

export function savePersonName(name: string) {
  localStorage.setItem(NAME_KEY, name.trim());
  notify();
}

export function saveHelperWord(word: string) {
  localStorage.setItem(LOCK_KEY, word.trim().toLowerCase());
  notify();
}

function getSites() {
  return readCache().sites;
}

function getName() {
  return readCache().name;
}

function getWord() {
  return readCache().word;
}

export function useFrontDoorStore() {
  const sites = useSyncExternalStore(subscribe, getSites, () => DEFAULT_TRUSTED);
  const storedName = useSyncExternalStore(subscribe, getName, () => emptyName);
  const helperWord = useSyncExternalStore(subscribe, getWord, () => emptyWord);

  const setSites = useCallback((next: TrustedSite[]) => {
    saveTrustedSites(next);
  }, []);

  return { sites, storedName, helperWord, setSites };
}
