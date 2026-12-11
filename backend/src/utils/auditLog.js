import { query } from '../database/pool.js';

export const recordAuditLog = async ({
  actorId = null,
  actorRole = null,
  action,
  entityType,
  entityId = null,
  details = null,
  ipAddress = null,
}) => {
  try {
    await query(
      `INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, details, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        actorId,
        actorRole,
        action,
        entityType,
        entityId !== null && entityId !== undefined ? String(entityId) : null,
        details ? JSON.stringify(details) : null,
        ipAddress,
      ]
    );
  } catch (err) {
    console.error('[AuditLog Error]', err.message);
  }
};
