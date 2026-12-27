import type { OcrResult } from '@/types';

let tesseractPromise: Promise<typeof import('tesseract.js')> | null = null;

async function getTesseract() {
  if (!tesseractPromise) {
    tesseractPromise = import('tesseract.js');
  }
  return tesseractPromise;
}

export async function runOcr(imageFile: File, onProgress?: (p: number) => void): Promise<OcrResult> {
  const Tesseract = await getTesseract();
  const {
    data: { text },
  } = await Tesseract.recognize(imageFile, 'eng', {
    logger: (m: { status: string; progress: number }) => {
      if (m.status === 'recognizing text' && onProgress) {
        onProgress(m.progress);
      }
    },
  });

  return parseBillText(text);
}

function findNumber(lines: string[], keywords: string[]): number | null {
  for (const line of lines) {
    const lower = line.toLowerCase();
    if (keywords.some((k) => lower.includes(k))) {
      const matches = line.match(/(\d[\d,]*\.?\d*)/g);
      if (matches && matches.length > 0) {
        const raw = matches[matches.length - 1].replace(/,/g, '');
        const n = parseFloat(raw);
        if (!isNaN(n)) return n;
      }
    }
  }
  return null;
}

function findText(lines: string[], keywords: string[]): string | null {
  for (const line of lines) {
    const lower = line.toLowerCase();
    if (keywords.some((k) => lower.includes(k))) {
      const match = line.match(/[:\-]\s*(.+)/);
      if (match) return match[1].trim();
      return line.trim();
    }
  }
  return null;
}

export function parseBillText(rawText: string): OcrResult {
  const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);

  const previousReading = findNumber(lines, ['previous', 'prev reading', 'old reading']);
  const currentReading = findNumber(lines, ['current', 'present', 'curr reading']);
  const unitsConsumed = findNumber(lines, ['units', 'consumed', 'kwh', 'unit consumed']);
  const totalAmount = findNumber(lines, ['total', 'amount', 'amount due', 'payable', 'bill amount']);
  const billingPeriod = findText(lines, ['billing period', 'period', 'month', 'billing month']);
  const consumerNumber = findText(lines, ['consumer', 'account', 'customer']);

  const computedUnits =
    unitsConsumed ??
    (previousReading !== null && currentReading !== null
      ? Math.max(0, currentReading - previousReading)
      : null);

  return {
    previousReading,
    currentReading,
    unitsConsumed: computedUnits,
    billingPeriod,
    totalAmount,
    consumerNumber,
    rawText,
  };
}
