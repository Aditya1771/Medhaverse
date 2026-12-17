// src/utils/problemParser.js
// Robust parser for pasted problem text.

const KNOWN_TAGS = [
  'array', 'string', 'linked-list', 'tree', 'graph', 'dp', 'stack', 'queue',
  'sorting', 'searching', 'binary-search', 'two-pointers', 'sliding-window',
  'backtracking', 'greedy', 'math', 'bit-manipulation', 'trie', 'heap',
  'hash-table', 'divide-and-conquer', 'recursion', 'design', 'simulation',
  'prefix-sum', 'counting', 'matrix', 'string-matching'
];

const CATEGORIES = ['DSA', 'SQL', 'System Design', 'Concurrency', 'Math', 'Other'];

/** Clean up the raw text: normalize whitespace, strip BOM, etc. */
function cleanText(raw) {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\u00A0/g, ' ')   // non-breaking space → space
    .replace(/[ \t]+$/gm, '')  // strip trailing spaces on each line
    .replace(/^\s+$/gm, '');   // normalize all-whitespace lines to empty
}

/**
 * Find a line that exactly matches `label` (case-insensitive, trimmed).
 * Returns its line index or -1.
 */
function findHeaderLine(lines, label) {
  const re = new RegExp(`^\\s*${label}\\s*$`, 'i');
  for (let i = 0; i < lines.length; i++) {
    if (re.test(lines[i])) return i;
  }
  return -1;
}

/**
 * Find a header line whose label starts with `prefix` (e.g. "Visible Test Cases (3)").
 */
function findHeaderLineStartsWith(lines, prefix) {
  const re = new RegExp(`^\\s*${prefix}[^\\n]*$`, 'i');
  for (let i = 0; i < lines.length; i++) {
    if (re.test(lines[i])) return i;
  }
  return -1;
}

/**
 * Get the first non-empty line after `startIdx` (up to `endIdx`).
 */
function firstNonEmpty(lines, startIdx, endIdx) {
  for (let i = startIdx + 1; i < endIdx; i++) {
    if (lines[i].trim() !== '') return lines[i].trim();
  }
  return '';
}

/**
 * Get all non-empty lines between `startIdx` (exclusive) and `endIdx` (exclusive).
 */
function linesBetween(lines, startIdx, endIdx) {
  return lines.slice(startIdx + 1, endIdx).map(l => l.trim()).filter(Boolean);
}

/**
 * Extract code blocks per language. Looks for `C++`, `Java`, `JavaScript` headers,
 * then within each block finds "Initial Code" and "Reference Solution" sub-blocks.
 */
function extractCodeBlocks(lines) {
  const result = { 'C++': [], 'Java': [], 'JavaScript': [] };
  const langs = ['C++', 'Java', 'JavaScript'];
  const langRe = (lang) => new RegExp(`^\\s*${lang.replace('+', '\\+')}\\s*$`, 'i');

  const langIndices = {};
  for (const lang of langs) {
    const re = langRe(lang);
    langIndices[lang] = lines.findIndex(l => re.test(l));
  }

  for (let i = 0; i < langs.length; i++) {
    const lang = langs[i];
    const startIdx = langIndices[lang];
    if (startIdx === -1) continue;

    // End index = next language header that appears AFTER startIdx
    let endIdx = lines.length;
    for (let j = i + 1; j < langs.length; j++) {
      const nextIdx = langIndices[langs[j]];
      if (nextIdx > startIdx && nextIdx < endIdx) endIdx = nextIdx;
    }

    const langLines = lines.slice(startIdx + 1, endIdx);

    // Find "Initial Code" and "Reference Solution" headers within this language block
    const initialIdx = langLines.findIndex(l => /^\s*Initial Code\s*$/i.test(l));
    const refIdx = langLines.findIndex(l => /^\s*Reference Solution\s*$/i.test(l));

    if (initialIdx !== -1) {
      const initEnd = refIdx !== -1 ? refIdx : langLines.length;
      const code = langLines.slice(initialIdx + 1, initEnd).join('\n').trim();
      if (code) result[lang].push(code);
    }

    if (refIdx !== -1) {
      const code = langLines.slice(refIdx + 1).join('\n').trim();
      if (code) result[lang].push(code);
    }
  }

  return result;
}

/**
 * Parse visible test cases. Detects blocks between "Visible Test Cases" and
 * "Hidden Test Cases" (or "Code Templates"). Each block is 2 or 3 lines:
 *   input
 *   output
 *   [explanation]
 * Blocks separated by blank lines.
 */
