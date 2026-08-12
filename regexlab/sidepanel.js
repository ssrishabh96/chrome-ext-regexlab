/**
 * RegexLab — Side Panel Logic
 * Interactive regex builder, tester, and pattern library.
 * 100% local, zero cloud dependencies.
 */

/* ══════════════════════════════════════════════════
   State & Initialization
   ══════════════════════════════════════════════════ */

const State = {
  regex: null,
  pattern: '',
  flags: 'g',
  testString: '',
  matches: [],
  selectedLanguage: 'javascript',
  settings: null,
  debounceTimer: null
};

document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  applyTheme();
  initTabs();
  initRegexInput();
  initFlagsBar();
  initTestInput();
  initReplaceSection();
  initLibrary();
  initCodeGen();
  initCheatsheet();
  initHistory();
  initSettingsModal();
  initSaveModal();
  initContextMenuMessages();
  trackOpen();
});

/* ══════════════════════════════════════════════════
   Settings
   ══════════════════════════════════════════════════ */

async function loadSettings() {
  const result = await chrome.storage.local.get('regexlab_settings');
  State.settings = result.regexlab_settings || {
    theme: 'system', maxHistory: 50, autoHighlight: true,
    defaultFlags: 'g', codeGenLanguage: 'javascript',
    fontSize: 14, wrapLines: true, liveMode: true
  };
}

function applyTheme() {
  if (State.settings.theme !== 'system') {
    document.documentElement.setAttribute('data-theme', State.settings.theme);
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
}

/* ══════════════════════════════════════════════════
   Tab Navigation
   ══════════════════════════════════════════════════ */

function initTabs() {
  const tabs = document.querySelectorAll('.tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');

      document.querySelectorAll('.panel').forEach(p => {
        p.classList.remove('active');
        p.hidden = true;
      });

      const panel = document.getElementById(`panel-${tab.dataset.tab}`);
      panel.classList.add('active');
      panel.hidden = false;

      // Track feature usage
      trackFeature(tab.dataset.tab);

      // Regenerate code when switching to code tab
      if (tab.dataset.tab === 'codegen') generateCode();
    });
  });
}

/* ══════════════════════════════════════════════════
   Regex Input
   ══════════════════════════════════════════════════ */

function initRegexInput() {
  const regexInput = document.getElementById('regex-input');
  const flagsInput = document.getElementById('flags-input');

  regexInput.addEventListener('input', () => {
    State.pattern = regexInput.value;
    debouncedTest();
  });

  flagsInput.addEventListener('input', () => {
    State.flags = flagsInput.value;
    syncFlagButtons();
    debouncedTest();
  });

  // Clear all button
  document.getElementById('btn-clear-all').addEventListener('click', () => {
    regexInput.value = '';
    flagsInput.value = State.settings.defaultFlags || 'g';
    document.getElementById('test-input').value = '';
    State.pattern = '';
    State.flags = flagsInput.value;
    State.testString = '';
    State.matches = [];
    syncFlagButtons();
    clearResults();
    showToast('All fields cleared');
  });
}

function debouncedTest() {
  clearTimeout(State.debounceTimer);
  State.debounceTimer = setTimeout(() => {
    runTest();
  }, State.settings?.liveMode === false ? 500 : 100);
}

/* ══════════════════════════════════════════════════
   Flags Bar
   ══════════════════════════════════════════════════ */

function initFlagsBar() {
  const flagButtons = document.querySelectorAll('.flag-btn');
  const flagsInput = document.getElementById('flags-input');

  flagButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const flag = btn.dataset.flag;
      const currentFlags = flagsInput.value;

      if (currentFlags.includes(flag)) {
        flagsInput.value = currentFlags.replace(flag, '');
        btn.classList.remove('active');
      } else {
        flagsInput.value = currentFlags + flag;
        btn.classList.add('active');
      }

      State.flags = flagsInput.value;
      trackFeature('flags');
      debouncedTest();
    });
  });

  syncFlagButtons();
}

function syncFlagButtons() {
  const flags = document.getElementById('flags-input').value;
  document.querySelectorAll('.flag-btn').forEach(btn => {
    btn.classList.toggle('active', flags.includes(btn.dataset.flag));
  });
}

/* ══════════════════════════════════════════════════
   Test Input
   ══════════════════════════════════════════════════ */

function initTestInput() {
  const testInput = document.getElementById('test-input');

  testInput.addEventListener('input', () => {
    State.testString = testInput.value;
    debouncedTest();
  });

  // Paste button
  document.getElementById('btn-paste').addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      testInput.value = text;
      State.testString = text;
      debouncedTest();
      showToast('Pasted from clipboard');
    } catch {
      showToast('Cannot read clipboard');
    }
  });

  // Sample text button
  document.getElementById('btn-sample').addEventListener('click', () => {
    const samples = [
      `John Doe <john.doe@example.com> wrote:
Hello, my phone is (555) 123-4567 or +1-555-987-6543.
Visit https://www.example.com/path?q=test&lang=en#section
My IP is 192.168.1.100 and MAC is AA:BB:CC:DD:EE:FF.
Date: 2026-08-08, Time: 14:30:00
Color: #FF5733, UUID: a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d
Version: v2.1.0-beta.3
import { useState } from 'react';
const handleClick = (event) => { console.log(event); };`,
      `Server log entries:
[2026-08-08 10:15:32] INFO  - Request /api/users (200) 45ms
[2026-08-08 10:15:33] WARN  - Slow query on users table: 1523ms
[2026-08-08 10:15:34] ERROR - Connection refused: 10.0.0.5:5432
[2026-08-08 10:15:35] DEBUG - Cache hit ratio: 94.2%
[2026-08-08 10:15:36] FATAL - Out of memory: heap size 2048MB
GET /api/v2/products HTTP/1.1
Host: api.example.com
Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c2VyMSJ9.abc123
Content-Type: application/json`,
      `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Sample Page</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body class="main-content dark-theme">
  <div id="app" data-version="1.0">
    <h1>Hello World</h1>
    <p>Contact: admin@company.org</p>
    <a href="https://example.com">Link</a>
    <img src="/images/logo.png" alt="Logo">
  </div>
  <script src="app.js"></script>
</body>
</html>`
    ];
    const sample = samples[Math.floor(Math.random() * samples.length)];
    testInput.value = sample;
    State.testString = sample;
    debouncedTest();
    showToast('Sample text loaded');
  });
}

