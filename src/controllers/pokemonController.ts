import type { RequestHandler } from 'express';

import { HttpError } from '../errors/HttpError';
import {
  PokemonEnrichment,
  type PokemonEncounter
} from '../models/PokemonEnrichment';
import { pokeApiService } from '../services/pokeApiService';

interface EnrichPokemonRequestBody {
  encounters?: unknown;
  trivia?: unknown;
}

export const listPokemon: RequestHandler = async (request, response, next) => {
  try {
    const limit = parsePositiveInteger(request.query.limit, 20);
    const offset = parseNonNegativeInteger(request.query.offset, 0);
    const pokemonList = await pokeApiService.getPokemonList(limit, offset);

    response.status(200).json(pokemonList);
  } catch (error) {
    next(error);
  }
};

export const getPokemonByIdOrName: RequestHandler<{ idOrName: string }> = async (
  request,
  response,
  next
) => {
  try {
    const pokemon = await pokeApiService.getPokemonDetails(
      request.params.idOrName
    );
    const enrichment = await PokemonEnrichment.findOne({
      pokemonId: pokemon.id
    }).lean();

    response.status(200).json({
      ...pokemon,
      encounters: enrichment?.encounters ?? [],
      trivia: enrichment?.trivia ?? []
    });
  } catch (error) {
    next(error);
  }
};

export const enrichPokemon: RequestHandler<
  { id: string },
  unknown,
  EnrichPokemonRequestBody
> = async (request, response, next) => {
  try {
    const pokemonId = parsePokemonId(request.params.id);
    const officialPokemon = await pokeApiService.getPokemonDetails(pokemonId);
    const encounters = normalizeEncounters(request.body.encounters);
    const trivia = normalizeTrivia(request.body.trivia);

    const enrichment = await PokemonEnrichment.findOneAndUpdate(
      {
        pokemonId: officialPokemon.id
      },
      {
        pokemonId: officialPokemon.id,
        encounters,
        trivia
      },
      {
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true,
        upsert: true
      }
    ).lean();

    response.status(200).json({
      message: 'Pokemon enrichment saved successfully.',
      pokemon: {
        ...officialPokemon,
        encounters: enrichment?.encounters ?? [],
        trivia: enrichment?.trivia ?? []
      }
    });
  } catch (error) {
    next(error);
  }
};

function parsePokemonId(value: string): number {
  const parsedValue = Number(value);

  if (!Number.isInteger(parsedValue) || parsedValue <= 0) {
    throw new HttpError(400, 'Pokemon ID must be a positive integer.');
  }

  return parsedValue;
}

function parsePositiveInteger(value: unknown, fallback: number): number {
  const parsedValue = Number(value);

  if (!Number.isInteger(parsedValue) || parsedValue <= 0) {
    return fallback;
  }

  return parsedValue;
}

function parseNonNegativeInteger(value: unknown, fallback: number): number {
  const parsedValue = Number(value);

  if (!Number.isInteger(parsedValue) || parsedValue < 0) {
    return fallback;
  }

  return parsedValue;
}

function normalizeEncounters(value: unknown): PokemonEncounter[] {
  if (!Array.isArray(value)) {
    throw new HttpError(400, 'encounters must be an array.');
  }

  return value.map((encounter, index) =>
    normalizeEncounter(encounter, index)
  );
}

function normalizeEncounter(value: unknown, index: number): PokemonEncounter {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new HttpError(
      400,
      `encounters[${index}] must be an object with game, locationName, encounterMethod, chance and routeImage.`
    );
  }

  const encounter = value as Record<string, unknown>;

  return {
    game: normalizeRequiredString(encounter.game, `encounters[${index}].game`),
    locationName: normalizeRequiredString(
      encounter.locationName,
      `encounters[${index}].locationName`
    ),
    encounterMethod: normalizeRequiredString(
      encounter.encounterMethod,
      `encounters[${index}].encounterMethod`
    ),
    chance: normalizeChance(encounter.chance, `encounters[${index}].chance`),
    routeImage: normalizeUrl(
      encounter.routeImage,
      `encounters[${index}].routeImage`
    )
  };
}

function normalizeTrivia(value: unknown): string[] {
  if (value === undefined) {
    return [];
  }

  if (!Array.isArray(value)) {
    throw new HttpError(400, 'trivia must be an array of strings.');
  }

  return value.map((item, index) =>
    normalizeRequiredString(item, `trivia[${index}]`)
  );
}

function normalizeRequiredString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new HttpError(400, `${fieldName} must be a non-empty string.`);
  }

  return value.trim();
}

function normalizeChance(value: unknown, fieldName: string): number {
  const parsedValue = Number(value);

  if (!Number.isFinite(parsedValue) || parsedValue < 0 || parsedValue > 100) {
    throw new HttpError(400, `${fieldName} must be a number between 0 and 100.`);
  }

  return parsedValue;
}

function normalizeUrl(value: unknown, fieldName: string): string {
  const url = normalizeRequiredString(value, fieldName);

  try {
    const parsedUrl = new URL(url);

    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      throw new Error('Invalid protocol.');
    }

    return parsedUrl.toString();
  } catch {
    throw new HttpError(400, `${fieldName} must be a valid HTTP or HTTPS URL.`);
  }
}
