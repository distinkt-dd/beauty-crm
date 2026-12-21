import { defineConfig } from 'vitest/config';
import ts from 'typescript';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    {
      // Nest's dependency injection and request DTO validation use TypeScript
      // decorator metadata; Vite's normal transpilation doesn't emit it.
      name: 'nest-decorator-metadata',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('.ts') || id.endsWith('.d.ts') || !code.includes('@'))
          return;
        const output = ts.transpileModule(code, {
          fileName: id,
          compilerOptions: {
            module: ts.ModuleKind.ESNext,
            target: ts.ScriptTarget.ES2023,
            experimentalDecorators: true,
            emitDecoratorMetadata: true,
            sourceMap: true,
          },
        });
        return { code: output.outputText, map: output.sourceMapText };
      },
    },
  ],
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
  },
});