/* ══════════════════════════════════════════════════
   Regex Engine
   ══════════════════════════════════════════════════ */

function runTest() {
  const errorEl = document.getElementById('regex-error');
  const matchCountEl = document.getElementById('match-count');
  const matchesListEl = document.getElementById('matches-list');
  const groupsSectionEl = document.getElementById('groups-section');
  const groupsListEl = document.getElementById('groups-list');
  const testDisplay = document.getElementById('test-display');

  // Clear previous results
  errorEl.textContent = '';
  errorEl.classList.remove('visible');

  if (!State.pattern) {
    clearResults();
    return;
  }

  // Try to create the regex
  try {
    State.regex = new RegExp(State.pattern, State.flags);
  } catch (e) {
    errorEl.textContent = e.message;
    errorEl.classList.add('visible');
    clearResults();
    return;
  }

  if (!State.testString) {
    matchCountEl.textContent = '0 matches';
    matchesListEl.innerHTML = '';
    testDisplay.classList.remove('visible');
    testDisplay.innerHTML = '';
    groupsSectionEl.hidden = true;
    return;
  }

  // Find all matches
  const matches = [];
  const allGroups = [];
  let match;

  if (State.flags.includes('g') || State.flags.includes('y')) {
    State.regex.lastIndex = 0;
    let safety = 0;
    while ((match = State.regex.exec(State.testString)) !== null && safety < 10000) {
      matches.push({
        value: match[0],
        index: match.index,
        length: match[0].length,
        groups: match.slice(1),
        namedGroups: match.groups || null
      });
      if (match[0].length === 0) State.regex.lastIndex++;
      safety++;
    }
  } else {
    match = State.regex.exec(State.testString);
    if (match) {
      matches.push({
        value: match[0],
        index: match.index,
        length: match[0].length,
        groups: match.slice(1),
        namedGroups: match.groups || null
      });
    }
  }

  State.matches = matches;

  // Update match count
  matchCountEl.textContent = `${matches.length} match${matches.length !== 1 ? 'es' : ''}`;

  // Highlight matches in test display
  if (matches.length > 0) {
    testDisplay.innerHTML = highlightMatches(State.testString, matches);
    testDisplay.classList.add('visible');
  } else {
    testDisplay.classList.remove('visible');
    testDisplay.innerHTML = '';
  }

  // Render match list
  matchesListEl.innerHTML = matches.length === 0
    ? '<div class="empty-state"><div class="empty-state-icon">🔍</div><div class="empty-state-text">No matches found</div></div>'
    : matches.slice(0, 200).map((m, i) => `
      <div class="match-item" data-index="${m.index}" title="Click to copy">
        <span class="match-index">${i + 1}</span>
        <span class="match-value">${escapeHtml(m.value)}</span>
        <span class="match-position">${m.index}:${m.index + m.length}</span>
      </div>
    `).join('');

  // Click to copy match
  matchesListEl.querySelectorAll('.match-item').forEach(item => {
    item.addEventListener('click', () => {
      const idx = parseInt(item.dataset.index);
      const m = matches.find(m => m.index === idx);
      if (m) {
        navigator.clipboard.writeText(m.value);
        showToast('Match copied');
      }
    });
  });

  // Render capture groups
  const hasGroups = matches.some(m => m.groups.length > 0);
  if (hasGroups) {
    groupsSectionEl.hidden = false;
    const maxGroups = Math.max(...matches.map(m => m.groups.length));
    let groupsHtml = '';

    for (let g = 0; g < maxGroups; g++) {
      const groupClass = `g${(g % 5) + 1}`;
      const values = matches.map(m => m.groups[g]).filter(v => v !== undefined);
      groupsHtml += `
        <div class="group-card">
          <div class="group-card-header">
            <span class="group-label">Group ${g + 1}</span>
            <span class="group-match-num">${values.length} capture${values.length !== 1 ? 's' : ''}</span>
          </div>
          <div class="group-values">
            ${values.map(v => `<span class="group-value ${groupClass}">${escapeHtml(v)}</span>`).join('')}
          </div>
        </div>
      `;
    }

    // Named groups
    const namedMatches = matches.filter(m => m.namedGroups);
    if (namedMatches.length > 0) {
      const allNames = new Set();
      namedMatches.forEach(m => Object.keys(m.namedGroups).forEach(k => allNames.add(k)));
      allNames.forEach(name => {
        const values = namedMatches.map(m => m.namedGroups[name]).filter(Boolean);
        groupsHtml += `
          <div class="group-card">
            <div class="group-card-header">
              <span class="group-label">Named: ${escapeHtml(name)}</span>
              <span class="group-match-num">${values.length} capture${values.length !== 1 ? 's' : ''}</span>
            </div>
            <div class="group-values">
              ${values.map(v => `<span class="group-value g3">${escapeHtml(v)}</span>`).join('')}
            </div>
          </div>
        `;
      });
    }

    groupsListEl.innerHTML = groupsHtml;
    trackFeature('groups');
  } else {
    groupsSectionEl.hidden = true;
    groupsListEl.innerHTML = '';
  }

  // Add to history
  addToHistory(State.pattern, State.flags);
  trackFeature('test');
}

