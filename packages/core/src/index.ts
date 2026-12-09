/**
 * @qa/core — harnais de test réutilisable.
 *
 * Ce paquet ne connaît aucune application : il fournit les briques communes à tous les projets
 * de test (Web, API ou hybrides). Un projet de test n'importe que depuis ce point d'entrée.
 */
export { test, type CoreFixtures } from './fixtures/core.fixtures';
export { expect } from './api/matchers';

export { defineEnv, getCoreEnv, loadDotenv, type CoreEnv } from './config/env';

export {
  createDatapoolLoader,
  caseSchema,
  ScenarioSchema,
  SeveritySchema,
  LayerSchema,
  TagSchema,
  type BaseCase,
  type Datapool,
  type Scenario,
} from './data/datapool';
export { interpolate } from './data/interpolate';
export { findCase, type RegisteredCase } from './data/case-registry';
export { describeScenario, forEachCase } from './data/scenario';

export { scenarioTitle, scenarioDetails, caseTitle, caseDetails } from './reporting/case-details';
export { EvidenceCollector, type ScreenshotOptions } from './reporting/evidence';

export { StepRunner, type StepOptions, type StepKeyword, type ScreenshotPolicy } from './steps/step-runner';
export { step } from './steps/step.decorator';

export {
  ApiClient,
  ApiClientFactory,
  type ApiClientConfig,
  type ApiRequestOptions,
  type ApiResponse,
  type HttpMethod,
  type QueryValue,
} from './api/api-client';

export { BasePage, BaseComponent } from './web/base-page';
export { scopeHeadersToOrigin } from './web/scoped-headers';
export {
  BROWSER_NAMES,
  BROWSER_PROFILES,
  parseBrowsers,
  privateLaunchOptions,
  browserUse,
  type BrowserName,
  type BrowserProfile,
  type BrowserUseOptions,
} from './web/browsers';
export { PrivacyProbe, isEphemeralContext, type BrowserTrace } from './web/privacy-probe';

export { LocalService, findFreePort, type LocalServiceOptions } from './services/local-service';

export { MASK, maskDeep, maskHeaders, isSensitiveKey, registerSensitiveKeys } from './security/masking';

export { z } from 'zod';
