import { createApp } from './app';
import { config } from './config';

createApp().listen(config.port, (error?: Error) => {
  if (error) {
    console.error('Backend failed to start:', error.message);
    process.exit(1);
  }
  console.log(`Backend listening on http://localhost:${config.port}`);
});
