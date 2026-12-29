import express from 'express';
import { config } from './config';

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.listen(config.port, (error?: Error) => {
  if (error) {
    console.error('Backend failed to start:', error.message);
    process.exit(1);
  }
  console.log(`Backend listening on http://localhost:${config.port}`);
});
