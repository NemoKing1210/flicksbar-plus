const GM = new URL('./gm-client.mjs', import.meta.url).href;

export async function resolve(specifier, context, next) {
  if (specifier === '$') return { url: GM, shortCircuit: true };
  return next(specifier, context);
}
