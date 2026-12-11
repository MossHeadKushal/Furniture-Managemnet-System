import path from 'node:path';
import { LocalStorageProvider } from './localStorageProvider.js';

const uploadsRoot = path.resolve(process.cwd(), 'uploads');

/**
 * Storage abstraction. Swap LocalStorageProvider for an S3StorageProvider
 * in production without changing controllers or services.
 */
export const storageProvider = new LocalStorageProvider({
  rootDir: uploadsRoot,
  publicBasePath: '/uploads',
});
