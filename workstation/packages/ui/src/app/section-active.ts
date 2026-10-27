import { createContext, useContext } from 'react';
export const SectionActiveContext = createContext(true);
export const useSectionActive = () => useContext(SectionActiveContext);
