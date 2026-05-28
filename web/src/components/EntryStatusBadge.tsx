import { Badge } from '@chakra-ui/react';
import type { EntryStatus } from '../api/client';

const map: Record<EntryStatus, { label: string; colorScheme: string }> = {
  PENDING: { label: 'Pendente', colorScheme: 'orange' },
  APPROVED: { label: 'Aprovado', colorScheme: 'green' },
  REJECTED: { label: 'Reprovado', colorScheme: 'red' },
};

export function EntryStatusBadge({ status }: { status: EntryStatus }) {
  const m = map[status];
  return (
    <Badge colorScheme={m.colorScheme} variant="subtle" px={2} py={0.5} borderRadius="md">
      {m.label}
    </Badge>
  );
}