function highlightMatches(text, matches) {
  if (matches.length === 0) return escapeHtml(text);

  // Sort matches by index
  const sorted = [...matches].sort((a, b) => a.index - b.index);
  let result = '';
  let lastIndex = 0;

  for (const match of sorted) {
    if (match.index < lastIndex) continue; // skip overlapping
    result += escapeHtml(text.slice(lastIndex, match.index));
    result += `<span class="match-highlight">${escapeHtml(match.value)}</span>`;
    lastIndex = match.index + match.length;
  }

  result += escapeHtml(text.slice(lastIndex));
  return result;
}

function clearResults() {
  document.getElementById('match-count').textContent = '0 matches';
  document.getElementById('matches-list').innerHTML = '';
  document.getElementById('test-display').classList.remove('visible');
  document.getElementById('test-display').innerHTML = '';
  document.getElementById('groups-section').hidden = true;
  document.getElementById('groups-list').innerHTML = '';
  document.getElementById('replace-result').classList.remove('visible');
}

/* ══════════════════════════════════════════════════
   Replace Section
   ══════════════════════════════════════════════════ */

function initReplaceSection() {
  const toggle = document.getElementById('replace-toggle');
  const content = document.getElementById('replace-content');

  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', !expanded);
    content.hidden = expanded;
  });

  document.getElementById('btn-replace-preview').addEventListener('click', () => {
    previewReplace();
    trackFeature('replace');
  });

  document.getElementById('btn-replace-copy').addEventListener('click', () => {
    const resultEl = document.getElementById('replace-result');
    if (resultEl.textContent) {
      navigator.clipboard.writeText(resultEl.textContent);
      showToast('Replaced text copied');
    }
  });
}

function previewReplace() {
  const replaceInput = document.getElementById('replace-input').value;
  const resultEl = document.getElementById('replace-result');

  if (!State.regex || !State.testString) {
    resultEl.textContent = '';
    resultEl.classList.remove('visible');
    return;
  }

  try {
    const regex = new RegExp(State.pattern, State.flags);
    const replaced = State.testString.replace(regex, replaceInput);
    resultEl.textContent = replaced;
    resultEl.classList.add('visible');
  } catch (e) {
    resultEl.textContent = `Error: ${e.message}`;
    resultEl.classList.add('visible');
  }
}

/* ══════════════════════════════════════════════════
   Pattern Library
   ══════════════════════════════════════════════════ */

async function initLibrary() {
  await renderLibrary();

  document.getElementById('library-search').addEventListener('input', renderLibrary);

  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderLibrary();
    });
  });
}

