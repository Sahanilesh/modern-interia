import { assertServerConfig, config } from '../src/config/env.js';
import { connectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';

assertServerConfig();

const app = createApp();
let databaseConnection;

export default async function handler(req, res) {
  if (!databaseConnection) {
    databaseConnection = connectDB(config.mongodbUri).catch((error) => {
      databaseConnection = undefined;
      throw error;
    });
  }

  await databaseConnection;
  return app(req, res);
}
