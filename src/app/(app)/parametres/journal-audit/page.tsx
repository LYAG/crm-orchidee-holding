import { JournalAuditPage } from '@/features/audit/JournalAuditPage';
import { PermissionGuard } from '@/features/auth/PermissionGuard';

export default function Page() {
  return (
    <PermissionGuard code="JOURNAL_AUDIT">
      <JournalAuditPage />
    </PermissionGuard>
  );
}
