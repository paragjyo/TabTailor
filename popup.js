document.addEventListener('DOMContentLoaded', () => {
  const staleList = document.getElementById('staleList');
  const refreshBtn = document.getElementById('refreshBtn');
  const settingsBtn = document.getElementById('settingsBtn');
  const backBtn = document.getElementById('backBtn');
  const triageView = document.getElementById('triageView');
  const settingsView = document.getElementById('settingsView');
  const selectAllCheckbox = document.getElementById('selectAll');
  const masterSnipBtn = document.getElementById('masterSnipBtn');
  
  const thresholdSelect = document.getElementById('thresholdSelect');
  const autoRefreshToggle = document.getElementById('autoRefreshToggle');

  let currentSettings = {
    threshold: 15,
    autoRefresh: true
  };

  function formatInactiveTime(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    if (hours > 0) return `Inactive for ${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `Inactive for ${minutes}m`;
    return `Inactive for ${seconds}s`;
  }

  function init() {
    chrome.storage.local.get({ settings: currentSettings }, (data) => {
      if (data.settings.threshold > 10000) data.settings.threshold = 15;
      currentSettings = data.settings;
      thresholdSelect.value = currentSettings.threshold;
      autoRefreshToggle.checked = currentSettings.autoRefresh;
      if (currentSettings.autoRefresh) refreshTriageList();
    });
  }

  function refreshTriageList() {
    selectAllCheckbox.checked = false;
    updateBulkBar();

    const icon = refreshBtn.querySelector('svg');
    icon.classList.add('spinning');
    setTimeout(() => icon.classList.remove('spinning'), 600);

    chrome.tabs.query({ currentWindow: true }, (tabs) => {
      chrome.storage.local.get({ tabStats: {} }, (data) => {
        const stats = data.tabStats;
        const now = Date.now();
        const staleThresholdMs = currentSettings.threshold * 60000;

        const staleTabs = tabs.filter(tab => {
          if (tab.active) return false;
          if (!stats[tab.id]) return false;
          const inactiveMs = now - stats[tab.id].staleSince;
          return inactiveMs >= staleThresholdMs;
        });

        staleList.replaceChildren();

        if (staleTabs.length === 0) {
          const empty = el('div', 'empty-state', `No threads meet the ${currentSettings.threshold}m stale threshold...`);
          staleList.appendChild(empty);
          masterSnipBtn.style.display = 'none';
          return;
        }

        const groups = staleTabs.reduce((acc, tab) => {
          const inactiveMs = now - stats[tab.id].staleSince;
          const hours = inactiveMs / 3600000;
          if (hours >= 12) acc.critical.push(tab);
          else if (hours >= 1) acc.fraying.push(tab);
          else acc.loose.push(tab);
          return acc;
        }, { critical: [], fraying: [], loose: [] });

        // Rendered synchronously from one snapshot, so the order is fixed.
        renderGroup('Critical Snarls', groups.critical, 'priority-critical', stats, now);
        renderGroup('Fraying Threads', groups.fraying, 'priority-fraying', stats, now);
        renderGroup('Loose Ends', groups.loose, 'priority-loose', stats, now);
        attachActionListeners();
      });
    });
  }

  // Builds an element; text always goes in as textContent, never as HTML,
  // because tab titles come from arbitrary web pages.
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const FALLBACK_FAVICON = 'assets/icon-16.png';

  function safeFavicon(url) {
    return /^(https?:|data:image\/)/i.test(url || '') ? url : FALLBACK_FAVICON;
  }

  function renderGroup(title, tabs, className, stats, now) {
    if (tabs.length === 0) return;

    tabs.sort((a, b) => stats[a.id].staleSince - stats[b.id].staleSince);

    const groupDiv = el('div', `priority-group ${className}`);

    const header = el('div', 'group-header');
    const headerLeft = el('div');
    headerLeft.style.cssText = 'display: flex; align-items: center; gap: 8px;';
    const groupCheckbox = el('input', 'stitch-checkbox group-checkbox');
    groupCheckbox.type = 'checkbox';
    headerLeft.append(groupCheckbox, el('span', null, title));
    header.append(headerLeft, el('span', null, `${tabs.length} Tabs`));
    groupDiv.appendChild(header);

    for (const tab of tabs) {
      const inactiveMs = now - stats[tab.id].staleSince;

      const row = el('div', 'tab-thread');
      row.id = `thread-${tab.id}`;

      const rowCheckbox = el('input', 'stitch-checkbox row-checkbox');
      rowCheckbox.type = 'checkbox';
      rowCheckbox.dataset.tabId = tab.id;

      const info = el('div', 'tab-info');
      const favicon = el('img', 'tab-favicon');
      favicon.alt = '';
      favicon.addEventListener('error', () => { favicon.src = FALLBACK_FAVICON; }, { once: true });
      favicon.src = safeFavicon(tab.favIconUrl);

      const text = el('div', 'tab-text');
      const titleSpan = el('span', 'tab-title', tab.title || tab.url || 'Untitled');
      titleSpan.title = tab.title || '';
      text.append(titleSpan, el('span', 'tab-time', formatInactiveTime(inactiveMs)));
      info.append(favicon, text);

      const actions = el('div', 'tab-actions');
      const keepBtn = el('button', 'action-btn keep-btn', '📌');
      keepBtn.dataset.id = tab.id;
      keepBtn.title = 'Keep Thread';
      const snipBtn = el('button', 'action-btn snip-btn', '✂️');
      snipBtn.dataset.id = tab.id;
      snipBtn.title = 'Snip Thread';
      actions.append(keepBtn, snipBtn);

      row.append(rowCheckbox, info, actions);
      groupDiv.appendChild(row);
    }

    staleList.appendChild(groupDiv);
  }

  function updateBulkBar() {
    const selected = document.querySelectorAll('.row-checkbox:checked');
    if (selected.length > 0) {
      masterSnipBtn.style.display = 'block';
      masterSnipBtn.innerText = `✂️ Snip Selected (${selected.length})`;
    } else {
      masterSnipBtn.style.display = 'none';
    }
  }

  function syncGlobalCheckbox() {
    const allRows = document.querySelectorAll('.row-checkbox');
    const allChecked = document.querySelectorAll('.row-checkbox:checked');
    selectAllCheckbox.checked = allRows.length > 0 && allRows.length === allChecked.length;
  }

  function attachActionListeners() {
    // 1. Group-Level Checkboxes
    document.querySelectorAll('.group-checkbox').forEach(gc => {
      gc.onchange = (e) => {
        const isChecked = e.target.checked;
        const group = e.target.closest('.priority-group');
        group.querySelectorAll('.row-checkbox').forEach(rc => rc.checked = isChecked);
        updateBulkBar();
        syncGlobalCheckbox();
      };
    });

    // 2. Individual Row Checkboxes
    document.querySelectorAll('.row-checkbox').forEach(rc => {
      rc.onchange = (e) => {
        const group = e.target.closest('.priority-group');
        const groupCheckbox = group.querySelector('.group-checkbox');
        const groupRows = group.querySelectorAll('.row-checkbox');
        const groupChecked = group.querySelectorAll('.row-checkbox:checked');
        
        // Sync Group Checkbox
        groupCheckbox.checked = groupRows.length === groupChecked.length;
        
        updateBulkBar();
        syncGlobalCheckbox();
      };
    });

    // 3. Individual Snip
    document.querySelectorAll('.snip-btn').forEach(btn => {
      btn.onclick = (e) => {
        const tabId = parseInt(e.target.closest('button').dataset.id, 10);
        chrome.tabs.remove(tabId, () => refreshTriageList());
      };
    });

    // 4. Individual Keep
    document.querySelectorAll('.keep-btn').forEach(btn => {
      btn.onclick = (e) => {
        const tabId = parseInt(e.target.closest('button').dataset.id, 10);
        // The background worker owns tabStats writes, so ask it to do this.
        chrome.runtime.sendMessage({ type: 'keepTab', tabId }, refreshTriageList);
      };
    });
  }

  // Global Select All
  selectAllCheckbox.onchange = (e) => {
    const isChecked = e.target.checked;
    document.querySelectorAll('.group-checkbox, .row-checkbox').forEach(cb => cb.checked = isChecked);
    updateBulkBar();
  };

  masterSnipBtn.onclick = () => {
    const selected = document.querySelectorAll('.row-checkbox:checked');
    const ids = Array.from(selected).map(cb => parseInt(cb.dataset.tabId, 10));
    if (ids.length > 0) chrome.tabs.remove(ids, () => refreshTriageList());
  };

  // Navigation & Settings
  refreshBtn.onclick = refreshTriageList;
  settingsBtn.onclick = () => { triageView.classList.add('hidden'); settingsView.classList.remove('hidden'); };
  backBtn.onclick = () => { settingsView.classList.add('hidden'); triageView.classList.remove('hidden'); refreshTriageList(); };
  thresholdSelect.onchange = (e) => { currentSettings.threshold = parseInt(e.target.value, 10); chrome.storage.local.set({ settings: currentSettings }); };
  autoRefreshToggle.onchange = (e) => { currentSettings.autoRefresh = e.target.checked; chrome.storage.local.set({ settings: currentSettings }); };

  init();
});