async function renderLibrary() {
  const result = await chrome.storage.local.get('regexlab_saved_patterns');
  const patterns = result.regexlab_saved_patterns || [];
  const search = document.getElementById('library-search').value.toLowerCase();
  const category = document.querySelector('.filter-btn.active')?.dataset.category || 'all';

  let filtered = patterns;
  if (category !== 'all') {
    filtered = filtered.filter(p => p.category === category);
  }
  if (search) {
    filtered = filtered.filter(p =>
      p.name.toLowerCase().includes(search) ||
      p.description.toLowerCase().includes(search) ||
      p.pattern.toLowerCase().includes(search)
    );
  }

  const listEl = document.getElementById('library-list');

  if (filtered.length === 0) {
    listEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📚</div>
        <div class="empty-state-text">${search || category !== 'all' ? 'No patterns match your filter' : 'No patterns saved yet'}</div>
      </div>
    `;
    return;
  }

  listEl.innerHTML = filtered.map(p => `
    <div class="library-card ${p.category === 'custom' ? 'custom' : ''}" data-id="${p.id}">
      <div class="library-card-header">
        <span class="library-card-name">${escapeHtml(p.name)}</span>
        <span class="library-card-category">${escapeHtml(p.category)}</span>
      </div>
      <div class="library-card-desc">${escapeHtml(p.description)}</div>
      <div class="library-card-pattern">/${escapeHtml(p.pattern)}/${p.flags}</div>
      <div class="library-card-actions">
        <button class="action-btn btn-use-pattern" data-pattern="${escapeAttr(p.pattern)}" data-flags="${escapeAttr(p.flags)}">Use</button>
        <button class="action-btn btn-copy-pattern" data-pattern="${escapeAttr(p.pattern)}">Copy</button>
        ${p.category === 'custom' ? `<button class="action-btn btn-delete-pattern" data-id="${p.id}">Delete</button>` : ''}
      </div>
    </div>
  `).join('');

  // Attach event listeners
  listEl.querySelectorAll('.btn-use-pattern').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      document.getElementById('regex-input').value = btn.dataset.pattern;
      document.getElementById('flags-input').value = btn.dataset.flags;
      State.pattern = btn.dataset.pattern;
      State.flags = btn.dataset.flags;
      syncFlagButtons();
      debouncedTest();
      switchToTab('test');
      showToast('Pattern loaded');
      trackFeature('load_pattern');
    });
  });

  listEl.querySelectorAll('.btn-copy-pattern').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      navigator.clipboard.writeText(btn.dataset.pattern);
      showToast('Pattern copied');
    });
  });

  listEl.querySelectorAll('.btn-delete-pattern').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = btn.dataset.id;
      const result = await chrome.storage.local.get('regexlab_saved_patterns');
      const patterns = (result.regexlab_saved_patterns || []).filter(p => p.id !== id);
      await chrome.storage.local.set({ regexlab_saved_patterns: patterns });
      renderLibrary();
      showToast('Pattern deleted');
    });
  });
}

/* ══════════════════════════════════════════════════
   Code Generator
   ══════════════════════════════════════════════════ */

function initCodeGen() {
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.lang-btn').forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-checked', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-checked', 'true');
      State.selectedLanguage = btn.dataset.lang;
      generateCode();
    });
  });

  document.querySelectorAll('.codegen-options input').forEach(cb => {
    cb.addEventListener('change', generateCode);
  });

  document.getElementById('btn-copy-code').addEventListener('click', () => {
    const code = document.getElementById('codegen-code').textContent;
    if (code) {
      navigator.clipboard.writeText(code);
      showToast('Code copied');
      trackFeature('code_gen');
    }
  });
}

function generateCode() {
  const pattern = State.pattern || '[a-z]+';
  const flags = State.flags || 'g';
  const lang = State.selectedLanguage;
  const opts = {
    match: document.getElementById('codegen-match').checked,
    replace: document.getElementById('codegen-replace').checked,
    validate: document.getElementById('codegen-validate').checked,
    groups: document.getElementById('codegen-groups').checked,
    split: document.getElementById('codegen-split').checked
  };

  const generators = {
    javascript: generateJavaScript,
    python: generatePython,
    go: generateGo,
    java: generateJava,
    php: generatePHP,
    ruby: generateRuby,
    rust: generateRust,
    csharp: generateCSharp
  };

  const generator = generators[lang] || generators.javascript;
  const code = generator(pattern, flags, opts);
  document.getElementById('codegen-code').textContent = code;
}

function generateJavaScript(pattern, flags, opts) {
  let code = `const regex = /${pattern}/${flags};\nconst text = "your text here";\n\n`;

  if (opts.match) {
    if (flags.includes('g')) {
      code += `// Find all matches\nconst matches = text.matchAll(regex);\nfor (const match of matches) {\n  console.log(match[0], "at index", match.index);\n}\n\n`;
    } else {
      code += `// Find first match\nconst match = text.match(regex);\nif (match) {\n  console.log(match[0], "at index", match.index);\n}\n\n`;
    }
  }

  if (opts.replace) {
    code += `// Replace matches\nconst replaced = text.replace(regex, "replacement");\nconsole.log(replaced);\n\n`;
  }

  if (opts.validate) {
    code += `// Test / Validate\nconst isValid = regex.test(text);\nconsole.log("Valid:", isValid);\n\n`;
  }

  if (opts.groups) {
    code += `// Extract capture groups\nconst groupRegex = new RegExp(${JSON.stringify(pattern)}, "${flags}");\nlet groupMatch;\nwhile ((groupMatch = groupRegex.exec(text)) !== null) {\n  console.log("Full match:", groupMatch[0]);\n  for (let i = 1; i < groupMatch.length; i++) {\n    console.log(\`  Group \${i}:\`, groupMatch[i]);\n  }\n  if (!groupRegex.global) break;\n}\n\n`;
  }

  if (opts.split) {
    code += `// Split by pattern\nconst parts = text.split(regex);\nconsole.log(parts);\n`;
  }

  return code.trimEnd();
}

function generatePython(pattern, flags, opts) {
  let code = `import re\n\npattern = r"${pattern}"\ntext = "your text here"\n`;

  const pyFlags = [];
  if (flags.includes('i')) pyFlags.push('re.IGNORECASE');
  if (flags.includes('m')) pyFlags.push('re.MULTILINE');
  if (flags.includes('s')) pyFlags.push('re.DOTALL');
  const flagStr = pyFlags.length > 0 ? `, ${pyFlags.join(' | ')}` : '';
  code += `regex = re.compile(pattern${flagStr})\n\n`;

  if (opts.match) {
    code += `# Find all matches\nmatches = regex.findall(text)\nfor match in matches:\n    print(match)\n\n# Find all with positions\nfor match in regex.finditer(text):\n    print(f"{match.group()} at {match.start()}:{match.end()}")\n\n`;
  }

  if (opts.replace) {
    code += `# Replace matches\nreplaced = regex.sub("replacement", text)\nprint(replaced)\n\n`;
  }

  if (opts.validate) {
    code += `# Test / Validate\nis_valid = bool(regex.search(text))\nprint(f"Valid: {is_valid}")\n\n# Full match validation\nis_full_match = bool(regex.fullmatch(text))\nprint(f"Full match: {is_full_match}")\n\n`;
  }

  if (opts.groups) {
    code += `# Extract capture groups\nfor match in regex.finditer(text):\n    print(f"Full match: {match.group(0)}")\n    for i, group in enumerate(match.groups(), 1):\n        print(f"  Group {i}: {group}")\n    if match.groupdict():\n        for name, value in match.groupdict().items():\n            print(f"  Named '{name}': {value}")\n\n`;
  }

  if (opts.split) {
    code += `# Split by pattern\nparts = regex.split(text)\nprint(parts)\n`;
  }

  return code.trimEnd();
}

