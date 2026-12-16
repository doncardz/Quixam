import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'from', 'what', 'which', 'when',
  'where', 'who', 'whom', 'whose', 'why', 'how', 'into', 'onto', 'about', 'above',
  'below', 'between', 'under', 'over', 'does', 'doing', 'done', 'have', 'has',
  'had', 'were', 'was', 'are', 'is', 'be', 'been', 'being', 'will', 'would',
  'should', 'could', 'can', 'may', 'might', 'must', 'not', 'only', 'also',
  'following', 'statement', 'statements', 'true', 'false', 'correct', 'incorrect',
  'best', 'describes', 'describe', 'refers', 'refer', 'used', 'using', 'called',
  'known', 'term', 'given', 'most', 'least', 'all', 'none', 'both', 'each',
  'every', 'some', 'any', 'such', 'than', 'then', 'their', 'there', 'these',
  'those', 'your', 'our', 'its', 'they', 'them', 'you', 'one', 'two', 'three',
]);

// --- 2D Affine Matrix Helpers for PDF Coordinates ---

function multiplyMatrix(m1, m2) {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

function applyMatrix(m, x, y) {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

function parseRgbArgs(args) {
  if (!args || args.length === 0) return null;
  if (typeof args[0] === 'string' && args[0].startsWith('#') && args[0].length === 7) {
    return [
      parseInt(args[0].slice(1, 3), 16),
      parseInt(args[0].slice(3, 5), 16),
      parseInt(args[0].slice(5, 7), 16),
    ];
  }
  const arr = args.length === 1 && args[0]?.length >= 3 ? args[0] : args;
  if (arr.length < 3) return null;
  const r = Number(arr[0]);
  const g = Number(arr[1]);
  const b = Number(arr[2]);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
  // Normalize 0..1 floats to 0..255 if needed
  if (r <= 1 && g <= 1 && b <= 1 && (r !== 0 || g !== 0 || b !== 0)) {
    return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
  }
  return [r, g, b];
}

function isSaturatedColor(rgb) {
  if (!rgb) return false;
  const [r, g, b] = rgb;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max - min >= 32;
}

function isHighlightColor(rgb) {
  if (!rgb) return false;
  const [r, g, b] = rgb;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  // Highlight rectangles are usually bright/colored (yellow, green, cyan, pink) and not pure white/black
  if (max > 248 && min > 240) return false; // pure white background
  if (max < 35) return false; // pure black box
  return max - min >= 28 || (max >= 165 && max <= 235 && min >= 165);
}

/**
 * Extracts colored highlight rectangles and colored text positions from a PDF page's
 * operator list and highlight annotations.
 */
async function extractVisualCues(page) {
  const highlightRects = [];
  const coloredTextPoints = [];

  // 1. Check PDF Highlight / Underline annotations
  try {
    const annotations = await page.getAnnotations();
    for (const ann of annotations || []) {
      const sub = (ann.subtype || '').toLowerCase();
      if (
        (sub === 'highlight' || sub === 'underline' || sub === 'squiggly') &&
        Array.isArray(ann.rect) &&
        ann.rect.length === 4
      ) {
        const [x1, y1, x2, y2] = ann.rect;
        highlightRects.push([
          Math.min(x1, x2),
          Math.min(y1, y2),
          Math.max(x1, x2),
          Math.max(y1, y2),
        ]);
      }
    }
  } catch {
    // Ignore annotation errors
  }

  // 2. Walk the operator list for colored text and drawn highlight rectangles
  try {
    const opList = await page.getOperatorList();
    const OPS = pdfjsLib.OPS;
    const stateStack = [];
    let ctm = [1, 0, 0, 1, 0, 0];
    let fillRgb = [0, 0, 0];
    let inText = false;
    let textMatrix = [1, 0, 0, 1, 0, 0];
    let textLineMatrix = [1, 0, 0, 1, 0, 0];
    let pendingRect = null;

    for (let i = 0; i < opList.fnArray.length; i += 1) {
      const fn = opList.fnArray[i];
      const args = opList.argsArray[i];

      if (fn === OPS.save) {
        stateStack.push({ ctm: [...ctm], fillRgb: [...fillRgb] });
      } else if (fn === OPS.restore) {
        const prev = stateStack.pop();
        if (prev) {
          ctm = prev.ctm;
          fillRgb = prev.fillRgb;
        }
      } else if (fn === OPS.transform && args?.length === 6) {
        ctm = multiplyMatrix(ctm, args);
      } else if (fn === OPS.setFillRGBColor) {
        const parsed = parseRgbArgs(args);
        if (parsed) fillRgb = parsed;
      } else if (fn === OPS.setFillGray && args?.length >= 1) {
        const gVal = args[0] <= 1 ? Math.round(args[0] * 255) : Number(args[0]);
        fillRgb = [gVal, gVal, gVal];
      } else if (fn === OPS.setFillCMYKColor && args?.length >= 4) {
        const [c, m, y, k] = args.map(Number);
        fillRgb = [
          Math.round(255 * (1 - c) * (1 - k)),
          Math.round(255 * (1 - m) * (1 - k)),
          Math.round(255 * (1 - y) * (1 - k)),
        ];
      } else if (fn === OPS.constructPath && args?.length >= 3 && Array.isArray(args[2])) {
        const [x1, y1, x2, y2] = args[2];
        const p1 = applyMatrix(ctm, x1, y1);
        const p2 = applyMatrix(ctm, x2, y2);
        pendingRect = [
          Math.min(p1[0], p2[0]),
          Math.min(p1[1], p2[1]),
          Math.max(p1[0], p2[0]),
          Math.max(p1[1], p2[1]),
        ];
      } else if (fn === OPS.rectangle && args?.length >= 4) {
        const [rx, ry, rw, rh] = args;
        const p1 = applyMatrix(ctm, rx, ry);
        const p2 = applyMatrix(ctm, rx + rw, ry + rh);
        pendingRect = [
          Math.min(p1[0], p2[0]),
          Math.min(p1[1], p2[1]),
          Math.max(p1[0], p2[0]),
          Math.max(p1[1], p2[1]),
        ];
      } else if (
        fn === OPS.fill ||
        fn === OPS.eoFill ||
        fn === OPS.fillStroke ||
        fn === OPS.eoFillStroke
      ) {
        if (pendingRect && isHighlightColor(fillRgb)) {
          const w = pendingRect[2] - pendingRect[0];
          const h = pendingRect[3] - pendingRect[1];
          // Text-line-sized highlight box (ignore full-page backgrounds & hairlines)
          if (w >= 14 && h >= 6 && h <= 52) {
            highlightRects.push(pendingRect);
          }
        }
        pendingRect = null;
      } else if (fn === OPS.beginText) {
        inText = true;
        textMatrix = [1, 0, 0, 1, 0, 0];
        textLineMatrix = [1, 0, 0, 1, 0, 0];
      } else if (fn === OPS.endText) {
        inText = false;
      } else if (fn === OPS.setTextMatrix && args?.length === 6) {
        textMatrix = [...args];
        textLineMatrix = [...args];
      } else if ((fn === OPS.moveText || fn === OPS.setLeadingMoveText) && args?.length >= 2) {
        const move = [1, 0, 0, 1, args[0], args[1]];
        textLineMatrix = multiplyMatrix(textLineMatrix, move);
        textMatrix = [...textLineMatrix];
      } else if (
        inText &&
        (fn === OPS.showText ||
          fn === OPS.showSpacedText ||
          fn === OPS.nextLineShowText ||
          fn === OPS.nextLineSetSpacingShowText)
      ) {
        if (isSaturatedColor(fillRgb)) {
          const full = multiplyMatrix(ctm, textMatrix);
          coloredTextPoints.push({ x: full[4], y: full[5], rgb: [...fillRgb] });
        }
      }
    }
  } catch {
    // Ignore operator list errors cleanly
  }

  return { highlightRects, coloredTextPoints };
}

/**
 * Resolves the real embedded PDF font name via page.commonObjs to accurately detect bold fonts.
 */
function inspectFont(item, page, styles = {}) {
  const fontId = item.fontName || '';
  let realName = fontId;
  let isBold = false;

  try {
    if (page?.commonObjs && page.commonObjs.has(fontId)) {
      const fontObj = page.commonObjs.get(fontId);
      if (fontObj) {
        if (fontObj.bold) isBold = true;
        if (fontObj.name) realName = `${realName} ${fontObj.name}`;
      }
    }
  } catch {
    // Fallback to styles
  }

  const style = styles[fontId] || {};
  if (style.fontFamily) realName = `${realName} ${style.fontFamily}`;

  if (/bold|black|heavy|semibold|demi|extrabold|700|800|900/i.test(realName)) {
    isBold = true;
  }

  return { fontId, isBold };
}

/**
 * Reconstructs visual lines from a PDF page with bold, highlight, color, and font metadata.
 */
function extractLinesFromPage(textContent, page, visualCues) {
  const items = (textContent.items || []).filter(
    (item) => typeof item.str === 'string' && item.str.trim().length > 0
  );
  if (items.length === 0) return [];

  const styles = textContent.styles || {};
  const rows = [];
  const Y_TOLERANCE = 3.8;

  for (const item of items) {
    const x = item.transform ? item.transform[4] : 0;
    const y = item.transform ? item.transform[5] : 0;
    const width = item.width || 0;
    const { fontId, isBold } = inspectFont(item, page, styles);

    let row = rows.find((r) => Math.abs(r.y - y) <= Y_TOLERANCE);
    if (!row) {
      row = { y, items: [] };
      rows.push(row);
    }
    row.items.push({ str: item.str, x, width, fontId, isBold });
  }

  rows.sort((a, b) => b.y - a.y);

  const { highlightRects = [], coloredTextPoints = [] } = visualCues || {};

  return rows.map((row) => {
    row.items.sort((a, b) => a.x - b.x);
    let text = '';
    let boldChars = 0;
    let totalChars = 0;
    let prevEnd = null;
    const fontCharCounts = new Map();

    let minX = Infinity;
    let maxX = -Infinity;

    for (const part of row.items) {
      const piece = part.str;
      if (prevEnd !== null) {
        const gap = part.x - prevEnd;
        if (gap > 1.8 && !text.endsWith(' ') && !piece.startsWith(' ')) {
          text += ' ';
        }
      }
      text += piece;
      const len = piece.replace(/\s+/g, '').length;
      totalChars += len;
      if (part.isBold) boldChars += len;
      if (part.fontId) {
        fontCharCounts.set(
          part.fontId,
          (fontCharCounts.get(part.fontId) || 0) + len
        );
      }
      minX = Math.min(minX, part.x);
      maxX = Math.max(maxX, part.x + Math.max(part.width, len * 4));
      prevEnd = part.x + part.width;
    }

    // Dominant font for this line
    let dominantFont = '';
    let maxFontCount = 0;
    for (const [fId, cnt] of fontCharCounts.entries()) {
      if (cnt > maxFontCount) {
        maxFontCount = cnt;
        dominantFont = fId;
      }
    }

    // Check overlap with highlight rects
    const lineY = row.y;
    const isHighlighted = highlightRects.some(
      ([rx1, ry1, rx2, ry2]) =>
        rx2 >= minX - 4 &&
        rx1 <= maxX + 4 &&
        lineY >= ry1 - 4 &&
        lineY <= ry2 + 4
    );

    // Check overlap with colored text points
    const isColored = coloredTextPoints.some(
      (pt) =>
        Math.abs(pt.y - lineY) <= 5 &&
        pt.x >= minX - 8 &&
        pt.x <= maxX + 8
    );

    return {
      text: text.replace(/\s+/g, ' ').trim(),
      isBold: totalChars > 0 && boldChars / totalChars >= 0.55,
      isHighlighted,
      isColored,
      dominantFont,
    };
  });
}

/**
 * Extracts a trailing or embedded "Answer Key" section if present.
 */
function extractAnswerKeySection(lines) {
  const answerKeyMap = new Map();
  let keyStartIndex = -1;

  for (let i = Math.floor(lines.length * 0.2); i < lines.length; i += 1) {
    const t = lines[i].text;
    if (
      t.length <= 65 &&
      /^(?:part\s+[ivx\d]+\s*[-–:]\s*)?(?:answer\s*key|key\s*answers?|answers|key\s*to\s*correction|correct\s*answers|solutions?)\b/i.test(
        t
      )
    ) {
      keyStartIndex = i;
      break;
    }
  }

  if (keyStartIndex === -1) {
    return { bodyLines: lines, answerKeyMap };
  }

  const keyLines = lines.slice(keyStartIndex + 1);
  // Match "1. B", "1) B", "1: B", "1 - B", "1 = B", "Q1. B", "1 B"
  const pairRegex =
    /(?:Q(?:uestion)?\s*#?\s*)?(\d{1,3})\s*(?:[.):\-–=]\s*|\s+)\(?\[?([A-F])\]?\)?(?=\s|$|,|;|\.)/gi;

  for (const line of keyLines) {
    let match;
    while ((match = pairRegex.exec(line.text)) !== null) {
      answerKeyMap.set(Number(match[1]), match[2].toUpperCase());
    }
  }

  if (answerKeyMap.size > 0) {
    return { bodyLines: lines.slice(0, keyStartIndex), answerKeyMap };
  }

  return { bodyLines: lines, answerKeyMap };
}

/**
 * Splits lines containing multiple inline choices ("A. Foo   B. Bar")
 * or inline trailing "Answer: B" / "Explanation: ...".
 */
function expandLine(lineText) {
  let segments = [lineText];

  // Split inline Answer / Explanation markers if attached at the end of a line
  segments = segments.flatMap((seg) =>
    seg
      .split(
        /\s+(?=(?:(?:correct\s+|right\s+)?(?:ans(?:wer)?|key|sol(?:ution)?)|hint|explanation|rationale)\s*(?:[:.\-–=]\s*|\s+\(?\[?[A-Fa-f]\]?\)?$))/i
      )
      .map((s) => s.trim())
      .filter(Boolean)
  );

  // Split multiple inline choices on one line
  return segments.flatMap((seg) => {
    const wideSplit = seg.split(
      /\s{2,}(?=(?:[*✓✔→]\s*)?(?:\(?[A-Fa-f]\)|\[[A-Fa-f]\]|[A-Fa-f][.)])\s+)/
    );
    if (wideSplit.length > 1) return wideSplit;

    const upperMatches = seg.match(
      /(?:^|\s)(?:[*✓✔→]\s*)?(?:\([A-D]\)|\[[A-D]\]|[A-D][.)])\s+/g
    );
    if (upperMatches && upperMatches.length >= 2) {
      return seg.split(
        /\s+(?=(?:[*✓✔→]\s*)?(?:\([A-D]\)|\[[A-D]\]|[A-D][.)])\s+)/
      );
    }
    return [seg];
  });
}

