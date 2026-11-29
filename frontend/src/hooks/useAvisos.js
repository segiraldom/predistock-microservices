import { useContext } from 'react';
import { AvisosContext } from '../context/avisos';

// const avisos = useAvisos(); avisos.exito('Guardado'); avisos.error(leerError(e).mensaje);
export const useAvisos = () => useContext(AvisosContext);
