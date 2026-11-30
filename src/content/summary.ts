import { getContent } from './loader';

/**
 * Resumen de una lengua para elegirla: cuántos signos tiene (o letras, si todo es dactilología)
 * y si está «en pruebas» porque ninguno de sus signos está contrastado con una fuente fiable.
 */
export function languageSummary(langId: string) {
  const { signs } = getContent(langId);
  const count = signs.length;
  const onlyLetters = count > 0 && signs.every((s) => s.category === 'Alfabeto');
  return { count, onlyLetters, testing: count > 0 && signs.every((s) => s.verified === false) };
}
