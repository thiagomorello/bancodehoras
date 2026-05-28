import {
  Box,
  Button,
  Card,
  CardBody,
  Flex,
  FormControl,
  FormLabel,
  Heading,
  HStack,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  SimpleGrid,
  Spinner,
  Stack,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Textarea,
  Th,
  Thead,
  Tr,
  useDisclosure,
  useToast,
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { api, type HourEntry } from '../../api/client';
import { EntryStatusBadge } from '../../components/EntryStatusBadge';
import { formatDateBR, formatHoursDecimal } from '../../lib/tz';

export function Aprovacoes() {
  const toast = useToast();
  const [entries, setEntries] = useState<HourEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<HourEntry | null>(null);
  const [rejecting, setRejecting] = useState<HourEntry | null>(null);
  const editDisc = useDisclosure();
  const rejectDisc = useDisclosure();

  async function load() {
    setLoading(true);
    try {
      const r = await api.get('/entries', { params: { status: 'PENDING' } });
      setEntries(r.data.entries);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function approve(e: HourEntry) {
    try {
      await api.post(`/entries/${e.id}/approve`);
      toast({ title: 'Aprovado', status: 'success', duration: 2000 });
      load();
    } catch (err: any) {
      toast({ title: err.response?.data?.error || 'Erro', status: 'error' });
    }
  }

  function openEdit(e: HourEntry) {
    setEditing(e);
    editDisc.onOpen();
  }

  function openReject(e: HourEntry) {
    setRejecting(e);
    rejectDisc.onOpen();
  }

  return (
    <Stack spacing={6}>
      <Box>
        <Heading size="lg" letterSpacing="-0.02em">
          Aprovações pendentes
        </Heading>
        <Text color="textMuted" mt={1}>
          Revise, edite ou reprove lançamentos enviados pelos colaboradores.
        </Text>
      </Box>

      <Card>
        <CardBody p={0}>
          {loading ? (
            <Flex justify="center" p={12}><Spinner color="brand.500" /></Flex>
          ) : entries.length === 0 ? (
            <Box p={12} textAlign="center">
              <Text fontSize="lg">Tudo em dia 🎉</Text>
              <Text color="textMuted" fontSize="sm">Nenhum lançamento aguardando aprovação.</Text>
            </Box>
          ) : (
            <TableContainer>
              <Table size="sm" variant="simple">
                <Thead>
                  <Tr>
                    <Th>Data</Th>
                    <Th>Colaborador</Th>
                    <Th>Cliente</Th>
                    <Th>Período</Th>
                    <Th isNumeric>Horas</Th>
                    <Th>Status</Th>
                    <Th>Ações</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {entries.map((e) => (
                    <Tr key={e.id}>
                      <Td>{formatDateBR(e.date)}</Td>
                      <Td>{e.user?.name}</Td>
                      <Td>{e.client?.name || '—'}</Td>
                      <Td>{e.startTime} → {e.endTime}</Td>
                      <Td isNumeric fontWeight={600}>{formatHoursDecimal(e.hours)}</Td>
                      <Td><EntryStatusBadge status={e.status} /></Td>
                      <Td>
                        <HStack spacing={1}>
                          <Button size="xs" colorScheme="green" onClick={() => approve(e)}>Aprovar</Button>
                          <Button size="xs" variant="outline" onClick={() => openEdit(e)}>Editar</Button>
                          <Button size="xs" colorScheme="red" variant="outline" onClick={() => openReject(e)}>Reprovar</Button>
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

      {editing && (
        <EditModal
          entry={editing}
          isOpen={editDisc.isOpen}
          onClose={() => { editDisc.onClose(); setEditing(null); }}
          onSaved={() => { editDisc.onClose(); setEditing(null); load(); }}
        />
      )}

      {rejecting && (
        <RejectModal
          entry={rejecting}
          isOpen={rejectDisc.isOpen}
          onClose={() => { rejectDisc.onClose(); setRejecting(null); }}
          onSaved={() => { rejectDisc.onClose(); setRejecting(null); load(); }}
        />
      )}
    </Stack>
  );
}

function EditModal({ entry, isOpen, onClose, onSaved }: any) {
  const toast = useToast();
  const [date, setDate] = useState(entry.date);
  const [startTime, setStartTime] = useState(entry.startTime || '');
  const [endTime, setEndTime] = useState(entry.endTime || '');
  const [loading, setLoading] = useState(false);

  async function onSave() {
    setLoading(true);
    try {
      await api.post(`/entries/${entry.id}/approve`, { date, startTime, endTime });
      toast({ title: 'Editado e aprovado', status: 'success' });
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
        <ModalHeader>Editar e aprovar</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <Stack spacing={4}>
            <FormControl>
              <FormLabel fontSize="sm">Data</FormLabel>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </FormControl>
            <SimpleGrid columns={2} spacing={3}>
              <FormControl>
                <FormLabel fontSize="sm">Entrada</FormLabel>
                <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
              </FormControl>
              <FormControl>
                <FormLabel fontSize="sm">Saída</FormLabel>
                <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
              </FormControl>
            </SimpleGrid>
          </Stack>
        </ModalBody>
        <ModalFooter>
          <Button mr={3} variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={onSave} isLoading={loading}>Salvar e aprovar</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

function RejectModal({ entry, isOpen, onClose, onSaved }: any) {
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSave() {
    if (reason.trim().length < 2) return;
    setLoading(true);
    try {
      await api.post(`/entries/${entry.id}/reject`, { rejectionReason: reason });
      toast({ title: 'Reprovado', status: 'info' });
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
        <ModalHeader>Reprovar lançamento</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <FormControl>
            <FormLabel fontSize="sm">Motivo</FormLabel>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Explique o motivo da reprovação" />
          </FormControl>
        </ModalBody>
        <ModalFooter>
          <Button mr={3} variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button colorScheme="red" onClick={onSave} isLoading={loading} isDisabled={reason.trim().length < 2}>Reprovar</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
