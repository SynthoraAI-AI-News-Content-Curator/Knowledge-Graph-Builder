/**
 * WebSocket Handler
 * Real-time updates for knowledge graph events
 */

import { Server as SocketIOServer, Socket } from 'socket.io';
import { logger } from '../../utils/logger';
import { GraphService } from '../../services/graph/graph-service';

const graphService = new GraphService();

export function setupWebSocket(io: SocketIOServer): void {
  io.on('connection', (socket: Socket) => {
    logger.info(`WebSocket client connected: ${socket.id}`);

    // Handle entity subscription
    socket.on('subscribe:entities', async (data: { type?: string; limit?: number }) => {
      try {
        const entities = await graphService.searchEntities('', data.type as any, data.limit || 10);
        socket.emit('entities:initial', entities);

        // Join room for real-time updates
        socket.join('entities');
        logger.info(`Client ${socket.id} subscribed to entities`);
      } catch (error) {
        logger.error('Error subscribing to entities:', error);
        socket.emit('error', { message: 'Failed to subscribe to entities' });
      }
    });

    // Handle graph statistics request
    socket.on('graph:stats', async () => {
      try {
        const stats = await graphService.getStatistics();
        socket.emit('graph:stats', stats);
      } catch (error) {
        logger.error('Error getting graph stats:', error);
        socket.emit('error', { message: 'Failed to get graph statistics' });
      }
    });

    // Handle entity search
    socket.on('search:entities', async (data: { query: string; type?: string; limit?: number }) => {
      try {
        const entities = await graphService.searchEntities(
          data.query,
          data.type as any,
          data.limit || 10
        );
        socket.emit('search:results', entities);
      } catch (error) {
        logger.error('Error searching entities:', error);
        socket.emit('error', { message: 'Failed to search entities' });
      }
    });

    // Handle path finding request
    socket.on('graph:findPath', async (data: { source: string; target: string; maxDepth?: number }) => {
      try {
        const result = await graphService.findShortestPath(
          data.source,
          data.target,
          data.maxDepth || 5
        );
        socket.emit('graph:path', result);
      } catch (error) {
        logger.error('Error finding path:', error);
        socket.emit('error', { message: 'Failed to find path' });
      }
    });

    // Handle trending entities request
    socket.on('entities:trending', async (data: { days?: number; limit?: number }) => {
      try {
        const entities = await graphService.getTrendingEntities(
          data.days || 30,
          data.limit || 10
        );
        socket.emit('entities:trending', entities);
      } catch (error) {
        logger.error('Error getting trending entities:', error);
        socket.emit('error', { message: 'Failed to get trending entities' });
      }
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      logger.info(`WebSocket client disconnected: ${socket.id}`);
    });

    // Handle errors
    socket.on('error', (error: Error) => {
      logger.error(`WebSocket error for client ${socket.id}:`, error);
    });
  });

  // Broadcast new entity when created
  io.to('entities').emit('entity:new', { text: 'New Entity', type: 'ORGANIZATION' });

  logger.info('WebSocket handlers registered');
}

// Helper function to broadcast events (can be called from other services)
export function broadcastEvent(io: SocketIOServer, event: string, data: any): void {
  io.emit(event, data);
}

export default setupWebSocket;
