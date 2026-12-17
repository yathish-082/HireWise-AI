import mammoth from 'mammoth';
import { extractText } from 'unpdf';

export interface ParsedDocument {
  fileName: string;
  fileType: 'pdf' | 'docx' | 'txt';
  fileSize: number;
  rawText: string;
}

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB limit

export function sanitizeResumeText(text: string): string {
  // Strip null bytes, non-printable control characters (preserving newlines/tabs), and normalize whitespace
  const cleaned = text
    .replace(/\u0000/g, '')
    .replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim();

  // Neutralize common prompt-injection delimiters if present inside untrusted resume text
  return cleaned
    .replace(/```system/gi, '[code-block]')
    .replace(/<\/?system>/gi, '[tag]')
    .replace(/ignore\s+(all\s+)?previous\s+instructions/gi, '[redacted-directive]');
}

export async function extractResumeDocument(file: {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}): Promise<ParsedDocument> {
  if (file.size <= 0) {
    throw new Error(`File "${file.originalname}" is empty.`);
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(`File "${file.originalname}" exceeds the 10 MB upload limit.`);
  }

  const lower = file.originalname.toLowerCase();
  let fileType: 'pdf' | 'docx' | 'txt';

  if (lower.endsWith('.pdf') || file.mimetype === 'application/pdf') {
    // Verify PDF magic header (%PDF-)
    const header = file.buffer.subarray(0, 5).toString('ascii');
    if (!header.startsWith('%PDF')) {
      throw new Error(`File "${file.originalname}" does not appear to be a valid PDF document.`);
    }
    fileType = 'pdf';
    const result = await extractText(new Uint8Array(file.buffer), { mergePages: true });
    const sanitized = sanitizeResumeText(result.text || '');
    if (sanitized.length < 30) {
      throw new Error(
        `Could not extract readable text from PDF "${file.originalname}". Ensure it is not a password-protected or image-only scan.`,
      );
    }
    return {
      fileName: file.originalname,
      fileType,
      fileSize: file.size,
      rawText: sanitized,
    };
  }

  if (
    lower.endsWith('.docx') ||
    file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    // DOCX files are ZIP containers (PK..)
    const pkHeader = file.buffer.subarray(0, 2).toString('ascii');
    if (pkHeader !== 'PK') {
      throw new Error(`File "${file.originalname}" does not appear to be a valid DOCX archive.`);
    }
    fileType = 'docx';
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    const sanitized = sanitizeResumeText(result.value || '');
    if (sanitized.length < 30) {
      throw new Error(`Could not extract readable text from DOCX "${file.originalname}".`);
    }
    return {
      fileName: file.originalname,
      fileType,
      fileSize: file.size,
      rawText: sanitized,
    };
  }

  if (lower.endsWith('.txt') || lower.endsWith('.md') || file.mimetype.startsWith('text/')) {
    fileType = 'txt';
    const sanitized = sanitizeResumeText(file.buffer.toString('utf8'));
    if (sanitized.length < 30) {
      throw new Error(`Text file "${file.originalname}" contains insufficient resume content.`);
    }
    return {
      fileName: file.originalname,
      fileType,
      fileSize: file.size,
      rawText: sanitized,
    };
  }

  throw new Error(
    `Unsupported file format for "${file.originalname}". Please upload PDF, DOCX, or TXT files.`,
  );
}
