/**
 * Copyright 2026 Google LLC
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

import {existsSync} from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import {playwright} from '@vitest/browser-playwright';
import {chromium} from 'playwright';
import {defineConfig, mergeConfig} from 'vitest/config';
import viteConfig from './vite.config.ts';

function hasSystemChrome() {
  if (process.platform === 'darwin') {
    return existsSync(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    );
  }
  if (process.platform === 'linux') {
    return existsSync('/opt/google/chrome/chrome');
  }
  if (process.platform === 'win32') {
    const prefixes = [
      process.env.LOCALAPPDATA,
      process.env.PROGRAMFILES,
      process.env['PROGRAMFILES(X86)'],
    ].filter(Boolean);
    return prefixes.some((prefix) =>
      existsSync(
        path.join(prefix, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      ),
    );
  }
  return false;
}

function getChromeLaunchOptions() {
  const chromePath = process.env.CHROME_PATH?.trim();
  if (chromePath) {
    return {executablePath: chromePath};
  }
  try {
    const playwrightChrome = chromium.executablePath();
    if (playwrightChrome && existsSync(playwrightChrome)) {
      return {channel: 'chromium'};
    }
  } catch {
    // Fall back to a system Chrome or Chromium binary.
  }
  for (const candidate of ['/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (existsSync(candidate)) {
      return {executablePath: candidate};
    }
  }
  if (hasSystemChrome()) {
    return {channel: 'chrome'};
  }
  return {};
}

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      include: ['**/*_test.ts'],
      restoreMocks: true,
      testTimeout: 10000,
      browser: {
        enabled: true,
        headless: true,
        screenshotFailures: false,
        provider: playwright({
          launchOptions: getChromeLaunchOptions(),
        }),
        instances: [{browser: 'chromium'}],
      },
    },
  }),
);
