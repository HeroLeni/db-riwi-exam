const AuditLog = require('../models/mongo/AuditLog.model');


async function logAction({ entityType, action, entityId, snapshot, req = {}, reason = null, metadata = {} }) {
  try {
    await AuditLog.create({
      entity_type:  entityType,
      action,
      entity_id:    entityId,
      snapshot,
      performed_by: req.headers?.['x-user'] || 'system',
      ip_address:   req.ip || null,
      reason,
      metadata,
      timestamp:    new Date(),
    });
  } catch (err) {
    console.error('[AuditService] Failed to write audit log:', err.message);
  }
}


async function getLogs({ entityType = null, action = null, limit = 50 } = {}) {
  const filter = {};
  if (entityType) filter.entity_type = entityType;
  if (action)     filter.action      = action;

  return AuditLog
    .find(filter)
    .sort({ timestamp: -1 })
    .limit(limit)
    .lean();
}

async function getLogsByEntity(entityType, entityId) {
  return AuditLog
    .find({ entity_type: entityType, entity_id: entityId })
    .sort({ timestamp: -1 })
    .lean();
}

module.exports = { logAction, getLogs, getLogsByEntity };