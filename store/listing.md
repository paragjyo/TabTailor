# Chrome Web Store listing: TabTailor

Copy each field below into the matching box in the Developer Dashboard.

---

## Store listing tab

**Name** (comes from manifest.json)
TabTailor

**Summary** (comes from the manifest description, max 132 characters)
Find tabs you have not looked at in a while, grouped by how long they have sat idle, and close or keep them in one click.

**Category**
Productivity (Workflow & Planning)

**Language**
English

**Description**

```
Too many tabs open, and no idea which ones you still need? TabTailor keeps track of when you last looked at each tab and shows you the ones that have gone quiet.

Open the popup and your idle tabs are sorted into three groups:

• Critical Snarls: untouched for 12 hours or more
• Fraying Threads: idle for 1 to 12 hours
• Loose Ends: idle for less than an hour, but past your threshold

For each tab you can:
✂️ Snip it, which closes the tab
📌 Keep it, which resets its timer so it drops off the list

Tick several tabs, a whole group, or everything with Select All, then close them together with one click.

SETTINGS
• Choose when a tab counts as stale: 5, 10 or 15 minutes, 1 hour, 12 hours or 24 hours
• Turn auto-refresh on open on or off

PRIVATE BY DESIGN
TabTailor works entirely on your computer. It stores only the time each tab was last active, plus your settings, in Chrome's local storage. It has no account, no analytics and no tracking, and it never sends anything over the network.

PERMISSIONS
• tabs: to read each open tab's title, icon and address so it can list your stale tabs
• storage: to remember when each tab was last active, and your settings
```

**Graphic assets** (all in store/images/)
- Store icon, 128×128: assets/icon-128.png
- Screenshot 1, 1280×800: store/images/screenshot-1-triage.png
- Screenshot 2, 1280×800: store/images/screenshot-2-settings.png
- Small promo tile, 440×280: store/images/promo-small-440x280.png

---

## Privacy practices tab

**Single purpose**

```
TabTailor shows which of your open tabs you have not used for a while, so you can close them or keep them.
```

**Permission justifications**

tabs:
```
Used to read the title, favicon and URL of open tabs, so the popup can list tabs that have been inactive past the user's chosen threshold, and to close the tabs the user picks. Tab information is shown only in the popup and is never stored remotely or transmitted.
```

storage:
```
Used to save, in chrome.storage.local, the time each tab was last active, plus the user's threshold and auto-refresh settings. Nothing is synced or sent off the device.
```

**Remote code**
No, I am not using remote code.

**Data usage**
Tick **Web history** only. Chrome's form treats tab addresses and titles as web history, even though TabTailor only reads them on your computer to show them back to you. Then tick all three certifications:
- I do not sell or transfer user data to third parties, outside of the approved use cases
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- I do not use or transfer user data to determine creditworthiness or for lending purposes

**Privacy policy URL**
https://paragjyo.github.io/TabTailor/privacy-policy.html
(This works once GitHub Pages is switched on for the repo: Settings → Pages → Deploy from branch → main, /docs folder.)

---

## Distribution tab
- Visibility: Public (or Unlisted, if you want to share the link before going fully public)
- Regions: All regions
- Price: Free
