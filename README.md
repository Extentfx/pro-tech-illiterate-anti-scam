# Front Door

## Open this in VS Code or Cursor

1. Install [Node.js 20+](https://nodejs.org/) if you do not have it.
2. In VS Code or Cursor: **Command Palette** (`Ctrl+Shift+P` / `Cmd+Shift+P`) → **Git: Clone**.
3. Paste `https://github.com/Extentfx/pro-tech-illiterate-anti-scam` and pick a folder on your computer.
4. When it asks, **Open** the cloned folder.
5. Press **F5**, or **Run → Start Debugging**, and choose **Run Front Door**.
6. Wait for the terminal to print a local address, then open that address in your browser.

To only compile: **Terminal → Run Build Task**.

Chat with the agent **in that window** (Cursor chat, or the VS Code Copilot/Cursor sidebar) so the work happens on this folder, not in a separate cloud session.

## What it is

A large-type homepage for someone who should keep using **one** browser (Edge, Safari, or the one a family helper already set up) and should not install extras — especially **Wave Browser**.

This cannot silently lock Windows. What it *does* do is sit in front of the web: trusted-site buttons, a link checker that stops Wave Browser and lookalike scam addresses, a practice box for notification pop-ups, and the Settings steps that actually turn alerts off.

## Who it is for

The person using the computer, in large type. A family helper sets the trusted-site list once on that machine (helper word required so the list is not edited by accident).

Do not store surnames, addresses, phone numbers, or schools.

## What it blocks or warns about

- Wave Browser and similar “install this other browser” pages
- Program downloads (`.exe`, `.msi`, and friends)
- Fake Microsoft / PayPal / IRS-style names
- Addresses that are only numbers
- Notification-trap wording
- Links that are not on the trusted list (asks you to check with family)

## Run it

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open the address printed in the terminal. Set this page as the browser’s homepage and the only thing that opens on startup.

## Family setup on the computer

1. Open **Family setup** and choose a helper word (four letters or more).
2. Add the sites they actually use. Remove the rest.
3. Walk through **Wave Browser** and **Pop-up alerts** together once.
4. In Edge: Settings → Cookies and site permissions → Notifications → **Block**. Set Edge as the default browser.
5. Windows: Settings → System → Notifications, then turn the noisy ones off.

Trusted sites, the first name, and the helper word stay in this browser’s `localStorage`. They never leave the computer.

## Limits (honest)

A website cannot uninstall Wave Browser, cannot stop every installer, and cannot freeze the Start menu. Those jobs belong to Windows/macOS Settings. Front Door is the daily habit and the warning layer. Use it together with “only this browser” and notifications set to Block.