function generateGo(pattern, flags, opts) {
  let goPattern = pattern;
  if (flags.includes('i')) goPattern = `(?i)${goPattern}`;
  if (flags.includes('m')) goPattern = `(?m)${goPattern}`;
  if (flags.includes('s')) goPattern = `(?s)${goPattern}`;

  let code = `package main\n\nimport (\n\t"fmt"\n\t"regexp"\n)\n\nfunc main() {\n\tre := regexp.MustCompile(\`${goPattern}\`)\n\ttext := "your text here"\n\n`;

  if (opts.match) {
    code += `\t// Find all matches\n\tmatches := re.FindAllString(text, -1)\n\tfor _, match := range matches {\n\t\tfmt.Println(match)\n\t}\n\n\t// Find with positions\n\tlocs := re.FindAllStringIndex(text, -1)\n\tfor _, loc := range locs {\n\t\tfmt.Printf("%s at %d:%d\\n", text[loc[0]:loc[1]], loc[0], loc[1])\n\t}\n\n`;
  }

  if (opts.replace) {
    code += `\t// Replace matches\n\treplaced := re.ReplaceAllString(text, "replacement")\n\tfmt.Println(replaced)\n\n`;
  }

  if (opts.validate) {
    code += `\t// Test / Validate\n\tisValid := re.MatchString(text)\n\tfmt.Println("Valid:", isValid)\n\n`;
  }

  if (opts.groups) {
    code += `\t// Extract capture groups\n\tsubmatches := re.FindAllStringSubmatch(text, -1)\n\tfor _, submatch := range submatches {\n\t\tfmt.Println("Full match:", submatch[0])\n\t\tfor i := 1; i < len(submatch); i++ {\n\t\t\tfmt.Printf("  Group %d: %s\\n", i, submatch[i])\n\t\t}\n\t}\n\n`;
  }

  if (opts.split) {
    code += `\t// Split by pattern\n\tparts := re.Split(text, -1)\n\tfor _, part := range parts {\n\t\tfmt.Println(part)\n\t}\n`;
  }

  code += `}\n`;
  return code.trimEnd();
}

function generateJava(pattern, flags, opts) {
  const javaFlags = [];
  if (flags.includes('i')) javaFlags.push('Pattern.CASE_INSENSITIVE');
  if (flags.includes('m')) javaFlags.push('Pattern.MULTILINE');
  if (flags.includes('s')) javaFlags.push('Pattern.DOTALL');
  if (flags.includes('u')) javaFlags.push('Pattern.UNICODE_CHARACTER_CLASS');
  const flagStr = javaFlags.length > 0 ? `, ${javaFlags.join(' | ')}` : '';

  let code = `import java.util.regex.*;\n\npublic class RegexLab {\n  public static void main(String[] args) {\n    Pattern pattern = Pattern.compile("${pattern.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"${flagStr});\n    String text = "your text here";\n    Matcher matcher = pattern.matcher(text);\n\n`;

  if (opts.match) {
    code += `    // Find all matches\n    while (matcher.find()) {\n      System.out.printf("%s at %d:%d%n", matcher.group(), matcher.start(), matcher.end());\n    }\n    matcher.reset();\n\n`;
  }

  if (opts.replace) {
    code += `    // Replace matches\n    String replaced = matcher.replaceAll("replacement");\n    System.out.println(replaced);\n    matcher.reset();\n\n`;
  }

  if (opts.validate) {
    code += `    // Test / Validate\n    boolean isValid = matcher.find();\n    System.out.println("Valid: " + isValid);\n    matcher.reset();\n\n    // Full match\n    boolean isFullMatch = matcher.matches();\n    System.out.println("Full match: " + isFullMatch);\n    matcher.reset();\n\n`;
  }

  if (opts.groups) {
    code += `    // Extract capture groups\n    while (matcher.find()) {\n      System.out.println("Full match: " + matcher.group(0));\n      for (int i = 1; i <= matcher.groupCount(); i++) {\n        System.out.printf("  Group %d: %s%n", i, matcher.group(i));\n      }\n    }\n    matcher.reset();\n\n`;
  }

  if (opts.split) {
    code += `    // Split by pattern\n    String[] parts = pattern.split(text);\n    for (String part : parts) {\n      System.out.println(part);\n    }\n`;
  }

  code += `  }\n}\n`;
  return code.trimEnd();
}

function generatePHP(pattern, flags, opts) {
  const phpFlags = flags.replace('g', '');
  const phpPattern = `'/${pattern}/${phpFlags}'`;

  let code = `<?php\n\n$pattern = ${phpPattern};\n$text = "your text here";\n\n`;

  if (opts.match) {
    code += `// Find all matches\npreg_match_all($pattern, $text, $matches, PREG_SET_ORDER | PREG_OFFSET_CAPTURE);\nforeach ($matches as $match) {\n    echo $match[0][0] . " at " . $match[0][1] . "\\n";\n}\n\n`;
  }

  if (opts.replace) {
    code += `// Replace matches\n$replaced = preg_replace($pattern, "replacement", $text);\necho $replaced . "\\n";\n\n`;
  }

  if (opts.validate) {
    code += `// Test / Validate\n$isValid = preg_match($pattern, $text) === 1;\necho "Valid: " . ($isValid ? "true" : "false") . "\\n";\n\n`;
  }

  if (opts.groups) {
    code += `// Extract capture groups\npreg_match_all($pattern, $text, $matches, PREG_SET_ORDER);\nforeach ($matches as $match) {\n    echo "Full match: " . $match[0] . "\\n";\n    for ($i = 1; $i < count($match); $i++) {\n        echo "  Group $i: " . $match[$i] . "\\n";\n    }\n}\n\n`;
  }

  if (opts.split) {
    code += `// Split by pattern\n$parts = preg_split($pattern, $text);\nprint_r($parts);\n`;
  }

  return code.trimEnd();
}

