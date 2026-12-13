import { createApp } from './app';
import { EnvError, loadEnv, type Env } from './config/env';

function readEnv(): Env {
  try {
    return loadEnv();
  } catch (error) {
    if (error instanceof EnvError) {
      console.error(error.message);
      process.exit(1);
    }
    throw error;
  }
}

const env = readEnv();

createApp(env).listen(env.PORT, () => {
  console.log(`API listening on http://localhost:${env.PORT}`);
});
