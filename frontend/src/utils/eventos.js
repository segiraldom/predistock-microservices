// Avisa que una operación cambió el stock (la campana de alertas lo escucha).
export const EVENTO_STOCK = 'predistock:stock';
export const avisarCambioDeStock = () => window.dispatchEvent(new Event(EVENTO_STOCK));
