/**
 * GraphQL Server Configuration
 */

import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import { Application } from 'express';
import { typeDefs } from './schema';
import { resolvers } from './resolvers';
import { logger } from '../../utils/logger';
import { config } from '../../config';

export async function startGraphQLServer(app: Application): Promise<void> {
  try {
    const server = new ApolloServer({
      typeDefs,
      resolvers,
      introspection: config.nodeEnv === 'development',
      formatError: (error) => {
        logger.error('GraphQL Error:', error);
        return error;
      },
    });

    await server.start();

    app.use(
      `/api/${config.apiVersion}/graphql`,
      expressMiddleware(server, {
        context: async ({ req }) => ({
          requestId: req.id,
          user: req.user,
        }),
      })
    );

    logger.info(`GraphQL server started at /api/${config.apiVersion}/graphql`);
  } catch (error) {
    logger.error('Failed to start GraphQL server:', error);
    throw error;
  }
}

export default startGraphQLServer;