function generateRuby(pattern, flags, opts) {
  const rubyFlags = (flags.includes('i') ? 'i' : '') + (flags.includes('m') ? 'm' : '') + (flags.includes('s') ? 's' : '');
  const rubyPattern = `/${pattern}/${rubyFlags}`;

  let code = `regex = ${rubyPattern}\ntext = "your text here"\n\n`;

  if (opts.match) {
    code += `# Find all matches\nmatches = text.scan(regex)\nmatches.each { |match| puts match }\n\n# Find with positions\ntext.to_enum(:scan, regex).map { Regexp.last_match }.each do |match|\n  puts "#{match[0]} at #{match.begin(0)}:#{match.end(0)}"\nend\n\n`;
  }

  if (opts.replace) {
    code += `# Replace matches\nreplaced = text.gsub(regex, "replacement")\nputs replaced\n\n`;
  }

  if (opts.validate) {
    code += `# Test / Validate\nis_valid = text.match?(regex)\nputs "Valid: #{is_valid}"\n\n`;
  }

  if (opts.groups) {
    code += `# Extract capture groups\ntext.scan(regex) do\n  match = Regexp.last_match\n  puts "Full match: #{match[0]}"\n  (1..match.size - 1).each do |i|\n    puts "  Group #{i}: #{match[i]}"\n  end\nend\n\n`;
  }

  if (opts.split) {
    code += `# Split by pattern\nparts = text.split(regex)\nputs parts\n`;
  }

  return code.trimEnd();
}

function generateRust(pattern, flags, opts) {
  let rustPattern = pattern;
  if (flags.includes('i')) rustPattern = `(?i)${rustPattern}`;
  if (flags.includes('m')) rustPattern = `(?m)${rustPattern}`;
  if (flags.includes('s')) rustPattern = `(?s)${rustPattern}`;

  let code = `use regex::Regex;\n\nfn main() {\n    let re = Regex::new(r"${rustPattern}").unwrap();\n    let text = "your text here";\n\n`;

  if (opts.match) {
    code += `    // Find all matches\n    for mat in re.find_iter(text) {\n        println!("{} at {}:{}", mat.as_str(), mat.start(), mat.end());\n    }\n\n`;
  }

  if (opts.replace) {
    code += `    // Replace matches\n    let replaced = re.replace_all(text, "replacement");\n    println!("{}", replaced);\n\n`;
  }

  if (opts.validate) {
    code += `    // Test / Validate\n    let is_valid = re.is_match(text);\n    println!("Valid: {}", is_valid);\n\n`;
  }

  if (opts.groups) {
    code += `    // Extract capture groups\n    for caps in re.captures_iter(text) {\n        println!("Full match: {}", &caps[0]);\n        for i in 1..caps.len() {\n            if let Some(group) = caps.get(i) {\n                println!("  Group {}: {}", i, group.as_str());\n            }\n        }\n    }\n\n`;
  }

  if (opts.split) {
    code += `    // Split by pattern\n    let parts: Vec<&str> = re.split(text).collect();\n    for part in &parts {\n        println!("{}", part);\n    }\n`;
  }

  code += `}\n`;
  return code.trimEnd();
}

function generateCSharp(pattern, flags, opts) {
  const csFlags = [];
  if (flags.includes('i')) csFlags.push('RegexOptions.IgnoreCase');
  if (flags.includes('m')) csFlags.push('RegexOptions.Multiline');
  if (flags.includes('s')) csFlags.push('RegexOptions.Singleline');
  const flagStr = csFlags.length > 0 ? `, ${csFlags.join(' | ')}` : '';

  let code = `using System;\nusing System.Text.RegularExpressions;\n\nclass RegexLab\n{\n    static void Main()\n    {\n        var regex = new Regex(@"${pattern.replace(/"/g, '""')}"${flagStr});\n        string text = "your text here";\n\n`;

  if (opts.match) {
    code += `        // Find all matches\n        foreach (Match match in regex.Matches(text))\n        {\n            Console.WriteLine($"{match.Value} at {match.Index}:{match.Index + match.Length}");\n        }\n\n`;
  }

  if (opts.replace) {
    code += `        // Replace matches\n        string replaced = regex.Replace(text, "replacement");\n        Console.WriteLine(replaced);\n\n`;
  }

  if (opts.validate) {
    code += `        // Test / Validate\n        bool isValid = regex.IsMatch(text);\n        Console.WriteLine($"Valid: {isValid}");\n\n`;
  }

  if (opts.groups) {
    code += `        // Extract capture groups\n        foreach (Match match in regex.Matches(text))\n        {\n            Console.WriteLine($"Full match: {match.Value}");\n            for (int i = 1; i < match.Groups.Count; i++)\n            {\n                Console.WriteLine($"  Group {i}: {match.Groups[i].Value}");\n            }\n        }\n\n`;
  }

  if (opts.split) {
    code += `        // Split by pattern\n        string[] parts = regex.Split(text);\n        foreach (string part in parts)\n        {\n            Console.WriteLine(part);\n        }\n`;
  }

  code += `    }\n}\n`;
  return code.trimEnd();
}

/* ══════════════════════════════════════════════════
   Cheatsheet / Reference
   ══════════════════════════════════════════════════ */

