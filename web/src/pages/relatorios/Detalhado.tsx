import {
  Box,
  Button,
  Card,
  CardBody,
  Flex,
  Heading,
  HStack,
  Input,
  Select,
  SimpleGrid,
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
import { useEffect, useState } from 'react';
import { FiDownload } from 'react-icons/fi';
import { api, type HourEntry, type User } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { EntryStatusBadge } from '../../components/EntryStatusBadge';
import { InfoBox } from '../../components/InfoBox';
import { formatDateBR, formatHoursDecimal, tz } from '../../lib/tz';

export function RelatorioDetalhado() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'ADMIN';
  const [users, setUsers] = useState<User[]>([]);
  const [userId, setUserId] = useState(user?.id || '');
  const [from, setFrom] = useState(tz().startOf('month').format('YYYY-MM-DD'));
  const [to, setTo] = useState(tz().endOf('month').format('YYYY-MM-DD'));
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      api.get('/users').then((r) => setUsers((r.data.users as User[]).filter((u: any) => u.active)));
    }
  }, [isAdmin]);

  async function load() {
    if (!userId) return;
    setLoading(true);
    try {
      const r = await api.get('/reports/detail', { params: { userId, from, to } });
      setData(r.data);
    } catch (e: any) {
      toast({ title: e.response?.data?.error || 'Erro', status: 'error' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [userId]);

  function exportCSV() {
    if (!data) return;
    const rows = [
      ['Data', 'Cliente', 'Entrada', 'Saída', 'Horas', 'Tipo', 'Status', 'Descrição'],
      ...data.entries.map((e: HourEntry) => [
        formatDateBR(e.date),
        e.client?.name || '',
        e.startTime || '',
        e.endTime || '',
        e.hours.toFixed(2),
        e.type,
        e.status,
        (e.description || '').replace(/[\n;]/g, ' '),
      ]),
    ];
    const csv = rows.map((r: string[]) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `horahora-detalhado-${data.user.name.replace(/\s+/g, '_')}-${from}_${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Stack spacing={6}>
      <Box>
        <Heading size="lg" letterSpacing="-0.02em">Relatório detalhado</Heading>
        <Text color="textMuted" mt={1}>Lançamentos do colaborador no período + saldo histórico.</Text>
      </Box>

      <Card>
        <CardBody>
          <HStack spacing={3} wrap="wrap" align="flex-end">
            {isAdmin && (
              <Box>
                <Text fontSize="xs" color="textMuted" mb={1}>Colaborador</Text>
                <Select size="sm" value={userId} onChange={(e) => setUserId(e.target.value)} minW="220px">
                  <option value="">— escolha —</option>
                  {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </Select>
              </Box>
            )}
            <Box>
              <Text fontSize="xs" color="textMuted" mb={1}>De</Text>
              <Input size="sm" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </Box>
            <Box>
              <Text fontSize="xs" color="textMuted" mb={1}>Até</Text>
              <Input size="sm" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </Box>
            <Button size="sm" onClick={load} isLoading={loading} isDisabled={!userId}>Atualizar</Button>
            {data && (
              <Button size="sm" leftIcon={<FiDownload />} variant="outline" onClick={exportCSV}>Exportar CSV</Button>
            )}
          </HStack>
        </CardBody>
      </Card>

      {loading ? (
        <Flex justify="center" p={12}><Spinner color="brand.500" /></Flex>
      ) : data ? (
        <>
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
            <InfoBox label="Total no período" accent="brand" value={formatHoursDecimal(data.totals.periodApproved)} helper={`${formatDateBR(from)} → ${formatDateBR(to)}`} />
            <InfoBox label="Saldo histórico" accent={data.totals.accumulatedHistorical >= 0 ? 'green' : 'red'} value={formatHoursDecimal(data.totals.accumulatedHistorical)} helper="Todo o histórico aprovado" />
          </SimpleGrid>

          <Card>
            <CardBody p={0}>
              <TableContainer>
                <Table size="sm" variant="simple">
                  <Thead>
                    <Tr>
                      <Th>Data</Th>
                      <Th>Cliente</Th>
                      <Th>Período</Th>
                      <Th isNumeric>Horas</Th>
                      <Th>Tipo</Th>
                      <Th>Status</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {data.entries.length === 0 && (
                      <Tr><Td colSpan={6} textAlign="center" color="textMuted" py={8}>Sem lançamentos no período</Td></Tr>
                    )}
                    {data.entries.map((e: HourEntry) => (
                      <Tr key={e.id}>
                        <Td>{formatDateBR(e.date)}</Td>
                        <Td>{e.client?.name || <Text as="span" color="textMuted">{e.description || '—'}</Text>}</Td>
                        <Td>{e.startTime && e.endTime ? `${e.startTime} → ${e.endTime}` : '—'}</Td>
                        <Td isNumeric color={e.hours < 0 ? 'red.400' : undefined} fontWeight={600}>
                          {formatHoursDecimal(e.hours)}
                        </Td>
                        <Td><Text fontSize="xs" color="textMuted">{e.type === 'REGULAR' ? 'Regular' : 'Ajuste'}</Text></Td>
                        <Td><EntryStatusBadge status={e.status} /></Td>
                      </Tr>
                    ))}
                  </Tbody>
                </Table>
              </TableContainer>
            </CardBody>
          </Card>
        </>
      ) : null}
    </Stack>
  );
}
