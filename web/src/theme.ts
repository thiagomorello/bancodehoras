import { extendTheme, type ThemeConfig } from '@chakra-ui/react';

const config: ThemeConfig = {
  initialColorMode: 'dark',
  useSystemColorMode: false,
};

export const theme = extendTheme({
  config,
  colors: {
    brand: {
      50: '#FFFBEA',
      100: '#FFF3C4',
      200: '#FCE588',
      300: '#FADB5F',
      400: '#FFD60A',
      500: '#FFD60A',
      600: '#FFC300',
      700: '#E0A800',
      800: '#A88200',
      900: '#5E4A00',
    },
    ink: {
      50: '#FAFAFA',
      100: '#F5F5F5',
      200: '#E5E5E5',
      300: '#D4D4D4',
      400: '#A3A3A3',
      500: '#737373',
      600: '#525252',
      700: '#2A2A2A',
      800: '#1E1E1E',
      900: '#121212',
      950: '#0A0A0A',
    },
  },
  fonts: {
    heading: `'Inter', system-ui, sans-serif`,
    body: `'Inter', system-ui, sans-serif`,
  },
  styles: {
    global: (props: { colorMode: 'light' | 'dark' }) => ({
      body: {
        bg: props.colorMode === 'dark' ? 'ink.900' : 'ink.50',
        color: props.colorMode === 'dark' ? 'ink.50' : 'ink.900',
      },
      'html, body, #root': { height: '100%' },
    }),
  },
  semanticTokens: {
    colors: {
      surface: { default: 'white', _dark: 'ink.800' },
      surfaceMuted: { default: 'ink.100', _dark: 'ink.700' },
      border: { default: 'ink.200', _dark: 'ink.700' },
      textMuted: { default: 'ink.500', _dark: 'ink.400' },
    },
  },
  components: {
    Button: {
      defaultProps: { colorScheme: 'brand' },
      baseStyle: { fontWeight: 600 },
      variants: {
        solid: (props: { colorMode: 'light' | 'dark' }) => ({
          bg: 'brand.500',
          color: 'ink.950',
          _hover: { bg: 'brand.600' },
          _active: { bg: 'brand.700' },
        }),
        outline: {
          borderColor: 'border',
        },
      },
    },
    Card: {
      baseStyle: {
        container: {
          bg: 'surface',
          borderWidth: '1px',
          borderColor: 'border',
        },
      },
    },
    Badge: {
      baseStyle: { textTransform: 'none', fontWeight: 600 },
    },
    Table: {
      variants: {
        simple: {
          th: { borderColor: 'border', color: 'textMuted' },
          td: { borderColor: 'border' },
        },
      },
    },
  },
});
