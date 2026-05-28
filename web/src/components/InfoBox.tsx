import { Box, HStack, Stat, StatHelpText, StatLabel, StatNumber, useColorModeValue } from '@chakra-ui/react';
import type { ReactNode } from 'react';

type Props = {
  label: string;
  value: ReactNode;
  helper?: ReactNode;
  accent?: 'brand' | 'green' | 'orange' | 'red' | 'gray';
  icon?: ReactNode;
};

const accents = {
  brand: 'brand.500',
  green: 'green.400',
  orange: 'orange.400',
  red: 'red.400',
  gray: 'gray.400',
};

export function InfoBox({ label, value, helper, accent = 'brand', icon }: Props) {
  const bg = useColorModeValue('white', 'ink.800');
  const borderColor = useColorModeValue('ink.200', 'ink.700');

  return (
    <Box bg={bg} borderWidth="1px" borderColor={borderColor} borderRadius="xl" p={5} position="relative" overflow="hidden">
      <Box position="absolute" top={0} left={0} bottom={0} w="4px" bg={accents[accent]} />
      <Stat pl={2}>
        <HStack justify="space-between" mb={1}>
          <StatLabel color="textMuted" fontSize="sm" fontWeight={500}>
            {label}
          </StatLabel>
          {icon}
        </HStack>
        <StatNumber fontSize="3xl" fontWeight={700} letterSpacing="-0.02em">
          {value}
        </StatNumber>
        {helper && <StatHelpText mb={0}>{helper}</StatHelpText>}
      </Stat>
    </Box>
  );
}
