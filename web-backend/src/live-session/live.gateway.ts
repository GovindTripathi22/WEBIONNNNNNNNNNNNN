import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class LiveGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(LiveGateway.name);

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join_session')
  handleJoinSession(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sessionId: string },
  ) {
    client.join(data.sessionId);
    this.logger.log(`Client ${client.id} joined session ${data.sessionId}`);
    return { status: 'ok' };
  }

  @SubscribeMessage('sync_garment')
  handleSyncGarment(@MessageBody() data: { sessionId: string; garment: any }) {
    this.server.to(data.sessionId).emit('garment_updated', data.garment);
    this.logger.log(`Garment synced for session ${data.sessionId}`);
  }

  @SubscribeMessage('offer')
  handleOffer(@MessageBody() data: { sessionId: string; offer: any }) {
    this.server.to(data.sessionId).emit('offer', data.offer);
    this.logger.log(`WebRTC offer sent for session ${data.sessionId}`);
  }

  @SubscribeMessage('answer')
  handleAnswer(@MessageBody() data: { sessionId: string; answer: any }) {
    this.server.to(data.sessionId).emit('answer', data.answer);
    this.logger.log(`WebRTC answer sent for session ${data.sessionId}`);
  }

  @SubscribeMessage('ice-candidate')
  handleIceCandidate(@MessageBody() data: { sessionId: string; candidate: any }) {
    this.server.to(data.sessionId).emit('ice-candidate', data.candidate);
  }
}