function initCheatsheet() {
  const cheatsheetData = [
    {
      title: 'Character Classes',
      items: [
        ['.', 'Any character (except newline by default)'],
        ['\\d', 'Digit [0-9]'],
        ['\\D', 'Non-digit [^0-9]'],
        ['\\w', 'Word character [a-zA-Z0-9_]'],
        ['\\W', 'Non-word character'],
        ['\\s', 'Whitespace [ \\t\\r\\n\\f\\v]'],
        ['\\S', 'Non-whitespace'],
        ['\\b', 'Word boundary'],
        ['\\B', 'Non-word boundary'],
        ['[abc]', 'Character set (a, b, or c)'],
        ['[^abc]', 'Negated set (not a, b, or c)'],
        ['[a-z]', 'Range (a to z)'],
        ['[a-zA-Z]', 'Multiple ranges']
      ]
    },
    {
      title: 'Quantifiers',
      items: [
        ['*', 'Zero or more (greedy)'],
        ['+', 'One or more (greedy)'],
        ['?', 'Zero or one (optional)'],
        ['{n}', 'Exactly n times'],
        ['{n,}', 'n or more times'],
        ['{n,m}', 'Between n and m times'],
        ['*?', 'Zero or more (lazy)'],
        ['+?', 'One or more (lazy)'],
        ['??', 'Zero or one (lazy)'],
        ['{n,m}?', 'Between n and m (lazy)']
      ]
    },
    {
      title: 'Anchors',
      items: [
        ['^', 'Start of string/line'],
        ['$', 'End of string/line'],
        ['\\b', 'Word boundary'],
        ['\\B', 'Non-word boundary'],
        ['(?=...)', 'Positive lookahead'],
        ['(?!...)', 'Negative lookahead'],
        ['(?<=...)', 'Positive lookbehind'],
        ['(?<!...)', 'Negative lookbehind']
      ]
    },
    {
      title: 'Groups & References',
      items: [
        ['(abc)', 'Capture group'],
        ['(?:abc)', 'Non-capturing group'],
        ['(?<name>abc)', 'Named capture group'],
        ['\\1', 'Back-reference to group 1'],
        ['\\k<name>', 'Back-reference to named group'],
        ['(a|b)', 'Alternation (a or b)']
      ]
    },
    {
      title: 'Flags',
      items: [
        ['g', 'Global — find all matches'],
        ['i', 'Case-insensitive matching'],
        ['m', 'Multiline — ^/$ match line boundaries'],
        ['s', 'Dotall — . matches newlines'],
        ['u', 'Unicode — enable Unicode features'],
        ['d', 'Has indices — include match indices'],
        ['y', 'Sticky — match at lastIndex only']
      ]
    },
    {
      title: 'Special Characters',
      items: [
        ['\\n', 'Newline'],
        ['\\r', 'Carriage return'],
        ['\\t', 'Tab'],
        ['\\0', 'Null character'],
        ['\\\\', 'Literal backslash'],
        ['\\/', 'Literal forward slash'],
        ['\\xhh', 'Hex character'],
        ['\\uhhhh', 'Unicode character'],
        ['\\p{...}', 'Unicode property (with u flag)']
      ]
    },
    {
      title: 'Replacement Tokens',
      items: [
        ['$1, $2...', 'Captured group'],
        ['$&', 'Entire match'],
        ['$`', 'Before match'],
        ["$'", 'After match'],
        ['$$', 'Literal dollar sign'],
        ['$<name>', 'Named capture group']
      ]
    }
  ];

  const contentEl = document.getElementById('cheatsheet-content');
  contentEl.innerHTML = cheatsheetData.map(group => `
    <div class="cheatsheet-group" data-title="${escapeAttr(group.title)}">
      <div class="cheatsheet-group-header">${escapeHtml(group.title)}</div>
      <table class="cheatsheet-table">
        ${group.items.map(([token, desc]) => `
          <tr data-search="${escapeAttr(`${token} ${desc}`.toLowerCase())}">
            <td>${escapeHtml(token)}</td>
            <td>${escapeHtml(desc)}</td>
          </tr>
        `).join('')}
      </table>
    </div>
  `).join('');

  // Search
  document.getElementById('cheatsheet-search').addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    contentEl.querySelectorAll('.cheatsheet-group').forEach(group => {
      let hasVisible = false;
      group.querySelectorAll('tr').forEach(row => {
        const match = !query || row.dataset.search.includes(query);
        row.style.display = match ? '' : 'none';
        if (match) hasVisible = true;
      });
      group.style.display = hasVisible ? '' : 'none';
    });
    trackFeature('cheatsheet');
  });
}

/* ══════════════════════════════════════════════════
   History
   ══════════════════════════════════════════════════ */

function initHistory() {
  document.getElementById('btn-history').addEventListener('click', () => {
    renderHistory();
    document.getElementById('history-modal').hidden = false;
    trackFeature('history');
  });

  document.getElementById('close-history').addEventListener('click', () => {
    document.getElementById('history-modal').hidden = true;
  });

  document.getElementById('btn-clear-history').addEventListener('click', async () => {
    await chrome.storage.local.set({ regexlab_history: [] });
    renderHistory();
    showToast('History cleared');
  });

  // Close on overlay click
  document.getElementById('history-modal').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) e.currentTarget.hidden = true;
  });
}

async function addToHistory(pattern, flags) {
  if (!pattern) return;
  const result = await chrome.storage.local.get('regexlab_history');
  let history = result.regexlab_history || [];

  // Remove duplicates
  history = history.filter(h => h.pattern !== pattern || h.flags !== flags);

  // Add to front
  history.unshift({
    pattern,
    flags,
    timestamp: Date.now()
  });

  // Trim
  const maxHistory = State.settings?.maxHistory || 50;
  if (history.length > maxHistory) history = history.slice(0, maxHistory);

  await chrome.storage.local.set({ regexlab_history: history });
}

