import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import Jimp from "jimp";

function getStorageRoot(): string {
  if (process.env.STORAGE_DIR && process.env.STORAGE_DIR.trim()) {
    return path.resolve(process.env.STORAGE_DIR.trim());
  }
  return path.join(process.cwd(), "storage");
}

export function getPrivateCouponsDir(): string {
  return path.join(getStorageRoot(), "private-coupons");
}

export function getPreviewsDir(): string {
  return path.join(getStorageRoot(), "previews");
}

const ALLOWED_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp"]);

export async function ensureStorageDirs() {
  await fs.mkdir(getPrivateCouponsDir(), { recursive: true });
  await fs.mkdir(getPreviewsDir(), { recursive: true });
}

export function sanitizeExtension(filename: string, mimeType?: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ALLOWED_EXTENSIONS.has(ext)) {
    return ext === ".jpeg" ? ".jpg" : ext;
  }
  if (mimeType === "image/png") return ".png";
  if (mimeType === "image/webp") return ".webp";
  return ".jpg";
}

/**
 * Enregistre la capture d'écran originale dans STORAGE_DIR/private-coupons
 * et génère côté serveur une miniature floutée dans STORAGE_DIR/previews.
 * Compatible avec un volume persistant Render (/var/data) ou Railway (/data).
 */
export async function saveCouponScreenshot(
  buffer: Buffer,
  originalFilename: string,
  mimeType?: string
): Promise<{ privateImageFile: string; previewImagePath: string }> {
  await ensureStorageDirs();

  const id = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
  const ext = sanitizeExtension(originalFilename, mimeType);
  const privateImageFile = `coupon-${id}${ext}`;
  const previewFilename = `preview-${id}.jpg`;

  const privateFullPath = path.join(getPrivateCouponsDir(), privateImageFile);
  const previewFullPath = path.join(getPreviewsDir(), previewFilename);

  await fs.writeFile(privateFullPath, buffer);

  try {
    const img = await Jimp.read(buffer);
    img.scaleToFit(720, 900);
    img.pixelate(14);
    img.blur(18);
    img.brightness(-0.18);
    img.quality(70);
    await img.writeAsync(previewFullPath);
  } catch {
    const fallback = new Jimp(640, 820, 0x0c1729ff);
    fallback.blur(12);
    fallback.quality(75);
    await fallback.writeAsync(previewFullPath);
  }

  return {
    privateImageFile,
    previewImagePath: previewFilename,
  };
}

export async function deleteCouponImages(
  privateImageFile: string,
  previewImagePath: string
) {
  try {
    const safeName = path.basename(privateImageFile);
    await fs.unlink(path.join(getPrivateCouponsDir(), safeName));
  } catch {
    // ignore
  }
  try {
    const safePreview = path.basename(previewImagePath);
    await fs.unlink(path.join(getPreviewsDir(), safePreview));
  } catch {
    // ignore
  }
}

export function getPrivateCouponPath(privateImageFile: string): string {
  const safeName = path.basename(privateImageFile);
  return path.join(getPrivateCouponsDir(), safeName);
}

export function getPreviewCouponPath(previewImagePath: string): string {
  const safeName = path.basename(previewImagePath);
  return path.join(getPreviewsDir(), safeName);
}

export function getMimeTypeFromFilename(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  return "image/jpeg";
}
