import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/domain/**/*.test.ts', 'src/__tests__/**/*.test.ts', 'src/ui/**/*.test.tsx', 'src/search/**/*.test.ts', 'src/search/**/*.test.tsx', 'src/analytics/**/*.test.ts'],
    environment: 'jsdom',
    setupFiles: ['src/ui/__tests__/setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/domain/workflow.ts', 'src/domain/session.ts', 'src/domain/validation.ts', 'src/domain/scoring.ts', 'src/domain/events.ts'],
      reporter: ['text', 'text-summary', 'html'],
      thresholds: {
        lines: {
          'src/domain/workflow.ts': 84,
          'src/domain/session.ts': 96,
          'src/domain/validation.ts': 84,
          'src/domain/scoring.ts': 85,
          'src/domain/events.ts': 100,
        },
      },
    },
  },
});
