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
  useDisclosure,
  useToast,
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { FiEdit2, FiEye, FiPlus, FiTrash2 } from 'react-icons/fi';
import { api, type User } from '../../api/client';

type FullUser = User & { active: boolean };

export function Usuarios() {
  const toast = useToast();
  const [users, setUsers] = useState<FullUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<FullUser | null>(null);
  const disc = useDisclosure();

  async function load() {
    setLoading(true);
    try {
      const r = await api.get('/users');
      setUsers(r.data.users);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function openNew() { setEditing(null); disc.onOpen(); }
  function openEdit(u: FullUser) { setEditing(u); disc.onOpen(); }

  async function onDeactivate(u: FullUser) {
    if (!confirm(`Desativar "${u.name}"?`)) return;
    try {
      await api.delete(`/users/${u.id}`);
      toast({ title: 'Usuário desativado', status: 'success' });
      load();
    } catch (e: any) {
      toast({ title: e.response?.data?.error || 'Erro', status: 'error' });
    }
  }

  return (
    <Stack spacing={6}>
      <Flex justify="space-between" align="center" wrap="wrap" gap={3}>
        <Box>
          <Heading size="lg" letterSpacing="-0.02em">Usuários</Heading>
          <Text color="textMuted" mt={1}>Cadastre administradores e colaboradores.</Text>
        </Box>
        <Button leftIcon={<FiPlus />} onClick={openNew}>Novo usuário</Button>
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
                    <Th>E-mail</Th>
                    <Th>Papel</Th>
                    <Th>Status</Th>
                    <Th></Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {users.map((u) => (
                    <Tr key={u.id}>
                      <Td fontWeight={500}>{u.name}</Td>
                      <Td>{u.email}</Td>
                      <Td>
                        <Badge colorScheme={u.role === 'ADMIN' ? 'yellow' : 'gray'} variant="subtle">
                          {u.role === 'ADMIN' ? 'Admin' : 'Colaborador'}
                        </Badge>
                      </Td>
                      <Td>
                        <Badge colorScheme={u.active ? 'green' : 'gray'} variant="subtle">
                          {u.active ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </Td>
                      <Td>
                        <HStack spacing={1}>
                          <IconButton as={RouterLink} to={`/colaborador/${u.id}`} aria-label="ver" size="xs" variant="ghost" icon={<FiEye />} />
                          <IconButton aria-label="editar" size="xs" variant="ghost" icon={<FiEdit2 />} onClick={() => openEdit(u)} />
                          {u.active && (
                            <IconButton aria-label="desativar" size="xs" variant="ghost" icon={<FiTrash2 />} onClick={() => onDeactivate(u)} />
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

      <UserModal isOpen={disc.isOpen} onClose={() => { disc.onClose(); setEditing(null); }} user={editing} onSaved={() => { disc.onClose(); setEditing(null); load(); }} />
    </Stack>
  );
}

function UserModal({ isOpen, onClose, user, onSaved }: any) {
  const toast = useToast();
  const isEdit = !!user;
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [role, setRole] = useState<'ADMIN' | 'COLLABORATOR'>(user?.role || 'COLLABORATOR');
  const [active, setActive] = useState<boolean>(user?.active ?? true);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    setEmail(user?.email || '');
    setRole(user?.role || 'COLLABORATOR');
    setActive(user?.active ?? true);
    setPassword('');
  }, [user]);

  async function save() {
    setLoading(true);
    try {
      if (isEdit) {
        const payload: any = { name, email, role, active };
        if (password) payload.password = password;
        await api.patch(`/users/${user.id}`, payload);
      } else {
        if (!password) throw new Error('Senha obrigatória');
        await api.post('/users', { name, email, role, password });
      }
      toast({ title: 'Salvo', status: 'success' });
      onSaved();
    } catch (e: any) {
      toast({ title: e.response?.data?.error || e.message || 'Erro', status: 'error' });
    } finally {
      setLoading(false);
    }
  }

  const valid = name.trim().length >= 2 && /\S+@\S+\.\S+/.test(email) && (isEdit || password.length >= 6);

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>{isEdit ? 'Editar usuário' : 'Novo usuário'}</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <Stack spacing={4}>
            <FormControl isRequired>
              <FormLabel fontSize="sm">Nome</FormLabel>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </FormControl>
            <FormControl isRequired>
              <FormLabel fontSize="sm">E-mail</FormLabel>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </FormControl>
            <FormControl>
              <FormLabel fontSize="sm">Papel</FormLabel>
              <Select value={role} onChange={(e) => setRole(e.target.value as any)}>
                <option value="COLLABORATOR">Colaborador</option>
                <option value="ADMIN">Administrador</option>
              </Select>
            </FormControl>
            <FormControl isRequired={!isEdit}>
              <FormLabel fontSize="sm">{isEdit ? 'Nova senha (deixe vazio p/ manter)' : 'Senha'}</FormLabel>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </FormControl>
            {isEdit && (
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
          <Button onClick={save} isLoading={loading} isDisabled={!valid}>Salvar</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
