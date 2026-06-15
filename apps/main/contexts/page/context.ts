import { createContext } from 'react';

export const PageContext = createContext<{ [key: string]: any }>({});

export default PageContext;
