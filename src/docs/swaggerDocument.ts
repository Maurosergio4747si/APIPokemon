export const swaggerDocument = {
  openapi: '3.0.0',
  info: {
    title: 'Pokemon API',
    version: '1.0.0',
    description: 'API wrapper/proxy para consultar dados da PokeAPI oficial.'
  },
  paths: {
    '/health': {
      get: {
        summary: 'Verifica se a API esta online.',
        responses: {
          '200': {
            description: 'API online.'
          }
        }
      }
    },
    '/api/pokemon': {
      get: {
        summary: 'Lista Pokemon com paginacao.',
        parameters: [
          {
            name: 'limit',
            in: 'query',
            schema: {
              type: 'integer',
              default: 20,
              minimum: 1
            }
          },
          {
            name: 'offset',
            in: 'query',
            schema: {
              type: 'integer',
              default: 0,
              minimum: 0
            }
          }
        ],
        responses: {
          '200': {
            description: 'Lista paginada de Pokemon.'
          }
        }
      }
    },
    '/api/pokemon/{idOrName}': {
      get: {
        summary:
          'Busca detalhes oficiais de um Pokemon por ID ou nome e mescla enriquecimentos salvos no MongoDB.',
        parameters: [
          {
            name: 'idOrName',
            in: 'path',
            required: true,
            schema: {
              type: 'string'
            }
          }
        ],
        responses: {
          '200': {
            description:
              'Detalhes normalizados do Pokemon com encounters e trivia quando existirem.'
          }
        }
      }
    },
    '/api/pokemon/{id}/enrich': {
      post: {
        summary:
          'Cria ou atualiza os dados enriquecidos de encontros de um Pokemon oficial.',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: {
              type: 'integer',
              minimum: 1
            }
          }
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['encounters'],
                properties: {
                  encounters: {
                    type: 'array',
                    items: {
                      type: 'object',
                      required: [
                        'game',
                        'locationName',
                        'encounterMethod',
                        'chance',
                        'routeImage'
                      ],
                      properties: {
                        game: {
                          type: 'string',
                          example: 'FireRed'
                        },
                        locationName: {
                          type: 'string',
                          example: 'Viridian Forest'
                        },
                        encounterMethod: {
                          type: 'string',
                          example: 'Walking in tall grass'
                        },
                        chance: {
                          type: 'number',
                          minimum: 0,
                          maximum: 100,
                          example: 5
                        },
                        routeImage: {
                          type: 'string',
                          example: 'https://example.com/viridian-forest.png'
                        }
                      }
                    }
                  },
                  trivia: {
                    type: 'array',
                    items: {
                      type: 'string'
                    },
                    example: [
                      'Pikachu became the mascot of the Pokemon franchise.'
                    ]
                  }
                }
              }
            }
          }
        },
        responses: {
          '200': {
            description: 'Enriquecimento salvo com sucesso.'
          },
          '400': {
            description: 'Payload invalido.'
          }
        }
      }
    }
  }
};
