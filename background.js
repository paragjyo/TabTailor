/**
 * TabTailor: The Chronometer (Service Worker)
 * Tracking Tab Inactivity for Triage
 *
 * tabStats maps tabId -> { staleSince } for every tab that is not the
 * active tab of its window. The worker keeps no state in memory, because
 * Chrome suspends MV3 service workers after ~30s and wipes their globals.
 */

// Every read-modify-write of tabStats goes through this queue, so two
// updates can never read the same snapshot and overwrite each other.
let statsQueue = Promise.resolve();

function updateStats(mutate) {
  statsQueue = statsQueue
    .then(async () => {
      const { tabStats = {} } = await chrome.storage.local.get('tabStats');
      await mutate(tabStats);
      await chrome.storage.local.set({ tabStats });
    })
    .catch(err => console.error('[TabTailor] Failed to update tab stats:', err));
  return statsQueue;
}

/**
 * Sweep: stamp every inactive tab that has no timestamp yet, and drop
 * entries for tabs that no longer exist (tab IDs change on browser restart).
 */
function sweep({ reset = false } = {}) {
  return updateStats(async stats => {
    if (reset) for (const id of Object.keys(stats)) delete stats[id];

    const tabs = await chrome.tabs.query({});
    const liveIds = new Set(tabs.map(tab => String(tab.id)));
    const now = Date.now();

    for (const id of Object.keys(stats)) {
      if (!liveIds.has(id)) delete stats[id];
    }
    for (const tab of tabs) {
      if (tab.active) delete stats[tab.id];
      else if (!stats[tab.id]) stats[tab.id] = { staleSince: now };
    }
  });
}

// A tab became active in its window: it is no longer stale, and every other
// tab in that window without a timestamp (including the one just left) starts
// its clock now. Other windows are untouched.
chrome.tabs.onActivated.addListener(({ tabId, windowId }) => {
  updateStats(async stats => {
    const tabs = await chrome.tabs.query({ windowId });
    const now = Date.now();
    for (const tab of tabs) {
      if (tab.id === tabId) delete stats[tab.id];
      else if (!stats[tab.id]) stats[tab.id] = { staleSince: now };
    }
  });
});

// Tabs opened in the background start their clock straight away.
chrome.tabs.onCreated.addListener(tab => {
  if (tab.active) return;
  updateStats(stats => {
    if (!stats[tab.id]) stats[tab.id] = { staleSince: Date.now() };
  });
});

chrome.tabs.onRemoved.addListener(tabId => {
  updateStats(stats => {
    delete stats[tabId];
  });
});

// Prerendered pages swap in under a new tab ID: carry the timestamp over.
chrome.tabs.onReplaced.addListener((addedTabId, removedTabId) => {
  updateStats(stats => {
    if (stats[removedTabId]) stats[addedTabId] = stats[removedTabId];
    delete stats[removedTabId];
  });
});

// The popup routes its writes through here so they share the same queue.
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'keepTab') {
    updateStats(stats => {
      delete stats[message.tabId];
    }).then(() => sendResponse({ ok: true }));
    return true; // keep the channel open for the async response
  }
  return false;
});

// Tab IDs are not preserved across browser restarts, so start fresh.
chrome.runtime.onStartup.addListener(() => sweep({ reset: true }));
chrome.runtime.onInstalled.addListener(() => sweep());

// The worker also wakes up after being suspended; tidy up each time.
sweep();
