import { createContext, useContext } from 'react';
export const RouteContext = createContext('/');
export const useWorkspaceRoute = () => useContext(RouteContext);
