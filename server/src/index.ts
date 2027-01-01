import { app } from './app';

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`
  ==============================================================
  🚀 KUDHA Scrap Collection & Resale Platform Backend
  📡 Server running on: http://localhost:${PORT}
  📍 Launch Area: Mumbai (Andheri East, Saki Naka, Powai, Kurla)
  🛡️ Environment: ${process.env.NODE_ENV || 'development'}
  ==============================================================
  `);
});
