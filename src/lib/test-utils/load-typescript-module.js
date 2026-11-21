const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");

const compileCache = new Map();

function compileTypeScript(filePath) {
  if (compileCache.has(filePath)) {
    return compileCache.get(filePath);
  }

  const source = fs.readFileSync(filePath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2023,
      esModuleInterop: true,
    },
    fileName: filePath,
  });

  compileCache.set(filePath, transpiled.outputText);
  return transpiled.outputText;
}

function resolveTypeScriptModule(request, parent) {
  if (!parent?.filename || (!request.startsWith(".") && !path.isAbsolute(request))) {
    return null;
  }

  const basePath = path.resolve(path.dirname(parent.filename), request);
  const candidates = [
    basePath,
    `${basePath}.ts`,
    `${basePath}.tsx`,
    path.join(basePath, "index.ts"),
    path.join(basePath, "index.tsx"),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }

  return null;
}

function loadTypeScriptModule(relativePath, baseDir = __dirname) {
  const entryPath = path.resolve(baseDir, relativePath);
  const originalResolveFilename = Module._resolveFilename;
  const originalLoad = Module._load;

  Module._resolveFilename = function patchedResolveFilename(request, parent, isMain, options) {
    const tsPath = resolveTypeScriptModule(request, parent);

    if (tsPath) {
      return tsPath;
    }

    return originalResolveFilename.call(this, request, parent, isMain, options);
  };

  Module._load = function patchedLoad(request, parent, isMain) {
    const tsPath =
      request.endsWith(".ts") || request.endsWith(".tsx")
        ? request
        : resolveTypeScriptModule(request, parent);

    if (tsPath && (tsPath.endsWith(".ts") || tsPath.endsWith(".tsx"))) {
      if (Module._cache[tsPath]) {
        return Module._cache[tsPath].exports;
      }

      const mod = new Module(tsPath, parent);
      mod.filename = tsPath;
      mod.paths = Module._nodeModulePaths(path.dirname(tsPath));
      mod._compile(compileTypeScript(tsPath), tsPath);
      Module._cache[tsPath] = mod;
      return mod.exports;
    }

    return originalLoad.call(this, request, parent, isMain);
  };

  try {
    const mod = new Module(entryPath, module);
    mod.filename = entryPath;
    mod.paths = Module._nodeModulePaths(path.dirname(entryPath));
    mod._compile(compileTypeScript(entryPath), entryPath);
    return mod.exports;
  } finally {
    Module._resolveFilename = originalResolveFilename;
    Module._load = originalLoad;
  }
}

module.exports = {
  loadTypeScriptModule,
};