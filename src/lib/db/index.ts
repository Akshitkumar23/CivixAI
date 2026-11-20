/**
 * CIVIXAI — DATABASE ACCESS LAYER
 * ===============================
 * Primary serverless database client powered by Cloudflare D1 and zero-dependency local SQLite driver.
 */

export * from './d1-client';

export {
  getDatabaseExecutor,
  getD1Binding,
  getProgrammes,
  getProgrammeById,
  getFilterOptions,
  getStateBreakdown,
  getMinistryBreakdown,
  loadLocalSqliteDatabase,
  resolveDataPath,
  resolveDatabasePath,
  computeStatusLabel,
  computeBanner,
} from './d1-client';
