import axios from 'axios';

const pokeApiClient = axios.create({
  baseURL: process.env.POKE_API_BASE_URL ?? 'https://pokeapi.co/api/v2',
  timeout: 10000
});

export interface NamedAPIResource {
  name: string;
  url: string;
}

export interface PokemonListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: NamedAPIResource[];
}

interface PokeApiPokemonType {
  slot: number;
  type: NamedAPIResource;
}

interface PokeApiPokemonStat {
  base_stat: number;
  effort: number;
  stat: NamedAPIResource;
}

interface PokeApiPokemonDetailsResponse {
  id: number;
  name: string;
  types: PokeApiPokemonType[];
  stats: PokeApiPokemonStat[];
  sprites: {
    other?: {
      'official-artwork'?: {
        front_default: string | null;
      };
    };
  };
}

export interface PokemonType {
  slot: number;
  name: string;
}

export interface PokemonStat {
  name: string;
  baseStat: number;
  effort: number;
}

export interface PokemonDetails {
  id: number;
  name: string;
  types: PokemonType[];
  stats: PokemonStat[];
  imageUrl: string | null;
}

export async function getPokemonList(
  limit = 20,
  offset = 0
): Promise<PokemonListResponse> {
  const { data } = await pokeApiClient.get<PokemonListResponse>('/pokemon', {
    params: {
      limit,
      offset
    }
  });

  return data;
}

export async function getPokemonDetails(
  idOrName: string | number
): Promise<PokemonDetails> {
  const pokemonIdentifier =
    typeof idOrName === 'string' ? idOrName.trim().toLowerCase() : idOrName;

  if (pokemonIdentifier === '') {
    throw new Error('Pokemon identifier cannot be empty.');
  }

  const { data } = await pokeApiClient.get<PokeApiPokemonDetailsResponse>(
    `/pokemon/${encodeURIComponent(String(pokemonIdentifier))}`
  );

  return {
    id: data.id,
    name: data.name,
    types: data.types.map((pokemonType) => ({
      slot: pokemonType.slot,
      name: pokemonType.type.name
    })),
    stats: data.stats.map((pokemonStat) => ({
      name: pokemonStat.stat.name,
      baseStat: pokemonStat.base_stat,
      effort: pokemonStat.effort
    })),
    imageUrl:
      data.sprites.other?.['official-artwork']?.front_default ?? null
  };
}

export const pokeApiService = {
  getPokemonList,
  getPokemonDetails
};
