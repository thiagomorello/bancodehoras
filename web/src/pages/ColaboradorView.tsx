import {
  Box,
  Card,
  CardBody,
  Center,
  Flex,
  Heading,
  HStack,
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
  useColorMode,
  useColorModeValue,
} from '@chakra-ui/react';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import Chart from 'react-apexcharts';
import { FiActivity, FiClock, FiTrendingDown, FiTrendingUp } from 'react-icons/fi';
import { api, type HourEntry } from '../api/client';
import { EntryStatusBadge } from '../components/EntryStatusBadge';
import { InfoBox } from '../components/InfoBox';
import { formatDateBR, formatHoursDecimal, monthLabelBR } from '../lib/tz';

type Report = {
  user: { id: string; name: string; email: string; role: string };
  balanceAccumulated: number;
  hoursThisMonth: number;
  hoursLastMonth: number;
  monthDelta: number;
  approvedHoursTotal: number;
  pendingHoursTotal: number;
  rejectedHoursTotal: number;
  adjustmentsTotal: number;
  negativeAdjustmentsTotal: number;
  byMonth: { month: string; approved: number; adjustment: number }[];
  byClient: { clientId: string | null; clientName: string; hours: number }[];
  byStatus: { status: 'PENDING' | 'APPROVED' | 'REJECTED'; count: number; hours: number }[];
  recentEntries: HourEntry[];
};

