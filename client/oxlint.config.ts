import cloudflare from '@cloudflare/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [cloudflare],
  env: cloudflare.env,
  ignorePatterns: [...(cloudflare.ignorePatterns ?? []), 'dist/**'],
  rules: {
    // Temporary baseline disables; re-enable one rule per commit.
    'typescript/no-explicit-any': 'off',
    'typescript/no-floating-promises': 'off',
    'typescript/no-misused-promises': 'off',
    'typescript/no-non-null-assertion': 'off',
    'typescript/no-unsafe-argument': 'off',
    'typescript/no-unsafe-assignment': 'off',
    'typescript/no-unsafe-call': 'off',
    'typescript/no-unsafe-member-access': 'off',
    'typescript/no-unsafe-return': 'off',
    'typescript/no-unsafe-type-assertion': 'off',
    'typescript/use-unknown-in-catch-callback-variable': 'off',
  },
  overrides: [
    {
      files: ['**/*.{ts,tsx,mts,cts}'],
      rules: {
        'typescript/no-floating-promises': 'off',
      },
    },
    {
      // Startup diagnostics and caught API/SDK failures log via console.error/warn.
      files: [
        'src/main.tsx',
        'src/contexts/TripContext.tsx',
        'src/hooks/useMap.ts',
        'src/services/mapService.ts',
      ],
      rules: {
        'no-console': 'off',
      },
    },
    {
      // Live arrival-time readout computes Date.now() + duration on render.
      files: ['src/screens/NavigationScreen.tsx'],
      rules: {
        'react/purity': 'off',
      },
    },
    {
      // Existing effects sync async/SDK loading state and reset UI state on prop changes.
      files: [
        'src/components/map/AddStopSheet.tsx',
        'src/components/ui/Sheet.tsx',
        'src/contexts/TripContext.tsx',
        'src/hooks/useMap.ts',
        'src/hooks/useMapplsLoader.ts',
        'src/hooks/usePlaceSuggestions.ts',
        'src/screens/NavigationScreen.tsx',
        'src/screens/planner/PlannerScreen.tsx',
      ],
      rules: {
        'react/set-state-in-effect': 'off',
      },
    },
  ],
});
