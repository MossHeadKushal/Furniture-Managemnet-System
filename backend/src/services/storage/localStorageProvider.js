import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export class LocalStorageProvider {
  constructor({ rootDir, publicBasePath }) {
    this.rootDir = rootDir;
    this.publicBasePath = publicBasePath;
  }

  /**
   * Persist an uploaded file buffer to local disk.
   * @param {{ buffer: Buffer, originalName: string, folder?: string }} params
   * @returns {Promise<{ storageKey: string, url: string }>}
   */
  async save({ buffer, originalName, folder = 'products' }) {
    const ext = path.extname(originalName).toLowerCase() || '.jpg';
    const filename = `${Date.now()}-${crypto.randomUUID()}${ext}`;
    const storageKey = `${folder}/${filename}`;
    const fullPath = path.join(this.rootDir, storageKey);

    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, buffer);

    return {
      storageKey,
      url: `${this.publicBasePath}/${storageKey}`,
    };
  }

  /**
   * Delete a stored file by its storageKey.
   * @param {string} storageKey
   */
  async delete(storageKey) {
    if (!storageKey) return;
    const safePath = path.resolve(this.rootDir, storageKey);
    if (!safePath.startsWith(this.rootDir)) {
      throw new Error('Invalid storage key path');
    }
    try {
      await fs.unlink(safePath);
    } catch (err) {
      if (err.code !== 'ENOENT') {
        throw err;
      }
    }
  }
}