export function ColaboradorView() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const { colorMode } = useColorMode();
  const cardBg = useColorModeValue('white', 'ink.800');
  const cardBorder = useColorModeValue('ink.200', 'ink.700');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api.get(`/reports/collaborator/${id}`).then((r) => setData(r.data)).finally(() => setLoading(false));
  }, [id]);

  const apexBase = useMemo(
    () => ({
      chart: {
        background: 'transparent',
        toolbar: { show: false },
        fontFamily: 'Inter, sans-serif',
        foreColor: colorMode === 'dark' ? '#E5E5E5' : '#1E1E1E',
      },
      theme: { mode: colorMode },
      grid: { borderColor: colorMode === 'dark' ? '#2A2A2A' : '#E5E5E5' },
      tooltip: { theme: colorMode },
      legend: { labels: { colors: colorMode === 'dark' ? '#E5E5E5' : '#1E1E1E' } },
    }),
    [colorMode]
  );

  if (loading)
    return (
      <Center h="50vh"><Spinner color="brand.500" size="xl" thickness="3px" /></Center>
    );
  if (!data) return <Text>Colaborador não encontrado.</Text>;

  const byMonthOptions: any = {
    ...apexBase,
    chart: { ...apexBase.chart, type: 'bar', stacked: true },
    xaxis: { categories: data.byMonth.map((m) => monthLabelBR(m.month)) },
    yaxis: { labels: { formatter: (v: number) => `${v.toFixed(1)}h` } },
    plotOptions: { bar: { columnWidth: '45%', borderRadius: 4 } },
    colors: ['#FFD60A', '#22C55E', '#EF4444'],
    dataLabels: { enabled: false },
    legend: { ...apexBase.legend, position: 'top' },
  };

  const positiveAdj = data.byMonth.map((m) => Math.max(0, m.adjustment));
  const negativeAdj = data.byMonth.map((m) => Math.min(0, m.adjustment));

  const byMonthSeries = [
    { name: 'Aprovado regular', data: data.byMonth.map((m) => m.approved) },
    { name: 'Ajuste +', data: positiveAdj },
    { name: 'Ajuste −', data: negativeAdj },
  ];

  const byClientOptions: any = {
    ...apexBase,
    chart: { ...apexBase.chart, type: 'donut' },
    labels: data.byClient.map((c) => c.clientName),
    colors: ['#FFD60A', '#FFC300', '#FADB5F', '#FCE588', '#A88200', '#737373', '#525252', '#2A2A2A', '#94A3B8'],
    dataLabels: { enabled: false },
    legend: { ...apexBase.legend, position: 'bottom' },
    plotOptions: {
      pie: {
        donut: {
          size: '65%',
          labels: {
            show: true,
            total: { show: true, label: 'Total', formatter: () => formatHoursDecimal(data.approvedHoursTotal) },
          },
        },
      },
    },
  };

  const statusColorMap: Record<string, string> = {
    APPROVED: '#22C55E',
    PENDING: '#FBBF24',
    REJECTED: '#EF4444',
  };
  const statusLabel: Record<string, string> = {
    APPROVED: 'Aprovado',
    PENDING: 'Pendente',
    REJECTED: 'Reprovado',
  };

  const byStatusOptions: any = {
    ...apexBase,
    chart: { ...apexBase.chart, type: 'donut' },
    labels: data.byStatus.map((s) => statusLabel[s.status]),
    colors: data.byStatus.map((s) => statusColorMap[s.status]),
    legend: { ...apexBase.legend, position: 'bottom' },
    dataLabels: { enabled: false },
    plotOptions: { pie: { donut: { size: '65%' } } },
  };

  return (
    <Stack spacing={6}>
      <Flex justify="space-between" align="center" wrap="wrap" gap={3}>
        <Box>
          <Heading size="lg" letterSpacing="-0.02em">{data.user.name}</Heading>
          <Text color="textMuted">{data.user.email} • {data.user.role === 'ADMIN' ? 'Administrador' : 'Colaborador'}</Text>
        </Box>
      </Flex>

      <SimpleGrid columns={{ base: 1, md: 2, xl: 4 }} spacing={4}>
        <InfoBox
          label="Saldo Acumulado"
          accent={data.balanceAccumulated >= 0 ? 'brand' : 'red'}
          value={formatHoursDecimal(data.balanceAccumulated)}
          helper="Histórico total (aprovado + ajustes)"
          icon={<Box as={data.balanceAccumulated >= 0 ? FiTrendingUp : FiTrendingDown} color="textMuted" />}
        />
        <InfoBox
          label="Este mês"
          accent="green"
          value={formatHoursDecimal(data.hoursThisMonth)}
          helper={`vs mês anterior: ${data.monthDelta >= 0 ? '+' : ''}${data.monthDelta.toFixed(2)}h`}
        />
        <InfoBox
          label="Pendentes"
          accent="orange"
          value={formatHoursDecimal(data.pendingHoursTotal)}
          helper="Aguardando aprovação"
          icon={<Box as={FiClock} color="textMuted" />}
        />
        <InfoBox
          label="Ajustes negativos"
          accent="red"
          value={formatHoursDecimal(data.negativeAdjustmentsTotal)}
          helper="Descontos aplicados pelo admin"
          icon={<Box as={FiActivity} color="textMuted" />}
        />
      </SimpleGrid>

      <SimpleGrid columns={{ base: 1, xl: 3 }} spacing={4}>
        <Card gridColumn={{ xl: 'span 2' }} bg={cardBg} borderWidth="1px" borderColor={cardBorder}>
          <CardBody>
            <Heading size="sm" mb={4} color="textMuted" textTransform="uppercase" letterSpacing="0.1em">
              Horas por mês (últimos 6)
            </Heading>
            <Box>
              <Chart options={byMonthOptions} series={byMonthSeries} type="bar" height={300} />
            </Box>
          </CardBody>
        </Card>

        <Card bg={cardBg} borderWidth="1px" borderColor={cardBorder}>
          <CardBody>
            <Heading size="sm" mb={4} color="textMuted" textTransform="uppercase" letterSpacing="0.1em">
              Por cliente
            </Heading>
            {data.byClient.length > 0 ? (
              <Chart options={byClientOptions} series={data.byClient.map((c) => Math.abs(c.hours))} type="donut" height={300} />
            ) : (
              <Center h="300px"><Text color="textMuted">Sem dados</Text></Center>
            )}
          </CardBody>
        </Card>
      </SimpleGrid>

      <SimpleGrid columns={{ base: 1, xl: 3 }} spacing={4}>
        <Card bg={cardBg} borderWidth="1px" borderColor={cardBorder}>
          <CardBody>
            <Heading size="sm" mb={4} color="textMuted" textTransform="uppercase" letterSpacing="0.1em">
              Por status
            </Heading>
            {data.byStatus.length > 0 ? (
              <Chart options={byStatusOptions} series={data.byStatus.map((s) => s.count)} type="donut" height={300} />
            ) : (
              <Center h="300px"><Text color="textMuted">Sem dados</Text></Center>
            )}
          </CardBody>
        </Card>

        <Card gridColumn={{ xl: 'span 2' }} bg={cardBg} borderWidth="1px" borderColor={cardBorder}>
          <CardBody p={0}>
            <Box p={5} pb={3}>
              <Heading size="sm" color="textMuted" textTransform="uppercase" letterSpacing="0.1em">
                Últimos lançamentos
              </Heading>
            </Box>
            <TableContainer>
              <Table size="sm" variant="simple">
                <Thead>
                  <Tr>
                    <Th>Data</Th>
                    <Th>Cliente</Th>
                    <Th isNumeric>Horas</Th>
                    <Th>Status</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {data.recentEntries.length === 0 && (
                    <Tr><Td colSpan={4} textAlign="center" color="textMuted" py={6}>Sem lançamentos</Td></Tr>
                  )}
                  {data.recentEntries.map((e) => (
                    <Tr key={e.id}>
                      <Td>{formatDateBR(e.date)}</Td>
                      <Td>{e.client?.name || (e.description ? <Text as="span" color="textMuted">{e.description}</Text> : '—')}</Td>
                      <Td isNumeric color={e.hours < 0 ? 'red.400' : undefined} fontWeight={600}>
                        {formatHoursDecimal(e.hours)}
                      </Td>
                      <Td><EntryStatusBadge status={e.status} /></Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </TableContainer>
          </CardBody>
        </Card>
      </SimpleGrid>
    </Stack>
  );
}
