import js from '@eslint/js';
import globals from 'globals';

export const SOURCE = /^ ?Source: https:\/\/\S+ ?$/;

const noComments = {
  meta: {
    type: 'problem',
    messages: {
      banned: 'Comments are banned. Fix the cause, or turn the rule into a lint rule or a test, or write the why in DESIGN.md. Only a "Source: https://..." attribution comment is allowed.',
    },
  },
  create: (context) => ({
    Program() {
      for (const comment of context.sourceCode.getAllComments()) {
        if (!SOURCE.test(comment.value)) context.report({ loc: comment.loc, messageId: 'banned' });
      }
    },
  }),
};

export default [
  { ignores: ['node_modules/', 'test-results/', 'playwright-report/'] },
  { linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'error' } },
  js.configs.recommended,
  {
    plugins: { local: { rules: { 'no-comments': noComments } } },
    rules: {
      'local/no-comments': 'error',
      eqeqeq: 'error',
      'no-var': 'error',
      'prefer-const': 'error',
    },
  },
  { files: ['*.js'], ignores: ['*.config.js'], languageOptions: { sourceType: 'script', globals: globals.browser } },
  { files: ['*.config.js', 'tests/**'], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
];
