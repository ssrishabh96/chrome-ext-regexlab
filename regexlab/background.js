/**
 * RegexLab — Background Service Worker
 * Handles side panel lifecycle, context menus, keyboard shortcuts,
 * and engagement tracking coordination.
 */

/* ── Installation & Onboarding ── */

chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    // Open onboarding page
    chrome.tabs.create({ url: chrome.runtime.getURL('onboarding.html') });

    // Set install date for engagement tracking
    const data = await getEngagementData();
    data.installDate = new Date().toISOString();
    await chrome.storage.local.set({ regexlab_engagement: data });

    // Initialize default saved patterns
    await chrome.storage.local.set({
      regexlab_saved_patterns: getDefaultPatterns(),
      regexlab_history: [],
      regexlab_settings: {
        theme: 'system',
        maxHistory: 50,
        autoHighlight: true,
        defaultFlags: 'g',
        codeGenLanguage: 'javascript',
        fontSize: 14,
        wrapLines: true,
        liveMode: true
      }
    });
  }

  // Set up context menu
  chrome.contextMenus.create({
    id: 'regexlab-test-selection',
    title: 'Test with RegexLab',
    contexts: ['selection']
  });

  chrome.contextMenus.create({
    id: 'regexlab-extract-pattern',
    title: 'Build regex from selection',
    contexts: ['selection']
  });
});

/* ── Side Panel ── */

chrome.action.onClicked.addListener(async (tab) => {
  await chrome.sidePanel.open({ tabId: tab.id });
});

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

/* ── Context Menu Handler ── */

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'regexlab-test-selection' || info.menuItemId === 'regexlab-extract-pattern') {
    // Open side panel first
    await chrome.sidePanel.open({ tabId: tab.id });

    // Small delay for panel to load
    setTimeout(() => {
      chrome.runtime.sendMessage({
        type: info.menuItemId === 'regexlab-test-selection' ? 'SET_TEST_STRING' : 'BUILD_FROM_SELECTION',
        text: info.selectionText
      });
    }, 500);
  }
});

/* ── Keyboard Shortcuts ── */

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command === 'open-regexlab') {
    await chrome.sidePanel.open({ tabId: tab.id });
  } else if (command === 'test-selection') {
    try {
      const [result] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => window.getSelection()?.toString() || ''
      });
      if (result?.result) {
        await chrome.sidePanel.open({ tabId: tab.id });
        setTimeout(() => {
          chrome.runtime.sendMessage({
            type: 'SET_TEST_STRING',
            text: result.result
          });
        }, 500);
      }
    } catch (e) {
      // Cannot execute on restricted pages
    }
  }
});

/* ── Engagement Data Helpers ── */

async function getEngagementData() {
  const result = await chrome.storage.local.get('regexlab_engagement');
  return result.regexlab_engagement || {
    installDate: null,
    totalOpens: 0,
    totalTests: 0,
    totalMatches: 0,
    totalSaves: 0,
    totalCodeGens: 0,
    totalCopies: 0,
    sessionsPerDay: {},
    featureUsage: {
      test: 0, replace: 0, code_gen: 0, library: 0,
      cheatsheet: 0, save_pattern: 0, load_pattern: 0,
      export: 0, history: 0, flags: 0, groups: 0,
      context_menu: 0, keyboard_shortcut: 0,
      highlight_page: 0, settings: 0
    },
    streaks: { current: 0, longest: 0, lastActiveDate: null },
    milestones: {
      first_test: false, tenth_test: false, hundredth_test: false,
      first_save: false, first_code_gen: false, first_replace: false,
      used_all_features: false, week_streak: false, power_user: false
    }
  };
}

