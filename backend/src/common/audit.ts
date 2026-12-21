import type { Prisma } from '../generated/prisma/client.js';

export type AuditAction =
  | 'BOOKING_CREATED'
  | 'BOOKING_RESCHEDULED'
  | 'BOOKING_CANCELLED'
  | 'BOOKING_STATUS_CHANGED'
  | 'BOOKING_WINDOW_CREATED'
  | 'BOOKING_WINDOW_DELETED'
  | 'SALON_WINDOW_LIMITS_UPDATED'
  | 'MASTER_WINDOW_LIMITS_UPDATED'
  | 'SERVICE_CREATED'
  | 'SERVICE_UPDATED'
  | 'SERVICE_DELETED'
  | 'MASTER_ADDED'
  | 'MASTER_UPDATED'
  | 'MASTER_REMOVED'
  | 'MASTER_INVITED'
  | 'MASTER_INVITATION_REVOKED'
  | 'CLIENT_NOTES_READ'
  | 'CLIENT_NOTES_UPDATED';

/** Only internal IDs and closed action codes are accepted. Never pass request payloads or client identifiers. */
export async function writeAudit(
  db: Pick<Prisma.TransactionClient, 'auditLog'>,
  salonId: string,
  actorUserId: string | null,
  action: AuditAction,
  targetId: string | null = null,
): Promise<void> {
  await db.auditLog.create({
    data: { salonId, actorUserId, action, targetId },
  });
}