async function renderHistory() {
  const result = await chrome.storage.local.get('regexlab_history');
  const history = result.regexlab_history || [];
  const listEl = document.getElementById('history-list');

  if (history.length === 0) {
    listEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🕐</div>
        <div class="empty-state-text">No patterns in history yet</div>
      </div>
    `;
    return;
  }

  listEl.innerHTML = history.map((h, i) => {
    const time = formatTime(h.timestamp);
    return `
      <div class="history-item" data-idx="${i}">
        <span class="history-pattern">/${escapeHtml(h.pattern)}/</span>
        <span class="history-flags">${h.flags}</span>
        <span class="history-time">${time}</span>
        <button class="history-delete" data-idx="${i}" title="Remove" aria-label="Remove from history">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      </div>
    `;
  }).join('');

  // Load from history
  listEl.querySelectorAll('.history-item').forEach(item => {
    item.addEventListener('click', (e) => {
      if (e.target.closest('.history-delete')) return;
      const idx = parseInt(item.dataset.idx);
      const h = history[idx];
      if (h) {
        document.getElementById('regex-input').value = h.pattern;
        document.getElementById('flags-input').value = h.flags;
        State.pattern = h.pattern;
        State.flags = h.flags;
        syncFlagButtons();
        debouncedTest();
        document.getElementById('history-modal').hidden = true;
        switchToTab('test');
        showToast('Pattern loaded from history');
      }
    });
  });

  // Delete individual
  listEl.querySelectorAll('.history-delete').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.idx);
      const result = await chrome.storage.local.get('regexlab_history');
      const history = result.regexlab_history || [];
      history.splice(idx, 1);
      await chrome.storage.local.set({ regexlab_history: history });
      renderHistory();
    });
  });
}

/* ══════════════════════════════════════════════════
   Settings Modal
   ══════════════════════════════════════════════════ */

function initSettingsModal() {
  document.getElementById('btn-settings').addEventListener('click', () => {
    // Load current settings into form
    document.getElementById('setting-theme').value = State.settings.theme;
    document.getElementById('setting-font-size').value = State.settings.fontSize;
    document.getElementById('setting-default-flags').value = State.settings.defaultFlags;
    document.getElementById('setting-max-history').value = State.settings.maxHistory;
    document.getElementById('setting-live-mode').checked = State.settings.liveMode;
    document.getElementById('setting-wrap-lines').checked = State.settings.wrapLines;
    document.getElementById('settings-modal').hidden = false;
    trackFeature('settings');
  });

  document.getElementById('close-settings').addEventListener('click', () => {
    document.getElementById('settings-modal').hidden = true;
  });

  document.getElementById('settings-modal').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) e.currentTarget.hidden = true;
  });

  document.getElementById('btn-save-settings').addEventListener('click', async () => {
    State.settings = {
      theme: document.getElementById('setting-theme').value,
      fontSize: parseInt(document.getElementById('setting-font-size').value),
      defaultFlags: document.getElementById('setting-default-flags').value,
      maxHistory: parseInt(document.getElementById('setting-max-history').value),
      liveMode: document.getElementById('setting-live-mode').checked,
      wrapLines: document.getElementById('setting-wrap-lines').checked,
      codeGenLanguage: State.selectedLanguage
    };

    await chrome.storage.local.set({ regexlab_settings: State.settings });
    applyTheme();
    document.getElementById('settings-modal').hidden = true;
    showToast('Settings saved');
  });
}

/* ══════════════════════════════════════════════════
   Save Pattern Modal
   ══════════════════════════════════════════════════ */

function initSaveModal() {
  document.getElementById('btn-save-pattern').addEventListener('click', () => {
    if (!State.pattern) {
      showToast('Enter a pattern first');
      return;
    }
    document.getElementById('save-pattern-preview').textContent = `/${State.pattern}/${State.flags}`;
    document.getElementById('save-name').value = '';
    document.getElementById('save-description').value = '';
    document.getElementById('save-category').value = 'custom';
    document.getElementById('save-modal').hidden = false;
  });

  document.getElementById('close-save').addEventListener('click', () => {
    document.getElementById('save-modal').hidden = true;
  });

  document.getElementById('btn-cancel-save').addEventListener('click', () => {
    document.getElementById('save-modal').hidden = true;
  });

  document.getElementById('save-modal').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) e.currentTarget.hidden = true;
  });

  document.getElementById('btn-confirm-save').addEventListener('click', async () => {
    const name = document.getElementById('save-name').value.trim();
    if (!name) {
      showToast('Enter a pattern name');
      return;
    }

    const newPattern = {
      id: `custom_${Date.now()}`,
      name,
      pattern: State.pattern,
      flags: State.flags,
      category: document.getElementById('save-category').value,
      description: document.getElementById('save-description').value.trim() || `Custom pattern: ${name}`
    };

    const result = await chrome.storage.local.get('regexlab_saved_patterns');
    const patterns = result.regexlab_saved_patterns || [];
    patterns.push(newPattern);
    await chrome.storage.local.set({ regexlab_saved_patterns: patterns });

    document.getElementById('save-modal').hidden = true;
    showToast('Pattern saved to library');
    trackFeature('save_pattern');

    // Refresh library if visible
    if (document.getElementById('panel-library').classList.contains('active')) {
      renderLibrary();
    }
  });
}

/* ══════════════════════════════════════════════════
   Context Menu Messages
   ══════════════════════════════════════════════════ */

function initContextMenuMessages() {
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'SET_TEST_STRING') {
      document.getElementById('test-input').value = message.text;
      State.testString = message.text;
      switchToTab('test');
      debouncedTest();
    } else if (message.type === 'BUILD_FROM_SELECTION') {
      // Escape special regex characters for literal matching
      const escaped = message.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      document.getElementById('regex-input').value = escaped;
      State.pattern = escaped;
      switchToTab('test');
      debouncedTest();
    }
  });
}

/* ══════════════════════════════════════════════════
   Helpers
   ══════════════════════════════════════════════════ */

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function escapeAttr(text) {
  return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function switchToTab(tabName) {
  const tab = document.querySelector(`.tab[data-tab="${tabName}"]`);
  if (tab) tab.click();
}

function formatTime(timestamp) {
  const diff = Date.now() - timestamp;
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return new Date(timestamp).toLocaleDateString();
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => { toast.hidden = true; }, 2000);
}

function trackOpen() {
  try { chrome.runtime.sendMessage({ type: 'TRACK_ENGAGEMENT', feature: 'test' }); } catch {}
}

function trackFeature(feature) {
  try { chrome.runtime.sendMessage({ type: 'TRACK_ENGAGEMENT', feature }); } catch {}
}