function getDefaultPatterns() {
  return [
    { id: 'email', name: 'Email Address', pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}', flags: 'gi', category: 'validation', description: 'Matches standard email addresses' },
    { id: 'url', name: 'URL', pattern: 'https?:\\/\\/(?:www\\.)?[-a-zA-Z0-9@:%._\\+~#=]{1,256}\\.[a-zA-Z0-9()]{1,6}\\b(?:[-a-zA-Z0-9()@:%_\\+.~#?&\\/=]*)', flags: 'gi', category: 'validation', description: 'Matches HTTP/HTTPS URLs' },
    { id: 'ipv4', name: 'IPv4 Address', pattern: '(?:(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\.){3}(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)', flags: 'g', category: 'network', description: 'Matches valid IPv4 addresses' },
    { id: 'ipv6', name: 'IPv6 Address', pattern: '(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}', flags: 'gi', category: 'network', description: 'Matches basic IPv6 addresses' },
    { id: 'phone_us', name: 'US Phone Number', pattern: '(?:\\+?1[-.]?)?\\(?\\d{3}\\)?[-.]?\\d{3}[-.]?\\d{4}', flags: 'g', category: 'validation', description: 'Matches US phone numbers in various formats' },
    { id: 'date_iso', name: 'ISO Date (YYYY-MM-DD)', pattern: '\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])', flags: 'g', category: 'datetime', description: 'Matches ISO 8601 date format' },
    { id: 'date_us', name: 'US Date (MM/DD/YYYY)', pattern: '(?:0[1-9]|1[0-2])\\/(?:0[1-9]|[12]\\d|3[01])\\/\\d{4}', flags: 'g', category: 'datetime', description: 'Matches US date format' },
    { id: 'time_24h', name: '24-Hour Time', pattern: '(?:[01]\\d|2[0-3]):[0-5]\\d(?::[0-5]\\d)?', flags: 'g', category: 'datetime', description: 'Matches 24-hour time format' },
    { id: 'hex_color', name: 'Hex Color Code', pattern: '#(?:[0-9a-fA-F]{3}){1,2}\\b', flags: 'gi', category: 'web', description: 'Matches 3 or 6 digit hex color codes' },
    { id: 'css_class', name: 'CSS Class Selector', pattern: '\\.[a-zA-Z_][a-zA-Z0-9_-]*', flags: 'g', category: 'web', description: 'Matches CSS class selectors' },
    { id: 'html_tag', name: 'HTML Tag', pattern: '<\\/?[a-zA-Z][a-zA-Z0-9]*(?:\\s[^>]*)?\\/?>',  flags: 'gi', category: 'web', description: 'Matches HTML opening and closing tags' },
    { id: 'json_key', name: 'JSON Key', pattern: '"([^"\\\\]|\\\\.)*"\\s*:', flags: 'g', category: 'data', description: 'Matches JSON keys' },
    { id: 'uuid', name: 'UUID v4', pattern: '[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}', flags: 'gi', category: 'identifiers', description: 'Matches UUID v4 format' },
    { id: 'credit_card', name: 'Credit Card Number', pattern: '\\b(?:\\d[ -]*?){13,19}\\b', flags: 'g', category: 'validation', description: 'Matches credit card number patterns (not validator)' },
    { id: 'ssn', name: 'SSN Pattern', pattern: '\\b\\d{3}-\\d{2}-\\d{4}\\b', flags: 'g', category: 'validation', description: 'Matches SSN format (XXX-XX-XXXX)' },
    { id: 'password_strong', name: 'Strong Password', pattern: '(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}', flags: '', category: 'validation', description: 'Validates strong passwords (8+ chars, upper, lower, digit, special)' },
    { id: 'slug', name: 'URL Slug', pattern: '[a-z0-9]+(?:-[a-z0-9]+)*', flags: 'g', category: 'web', description: 'Matches URL-friendly slugs' },
    { id: 'semver', name: 'Semantic Version', pattern: '\\bv?(?:0|[1-9]\\d*)\\.(?:0|[1-9]\\d*)\\.(?:0|[1-9]\\d*)(?:-[\\da-zA-Z-]+(?:\\.[\\da-zA-Z-]+)*)?(?:\\+[\\da-zA-Z-]+(?:\\.[\\da-zA-Z-]+)*)?\\b', flags: 'g', category: 'identifiers', description: 'Matches semantic versioning (e.g., v1.2.3-beta.1)' },
    { id: 'mac_addr', name: 'MAC Address', pattern: '(?:[0-9a-fA-F]{2}[:-]){5}[0-9a-fA-F]{2}', flags: 'gi', category: 'network', description: 'Matches MAC addresses' },
    { id: 'log_level', name: 'Log Level', pattern: '\\b(?:TRACE|DEBUG|INFO|WARN(?:ING)?|ERROR|FATAL|CRITICAL)\\b', flags: 'gi', category: 'data', description: 'Matches common log levels' },
    { id: 'import_js', name: 'JS Import Statement', pattern: "import\\s+(?:{[^}]+}|\\*\\s+as\\s+\\w+|\\w+)\\s+from\\s+['\"][^'\"]+['\"]", flags: 'gm', category: 'code', description: 'Matches JavaScript import statements' },
    { id: 'func_def', name: 'Function Definition', pattern: '(?:function\\s+\\w+|(?:const|let|var)\\s+\\w+\\s*=\\s*(?:async\\s+)?(?:function|\\([^)]*\\)\\s*=>))', flags: 'gm', category: 'code', description: 'Matches JavaScript function definitions' },
    { id: 'markdown_link', name: 'Markdown Link', pattern: '\\[([^\\]]+)\\]\\(([^)]+)\\)', flags: 'g', category: 'data', description: 'Matches Markdown-style links [text](url)' },
    { id: 'whitespace_lines', name: 'Blank Lines', pattern: '^\\s*$', flags: 'gm', category: 'data', description: 'Matches blank or whitespace-only lines' }
  ];
}

/* ── Message Handling ── */

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'TRACK_ENGAGEMENT') {
    trackEngagement(message.feature).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (message.type === 'GET_ENGAGEMENT') {
    getEngagementData().then(data => sendResponse(data));
    return true;
  }
});

async function trackEngagement(feature) {
  const data = await getEngagementData();
  if (data.featureUsage[feature] !== undefined) {
    data.featureUsage[feature]++;
  }

  const today = new Date().toISOString().split('T')[0];
  data.sessionsPerDay[today] = (data.sessionsPerDay[today] || 0) + 1;

  // Update streaks
  if (data.streaks.lastActiveDate !== today) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    data.streaks.current = data.streaks.lastActiveDate === yesterday ? data.streaks.current + 1 : 1;
    data.streaks.longest = Math.max(data.streaks.longest, data.streaks.current);
    data.streaks.lastActiveDate = today;
    if (data.streaks.current >= 7) data.milestones.week_streak = true;
  }

  // Check milestones
  if (data.featureUsage.test >= 1) data.milestones.first_test = true;
  if (data.featureUsage.test >= 10) data.milestones.tenth_test = true;
  if (data.featureUsage.test >= 100) data.milestones.hundredth_test = true;
  if (data.featureUsage.save_pattern >= 1) data.milestones.first_save = true;
  if (data.featureUsage.code_gen >= 1) data.milestones.first_code_gen = true;
  if (data.featureUsage.replace >= 1) data.milestones.first_replace = true;

  const allUsed = Object.values(data.featureUsage).filter(v => v > 0).length;
  if (allUsed >= 10) data.milestones.power_user = true;
  if (allUsed >= Object.keys(data.featureUsage).length) data.milestones.used_all_features = true;

  await chrome.storage.local.set({ regexlab_engagement: data });
}
