"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

type Step = "prompt" | "good" | "bad";

export function NotificationDrill() {
  const [step, setStep] = useState<Step>("prompt");

  if (step === "good") {
    return (
      <div className="rounded-2xl bg-emerald-50 p-6 ring-2 ring-emerald-700">
        <p className="text-2xl font-semibold text-emerald-950">That is the right choice.</p>
        <p className="mt-3 text-xl leading-8 text-emerald-950">
          You never need to click Allow for a website you do not already trust. Scare messages, prize pop-ups, and “your computer is infected” screens want that Allow button so they can keep shouting at you.
        </p>
        <Button className="mt-6 min-h-14 px-6 text-xl" onClick={() => setStep("prompt")}>
          Practice again
        </Button>
      </div>
    );
  }

  if (step === "bad") {
    return (
      <div className="rounded-2xl bg-red-50 p-6 ring-2 ring-red-800">
        <p className="text-2xl font-semibold text-red-950">That Allow button is the trap.</p>
        <p className="mt-3 text-xl leading-8 text-red-950">
          If this happened on a real site, you would start getting pop-up messages even after you closed the page. Next time, press Block, or close the whole window with the X.
        </p>
        <Button className="mt-6 min-h-14 px-6 text-xl" onClick={() => setStep("prompt")}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl bg-slate-200 p-4 ring-1 ring-slate-400">
      <p className="mb-4 text-lg text-slate-800">A fake website might show a box like this. Practice on it — nothing is sent anywhere.</p>
      <div className="mx-auto max-w-md rounded-xl bg-white p-5 shadow-xl ring-1 ring-slate-300">
        <p className="text-sm font-medium text-slate-500">this-site-wants-alerts.example</p>
        <p className="mt-2 text-2xl font-semibold text-slate-950">
          Click Allow to keep using your computer
        </p>
        <p className="mt-2 text-lg text-slate-700">
          this-site-wants-alerts.example wants to show notifications.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button
            variant="outline"
            className="min-h-14 flex-1 border-slate-400 text-xl"
            onClick={() => setStep("good")}
          >
            Block
          </Button>
          <Button className="min-h-14 flex-1 text-xl" onClick={() => setStep("bad")}>
            Allow
          </Button>
        </div>
      </div>
    </div>
  );
}
