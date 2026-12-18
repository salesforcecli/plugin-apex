/*
 * Copyright 2026, Salesforce, Inc.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { expect } from 'chai';
import { JsonReporter } from '../../src/reporters/index.js';
import {
  jsonResult,
  testRunSimple,
  runWithCoverage,
  jsonWithCoverage,
  runWithFailures,
  failureResult,
  runWithMixed,
  mixedResult,
  runWithSetup,
  jsonWithSetup,
} from '../testData.js';

describe('JSON Test Reporter', () => {
  it('serializes only nonempty diagnostics and namespaces on ordinary test rows', () => {
    const reporter = new JsonReporter();
    const [test] = testRunSimple.tests;
    const formatted = reporter.format({
      ...testRunSimple,
      tests: [
        test,
        {
          ...test,
          stackTrace: undefined,
          message: undefined,
          apexClass: { ...test.apexClass, namespacePrefix: undefined },
        },
        {
          ...test,
          stackTrace: 'failure trace',
          message: 'failure message',
          apexClass: { ...test.apexClass, namespacePrefix: 'pkg' },
        },
        ...runWithMixed.tests,
      ],
    });
    const { tests } = JSON.parse(JSON.stringify(formatted)) as typeof formatted;
    expect(tests).to.deep.equal([
      jsonResult.tests[0],
      jsonResult.tests[0],
      {
        ...jsonResult.tests[0],
        StackTrace: 'failure trace',
        Message: 'failure message',
        ApexClass: { ...jsonResult.tests[0].ApexClass, NamespacePrefix: 'pkg' },
      },
      ...mixedResult.tests,
    ]);
  });

  it('should report successful test results without code coverage', () => {
    const reporter = new JsonReporter();
    const formatted = reporter.format(testRunSimple);
    expect(formatted).to.deep.equal(jsonResult);
  });

  it('should report test results with code coverage', () => {
    const reporter = new JsonReporter();
    const formatted = reporter.format(runWithCoverage);
    expect(formatted).to.deep.equal(jsonWithCoverage);
  });

  it('should report results with test failures', () => {
    const reporter = new JsonReporter();
    const formatted = reporter.format(runWithFailures);
    expect(formatted).to.deep.equal(failureResult);
  });

  it('should report results with skipped tests', () => {
    const reporter = new JsonReporter();
    const formatted = reporter.format(runWithMixed);
    expect(formatted).to.deep.equal(mixedResult);
  });

  it('should include @testSetup methods in setup array', () => {
    const reporter = new JsonReporter();
    const formatted = reporter.format(runWithSetup);
    expect(JSON.parse(JSON.stringify(formatted))).to.deep.equal(JSON.parse(JSON.stringify(jsonWithSetup)));
  });
});
