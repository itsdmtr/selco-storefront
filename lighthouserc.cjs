// Lighthouse CI – mobile profile (Lighthouse's default), budgets from
// PR-XCT-01. Lab data is an early-warning proxy only: acceptance is field
// data at p75 with location and account pricing active (ADR 0011).
// TBT stands in for INP, which needs real interactions.
module.exports = {
  ci: {
    collect: {
      staticDistDir: './prototype/dist',
      url: [
        'http://localhost/index.html',
        'http://localhost/components/product-card.html',
        'http://localhost/components/header.html',
        'http://localhost/components/mini-basket.html',
      ],
      numberOfRuns: 3,
      settings: { formFactor: 'mobile', throttlingMethod: 'simulate' },
    },
    assert: {
      assertions: {
        'largest-contentful-paint': [
          'error',
          { maxNumericValue: 2500, aggregationMethod: 'median' },
        ],
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.1, aggregationMethod: 'median' }],
        'total-blocking-time': ['error', { maxNumericValue: 200, aggregationMethod: 'median' }],
        'categories:performance': ['error', { minScore: 0.9 }],
        'categories:accessibility': ['error', { minScore: 0.95 }],
        'categories:best-practices': ['warn', { minScore: 0.9 }],
      },
    },
    upload: { target: 'filesystem', outputDir: './.lighthouseci' },
  },
};