function sanitizeHintText(rawText) {
  if (!rawText) return '';
  let cleaned = rawText
    .replace(
      /\b(?:the\s+)?(?:correct\s+)?answer\s+is\s+\(?\[?[A-Fa-f]\]?\)?[.,:\s-]*/gi,
      ''
    )
    .replace(/\boption\s+\(?\[?[A-Fa-f]\]?\)?\s+is\s+correct[.,:\s-]*/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length > 0) {
    cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }
  return cleaned;
}

export function generateSmartHint(questionText, options = [], extractedHint = '') {
  const sanitized = sanitizeHintText(extractedHint);
  if (sanitized.length >= 12) {
    return sanitized;
  }

  const quoted = questionText.match(/["'`]([^"'`]{3,40})["'`]/g);
  if (quoted && quoted.length > 0) {
    const cleanQuote = quoted[0].replace(/["'`]/g, '');
    return `Focus closely on how "${cleanQuote}" behaves and rule out choices that contradict its definition.`;
  }

  const words = questionText
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w.toLowerCase()));

  const uniqueKeywords = [];
  const seen = new Set();
  for (const w of words) {
    const low = w.toLowerCase();
    if (!seen.has(low)) {
      seen.add(low);
      uniqueKeywords.push(w);
    }
  }

  if (/\b(?:NOT|EXCEPT|LEAST|INCORRECT|FALSE)\b/.test(questionText)) {
    const focus = uniqueKeywords.slice(0, 2).join(' and ');
    return focus
      ? `Watch the negation! Find the one option that does NOT match ${focus}.`
      : 'Watch the wording carefully — this question asks for the exception or false choice.';
  }

  if (/\b(?:time complexity|space complexity|big[- ]o|runtime)\b/i.test(questionText)) {
    return 'Trace how the number of operations grows when the input size n doubles.';
  }

  if (uniqueKeywords.length >= 2) {
    return `Anchor on "${uniqueKeywords[0]}" and "${uniqueKeywords[1]}", then eliminate distractors from unrelated concepts.`;
  }

  if (uniqueKeywords.length === 1) {
    return `Recall the core definition and role of "${uniqueKeywords[0]}", then narrow down the choices.`;
  }

  return 'Compare each choice carefully and eliminate the distractors that least fit the prompt.';
}

