import {
  afterEach, describe, expect, it, jest,
} from '@jest/globals';
import { describeConfig, loadConfig } from '@ptibv/config';
import logger from '@ptibv/generic-logger';
import { spec } from '../src/appConfig';

describe('appConfig', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    jest.restoreAllMocks();
  });

  describe('spec', () => {
    it('should use the mounted directories when nothing is set', () => {
      expect(loadConfig(spec, { env: {} })).toEqual({
        cacheDir: '/cache',
        configDir: '/config',
      });
    });

    it('should read every setting from its environment variable', () => {
      const config = loadConfig(spec, {
        env: { CACHE_DIR: 'cache', CONFIG_DIR: 'config' },
      });

      expect(config).toEqual({ cacheDir: 'cache', configDir: 'config' });
    });

    it('should not require anything and not contain secrets', () => {
      const variables = describeConfig(spec);

      expect(variables.filter(({ required }) => required)).toEqual([]);
      expect(variables.filter(({ secret }) => secret)).toEqual([]);
    });
  });

  describe('loading on import', () => {
    const importConfig = () => {
      let loaded;
      jest.isolateModules(() => {
        // eslint-disable-next-line global-require
        loaded = require('../src/appConfig').appConfig;
      });
      return loaded;
    };

    it('should load the configuration from the environment', () => {
      process.env.CACHE_DIR = '/tmp/cache';
      process.env.CONFIG_DIR = '/tmp/config';

      expect(importConfig()).toEqual({ cacheDir: '/tmp/cache', configDir: '/tmp/config' });
    });

    it('should not exit or log a problem when nothing is set', () => {
      const fatal = jest.spyOn(logger, 'fatal').mockReturnValue(undefined);
      const exit = jest.spyOn(process, 'exit').mockReturnValue(undefined as never);
      delete process.env.CACHE_DIR;
      delete process.env.CONFIG_DIR;

      expect(importConfig()).toEqual({ cacheDir: '/cache', configDir: '/config' });
      expect(fatal).not.toHaveBeenCalled();
      expect(exit).not.toHaveBeenCalled();
    });
  });
});
