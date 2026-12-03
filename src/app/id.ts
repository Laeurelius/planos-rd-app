let contador = 0;

/** Identificador único (sin depender de crypto.randomUUID, que no siempre está al abrir un archivo local). */
export const nuevoId = (): string => {
  contador += 1;
  return `${Date.now().toString(36)}-${contador.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
};