/**
 * Fisher-Yates shuffle that randomizes question order and assigns fresh sequential numbers.
 */
export function shuffleQuestions(questions) {
  if (!Array.isArray(questions) || questions.length <= 1) {
    return (questions || []).map((q, idx) => ({
      ...q,
      id: idx + 1,
      number: idx + 1,
    }));
  }

  const copy = questions.map((q) => ({ ...q }));
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  // Ensure the shuffled order actually differs from original when length >= 2
  const sameOrder = copy.every((q, idx) => q.question === questions[idx].question);
  if (sameOrder && copy.length >= 2) {
    [copy[0], copy[1]] = [copy[1], copy[0]];
  }

  return copy.map((q, idx) => ({
    ...q,
    id: idx + 1,
    originalNumber: q.originalNumber ?? q.number,
    number: idx + 1,
  }));
}

/**
 * Builds a clear explanation of WHY the correct answer is right (especially when wrong).
 * Uses the PDF's own explanation if present, or synthesizes a focused concept explanation.
 */
export function buildAnswerExplanation(question, pickedLetter = null) {
  if (!question) return '';

  const correctOpt = question.options.find(
    (o) => o.letter === question.correctAnswer
  );
  const pickedOpt = pickedLetter
    ? question.options.find((o) => o.letter === pickedLetter)
    : null;

  if (question.explanation && question.explanation.trim().length >= 8) {
    return question.explanation.trim();
  }

  if (!correctOpt) {
    return question.hint || '';
  }

  const qText = (question.question || '').trim();
  const correctLabel = `[${correctOpt.letter}] "${correctOpt.text}"`;
  const pickedClause =
    pickedOpt && pickedOpt.letter !== correctOpt.letter
      ? ` instead of [${pickedOpt.letter}] "${pickedOpt.text}"`
      : '';

  // Negation / exception questions
  if (/\b(?:NOT|EXCEPT|LEAST|INCORRECT|FALSE)\b/.test(qText)) {
    return `${correctLabel} is correct because this question asks for the exception/negative case — it is the choice that does NOT fit the condition${pickedClause}.`;
  }

  // Acronym / "stand for" questions
  const standForMatch = qText.match(/stand\s+for\b/i);
  if (standForMatch) {
    return `${correctLabel} is the exact meaning/expansion asked in the prompt${pickedClause}.`;
  }

  // Complexity / runtime questions
  if (/\b(?:time complexity|space complexity|big[- ]o|runtime)\b/i.test(qText)) {
    return `${correctLabel} accurately matches the growth rate described in the question${pickedClause}.`;
  }

  // Extract concise focus phrase from the question stem
  const focusWords = qText
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w.toLowerCase()));
  const uniqueFocus = [];
  const seen = new Set();
  for (const w of focusWords) {
    const low = w.toLowerCase();
    if (!seen.has(low)) {
      seen.add(low);
      uniqueFocus.push(w);
    }
  }

  if (uniqueFocus.length >= 2) {
    return `${correctLabel} is the right answer because it directly matches the key concept of "${uniqueFocus[0]}" and "${uniqueFocus[1]}" in the question${pickedClause}.`;
  }
  if (uniqueFocus.length === 1) {
    return `${correctLabel} is the right answer because it directly defines or satisfies "${uniqueFocus[0]}" as asked in the question${pickedClause}.`;
  }

  return `${correctLabel} directly satisfies what the question is asking${pickedClause}.`;
}