/**
 * Parse visible test cases.
 * Groups every 3 lines: Input (1 or more lines), Output (1 line), Explanation (1 line)
 * We use a smart heuristic: The explanation is usually the LAST line before a new input starts.
 */
function parseVisibleTestCases(lines, startIdx, endIdx) {
  if (startIdx === -1 || endIdx === -1) return [];
  const section = lines.slice(startIdx + 1, endIdx);

  // Filter out empty lines and "Add Case" buttons
  const cleaned = section
    .map(l => l.trim())
    .filter(l => l !== '' && !/^Add Case$/i.test(l));

  const cases = [];
  
  // We assume the structure is:
  // [Input lines...] (can be multiple)
  // [Output line]   (usually 1 line)
  // [Explanation]   (usually 1 line)

  // Since we don't know exactly how many lines the input takes,
  // we work backwards from the end of the block, or look for patterns.
  // For now, let's assume a simple structure: 1 line input, 1 line output, 1 line explanation.
  // If the input is longer (like an array on one line and N on the next), it's still 1 line in the text file.
  
  // A safer approach: Read blocks of 3 lines.
  for (let i = 0; i < cleaned.length; i += 3) {
    if (i + 1 >= cleaned.length) break; // Not enough lines

    const inputLines = [cleaned[i]];
    // If the next lines look like array data (e.g., contains spaces or numbers), we might need to grab them.
    // But based on your text format, let's stick to 1 line input, 1 line output, 1 line explanation for now.
    
    const input = inputLines.join('\n');
    const output = cleaned[i + 1];
    const explanation = cleaned[i + 2] || '-';

    if (input && output) {
      cases.push({ input, output, explanation });
    }
  }

  return cases;
}

/**
 * Parse hidden test cases.
 * Groups every 2 lines: Input (1 line), Output (1 line)
 */
function parseHiddenTestCases(lines, startIdx, endIdx) {
  if (startIdx === -1 || endIdx === -1) return [];
  const section = lines.slice(startIdx + 1, endIdx);

  const cleaned = section
    .map(l => l.trim())
    .filter(l => l !== '' && !/^Add Hidden Case$/i.test(l) && !/^No hidden test cases added\.?$/i.test(l));

  const cases = [];
  for (let i = 0; i < cleaned.length; i += 2) {
    if (i + 1 >= cleaned.length) break;
    const input = cleaned[i];
    const output = cleaned[i + 1];
    if (input && output) {
      cases.push({ input, output });
    }
  }

  return cases;
}

/**
 * Main parser.
 */
