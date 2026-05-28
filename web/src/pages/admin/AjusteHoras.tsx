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
  NumberDecrementStepper,
  NumberIncrementStepper,
  NumberInput,
  NumberInputField,
  NumberInputStepper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  useColorModeValue,
  useToast,
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { api, type Client, type User } from '../../api/client';
import { todayISO } from '../../lib/tz';

export function AjusteHoras() {
  const toast = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [userId, setUserId] = useState('');
  const [date, setDate] = useState(todayISO());
  const [hours, setHours] = useState(-3);
  const [description, setDescription] = useState('');
  const [clientId, setClientId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hint = useColorModeValue('ink.600', 'ink.300');

  useEffect(() => {
    Promise.all([api.get('/users'), api.get('/clients')]).then(([u, c]) => {
      const collabs = (u.data.users as User[]).filter((x) => x.active !== false && x.role === 'COLLABORATOR');
      setUsers(collabs);
      if (collabs.length && !userId) setUserId(collabs[0].id);
      setClients((c.data.clients as Client[]).filter((x) => x.active));
    });
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!userId) return setError('Selecione o colaborador');
    if (hours === 0) return setError('Valor de horas não pode ser zero');
    if (description.trim().length < 2) return setError('Descrição obrigatória');
    setLoading(true);
    try {
      await api.post('/entries', {
        type: 'ADJUSTMENT',
        userId,
        date,
        hours,
        description,
        clientId: clientId || null,
      });
      toast({ title: 'Ajuste lançado', status: 'success' });
      setDescription('');
      setHours(-3);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao lançar ajuste');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Stack spacing={6} maxW="2xl">
      <Box>
        <Heading size="lg" letterSpacing="-0.02em">
          Lançar ajuste
        </Heading>
        <Text color="textMuted" mt={1}>
          Ajustes podem ser <Text as="span" fontWeight={600}>positivos</Text> ou <Text as="span" fontWeight={600} color="red.400">negativos</Text>. Já entram como aprovados.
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
                <FormLabel fontSize="sm">Colaborador</FormLabel>
                <Select value={userId} onChange={(e) => setUserId(e.target.value)}>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>{u.name} — {u.email}</option>
                  ))}
                </Select>
              </FormControl>

              <SimpleGrid columns={2} spacing={4}>
                <FormControl isRequired>
                  <FormLabel fontSize="sm">Data</FormLabel>
                  <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </FormControl>

                <FormControl isRequired>
                  <FormLabel fontSize="sm">Horas (use negativo p/ desconto)</FormLabel>
                  <NumberInput value={hours} onChange={(_, v) => setHours(Number.isNaN(v) ? 0 : v)} step={0.25} precision={2}>
                    <NumberInputField />
                    <NumberInputStepper>
                      <NumberIncrementStepper />
                      <NumberDecrementStepper />
                    </NumberInputStepper>
                  </NumberInput>
                  <Text fontSize="xs" color={hint} mt={1}>Ex: -3 para "atraso 3h" • 2.5 para "horas extras"</Text>
                </FormControl>
              </SimpleGrid>

              <FormControl>
                <FormLabel fontSize="sm">Cliente (opcional)</FormLabel>
                <Select value={clientId} onChange={(e) => setClientId(e.target.value)}>
                  <option value="">— Sem cliente —</option>
                  {clients.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
                </Select>
              </FormControl>

              <FormControl isRequired>
                <FormLabel fontSize="sm">Descrição</FormLabel>
                <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder='Ex: "Atraso para chegar na empresa"' />
              </FormControl>

              <Button type="submit" isLoading={loading} size="lg">
                Lançar ajuste
              </Button>
            </Stack>
          </form>
        </CardBody>
      </Card>
    </Stack>
  );
}
