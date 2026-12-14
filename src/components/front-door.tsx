"use client";

import { FormEvent, useMemo, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { NotificationDrill } from "@/components/notification-drill";
import { inspectLink, type CheckResult } from "@/lib/safety";
import {
  saveHelperWord,
  savePersonName,
  useFrontDoorStore,
  type TrustedSite,
} from "@/lib/storage";

type Tab = "home" | "wave" | "alerts" | "family";

function resultColors(verdict: CheckResult["verdict"]) {
  if (verdict === "safe") return "bg-emerald-50 ring-emerald-800 text-emerald-950";
  if (verdict === "block") return "bg-red-50 ring-red-800 text-red-950";
  return "bg-amber-50 ring-amber-800 text-amber-950";
}

export function FrontDoor() {
  const [tab, setTab] = useState<Tab>("home");
  const { sites, storedName, helperWord, setSites } = useFrontDoorStore();
  const [name, setName] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [draft, setDraft] = useState("");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [helperInput, setHelperInput] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [newName, setNewName] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [setupError, setSetupError] = useState("");
  const [pendingOpen, setPendingOpen] = useState<TrustedSite | null>(null);
  const displayName = nameTouched ? name : storedName;

  const allowlist = useMemo(() => sites.map((s) => s.url), [sites]);

  const check = (e: FormEvent) => {
    e.preventDefault();
    setPendingOpen(null);
    setResult(inspectLink(draft, allowlist));
  };

  const unlock = (e: FormEvent) => {
    e.preventDefault();
    const typed = helperInput.trim().toLowerCase();
    if (!helperWord) {
      if (typed.length < 4) {
        setSetupError("Pick a helper word at least 4 letters long. You will type it to change the list.");
        return;
      }
      saveHelperWord(typed);
      setUnlocked(true);
      setSetupError("");
      return;
    }
    if (typed !== helperWord) {
      setSetupError("That is not the helper word.");
      return;
    }
    setUnlocked(true);
    setSetupError("");
  };

  const addSite = (e: FormEvent) => {
    e.preventDefault();
    const checked = inspectLink(newUrl, []);
    if (!checked.normalized || checked.verdict === "block") {
      setSetupError(checked.reason);
      return;
    }
    const next = [...sites, { name: newName.trim() || checked.host || "Site", url: checked.normalized }];
    setSites(next);
    setNewName("");
    setNewUrl("");
    setSetupError("");
  };

  const removeSite = (url: string) => {
    setSites(sites.filter((s) => s.url !== url));
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
      <header className="flex flex-col gap-3">
        <p className="text-lg font-medium text-blue-900">Front Door</p>
        <h1 className="text-4xl leading-tight font-semibold tracking-tight text-slate-950 sm:text-5xl">
          {displayName ? `${displayName}, use this page to go online.` : "Use this page to go online."}
        </h1>
        <p className="max-w-2xl text-xl leading-8 text-slate-800">
          Stay in the browser you already have. Do not install Wave Browser or any “new, faster” browser. Check a link here before you tap it.
        </p>
      </header>

      <nav className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Sections">
        {(
          [
            ["home", "Go online"],
            ["wave", "Wave Browser"],
            ["alerts", "Pop-up alerts"],
            ["family", "Family setup"],
          ] as const
        ).map(([id, label]) => (
          <Button
            key={id}
            variant={tab === id ? "default" : "outline"}
            className="min-h-14 text-lg whitespace-normal"
            onClick={() => setTab(id)}
          >
            {label}
          </Button>
        ))}
      </nav>

      {tab === "home" ? (
        <section className="flex flex-col gap-8">
          <div>
            <h2 className="text-2xl font-semibold text-slate-950">Trusted sites on this computer</h2>
            <p className="mt-2 text-lg text-slate-700">
              Big buttons only. If a site is missing, a family helper can add it under Family setup.
            </p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {sites.map((site) => (
                <li key={site.url}>
                  <Button
                    className="h-auto min-h-16 w-full justify-start px-4 py-3 text-left text-xl"
                    onClick={() => {
                      const checkResult = inspectLink(site.url, allowlist);
                      if (checkResult.verdict === "block") {
                        setResult(checkResult);
                        setPendingOpen(null);
                        return;
                      }
                      setPendingOpen(site);
                      setResult(checkResult);
                    }}
                  >
                    {site.name}
                  </Button>
                </li>
              ))}
            </ul>
          </div>

          <form onSubmit={check} className="flex flex-col gap-3 rounded-2xl bg-white p-5 ring-1 ring-slate-300">
            <label htmlFor="link" className="text-2xl font-semibold text-slate-950">
              Check a link first
            </label>
            <p className="text-lg text-slate-700">
              Paste something from email or a text message. We will say if it looks like Wave Browser, a fake company, or a notification trap.
            </p>
            <Input
              id="link"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="example.com"
              className="h-14 text-xl"
              autoComplete="off"
            />
            <Button type="submit" className="min-h-14 text-xl">
              Check this link
            </Button>
          </form>

          {result ? (
            <div className={`rounded-2xl p-5 ring-2 ${resultColors(result.verdict)}`}>
              <p className="text-2xl font-semibold">{result.title}</p>
              <p className="mt-3 text-xl leading-8">{result.reason}</p>
              {result.host ? (
                <p className="mt-3 font-mono text-base break-all">{result.host}</p>
              ) : null}
              {pendingOpen && result.verdict !== "block" ? (
                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <a
                    href={pendingOpen.url}
                    rel="noreferrer"
                    className={cn(buttonVariants(), "inline-flex min-h-14 items-center px-5 text-xl")}
                  >
                    Open {pendingOpen.name}
                  </a>
                  <Button
                    variant="outline"
                    className="min-h-14 text-xl"
                    onClick={() => setPendingOpen(null)}
                  >
                    Stay here
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}

      {tab === "wave" ? (
        <section className="flex flex-col gap-5 text-xl leading-8 text-slate-800">
          <h2 className="text-3xl font-semibold text-slate-950">Do not install Wave Browser</h2>
          <p>
            Wave Browser looks a bit like Chrome. It is a different program. People often get it bundled next to a “free download” or a fake video player. After it installs, the computer may show more ads, change the homepage, and fire notifications.
          </p>
          <div className="rounded-2xl bg-red-50 p-5 text-red-950 ring-2 ring-red-800">
            <p className="text-2xl font-semibold">Stop if you see any of these</p>
            <ul className="mt-3 list-disc space-y-2 pl-6">
              <li>A setup screen named Wave Browser, Wave Setup, or WaveBrowser.exe</li>
              <li>A page that says you must install a new browser to keep watching</li>
              <li>A download that is not from the Microsoft Store, Apple, or the browser you already use</li>
            </ul>
          </div>
          <h3 className="text-2xl font-semibold text-slate-950">If it is already on the computer</h3>
          <ol className="list-decimal space-y-3 pl-6">
            <li>Open Windows Settings (the gear), then Apps, then Installed apps.</li>
            <li>Search for Wave. Select Uninstall. Repeat if more than one Wave item appears.</li>
            <li>In Settings, go to Apps, then Startup, and turn off anything named Wave.</li>
            <li>Open Microsoft Edge. Use the three dots, Settings, then Default browser, and set Edge as the default.</li>
            <li>In Edge Settings, search for Notifications and set them to Block.</li>
          </ol>
          <p>
            On a Mac, open Finder, Applications, and move Wave Browser to Trash if it is there. Keep Safari or the browser a family helper already set up.
          </p>
          <p className="text-lg text-slate-600">
            This app cannot uninstall programs by itself — that would be unsafe. The steps above use the computer’s own Settings screens.
          </p>
        </section>
      ) : null}

      {tab === "alerts" ? (
        <section className="flex flex-col gap-5">
          <h2 className="text-3xl font-semibold text-slate-950">Turn off the shouting</h2>
          <p className="text-xl leading-8 text-slate-800">
            Scam sites want you to click Allow so they can send fake virus warnings. Practice on the box below, then lock notifications in the real browser.
          </p>
          <NotificationDrill />
          <div className="rounded-2xl bg-white p-5 text-xl leading-8 text-slate-800 ring-1 ring-slate-300">
            <p className="text-2xl font-semibold text-slate-950">On this computer</p>
            <ol className="mt-3 list-decimal space-y-3 pl-6">
              <li>In Microsoft Edge, open Settings, then Cookies and site permissions, then Notifications.</li>
              <li>Turn off “Ask before sending.” Choose Block.</li>
              <li>Windows: Settings, System, Notifications. Turn notifications off, or at least turn off “Offer suggestions.”</li>
              <li>iPhone or iPad: Settings, Notifications, then turn off banners for Safari if they are a nuisance.</li>
            </ol>
          </div>
        </section>
      ) : null}

      {tab === "family" ? (
        <section className="flex flex-col gap-6">
          <h2 className="text-3xl font-semibold text-slate-950">Family setup</h2>
          <p className="text-xl leading-8 text-slate-800">
            This stays on this computer only. Set a helper word so trusted sites are not edited by accident. Do not put surnames, an address, a phone number, or a school.
          </p>

          {!unlocked ? (
            <form onSubmit={unlock} className="flex flex-col gap-3 rounded-2xl bg-white p-5 ring-1 ring-slate-300">
              <label htmlFor="helper" className="text-xl font-semibold">
                {helperWord ? "Type the helper word" : "Choose a helper word (first time)"}
              </label>
              <Input
                id="helper"
                type="password"
                value={helperInput}
                onChange={(e) => setHelperInput(e.target.value)}
                className="h-14 text-xl"
                autoComplete="off"
              />
              <Button type="submit" className="min-h-14 text-xl">
                Unlock setup
              </Button>
              {setupError ? <p className="text-lg text-red-800">{setupError}</p> : null}
            </form>
          ) : (
            <div className="flex flex-col gap-6">
              <form
                className="flex flex-col gap-3 rounded-2xl bg-white p-5 ring-1 ring-slate-300"
                onSubmit={(e) => {
                  e.preventDefault();
                  savePersonName(name);
                }}
              >
                <label htmlFor="person" className="text-xl font-semibold">
                  First name on the home screen
                </label>
                <Input
                  id="person"
                  value={displayName}
                  onChange={(e) => {
                    setNameTouched(true);
                    setName(e.target.value);
                  }}
                  className="h-14 text-xl"
                  placeholder="e.g. Pat"
                />
                <Button type="submit" className="min-h-14 text-xl">
                  Save name
                </Button>
              </form>

              <form onSubmit={addSite} className="flex flex-col gap-3 rounded-2xl bg-white p-5 ring-1 ring-slate-300">
                <p className="text-xl font-semibold">Add a trusted site</p>
                <Input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Button label"
                  className="h-14 text-xl"
                />
                <Input
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="https://www.example.com"
                  className="h-14 text-xl"
                />
                <Button type="submit" className="min-h-14 text-xl">
                  Add to home screen
                </Button>
                {setupError ? <p className="text-lg text-red-800">{setupError}</p> : null}
              </form>

              <ul className="flex flex-col gap-2">
                {sites.map((site) => (
                  <li
                    key={site.url}
                    className="flex flex-col gap-2 rounded-xl bg-white p-4 ring-1 ring-slate-300 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-xl font-medium">{site.name}</p>
                      <p className="font-mono text-sm break-all text-slate-600">{site.url}</p>
                    </div>
                    <Button variant="outline" className="min-h-12 text-lg" onClick={() => removeSite(site.url)}>
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      ) : null}

      <footer className="text-base leading-7 text-slate-600">
        Front Door is a safety check and a homepage. It cannot silently lock Windows or delete programs — use the Wave Browser and Pop-up alerts tabs for the Settings steps that actually stick.
      </footer>
    </div>
  );
}
