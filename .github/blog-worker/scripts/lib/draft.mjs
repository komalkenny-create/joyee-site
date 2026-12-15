import { ALLOWED_EVIDENCE_TYPES } from './prompts.mjs';

function oneLine(value) {
  return String(value ?? '')
    .replace(/\r/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function normaliseWithMap(input) {
  let text = '';
  const map = [];
  let previousWasSpace = false;
  const push = (char, index) => {
    text += char;
    map.push(index);
  };
  for (let index = 0; index < input.length; index += 1) {
    let char = input[index];
    if (char === '\r') continue;
    if ('“”„‟″'.includes(char)) char = '"';
    else if ('‘’‚‛′'.includes(char)) char = "'";
    else if ('–—−'.includes(char)) char = '-';
    else if (char === '…') {
      for (const part of '...') push(part, index);
      previousWasSpace = false;
      continue;
    }
    if (/\s/.test(char)) {
      if (previousWasSpace) continue;
      char = ' ';
    }
    push(char, index);
    previousWasSpace = char === ' ';
  }
  return { text, map };
}

export function matchQuote(paragraph, quote) {
  const normalQuote = oneLine(quote);
  if (!normalQuote) return null;
  if (paragraph.includes(normalQuote)) return normalQuote;
  const variants = [normalQuote];
  if (
    (normalQuote.startsWith('"') && normalQuote.endsWith('"')) ||
    (normalQuote.startsWith("'") && normalQuote.endsWith("'"))
  ) {
    variants.push(normalQuote.slice(1, -1).trim());
  }
  const paragraphNormalized = normaliseWithMap(paragraph);
  for (const variant of variants) {
    const quoteNormalized = normaliseWithMap(variant).text;
    const index = paragraphNormalized.text.indexOf(quoteNormalized);
    if (index < 0) continue;
    const end = index + quoteNormalized.length - 1;
    const startOriginal = paragraphNormalized.map[index];
    const endOriginal = paragraphNormalized.map[end];
    if (startOriginal !== undefined && endOriginal !== undefined) {
      return paragraph.slice(startOriginal, endOriginal + 1);
    }
  }
  return null;
}

function addParagraphSpacing(segments) {
  for (let i = 1; i < segments.length; i += 1) {
    const previous = segments[i - 1].text;
    const current = segments[i].text;
    if (!/\s$/.test(previous) && !/^\s/.test(current) && !/^[.,;:!?)\]%]/.test(current)) {
      segments[i].text = ` ${current}`;
    }
  }
}

export function normalizeDraft(raw, sources) {
  if (!raw || typeof raw !== 'object') throw new Error('Draft is not a JSON object.');
  const title = oneLine(raw.title);
  const excerpt = oneLine(raw.excerpt);
  if (!title) throw new Error('Draft title is empty.');
  if (!excerpt) throw new Error('Draft excerpt is empty.');

  if (!Array.isArray(raw.blocks)) throw new Error('Draft blocks must be an array.');
  if (!Array.isArray(raw.claims)) throw new Error('Draft claims must be an array.');

  const rawClaimMap = new Map();
  for (const claim of raw.claims) {
    const id = String(claim?.id ?? '').trim();
    if (!id) continue;
    if (rawClaimMap.has(id)) throw new Error(`Duplicate claim id ${id}.`);
    rawClaimMap.set(id, claim);
  }

  const useOrder = [];
  const useCount = new Map();
  const outputBlocks = [];

  for (const block of raw.blocks) {
    const type = String(block?.type ?? 'p').toLowerCase();
    if (type === 'h2' || type === 'h3' || type === 'header') {
      const text = oneLine(block.text);
      if (text) outputBlocks.push({ type: 'h3', text });
      continue;
    }
    if (type === 'ul' || type === 'list') {
      const items = (Array.isArray(block.items) ? block.items : [])
        .map((item) => oneLine(typeof item === 'string' ? item : item?.text))
        .filter(Boolean);
      if (items.length) outputBlocks.push({ type: 'ul', items });
      continue;
    }
    if (type !== 'p' && type !== 'paragraph') continue;

    const rawSegments = Array.isArray(block.segments) ? block.segments : [];
    const segments = [];
    for (const segment of rawSegments) {
      const text = oneLine(segment?.text);
      if (!text) continue;
      const claimId = segment?.claim ? String(segment.claim).trim() : null;
      if (claimId) {
        useCount.set(claimId, (useCount.get(claimId) ?? 0) + 1);
        if (useCount.get(claimId) === 1) useOrder.push(claimId);
      }
      segments.push(claimId ? { text, claim: claimId } : { text });
    }
    if (!segments.length) continue;
    addParagraphSpacing(segments);
    outputBlocks.push({ type: 'p', segments });
  }

  if (!outputBlocks.length) throw new Error('Draft has no content blocks.');

  for (const [claimId, count] of useCount) {
    if (count > 1) throw new Error(`Claim ${claimId} is used ${count} times; each claim must be used once.`);
    if (!rawClaimMap.has(claimId)) throw new Error(`Segment cites unknown claim ${claimId}.`);
  }

  const sourceMap = new Map(sources.map((source) => [source.id, source]));
  const claims = [];
  for (const claimId of useOrder) {
    const claim = rawClaimMap.get(claimId);
    const draftSegment = outputBlocks
      .filter((block) => block.type === 'p')
      .flatMap((block) => block.segments)
      .find((segment) => segment.claim === claimId);
    if (!draftSegment) throw new Error(`Claim ${claimId} has no draft segment.`);

    const sourceId = String(claim.sourceId ?? '').trim();
    const source = sourceMap.get(sourceId);
    if (!source) {
      throw new Error(`Claim ${claimId} refers to unexpected source ${sourceId}.`);
    }
    const paragraphNumber = Number(claim.paragraph);
    const paragraph = source.paragraphs.find((entry) => entry.n === paragraphNumber);
    if (!Number.isInteger(paragraphNumber) || !paragraph) {
      throw new Error(`Claim ${claimId} refers to missing paragraph ${claim.paragraph}.`);
    }
    const quote = matchQuote(paragraph.text, claim.quote);
    if (!quote) {
      throw new Error(`Claim ${claimId}: quote is not a verbatim substring of ${source.id} paragraph ${paragraphNumber}.`);
    }
    const evidenceType = ALLOWED_EVIDENCE_TYPES.includes(claim.evidenceType)
      ? claim.evidenceType
      : 'reported-fact';
    claims.push({
      id: claimId,
      draftText: draftSegment.text,
      sourceId,
      paragraph: paragraphNumber,
      quote,
      evidenceType,
      note: oneLine(claim.note) || 'Check the cited span against the source paragraph.',
    });
  }

  return { title, excerpt, blocks: outputBlocks, claims };
}

export function appendCta(blocks, cta) {
  return [
    ...blocks,
    {
      type: 'p',
      segments: [
        { text: cta.lead },
        { text: cta.link, href: cta.href },
        { text: '.' },
      ],
    },
  ];
}
