const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

const RULES = [
  {
    rule: 'trust is shown with TrustShell or TrustHexagon, never a shield',
    broken: /(?<!Confirm|['"`])Shield|['"`/]shield|shield[\w-]*\.(?:png|svg|webp|jpe?g)/g,
    allowed: { 'src/components/icons.jsx': 1 },
    catches: ['<ShieldCheck size={20} />', "import { Shield } from './icons'", '<Ionicons name="shield-checkmark" />', "require('../assets/shield.svg')", "require('../assets/trust-shield.png')"],
    passes: ["tr('Shield your PIN')", 'const shield = useConfirmShield();', '<TrustShell size={20} />'],
  },
  {
    rule: 'surfaces are set apart by hairline borders, never drop shadows',
    broken: /box-?shadow['"]?\s*[:=](?:(?!,\s*['"]?\w+['"]?\s*:)[^;}])*?(?:(?<!inset |\d(?:px|r?em)? )(?<![\d.-])-?[\d.]+(?:px|r?em)? +(?:0 +)?-?(?=[\d.]*[1-9])[\d.]+(?:px|r?em)|var\(--shadow-)|\bshadow(?:Color|Opacity|Radius|Offset)\s*:(?!\s*(?:0(?![\d.])|'transparent'))|\belevation\s*:(?!\s*0(?![\d.]))|\bboxShadow\s*:\s*[[{]|drop-shadow\(|\bdropShadow\b/gi,
    allowed: { 'src/components/AskAiAssistant.jsx': 1 },
    catches: [
      "shadowColor: '#000'",
      'elevation: 4',
      'shadowOpacity: 0.1',
      "boxShadow: [{ offsetY: 2, blurRadius: 10 }]",
      "filter: 'drop-shadow(0 2px 4px #000)'",
      'filter: [{ dropShadow: { offsetY: 2 } }]',
      "boxShadow: '0 2px 10px rgba(0,0,0,0.1)'",
      "boxShadow: pressed ? 'none' : '0 2px 10px rgba(0,0,0,0.1)'",
      "boxShadow: 'inset 0 0 0 1px #fff, 0 2px 10px #0002'",
    ],
    passes: [
      "boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.85)'",
      'elevation: 0',
      'shadowOpacity: 0',
      "shadowColor: 'transparent'",
    ],
  },
  {
    rule: 'screens reach the server only through the named functions in src/api',
    broken: /(?<![\w.])fetch\(|\b(?:window|global|globalThis)\.fetch\(|\buploadAsync\(|\bXMLHttpRequest\b|\bnew WebSocket\b|['"](?:axios|expo\/fetch)['"]|import\s+(?!\{)[^'"]*['"][^'"]*api\/client(?:\.js)?['"]|\bdefault as\b[^'"]*['"][^'"]*api\/client(?:\.js)?['"]|(?:require|import)\(\s*['"][^'"]*api\/client(?:\.js)?['"]/g,
    allowed: {},
    catches: [
      "await fetch('/api/needs')",
      "import axios from 'axios'",
      "const axios = require('axios')",
      "import { fetch as send } from 'expo/fetch'",
      'new WebSocket(url)',
      'await global.fetch(url)',
      'FileSystem.uploadAsync(url, file)',
      "import api from '../src/api/client'",
      "import api, { friendlyWriteError } from '../api/client.js'",
      "import { default as api } from '../api/client'",
      "import * as client from '../api/client'",
      "const api = require('../api/client')",
    ],
    passes: ["import { friendlyWriteError } from '../src/api/client'", 'refetch()', 'query.fetch()'],
  },
];

const filesIn = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(dir, entry.name);
  if (entry.isDirectory()) return filesIn(full);
  return /\.jsx?$/.test(entry.name) ? [full] : [];
});

const sources = ['app', 'src']
  .flatMap((dir) => filesIn(path.join(ROOT, dir)))
  .map((full) => [path.relative(ROOT, full), fs.readFileSync(full, 'utf8')])
  .filter(([file]) => !file.startsWith('src/api/'));

const countIn = (code, broken) => (code.match(broken) ?? []).length;

describe.each(RULES)('$rule', ({ broken, allowed, catches, passes }) => {
  test('holds in every screen and component', () => {
    const found = sources.map(([file, code]) => [file, countIn(code, broken)]).filter(([, count]) => count > 0);
    expect(Object.fromEntries(found)).toEqual(allowed);
  });

  test.each(catches)('catches %s', (code) => expect(countIn(code, broken)).toBeGreaterThan(0));
  test.each(passes)('lets %s pass', (code) => expect(countIn(code, broken)).toBe(0));
});
