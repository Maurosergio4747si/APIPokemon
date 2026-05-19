import { Schema, model, models, type Document, type Model } from 'mongoose';

export interface PokemonEncounter {
  game: string;
  locationName: string;
  encounterMethod: string;
  chance: number;
  routeImage: string;
}

export interface PokemonEnrichmentDocument extends Document {
  pokemonId: number;
  encounters: PokemonEncounter[];
  trivia: string[];
  createdAt: Date;
  updatedAt: Date;
}

const PokemonEncounterSchema = new Schema<PokemonEncounter>(
  {
    game: {
      type: String,
      required: true,
      trim: true
    },
    locationName: {
      type: String,
      required: true,
      trim: true
    },
    encounterMethod: {
      type: String,
      required: true,
      trim: true
    },
    chance: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    routeImage: {
      type: String,
      required: true,
      trim: true
    }
  },
  {
    _id: false
  }
);

const PokemonEnrichmentSchema = new Schema<PokemonEnrichmentDocument>(
  {
    pokemonId: {
      type: Number,
      required: true,
      unique: true,
      min: 1,
      index: true
    },
    encounters: {
      type: [PokemonEncounterSchema],
      default: []
    },
    trivia: {
      type: [String],
      default: []
    }
  },
  {
    timestamps: true
  }
);

export const PokemonEnrichment: Model<PokemonEnrichmentDocument> =
  models.PokemonEnrichment ||
  model<PokemonEnrichmentDocument>(
    'PokemonEnrichment',
    PokemonEnrichmentSchema
  );
