import {
  Box,
  Button,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerOverlay,
  Flex,
  HStack,
  Icon,
  IconButton,
  Text,
  useColorMode,
  useColorModeValue,
  useDisclosure,
  VStack,
} from '@chakra-ui/react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  FiBarChart2,
  FiClock,
  FiFileText,
  FiHome,
  FiLogOut,
  FiMenu,
  FiMoon,
  FiPlusCircle,
  FiSettings,
  FiSliders,
  FiSun,
  FiUser,
  FiUsers,
} from 'react-icons/fi';
import { useAuth } from '../auth/AuthContext';
import { Logo } from './Logo';

type Item = { to: string; label: string; icon: any; admin?: boolean; end?: boolean };

const items: Item[] = [
  { to: '/', label: 'Dashboard', icon: FiHome, end: true },
  { to: '/lancamentos', label: 'Lançamentos', icon: FiClock },
  { to: '/lancamentos/novo', label: 'Novo lançamento', icon: FiPlusCircle },
  { to: '/admin/aprovacoes', label: 'Aprovações', icon: FiFileText, admin: true },
  { to: '/admin/ajuste', label: 'Lançar ajuste', icon: FiSliders, admin: true },
  { to: '/admin/clientes', label: 'Clientes', icon: FiSettings, admin: true },
  { to: '/admin/usuarios', label: 'Usuários', icon: FiUsers, admin: true },
  { to: '/relatorios/detalhado', label: 'Relatório detalhado', icon: FiBarChart2 },
  { to: '/relatorios/resumido', label: 'Relatório resumido', icon: FiBarChart2, admin: true },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const activeBg = useColorModeValue('brand.500', 'brand.500');
  const activeColor = useColorModeValue('ink.950', 'ink.950');
  const idleColor = useColorModeValue('ink.700', 'ink.200');
  const hoverBg = useColorModeValue('ink.100', 'ink.700');

  const visibleItems = items.filter((i) => !i.admin || user?.role === 'ADMIN');

  return (
    <Flex direction="column" h="full" px={4} py={5}>
      <Box px={2} mb={6}>
        <Logo size="md" />
      </Box>

      <VStack align="stretch" spacing={1} flex={1}>
        {visibleItems.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} onClick={onNavigate} style={{ textDecoration: 'none' }}>
            {({ isActive }) => (
              <HStack
                px={3}
                py={2.5}
                borderRadius="md"
                bg={isActive ? activeBg : 'transparent'}
                color={isActive ? activeColor : idleColor}
                _hover={!isActive ? { bg: hoverBg } : {}}
                fontWeight={isActive ? 700 : 500}
                fontSize="sm"
                transition="all .15s"
              >
                <Icon as={item.icon} boxSize={4} />
                <Text>{item.label}</Text>
              </HStack>
            )}
          </NavLink>
        ))}
      </VStack>

      <VStack align="stretch" spacing={1} mt={4} pt={4} borderTopWidth="1px" borderColor="border">
        <HStack px={3} py={2} fontSize="sm">
          <Icon as={FiUser} color="textMuted" />
          <Box flex={1} minW={0}>
            <Text fontWeight={600} noOfLines={1}>
              {user?.name}
            </Text>
            <Text color="textMuted" fontSize="xs" noOfLines={1}>
              {user?.role === 'ADMIN' ? 'Administrador' : 'Colaborador'}
            </Text>
          </Box>
        </HStack>
        <Button
          leftIcon={<FiLogOut />}
          variant="ghost"
          size="sm"
          justifyContent="flex-start"
          onClick={async () => {
            await logout();
            navigate('/login');
          }}
        >
          Sair
        </Button>
      </VStack>
    </Flex>
  );
}

export function Layout() {
  const { colorMode, toggleColorMode } = useColorMode();
  const sidebarBg = useColorModeValue('white', 'ink.800');
  const sidebarBorder = useColorModeValue('ink.200', 'ink.700');
  const { isOpen, onOpen, onClose } = useDisclosure();

  return (
    <Flex minH="100vh">
      {/* sidebar fixa em md+ */}
      <Box
        as="aside"
        w="260px"
        bg={sidebarBg}
        borderRightWidth="1px"
        borderColor={sidebarBorder}
        display={{ base: 'none', md: 'block' }}
        position="sticky"
        top={0}
        h="100vh"
      >
        <SidebarContent />
      </Box>

      {/* Drawer para mobile */}
      <Drawer placement="left" isOpen={isOpen} onClose={onClose}>
        <DrawerOverlay />
        <DrawerContent bg={sidebarBg}>
          <DrawerBody p={0}>
            <SidebarContent onNavigate={onClose} />
          </DrawerBody>
        </DrawerContent>
      </Drawer>

      <Flex direction="column" flex={1} minW={0}>
        <Flex
          as="header"
          h="64px"
          px={{ base: 4, md: 8 }}
          align="center"
          justify="space-between"
          borderBottomWidth="1px"
          borderColor="border"
          bg={sidebarBg}
          position="sticky"
          top={0}
          zIndex={10}
        >
          <HStack spacing={3}>
            <IconButton
              aria-label="abrir menu"
              icon={<FiMenu />}
              variant="ghost"
              display={{ base: 'inline-flex', md: 'none' }}
              onClick={onOpen}
            />
            <Box display={{ base: 'block', md: 'none' }}>
              <Logo size="sm" />
            </Box>
          </HStack>
          <IconButton
            aria-label="alternar tema"
            icon={colorMode === 'dark' ? <FiSun /> : <FiMoon />}
            onClick={toggleColorMode}
            variant="ghost"
          />
        </Flex>

        <Box as="main" flex={1} p={{ base: 4, md: 8 }}>
          <Outlet />
        </Box>
      </Flex>
    </Flex>
  );
}
