import { religion } from "@root/constants";

export const getReligions = (religionCodes: string): string => {
  if (!religionCodes) return '';
  
  return religionCodes.split(',')
    .filter(code => code in religion)
    .map(code => religion[code as keyof typeof religion])
    .join(', ');
};