/**
 * Resolves a textual answer (like "Encapsulation" or "B. Encapsulation") against parsed options.
 */
function matchAnswerTextToOption(answerPayload, options) {
  if (!answerPayload || !options.length) return null;
  const cleaned = answerPayload
    .replace(/^[(\[]\s*([A-Fa-f])\s*[)\]]$/, '$1')
    .trim();

  // Direct letter match like "B", "B.", "B)", "(B)", "B - Encapsulation"
  const letterStart = cleaned.match(/^\(?\[?([A-Fa-f])\]?\)?(?:\s*[.):\-–]\s*|\s*$)/);
  if (letterStart) {
    const candidate = letterStart[1].toUpperCase();
    if (options.some((o) => o.letter === candidate)) {
      return candidate;
    }
  }

  // Exact or substring match against option text (e.g., "Answer: Encapsulation")
  const norm = cleaned.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (norm.length >= 2) {
    const exact = options.find(
      (o) => o.text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() === norm
    );
    if (exact) return exact.letter;

    const partial = options.find((o) => {
      const optNorm = o.text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      return optNorm.length >= 3 && (optNorm.includes(norm) || norm.includes(optNorm));
    });
    if (partial) return partial.letter;
  }

  return null;
}

/**
 * Parses reconstructed PDF lines into structured quiz question objects.
 */
