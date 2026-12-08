/**
 * @uddoyktahub/contracts: the single source of truth for the API's request and response shapes
 * (blueprint 05 "Forms & validation", 07 API catalogue). The API validates with these schemas and
 * turns them into OpenAPI; the web app will import the same schemas when it switches from the
 * in-browser demo store to the real API.
 */
export * from './common.js';
export * from './health.js';
export * from './iam.js';
export * from './academy.js';
export * from './market.js';
export * from './modules.js';
export * from './staff.js';
