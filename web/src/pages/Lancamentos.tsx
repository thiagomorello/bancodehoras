import {
  Box,
  Button,
  Card,
  CardBody,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Select,
  Spinner,
  Stack,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  useToast,
} from '@chakra-ui/react';
import { useCallback, useEffect, useState } from 'react';
import { FiTrash2 } from 'react-icons/fi';
import { api, type HourEntry, type EntryStatus } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { EntryStatusBadge } from '../components/EntryStatusBadge';
import { formatDateBR, formatHoursDecimal } from '../lib/tz';

export function Lancamentos() {
  const { user } = useAuth();
  const toast = useToast();
  const [entries, setEntries] = useState<HourEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<'' | EntryStatus>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get('/entries', {
        params: { status: status || undefined, from: from || undefined, to: to || undefined },
      });
      setEntries(r.data.entries);
    } finally {
      setLoading(false);
    }
  }, [status, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  async function onDelete(id: string) {
    if (!confirm('Excluir este lançamento?')) return;
    try {
      await api.delete(`/entries/${id}`);
      setEntries((prev) => prev.filter((e) => e.id !== id));
      toast({ title: 'Lançamento excluído', status: 'success', duration: 2000 });
    } catch (e: any) {
      toast({ title: e.response?.data?.error || 'Erro', status: 'error' });
    }
  }

  const isAdmin = user?.role === 'ADMIN';

  return (
    <Stack spacing={6}>
      <Flex justify="space-between" align="center" wrap="wrap" gap={3}>
        <Heading size="lg" letterSpacing="-0.02em">
          Lançamentos
        </Heading>
      </Flex>

      <Card>
        <CardBody>
          <HStack spacing={3} wrap="wrap">
            <Box>
              <Text fontSize="xs" color="textMuted" mb={1}>
                Status
              </Text>
              <Select size="sm" value={status} onChange={(e) => setStatus(e.target.value as any)} minW="160px">
                <option value="">Todos</option>
                <option value="PENDING">Pendente</option>
                <option value="APPROVED">Aprovado</option>
                <option value="REJECTED">Reprovado</option>
              </Select>
            </Box>
            <Box>
              <Text fontSize="xs" color="textMuted" mb={1}>
                De
              </Text>
              <Input size="sm" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </Box>
            <Box>
              <Text fontSize="xs" color="textMuted" mb={1}>
                Até
              </Text>
              <Input size="sm" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </Box>
            <Button size="sm" alignSelf="flex-end" variant="outline" onClick={() => { setStatus(''); setFrom(''); setTo(''); }}>
              Limpar
            </Button>
          </HStack>
        </CardBody>
      </Card>

      <Card>
        <CardBody p={0}>
          {loading ? (
            <Flex justify="center" p={12}><Spinner color="brand.500" /></Flex>
          ) : entries.length === 0 ? (
            <Box p={12} textAlign="center">
              <Text color="textMuted">Nenhum lançamento encontrado</Text>
            </Box>
          ) : (
            <TableContainer>
              <Table size="sm" variant="simple">
                <Thead>
                  <Tr>
                    <Th>Data</Th>
                    {isAdmin && <Th>Colaborador</Th>}
                    <Th>Cliente</Th>
                    <Th>Período</Th>
                    <Th isNumeric>Horas</Th>
                    <Th>Status</Th>
                    <Th>Tipo</Th>
                    <Th></Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {entries.map((e) => (
                    <Tr key={e.id}>
                      <Td>{formatDateBR(e.date)}</Td>
                      {isAdmin && <Td>{e.user?.name}</Td>}
                      <Td>{e.client?.name || <Text as="span" color="textMuted">—</Text>}</Td>
                      <Td>
                        {e.startTime && e.endTime ? `${e.startTime} → ${e.endTime}` : (
                          <Text as="span" color="textMuted" fontSize="xs">{e.description}</Text>
                        )}
                      </Td>
                      <Td isNumeric color={e.hours < 0 ? 'red.400' : undefined} fontWeight={600}>
                        {formatHoursDecimal(e.hours)}
                      </Td>
                      <Td><EntryStatusBadge status={e.status} /></Td>
                      <Td>
                        <Text fontSize="xs" color="textMuted">
                          {e.type === 'REGULAR' ? 'Regular' : 'Ajuste'}
                        </Text>
                      </Td>
                      <Td>
                        {(isAdmin || (e.userId === user?.id && e.status === 'PENDING')) && (
                          <IconButton aria-label="excluir" size="xs" variant="ghost" icon={<FiTrash2 />} onClick={() => onDelete(e.id)} />
                        )}
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </TableContainer>
          )}
        </CardBody>
      </Card>
    </Stack>
  );
}
