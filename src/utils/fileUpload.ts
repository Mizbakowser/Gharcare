import { MAX_UPLOAD_BYTES, type UploadSourceType } from '../types/gharcare';

export interface ProcessedUploadFile {
  sourceType: UploadSourceType;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  extractedText: string;
  imagePreviewDataUrl: string;
  notice?: string;
}

export class FileValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FileValidationError';
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_IMAGE_EXT = /\.(jpe?g|png|webp)$/i;
const ALLOWED_PDF_EXT = /\.pdf$/i;
const ALLOWED_TEXT_EXT = /\.(txt|md)$/i;

export async function processUploadedFile(file: File): Promise<ProcessedUploadFile> {
  if (file.size === 0) {
    throw new FileValidationError(
      'This file appears to be empty (0 bytes). Please select a different PDF, image, or text file.'
    );
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new FileValidationError(
      `This file is ${formatFileSize(file.size)}, which is over the 5 MB limit. Please choose a smaller PDF or image (or paste the text directly below).`
    );
  }

  const isPdf = file.type === 'application/pdf' || ALLOWED_PDF_EXT.test(file.name);
  const isImage = ALLOWED_IMAGE_TYPES.includes(file.type) || ALLOWED_IMAGE_EXT.test(file.name);
  const isText = file.type.startsWith('text/') || ALLOWED_TEXT_EXT.test(file.name);

  if (!isPdf && !isImage && !isText) {
    throw new FileValidationError(
      `Unsupported file type ("${file.name}"). Please upload a PDF (.pdf), image (.jpg, .png, .webp), plain text file (.txt, .md), or paste your text directly.`
    );
  }

  if (isText) {
    const text = await file.text();
    if (text.trim().length < 20) {
      throw new FileValidationError(
        'This text file has very little text. Please upload a complete discharge summary or paste more details below.'
      );
    }
    return {
      sourceType: 'pasted-text',
      fileName: file.name.slice(0, 180),
      fileSizeBytes: file.size,
      mimeType: file.type || 'text/plain',
      extractedText: text.slice(0, 100000),
      imagePreviewDataUrl: '',
      notice: `Loaded text from "${file.name}" (${formatFileSize(file.size)}).`,
    };
  }

  if (isPdf) {
    const extracted = await extractPdfText(file);
    return {
      sourceType: 'pdf',
      fileName: file.name.slice(0, 180),
      fileSizeBytes: file.size,
      mimeType: 'application/pdf',
      extractedText: extracted.slice(0, 100000),
      imagePreviewDataUrl: '',
      notice:
        extracted.trim().length >= 25
          ? `Read text from PDF "${file.name}" (${formatFileSize(file.size)}). Press "Extract for Review" below.`
          : `Attached PDF "${file.name}" (${formatFileSize(file.size)}). Press "Extract for Review" to read this PDF directly, or paste additional text below.`,
    };
  }

  // Image path: build compressed safe JPEG thumbnail <= 210 KB chars for Firestore storage
  const thumbnail = await compressImageToDataUrl(file, 960, 0.72);
  return {
    sourceType: 'image',
    fileName: file.name.slice(0, 180),
    fileSizeBytes: file.size,
    mimeType: file.type || 'image/jpeg',
    extractedText: '',
    imagePreviewDataUrl: thumbnail,
    notice: `Attached image "${file.name}" (${formatFileSize(file.size)}). Press "Extract for Review" to read the photo directly, or paste text below.`,
  };
}

async function extractPdfText(file: File): Promise<string> {
  try {
    const pdfjs = await import('pdfjs-dist');
    const workerUrlModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrlModule.default;

    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;

    const maxPages = Math.min(pdf.numPages, 12);
    const pages: string[] = [];

    for (let pageNum = 1; pageNum <= maxPages; pageNum += 1) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const strings = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .filter(Boolean);
      pages.push(strings.join(' '));
    }

    return pages.join('\n\n').trim();
  } catch (error) {
    const errName = error instanceof Error ? error.name : '';
    if (errName === 'PasswordException') {
      throw new FileValidationError(
        `Could not read "${file.name}" because it is password-protected. Please upload an unlocked PDF or paste the text directly below.`
      );
    }
    console.warn('Client PDF text preview skipped; server extraction will read PDF directly:', error);
    return '';
  }
}

async function compressImageToDataUrl(
  file: File,
  maxDimension: number,
  initialQuality: number
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(
          new FileValidationError(
            `Could not open image "${file.name}". Please upload a valid JPG, PNG, or WebP photo.`
          )
        );
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new FileValidationError('Your browser could not process this image. Please try pasting the text instead.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    let quality = initialQuality;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > 200000 && quality > 0.35) {
      quality -= 0.12;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    if (dataUrl.length > 215000) {
      const smallCanvas = document.createElement('canvas');
      smallCanvas.width = Math.max(1, Math.round(width * 0.65));
      smallCanvas.height = Math.max(1, Math.round(height * 0.65));
      const smallCtx = smallCanvas.getContext('2d');
      if (smallCtx) {
        smallCtx.fillStyle = '#FFFFFF';
        smallCtx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
        smallCtx.drawImage(img, 0, 0, smallCanvas.width, smallCanvas.height);
        dataUrl = smallCanvas.toDataURL('image/jpeg', 0.55);
      }
    }

    return dataUrl.length <= 219000 ? dataUrl : '';
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
