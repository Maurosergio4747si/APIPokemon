import 'dotenv/config';

import app from './app';
import { connectDatabase } from './database';

const port = Number(process.env.PORT) || 3000;

async function startServer(): Promise<void> {
  try {
    await connectDatabase();

    app.listen(port, () => {
      console.log(`Pokemon API running on port ${port}`);
    });
  } catch (error) {
    console.error('Failed to start server.', error);
    process.exit(1);
  }
}

void startServer();
