import {
  Alert,
  AlertIcon,
  Box,
  Button,
  Card,
  CardBody,
  Center,
  FormControl,
  FormHelperText,
  FormLabel,
  Heading,
  Input,
  Link as ChakraLink,
  Stack,
  Text,
  useColorModeValue,
} from '@chakra-ui/react';
import { useState } from 'react';
import { Link as RouterLink, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Logo } from '../components/Logo';

export function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const bg = useColorModeValue('ink.50', 'ink.900');

  if (user) return <Navigate to="/" replace />;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError('As senhas não conferem');
      return;
    }
    if (password.length < 6) {
      setError('Senha deve ter no mínimo 6 caracteres');
      return;
    }

    setLoading(true);
    try {
      await register(name, email, password);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao registrar');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Center minH="100vh" bg={bg} px={4}>
      <Card maxW="md" w="full" borderWidth="1px" borderColor="border">
        <CardBody p={{ base: 6, md: 8 }}>
          <Stack spacing={6}>
            <Stack spacing={2}>
              <Logo size="lg" />
              <Heading size="md" fontWeight={700} letterSpacing="-0.02em">
                Criar conta
              </Heading>
              <Text color="textMuted" fontSize="sm">
                Cadastre-se para acessar o sistema. O primeiro usuário registrado vira administrador.
              </Text>
            </Stack>

            <form onSubmit={onSubmit}>
              <Stack spacing={4}>
                {error && (
                  <Alert status="error" borderRadius="md">
                    <AlertIcon />
                    {error}
                  </Alert>
                )}

                <FormControl isRequired>
                  <FormLabel fontSize="sm">Nome</FormLabel>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoFocus
                    autoComplete="name"
                  />
                </FormControl>

                <FormControl isRequired>
                  <FormLabel fontSize="sm">E-mail</FormLabel>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                  />
                </FormControl>

                <FormControl isRequired>
                  <FormLabel fontSize="sm">Senha</FormLabel>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                  <FormHelperText fontSize="xs">Mínimo de 6 caracteres.</FormHelperText>
                </FormControl>

                <FormControl isRequired>
                  <FormLabel fontSize="sm">Confirmar senha</FormLabel>
                  <Input
                    type="password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    autoComplete="new-password"
                  />
                </FormControl>

                <Button type="submit" size="lg" isLoading={loading}>
                  Criar conta
                </Button>
              </Stack>
            </form>

            <Box pt={4} borderTopWidth="1px" borderColor="border">
              <Text fontSize="sm" textAlign="center" color="textMuted">
                Já tem conta?{' '}
                <ChakraLink as={RouterLink} to="/login" fontWeight={600}>
                  Entrar
                </ChakraLink>
              </Text>
            </Box>
          </Stack>
        </CardBody>
      </Card>
    </Center>
  );
}