export function parseLinesToQuestions(rawLines) {
  const { bodyLines, answerKeyMap } = extractAnswerKeySection(rawLines);

  const lines = [];
  for (const line of bodyLines) {
    if (!line.text) continue;
    if (/^(?:page\s*\d+(?:\s*of\s*\d+)?|-?\s*\d+\s*-?)$/i.test(line.text)) {
      continue;
    }
    const parts = expandLine(line.text);
    for (const part of parts) {
      lines.push({
        text: part.trim(),
        isBold: Boolean(line.isBold),
        isHighlighted: Boolean(line.isHighlighted),
        isColored: Boolean(line.isColored),
        dominantFont: line.dominantFont || '',
      });
    }
  }

  const questionStartRegex =
    /^(?:Q(?:uestion)?\s*#?\s*|Item\s*#?\s*|#)?(\d{1,3})\s*[.):\-–]\s+(.+)$/i;
  const optionStartRegex =
    /^(?:(\*{1,2}|[✓✔☑●→]|->|=>)\s*)?(?:\(?([A-Fa-f])\)|\[([A-Fa-f])\]|([A-Fa-f])[.)\-:])\s*(\*{1,2}|[✓✔])?\s*(.+)$/;
  const answerLineRegex =
    /^(?:correct\s+|right\s+)?(?:ans(?:wer)?|key|sol(?:ution)?)\s*(?:[:.\-–=]\s*|\s+)(.+)$/i;
  const bareLetterAnswerRegex = /^[\[(]\s*([A-Fa-f])\s*[\])]$/;
  const hintLineRegex =
    /^(?:hint|explanation|rationale|clue|note)\s*[:\-–]\s*(.+)$/i;
  const inlineParentheticalAnsRegex =
    /\s*[\[(]\s*(?:ans(?:wer)?|correct|key)\s*[:.\-–=]?\s*([A-Fa-f])\s*[\])]/i;

  const questions = [];
  let current = null;
  let lastOption = null;

  const finalizeCurrent = () => {
    if (!current) return;
    if (current.options.length >= 2) {
      // Strategy 1: Explicit textual answer matched against option letters or text
      if (!current.correctAnswer && current.rawAnswerPayload) {
        current.correctAnswer = matchAnswerTextToOption(
          current.rawAnswerPayload,
          current.options
        );
      }

      // Strategy 2: Trailing Answer Key section
      if (!current.correctAnswer && answerKeyMap.has(current.number)) {
        current.correctAnswer = answerKeyMap.get(current.number);
      }

      // Strategy 3: Visual PDF Highlight (annotations or colored highlight rect)
      if (!current.correctAnswer) {
        const highlighted = current.options.filter((o) => o._isHighlighted);
        if (highlighted.length === 1) {
          current.correctAnswer = highlighted[0].letter;
        }
      }

      // Strategy 4: Visual Colored Text (e.g. 1 green/red/blue option vs black options)
      if (!current.correctAnswer) {
        const colored = current.options.filter((o) => o._isColored);
        if (colored.length === 1) {
          current.correctAnswer = colored[0].letter;
        }
      }

      // Strategy 5: Visual Bold Font (real font name via commonObjs)
      if (!current.correctAnswer) {
        const boldOpts = current.options.filter((o) => o._isBold);
        if (boldOpts.length === 1) {
          current.correctAnswer = boldOpts[0].letter;
        }
      }

      // Strategy 6: Distinct Font Outlier (3 options share font F1, 1 option uses font F2)
      if (!current.correctAnswer && current.options.length >= 3) {
        const fontCounts = new Map();
        for (const o of current.options) {
          if (o._dominantFont) {
            fontCounts.set(
              o._dominantFont,
              (fontCounts.get(o._dominantFont) || 0) + 1
            );
          }
        }
        if (fontCounts.size === 2) {
          for (const [fontKey, count] of fontCounts.entries()) {
            if (count === 1) {
              const outlier = current.options.find(
                (o) => o._dominantFont === fontKey
              );
              if (outlier) current.correctAnswer = outlier.letter;
            }
          }
        }
      }

      // Validate that detected letter exists in options
      if (
        current.correctAnswer &&
        !current.options.some((o) => o.letter === current.correctAnswer)
      ) {
        current.correctAnswer = null;
      }

      const cleanOptions = current.options.map(({ letter, text }) => ({
        letter,
        text: text.trim(),
      }));

      const hint = generateSmartHint(
        current.question,
        cleanOptions,
        current.rawHint
      );

      questions.push({
        id: questions.length + 1,
        number: current.number,
        question: current.question.trim(),
        options: cleanOptions,
        correctAnswer: current.correctAnswer,
        hint,
        explanation: current.rawHint ? current.rawHint.trim() : '',
      });
    }
    current = null;
    lastOption = null;
  };

  for (const line of lines) {
    let text = line.text;

    // Strip any inline "(Answer: B)" from question/option text and capture it
    let inlineCapturedAnswer = null;
    const inlineAnsMatch = text.match(inlineParentheticalAnsRegex);
    if (inlineAnsMatch) {
      inlineCapturedAnswer = inlineAnsMatch[1].toUpperCase();
      text = text.replace(inlineParentheticalAnsRegex, '').trim();
    }

    // 1. Explicit Answer line (e.g. "Answer: B", "Ans. Encapsulation", "Answer C")
    const ansMatch = text.match(answerLineRegex);
    if (ansMatch && current && current.options.length >= 2) {
      const payload = ansMatch[1].trim();
      const matched = matchAnswerTextToOption(payload, current.options);
      if (matched) {
        current.correctAnswer = matched;
      } else {
        current.rawAnswerPayload = payload;
      }
      lastOption = null;
      continue;
    }

    // 1b. Bare "(B)" or "[B]" line immediately after choices
    const bareMatch = text.match(bareLetterAnswerRegex);
    if (bareMatch && current && current.options.length >= 2) {
      current.correctAnswer = bareMatch[1].toUpperCase();
      lastOption = null;
      continue;
    }

    // 2. Hint / Explanation line
    const hintMatch = text.match(hintLineRegex);
    if (hintMatch && current) {
      current.rawHint = current.rawHint
        ? `${current.rawHint} ${hintMatch[1].trim()}`
        : hintMatch[1].trim();
      lastOption = null;
      continue;
    }

    // 3. Option line inside an active question
    const optMatch = current ? text.match(optionStartRegex) : null;
    if (optMatch && current) {
      const hasLeadingMark = Boolean(optMatch[1] || optMatch[5]);
      const letter = (optMatch[2] || optMatch[3] || optMatch[4]).toUpperCase();
      let optText = optMatch[6].trim();

      let isMarkedCorrect = hasLeadingMark;
      if (
        /(?:\*{1,2}|✓|✔|☑|\(correct\)|\[correct\]|-\s*correct|\(answer\)|←\s*correct)$/i.test(
          optText
        )
      ) {
        isMarkedCorrect = true;
        optText = optText
          .replace(
            /(?:\*{1,2}|✓|✔|☑|\(correct\)|\[correct\]|-\s*correct|\(answer\)|←\s*correct)+$/i,
            ''
          )
          .trim();
      }

      const existing = current.options.find((o) => o.letter === letter);
      if (!existing && optText.length > 0) {
        const optionObj = {
          letter,
          text: optText,
          _isBold: line.isBold,
          _isHighlighted: line.isHighlighted,
          _isColored: line.isColored,
          _dominantFont: line.dominantFont,
        };
        current.options.push(optionObj);
        lastOption = optionObj;
        if (isMarkedCorrect) {
          current.correctAnswer = letter;
        } else if (inlineCapturedAnswer) {
          current.correctAnswer = inlineCapturedAnswer;
        }
        continue;
      }
    }

    // 4. New question start
    const qMatch = text.match(questionStartRegex);
    if (qMatch) {
      const qNum = Number(qMatch[1]);
      const isReasonableQuestionNum =
        qNum >= 1 &&
        qNum <= 500 &&
        (!current || current.options.length >= 2 || qNum === current.number + 1);

      if (isReasonableQuestionNum) {
        finalizeCurrent();
        current = {
          number: qNum,
          question: qMatch[2].trim(),
          options: [],
          correctAnswer: inlineCapturedAnswer,
          rawAnswerPayload: '',
          rawHint: '',
        };
        lastOption = null;
        continue;
      }
    }

    // 5. Continuation line
    if (current) {
      if (inlineCapturedAnswer && !current.correctAnswer) {
        current.correctAnswer = inlineCapturedAnswer;
      }
      if (lastOption) {
        lastOption.text += ` ${text}`;
        if (line.isHighlighted) lastOption._isHighlighted = true;
        if (line.isColored) lastOption._isColored = true;
      } else if (current.options.length === 0) {
        current.question += ` ${text}`;
      } else if (current.rawHint) {
        current.rawHint += ` ${text}`;
      }
    }
  }

  finalizeCurrent();

  const answeredCount = questions.filter((q) => Boolean(q.correctAnswer)).length;
  return {
    questions,
    hasAnswerKey: answeredCount > 0,
    answeredCount,
  };
}