export function parseProblemText(rawText) {
  const text = cleanText(rawText);
  const lines = text.split('\n');
  const out = { warnings: [] };

  // ---- Title ----
  const titleIdx = findHeaderLine(lines, 'Title');
  if (titleIdx !== -1) {
    out.title = firstNonEmpty(lines, titleIdx, lines.length);
  } else {
    out.title = '';
    out.warnings.push('Title not detected (no "Title" header line found).');
  }

  // ---- Problem Code ----
  const codeIdx = findHeaderLine(lines, 'Problem Code');
  if (codeIdx !== -1) {
    out.problemCode = firstNonEmpty(lines, codeIdx, lines.length);
  } else {
    out.problemCode = '';
  }

  // ---- Description ----
  const descIdx = findHeaderLine(lines, 'Description');
  const diffIdx = findHeaderLine(lines, 'Difficulty');
  if (descIdx !== -1 && diffIdx !== -1) {
    out.description = linesBetween(lines, descIdx, diffIdx).join('\n').trim();
  } else {
    out.description = '';
    if (descIdx === -1) out.warnings.push('Description not detected.');
  }

  // ---- Difficulty ----
  if (diffIdx !== -1) {
    const diffValue = firstNonEmpty(lines, diffIdx, lines.length).toLowerCase();
    if (diffValue.includes('easy')) out.difficulty = 'easy';
    else if (diffValue.includes('medium')) out.difficulty = 'medium';
    else if (diffValue.includes('hard')) out.difficulty = 'hard';
    else out.difficulty = 'easy';
  } else {
    out.difficulty = 'easy';
  }

  // ---- Category ----
  const catIdx = findHeaderLine(lines, 'Category');
  if (catIdx !== -1) {
    const catValue = firstNonEmpty(lines, catIdx, lines.length);
    const matched = CATEGORIES.find(c => catValue.toLowerCase().includes(c.toLowerCase()));
    out.category = matched || 'DSA';
  } else {
    out.category = 'DSA';
  }

  // ---- Companies ----
  const compIdx = findHeaderLineStartsWith(lines, 'Companies');
  if (compIdx !== -1) {
    const compValue = firstNonEmpty(lines, compIdx, lines.length);
    out.companies = compValue && !/^e\.g\./i.test(compValue)
      ? compValue.split(',').map(c => c.trim()).filter(Boolean)
      : [];
  } else {
    out.companies = [];
  }

  // ---- Tags ----
  // First check for explicit "Selected Tags:" marker
  const selectedMatch = text.match(/Selected Tags:\s*(.+)/i);
  if (selectedMatch) {
    out.tags = selectedMatch[1].split(',').map(t => t.trim().toLowerCase()).filter(Boolean);
  } else {
    const tagsIdx = findHeaderLine(lines, 'Tags');
    const constraintsIdx = findHeaderLineStartsWith(lines, 'Constraints');
    if (tagsIdx !== -1) {
      const endIdx = constraintsIdx !== -1 ? constraintsIdx : lines.length;
      const tagsBlob = lines.slice(tagsIdx + 1, endIdx).join(' ').toLowerCase();
      out.tags = KNOWN_TAGS.filter(tag => {
        const escaped = tag.replace('-', '\\-');
        return new RegExp(`\\b${escaped}\\b`).test(tagsBlob);
      });
    } else {
      out.tags = [];
    }
  }

  // ---- Constraints ----
  const constraintsIdx = findHeaderLineStartsWith(lines, 'Constraints');
  const timeIdx = findHeaderLineStartsWith(lines, 'Time Limit');
  if (constraintsIdx !== -1) {
    // find the constraints sub-header if it exists ("Constraints (one per line)")
    const constraintsSubIdx = findHeaderLineStartsWith(lines, 'Constraints (one per line)');
    const startFrom = constraintsSubIdx !== -1 ? constraintsSubIdx : constraintsIdx;
    const endAt = timeIdx !== -1 ? timeIdx : lines.length;
    out.constraints = linesBetween(lines, startFrom, endAt);
  } else {
    out.constraints = [];
  }

  // ---- Time Limit ----
  if (timeIdx !== -1) {
    const timeValue = firstNonEmpty(lines, timeIdx, lines.length);
    const n = Number(timeValue.replace(/[^\d.]/g, ''));
    out.timeLimit = Number.isFinite(n) && n > 0 ? n : 2;
  } else {
    out.timeLimit = 2;
  }

  // ---- Memory Limit ----
  const memIdx = findHeaderLineStartsWith(lines, 'Memory Limit');
  if (memIdx !== -1) {
    const memValue = firstNonEmpty(lines, memIdx, lines.length);
    const n = Number(memValue.replace(/[^\d.]/g, ''));
    out.memoryLimit = Number.isFinite(n) && n > 0 ? n : 256;
  } else {
    out.memoryLimit = 256;
  }

  // ---- Test Cases ----
  const visibleIdx = findHeaderLineStartsWith(lines, 'Visible Test Cases');
  const hiddenIdx = findHeaderLineStartsWith(lines, 'Hidden Test Cases');
  const codeIdx2 = findHeaderLine(lines, 'Code Templates');

  const visibleEnd = hiddenIdx !== -1 ? hiddenIdx : (codeIdx2 !== -1 ? codeIdx2 : lines.length);
  out.visibleTestCases = parseVisibleTestCases(lines, visibleIdx, visibleEnd);
  if (visibleIdx === -1) out.warnings.push('Visible Test Cases header not found.');
  else if (out.visibleTestCases.length === 0) out.warnings.push('No visible test cases detected under "Visible Test Cases".');

  const hiddenEnd = codeIdx2 !== -1 ? codeIdx2 : lines.length;
  out.hiddenTestCases = parseHiddenTestCases(lines, hiddenIdx, hiddenEnd);
  if (hiddenIdx === -1) out.warnings.push('Hidden Test Cases header not found.');

  // ---- Code Templates ----
  const codeBlocks = extractCodeBlocks(lines);
  out.startCode = [];
  out.referenceSolution = [];
  for (const lang of ['C++', 'Java', 'JavaScript']) {
    const blocks = codeBlocks[lang] || [];
    out.startCode.push({ language: lang, initialCode: blocks[0] || '' });
    out.referenceSolution.push({ language: lang, completeCode: blocks[1] || '' });
  }
  if (!out.startCode.some(c => c.initialCode)) {
    out.warnings.push('No initial code detected for any language.');
  }
  if (!out.referenceSolution.some(c => c.completeCode)) {
    out.warnings.push('No reference solution detected for any language.');
  }

  return out;
}