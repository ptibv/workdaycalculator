import {
  env, loadConfigOrExit, t, type Infer,
} from '@ptibv/config';

export const spec = {
  cacheDir: env('CACHE_DIR', t.string().default('/cache')),
  configDir: env('CONFIG_DIR', t.string().default('/config')),
};

export type AppConfig = Infer<typeof spec>;

export const appConfig: AppConfig = loadConfigOrExit(spec);