/**
 * Parses a pasted answer key string like "1.B 2.A 3.C" or "B A C D A"
 * and applies it to an array of questions so Auto-Check works immediately.
 */
export function applyAnswerKeyText(questions, rawKeyText) {
  if (!rawKeyText || !rawKeyText.trim()) return { questions, applied: 0 };

  const numberedMap = new Map();
  const pairRegex =
    /(?:Q\s*)?(\d{1,3})\s*(?:[.):\-–=]\s*|\s+)\(?\[?([A-F])\]?\)?(?=\s|$|,|;)/gi;
  let match;
  while ((match = pairRegex.exec(rawKeyText)) !== null) {
    numberedMap.set(Number(match[1]), match[2].toUpperCase());
  }

  let applied = 0;
  if (numberedMap.size > 0) {
    const updated = questions.map((q) => {
      const letter = numberedMap.get(q.number) || numberedMap.get(q.id);
      if (letter && q.options.some((o) => o.letter === letter)) {
        applied += 1;
        return { ...q, correctAnswer: letter };
      }
      return q;
    });
    return { questions: updated, applied };
  }

  // Fallback: sequential list of letters like "B A C D A" or "BACDA"
  const letters = rawKeyText
    .toUpperCase()
    .replace(/[^A-F]/g, '')
    .split('');

  const updated = questions.map((q, idx) => {
    const letter = letters[idx];
    if (letter && q.options.some((o) => o.letter === letter)) {
      applied += 1;
      return { ...q, correctAnswer: letter };
    }
    return q;
  });

  return { questions: updated, applied };
}

