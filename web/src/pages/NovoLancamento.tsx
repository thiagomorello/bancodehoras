import {
  Alert,
  AlertIcon,
  Box,
  Button,
  Card,
  CardBody,
  FormControl,
  FormLabel,
  Heading,
  Input,
  Select,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, type Client } from '../api/client';
import { todayISO } from '../lib/tz';

export function NovoLancamento() {
  const navigate = useNavigate();
  const [clients, setClients] = useState<Client[]>([]);
  const [date, setDate] = useState(todayISO());
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('17:00');
  const [clientId, setClientId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/clients').then((r) => {
      const active = (r.data.clients as Client[]).filter((c) => c.active);
      setClients(active);
      if (active.length && !clientId) setClientId(active[0].id);
    });
  }, []);

  const calculatedHours = useMemo(() => {
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);
    if ([sh, sm, eh, em].some(Number.isNaN)) return 0;
    const diff = eh * 60 + em - (sh * 60 + sm);
    return diff / 60;
  }, [startTime, endTime]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!clientId) return setError('Selecione um cliente');
    if (calculatedHours <= 0) return setError('Horário final deve ser maior que o inicial');
    setLoading(true);
    try {
      await api.post('/entries', { date, startTime, endTime, clientId });
      navigate('/lancamentos');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao criar lançamento');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Stack spacing={6} maxW="xl">
      <Box>
        <Heading size="lg" letterSpacing="-0.02em">
          Novo lançamento
        </Heading>
        <Text color="textMuted" mt={1}>
          Registre suas horas trabalhadas. O administrador irá aprovar.
        </Text>
      </Box>

      <Card>
        <CardBody>
          <form onSubmit={onSubmit}>
            <Stack spacing={4}>
              {error && (
                <Alert status="error" borderRadius="md">
                  <AlertIcon />
                  {error}
                </Alert>
              )}

              <FormControl isRequired>
                <FormLabel fontSize="sm">Data</FormLabel>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} max={todayISO()} />
              </FormControl>

              <SimpleGrid columns={2} spacing={4}>
                <FormControl isRequired>
                  <FormLabel fontSize="sm">Entrada</FormLabel>
                  <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
                </FormControl>
                <FormControl isRequired>
                  <FormLabel fontSize="sm">Saída</FormLabel>
                  <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
                </FormControl>
              </SimpleGrid>

              <FormControl isRequired>
                <FormLabel fontSize="sm">Cliente</FormLabel>
                <Select value={clientId} onChange={(e) => setClientId(e.target.value)}>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </FormControl>

              <Box borderWidth="1px" borderColor="border" borderRadius="md" p={3} bg="surfaceMuted">
                <Text fontSize="sm" color="textMuted">
                  Total calculado
                </Text>
                <Text fontSize="2xl" fontWeight={700} color={calculatedHours > 0 ? 'brand.500' : 'red.400'}>
                  {calculatedHours.toFixed(2)}h
                </Text>
              </Box>

              <Button type="submit" isLoading={loading} size="lg">
                Enviar para aprovação
              </Button>
            </Stack>
          </form>
        </CardBody>
      </Card>
    </Stack>
  );
}
