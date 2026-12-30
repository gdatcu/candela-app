import path from 'node:path';
import type { Options } from '@wdio/types';

const apkPath =
  process.env.CANDELA_APK_PATH ||
  path.resolve(process.cwd(), 'android/app/build/outputs/apk/debug/app-debug.apk');

export const config: Options.Testrunner = {
  runner: 'local',
  hostname: process.env.APPIUM_HOST || '127.0.0.1',
  port: Number(process.env.APPIUM_PORT || 4723),
  path: '/',
  specs: ['./candela.e2e.ts'],
  maxInstances: 1,
  capabilities: [
    {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:deviceName': process.env.ANDROID_DEVICE_NAME || 'Android Emulator',
      'appium:app': apkPath,
      'appium:appPackage': 'eu.qualiadept.candela',
      'appium:appActivity': 'eu.qualiadept.candela.MainActivity',
      'appium:autoGrantPermissions': true,
      'appium:noReset': false,
      'appium:newCommandTimeout': 120,
      'appium:chromedriverAutodownload': true,
    },
  ],
  logLevel: 'info',
  waitforTimeout: 20_000,
  connectionRetryTimeout: 120_000,
  connectionRetryCount: 2,
  // A failed spec runs once more in a fresh app session (emulator WebView flakes, see candela.e2e.ts);
  // a real bug fails both times
  specFileRetries: 1,
  framework: 'mocha',
  reporters: ['spec'],
  mochaOpts: {
    ui: 'bdd',
    timeout: 90_000,
  },
};
