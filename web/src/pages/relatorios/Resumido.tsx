import {
  Box,
  Button,
  Card,
  CardBody,
  Flex,
  Heading,
  HStack,
  Input,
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
import { Link as RouterLink } from 'react-router-dom';
import { FiDownload, FiEye } from 'react-icons/fi';
import { api } from '../../api/client';
import { formatDateBR, formatHoursDecimal, tz } from '../../lib/tz';

export function RelatorioResumido() {
  const toast = useToast();
  const [from, setFrom] = useState(tz().startOf('month').format('YYYY-MM-DD'));
  const [to, setTo] = useState(tz().endOf('month').format('YYYY-MM-DD'));
  const [rows, setRows] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const r = await api.get('/reports/summary', { params: { from, to } });
      setRows(r.data.rows);
    } catch (e: any) {
      toast({ title: e.response?.data?.error || 'Erro', status: 'error' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  function exportCSV() {
    if (!rows) return;
    const csvRows = [
      ['Colaborador', 'E-mail', 'Total no período (h)', 'Saldo acumulado (h)'],
      ...rows.map((r) => [r.user.name, r.user.email, r.periodApproved.toFixed(2), r.accumulatedHistorical.toFixed(2)]),
    ];
    const csv = csvRows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `horahora-resumido-${from}_${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Stack spacing={6}>
      <Box>
        <Heading size="lg" letterSpacing="-0.02em">Relatório resumido</Heading>
        <Text color="textMuted" mt={1}>Total no período e saldo acumulado por colaborador.</Text>
      </Box>

      <Card>
        <CardBody>
          <HStack spacing={3} wrap="wrap" align="flex-end">
            <Box>
              <Text fontSize="xs" color="textMuted" mb={1}>De</Text>
              <Input size="sm" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </Box>
            <Box>
              <Text fontSize="xs" color="textMuted" mb={1}>Até</Text>
              <Input size="sm" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </Box>
            <Button size="sm" onClick={load} isLoading={loading}>Atualizar</Button>
            {rows && <Button size="sm" leftIcon={<FiDownload />} variant="outline" onClick={exportCSV}>Exportar CSV</Button>}
          </HStack>
        </CardBody>
      </Card>

      <Card>
        <CardBody p={0}>
          {loading ? (
            <Flex justify="center" p={12}><Spinner color="brand.500" /></Flex>
          ) : (
            <TableContainer>
              <Table size="sm" variant="simple">
                <Thead>
                  <Tr>
                    <Th>Colaborador</Th>
                    <Th>E-mail</Th>
                    <Th isNumeric>Período ({formatDateBR(from)} → {formatDateBR(to)})</Th>
                    <Th isNumeric>Saldo acumulado</Th>
                    <Th></Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {rows && rows.length === 0 && (
                    <Tr><Td colSpan={5} textAlign="center" color="textMuted" py={8}>Sem colaboradores ativos</Td></Tr>
                  )}
                  {rows?.map((r) => (
                    <Tr key={r.user.id}>
                      <Td fontWeight={500}>{r.user.name}</Td>
                      <Td color="textMuted">{r.user.email}</Td>
                      <Td isNumeric fontWeight={600}>{formatHoursDecimal(r.periodApproved)}</Td>
                      <Td isNumeric color={r.accumulatedHistorical < 0 ? 'red.400' : undefined} fontWeight={700}>{formatHoursDecimal(r.accumulatedHistorical)}</Td>
                      <Td>
                        <Button as={RouterLink} to={`/colaborador/${r.user.id}`} size="xs" variant="outline" leftIcon={<FiEye />}>Ver</Button>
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
