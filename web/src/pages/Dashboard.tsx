import { Box, Heading, HStack, SimpleGrid, Stack, Text, useColorModeValue } from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { FiClock, FiFileText, FiPlusCircle, FiTrendingUp } from 'react-icons/fi';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { InfoBox } from '../components/InfoBox';
import { formatHoursDecimal } from '../lib/tz';

export function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const cardBg = useColorModeValue('white', 'ink.800');
  const cardBorder = useColorModeValue('ink.200', 'ink.700');

  useEffect(() => {
    if (!user) return;
    if (user.role === 'COLLABORATOR') {
      api.get(`/reports/collaborator/${user.id}`).then((r) => setStats(r.data)).catch(() => {});
    } else {
      api.get('/entries', { params: { status: 'PENDING' } }).then((r) => setPendingCount(r.data.entries.length));
    }
  }, [user]);

  return (
    <Stack spacing={8}>
      <Stack spacing={1}>
        <Heading size="lg" letterSpacing="-0.02em">
          Olá, {user?.name.split(' ')[0]} 👋
        </Heading>
        <Text color="textMuted">
          {user?.role === 'ADMIN' ? 'Painel administrativo' : 'Seu banco de horas em um piscar de olhos'}
        </Text>
      </Stack>

      {user?.role === 'COLLABORATOR' && stats && (
        <SimpleGrid columns={{ base: 1, md: 2, xl: 4 }} spacing={4}>
          <InfoBox
            label="Saldo acumulado"
            accent={stats.balanceAccumulated >= 0 ? 'brand' : 'red'}
            value={formatHoursDecimal(stats.balanceAccumulated)}
            icon={<Box as={FiTrendingUp} color="textMuted" />}
          />
          <InfoBox
            label="Este mês"
            accent="green"
            value={formatHoursDecimal(stats.hoursThisMonth)}
            helper={`vs mês anterior: ${stats.monthDelta >= 0 ? '+' : ''}${stats.monthDelta.toFixed(2)}h`}
          />
          <InfoBox label="Pendentes" accent="orange" value={formatHoursDecimal(stats.pendingHoursTotal)} icon={<Box as={FiClock} color="textMuted" />} />
          <InfoBox label="Ajustes negativos" accent="red" value={formatHoursDecimal(stats.negativeAdjustmentsTotal)} />
        </SimpleGrid>
      )}

      {user?.role === 'ADMIN' && (
        <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4}>
          <InfoBox
            label="Lançamentos pendentes"
            accent="orange"
            value={pendingCount ?? '–'}
            helper={pendingCount && pendingCount > 0 ? 'Aguardando sua revisão' : 'Sem pendências 🎉'}
            icon={<Box as={FiFileText} color="textMuted" />}
          />
        </SimpleGrid>
      )}

      <Box>
        <Heading size="sm" mb={3} color="textMuted" textTransform="uppercase" letterSpacing="0.1em">
          Atalhos
        </Heading>
        <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4}>
          <ShortcutCard to="/lancamentos/novo" icon={FiPlusCircle} title="Novo lançamento" desc="Registre suas horas trabalhadas" bg={cardBg} border={cardBorder} />
          <ShortcutCard to="/lancamentos" icon={FiClock} title="Meus lançamentos" desc="Veja o histórico e status" bg={cardBg} border={cardBorder} />
          {user?.role === 'COLLABORATOR' && (
            <ShortcutCard to={`/colaborador/${user.id}`} icon={FiTrendingUp} title="Minha visão" desc="Infoboxes e gráficos detalhados" bg={cardBg} border={cardBorder} />
          )}
          {user?.role === 'ADMIN' && (
            <>
              <ShortcutCard to="/admin/aprovacoes" icon={FiFileText} title="Aprovações" desc="Revisar lançamentos pendentes" bg={cardBg} border={cardBorder} />
              <ShortcutCard to="/relatorios/resumido" icon={FiTrendingUp} title="Relatório geral" desc="Saldo de todos os colaboradores" bg={cardBg} border={cardBorder} />
            </>
          )}
        </SimpleGrid>
      </Box>
    </Stack>
  );
}

function ShortcutCard({ to, icon, title, desc, bg, border }: any) {
  return (
    <RouterLink to={to}>
      <Box bg={bg} borderWidth="1px" borderColor={border} borderRadius="xl" p={5} _hover={{ borderColor: 'brand.500', transform: 'translateY(-2px)' }} transition="all .15s">
        <HStack spacing={3} align="start">
          <Box as={icon} boxSize={6} color="brand.500" mt={0.5} />
          <Box>
            <Text fontWeight={700}>{title}</Text>
            <Text color="textMuted" fontSize="sm">
              {desc}
            </Text>
          </Box>
        </HStack>
      </Box>
    </RouterLink>
  );
}
