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
/* eslint-disable @typescript-eslint/no-unused-vars */

import fs from 'node:fs';
import { Connection } from '@salesforce/core';
import sinon from 'sinon';
import { Ux } from '@salesforce/sf-plugins-core';
import { expect, config } from 'chai';
import { formatHuman } from '@salesforce/apex-node';
import { TestReporter } from '../../src/reporters/testReporter.js';
import { testRunSimple } from '../testData.js';

config.truncateThreshold = 0;

describe('TestReporter - isUnifiedLogic parameter', () => {
  let sandbox: sinon.SinonSandbox;
  let testReporter: TestReporter;
  let connection: Connection;
  let ux: Ux;
  let log: sinon.SinonStub;
  beforeEach(() => {
    sandbox = sinon.createSandbox();

    // Create mocks
    connection = { getUsername: () => 'test@example.com' } as Connection;
    ux = new Ux({ jsonEnabled: false });

    // Stub methods
    log = sandbox.stub(ux, 'log');

    testReporter = new TestReporter(ux, connection);
  });

  afterEach(() => {
    sandbox.restore();

    // Clean up any test directories
    try {
      fs.rmSync('test-output-dir', { recursive: true });
    } catch (e) {
      // Ignore if directory doesn't exist
    }
  });

  describe('human format reporting', () => {
    it('should pass isUnifiedLogic=true to HumanReporter', async () => {
      const options = {
        'result-format': 'human',
        'code-coverage': false,
        'detailed-coverage': false,
        concise: false,
        isUnifiedLogic: true,
      };

      await testReporter.report(testRunSimple, options);

      expect(log.lastCall.args[0]).to.equal(
        formatHuman(testRunSimple, options['detailed-coverage'], options.concise, options.isUnifiedLogic)
      );
    });

    it('should pass isUnifiedLogic=undefined to HumanReporter when not specified', async () => {
      const options = {
        'result-format': 'human',
        'code-coverage': false,
        'detailed-coverage': false,
        concise: false,
        // isUnifiedLogic not specified
      };

      await testReporter.report(testRunSimple, options);

      expect(log.lastCall.args[0]).to.equal(
        formatHuman(testRunSimple, options['detailed-coverage'], options.concise, undefined)
      );
    });

    it('should pass isUnifiedLogic=false explicitly', async () => {
      const options = {
        'result-format': 'human',
        'code-coverage': false,
        'detailed-coverage': false,
        concise: false,
        isUnifiedLogic: false,
      };

      await testReporter.report(testRunSimple, options);

      expect(log.lastCall.args[0]).to.equal(
        formatHuman(testRunSimple, options['detailed-coverage'], options.concise, options.isUnifiedLogic)
      );
    });
  });

  describe('output directory with isUnifiedLogic', () => {
    it('should pass isUnifiedLogic to HumanReporter when writing to output directory', async () => {
      const options = {
        'result-format': 'human',
        'output-dir': 'test-output-dir',
        'code-coverage': false,
        'detailed-coverage': true,
        concise: false,
        isUnifiedLogic: true,
      };

      await testReporter.report(testRunSimple, options);

      const output = formatHuman(testRunSimple, true, false, true);
      expect(log.lastCall.args[0]).to.equal(output);
      expect(fs.readFileSync('test-output-dir/test-result.txt', 'utf8')).to.equal(output);
    });

    it('should create output directory with test-result.txt containing formatted output', async () => {
      const expectedOutput = formatHuman(testRunSimple, false, false, true);

      const options = {
        'result-format': 'human',
        'output-dir': 'test-output-dir',
        'code-coverage': false,
        'detailed-coverage': false,
        concise: false,
        isUnifiedLogic: true,
      };

      await testReporter.report(testRunSimple, options);

      // Verify directory and file were created
      expect(fs.existsSync('test-output-dir')).to.be.true;
      expect(fs.existsSync('test-output-dir/test-result.txt')).to.be.true;

      // Verify file content
      const fileContent = fs.readFileSync('test-output-dir/test-result.txt', 'utf8');
      expect(fileContent).to.equal(expectedOutput);
    });
  });

  describe('backward compatibility', () => {
    it('should work without isUnifiedLogic parameter (existing behavior)', async () => {
      const options = {
        'result-format': 'human',
        'code-coverage': true,
        'detailed-coverage': false,
        concise: true,
        // No isUnifiedLogic specified - should work as before
      };

      await testReporter.report(testRunSimple, options);

      expect(log.lastCall.args[0]).to.equal(
        formatHuman(testRunSimple, options['detailed-coverage'], options.concise, undefined)
      );
    });
  });
});
