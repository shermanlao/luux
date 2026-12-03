import fs from 'fs';
import path from 'path';
import { absoluteUploadPath } from '../uploads';
import { PRODUCT_UPLOAD_PREFIX_REDIRECTS } from './product-image-upload-redirects';

const PRODUCTS_UPLOAD_DIR = 'products';

export function nextProductImageSrc(src: string): string | null {
  const prefix = '/uploads/products/';
  if (!src.startsWith(prefix)) return null;
  const filename = src.slice(prefix.length);
  for (const row of PRODUCT_UPLOAD_PREFIX_REDIRECTS) {
    if (filename.startsWith(row.from)) {
      const next = `${row.to}${filename.slice(row.from.length)}`;
      return `${prefix}${next}`;
    }
  }
  return null;
}

export function renameProductUploadIfPresent(oldSrc: string, newSrc: string): boolean {
  const oldRel = oldSrc.replace(/^\/uploads\//, '');
  const newRel = newSrc.replace(/^\/uploads\//, '');
  const oldPath = absoluteUploadPath(...oldRel.split('/'));
  const newPath = absoluteUploadPath(...newRel.split('/'));
  if (!fs.existsSync(oldPath)) {
    if (fs.existsSync(newPath)) return true;
    return false;
  }
  fs.mkdirSync(path.dirname(newPath), { recursive: true });
  if (fs.existsSync(newPath)) {
    fs.unlinkSync(oldPath);
    return true;
  }
  fs.renameSync(oldPath, newPath);
  return true;
}

export { PRODUCTS_UPLOAD_DIR };