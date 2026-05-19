import { Router } from 'express';

import {
  enrichPokemon,
  getPokemonByIdOrName,
  listPokemon
} from '../controllers/pokemonController';

export const pokemonRoutes = Router();

pokemonRoutes.get('/', listPokemon);
pokemonRoutes.get('/:idOrName', getPokemonByIdOrName);
pokemonRoutes.post('/:id/enrich', enrichPokemon);