/**
 * Extracts text + visual cues (bold, highlight, color) from all pages of an uploaded PDF
 * and parses interactive auto-checking quiz questions.
 */
export async function parsePdfFile(file, onProgress) {
  if (!file) {
    throw new Error('No PDF file provided.');
  }

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const allLines = [];
  const totalPages = pdf.numPages;

  for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
    if (typeof onProgress === 'function') {
      onProgress({ page: pageNum, totalPages });
    }
    const page = await pdf.getPage(pageNum);
    // Load operator list & annotations first so commonObjs font names & colors/highlights are ready
    const visualCues = await extractVisualCues(page);
    const textContent = await page.getTextContent();
    const pageLines = extractLinesFromPage(textContent, page, visualCues);
    allLines.push(...pageLines);
  }

  if (allLines.length === 0) {
    throw new Error(
      'No selectable text found in this PDF. Scanned image-only PDFs need OCR before uploading.'
    );
  }

  const result = parseLinesToQuestions(allLines);

  if (result.questions.length === 0) {
    throw new Error(
      'No numbered multiple-choice questions found (e.g., "1. Question..." with "A.", "B.", "C.", "D."). Try another PDF or load the Sample Deck!'
    );
  }

  const title = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();

  return {
    title: title || 'Uploaded PDF Quest',
    totalPages,
    ...result,
  };
}
