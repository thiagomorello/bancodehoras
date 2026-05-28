import { HStack, Text, useColorModeValue } from '@chakra-ui/react';

export function Logo({ size = 'lg' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dotColor = 'brand.500';
  const textColor = useColorModeValue('ink.900', 'ink.50');
  const fontSize = size === 'sm' ? 'md' : size === 'md' ? 'xl' : '2xl';

  return (
    <HStack spacing={1}>
      <Text fontFamily="Inter" fontWeight={800} fontSize={fontSize} color={textColor} letterSpacing="-0.04em">
        hora
      </Text>
      <Text fontFamily="Inter" fontWeight={800} fontSize={fontSize} color={dotColor} letterSpacing="-0.04em">
        hora
      </Text>
    </HStack>
  );
}
