import {
  Alert,
  AlertIcon,
  Box,
  Button,
  Card,
  CardBody,
  Center,
  FormControl,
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

export function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const bg = useColorModeValue('ink.50', 'ink.900');

  if (user) return <Navigate to="/" replace />;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao fazer login');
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
                Entrar
              </Heading>
              <Text color="textMuted" fontSize="sm">
                Acesse o sistema de banco de horas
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
                  <FormLabel fontSize="sm">E-mail</FormLabel>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoFocus
                    autoComplete="email"
                  />
                </FormControl>

                <FormControl isRequired>
                  <FormLabel fontSize="sm">Senha</FormLabel>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                </FormControl>

                <Button type="submit" size="lg" isLoading={loading}>
                  Entrar
                </Button>
              </Stack>
            </form>

            <Box pt={4} borderTopWidth="1px" borderColor="border">
              <Stack spacing={2} align="center">
                <Text fontSize="sm" color="textMuted">
                  Não tem conta?{' '}
                  <ChakraLink as={RouterLink} to="/register" fontWeight={600}>
                    Criar conta
                  </ChakraLink>
                </Text>
                <Text fontSize="xs" color="textMuted">
                  Sessão expira em 2 horas
                </Text>
              </Stack>
            </Box>
          </Stack>
        </CardBody>
      </Card>
    </Center>
  );
}
