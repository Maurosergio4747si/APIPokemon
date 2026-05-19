import cors from 'cors';
import express from 'express';
import { join } from 'node:path';
import swaggerUi from 'swagger-ui-express';

import { swaggerDocument } from './docs/swaggerDocument';
import { errorHandler } from './middlewares/errorHandler';
import { pokemonRoutes } from './routes/pokemonRoutes';

const app = express();
const publicPath = join(process.cwd(), 'public');

app.use(cors());
app.use(express.json());
app.use(express.static(publicPath));

app.get('/health', (_request, response) => {
  response.status(200).json({
    status: 'ok'
  });
});

app.use('/api/pokemon', pokemonRoutes);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.use(errorHandler);

export default app;
