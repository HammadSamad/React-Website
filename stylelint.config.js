/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-standard'],
  plugins: ['stylelint-value-no-unknown-custom-properties'],
  ignoreFiles: ['dist/**', 'node_modules/**'],
  rules: {
    // Core guard: every var(--x) must resolve to a declared custom property.
    'csstools/value-no-unknown-custom-properties': true,

    // Tailwind directives are not standard CSS at-rules.
    'at-rule-no-unknown': [true, { ignoreAtRules: ['tailwind', 'apply', 'layer', 'screen'] }],

    // Stylistic rules relaxed for this hand-authored design system.
    'declaration-block-single-line-max-declarations': null,
    'color-function-alias-notation': null,
    'custom-property-pattern': null,
    'selector-class-pattern': null,
    'keyframes-name-pattern': null,
    'color-function-notation': null,
    'alpha-value-notation': null,
    'color-hex-length': null,
    'number-max-precision': null,
    'value-keyword-case': null,
    'font-family-name-quotes': null,
    'font-family-no-missing-generic-family-keyword': null,
    'media-feature-range-notation': null,
    'shorthand-property-no-redundant-values': null,
    'declaration-block-no-redundant-longhand-properties': null,
    'no-descending-specificity': null,
    'no-duplicate-selectors': null,
    'property-no-vendor-prefix': null,
    'value-no-vendor-prefix': null,
    'function-no-unknown': null,
    'rule-empty-line-before': null,
    'declaration-empty-line-before': null,
    'at-rule-empty-line-before': null,
    'comment-empty-line-before': null,
    'custom-property-empty-line-before': null,
  },
};
