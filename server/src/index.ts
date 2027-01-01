import dotenv from 'dotenv';
dotenv.config();

import { app } from './app';
import { ensureDefaultData } from './bootstrap';

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  try {
    await ensureDefaultData();
  } catch (err) {
    console.error('Warning: baseline seed check failed:', err);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`
  ==============================================================
  KUDHA – Smart Household Scrap Collection Platform
  Server listening on: http://0.0.0.0:${PORT}
  Service Area: Bhayandar & Mira Road
  Environment: ${process.env.NODE_ENV || 'development'}
  ==============================================================
    `);
  });
}

start();
