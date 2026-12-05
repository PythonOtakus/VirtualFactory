/**
 * Node `module` stub — Emscripten 胶水里有条件 import('module')，
 * Turbopack/Webpack 仍会静态解析，需提供空实现。
 */
export function createRequire(_url) {
  return function requireStub(id) {
    throw new Error(`[browser] require('${id}') is not available`);
  };
}

export default { createRequire };
