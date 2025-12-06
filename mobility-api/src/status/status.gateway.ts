import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { StatusService } from './status.service';
import { CreateStatusDto } from './dto/create-status.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { Server, Socket } from 'socket.io';
import { Queue, QueueEvents } from 'bullmq';
import { configBullMQ } from 'src/config/bullmq';
import { InjectQueue } from '@nestjs/bullmq';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class StatusGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  constructor(
    private readonly statusService: StatusService,
    @InjectQueue(configBullMQ.ingestionQueue.name)
    private readonly ingestionQueue: Queue,
  ) {}

  @WebSocketServer()
  server: Server;

  private queueEvents: QueueEvents;
  private progressCache: Map<string, [number, number]> = new Map();

  afterInit(server: Server) {
    this.queueEvents = new QueueEvents(this.ingestionQueue.name, {
      connection: this.ingestionQueue.opts.connection,
    });

    this.queueEvents.on('completed', (job: any) => {
      const [completedChunks, totalChunks] = this.progressCache.get(
        job.returnvalue.jobId,
      ) || [0, job.returnvalue.totalChunks];
      this.progressCache.set(job.returnvalue.jobId, [
        completedChunks + 1,
        totalChunks,
      ]);

      this.server.emit('jobProgress', {
        jobId: job.returnvalue.jobId,
        completedChunks: completedChunks + 1,
        totalChunks: totalChunks,
      });
    });
  }

  @SubscribeMessage('createStatus')
  create(@MessageBody() createStatusDto: CreateStatusDto) {
    return this.statusService.create(createStatusDto);
  }

  @SubscribeMessage('findAllStatus')
  findAll() {
    return this.statusService.findAll();
  }

  @SubscribeMessage('findOneStatus')
  findOne(@MessageBody() id: number) {
    return this.statusService.findOne(id);
  }

  @SubscribeMessage('updateStatus')
  update(@MessageBody() updateStatusDto: UpdateStatusDto) {
    return this.statusService.update(updateStatusDto.id, updateStatusDto);
  }

  @SubscribeMessage('removeStatus')
  remove(@MessageBody() id: number) {
    return this.statusService.remove(id);
  }

  handleConnection(client: Socket) {
    console.log(`🔌 Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`❌ Client disconnected: ${client.id}`);
  }
}
