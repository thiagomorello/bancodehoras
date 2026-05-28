import {
  Badge,
  Box,
  Button,
  Card,
  CardBody,
  Flex,
  FormControl,
  FormLabel,
  Heading,
  HStack,
  IconButton,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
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
  useDisclosure,
  useToast,
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi';
import { api, type Client } from '../../api/client';

export function Clientes() {
  const toast = useToast();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Client | null>(null);
  const disc = useDisclosure();

  async function load() {
    setLoading(true);
    try {
      const r = await api.get('/clients');
      setClients(r.data.clients);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openNew() { setEditing(null); disc.onOpen(); }
  function openEdit(c: Client) { setEditing(c); disc.onOpen(); }

  async function onDeactivate(c: Client) {
    if (!confirm(`Desativar "${c.name}"?`)) return;
    try {
      await api.delete(`/clients/${c.id}`);
      toast({ title: 'Cliente desativado', status: 'success' });
      load();
    } catch (e: any) {
      toast({ title: e.response?.data?.error || 'Erro', status: 'error' });
    }
  }

  return (
    <Stack spacing={6}>
      <Flex justify="space-between" align="center" wrap="wrap" gap={3}>
        <Box>
          <Heading size="lg" letterSpacing="-0.02em">Clientes</Heading>
          <Text color="textMuted" mt={1}>Gerencie a lista de clientes para apontamento.</Text>
        </Box>
        <Button leftIcon={<FiPlus />} onClick={openNew}>Novo cliente</Button>
      </Flex>

      <Card>
        <CardBody p={0}>
          {loading ? (
            <Flex justify="center" p={12}><Spinner color="brand.500" /></Flex>
          ) : (
            <TableContainer>
              <Table size="sm" variant="simple">
                <Thead>
                  <Tr>
                    <Th>Nome</Th>
                    <Th>Status</Th>
                    <Th></Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {clients.map((c) => (
                    <Tr key={c.id}>
                      <Td fontWeight={500}>{c.name}</Td>
                      <Td>
                        <Badge colorScheme={c.active ? 'green' : 'gray'} variant="subtle">
                          {c.active ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </Td>
                      <Td>
                        <HStack spacing={1}>
                          <IconButton aria-label="editar" size="xs" variant="ghost" icon={<FiEdit2 />} onClick={() => openEdit(c)} />
                          {c.active && (
                            <IconButton aria-label="desativar" size="xs" variant="ghost" icon={<FiTrash2 />} onClick={() => onDeactivate(c)} />
                          )}
                        </HStack>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </TableContainer>
          )}
        </CardBody>
      </Card>

      <ClientModal isOpen={disc.isOpen} onClose={() => { disc.onClose(); setEditing(null); }} client={editing} onSaved={() => { disc.onClose(); setEditing(null); load(); }} />
    </Stack>
  );
}

function ClientModal({ isOpen, onClose, client, onSaved }: any) {
  const toast = useToast();
  const [name, setName] = useState(client?.name || '');
  const [active, setActive] = useState<boolean>(client?.active ?? true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setName(client?.name || '');
    setActive(client?.active ?? true);
  }, [client]);

  async function save() {
    setLoading(true);
    try {
      if (client) {
        await api.patch(`/clients/${client.id}`, { name, active });
      } else {
        await api.post('/clients', { name });
      }
      toast({ title: 'Salvo', status: 'success' });
      onSaved();
    } catch (e: any) {
      toast({ title: e.response?.data?.error || 'Erro', status: 'error' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>{client ? 'Editar cliente' : 'Novo cliente'}</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <Stack spacing={4}>
            <FormControl isRequired>
              <FormLabel fontSize="sm">Nome</FormLabel>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </FormControl>
            {client && (
              <FormControl>
                <FormLabel fontSize="sm">Status</FormLabel>
                <HStack>
                  <Button size="sm" variant={active ? 'solid' : 'outline'} onClick={() => setActive(true)}>Ativo</Button>
                  <Button size="sm" colorScheme="gray" variant={!active ? 'solid' : 'outline'} onClick={() => setActive(false)}>Inativo</Button>
                </HStack>
              </FormControl>
            )}
          </Stack>
        </ModalBody>
        <ModalFooter>
          <Button mr={3} variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={save} isLoading={loading} isDisabled={name.trim().length < 2}>Salvar</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
