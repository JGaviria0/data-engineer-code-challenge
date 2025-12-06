import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable, Subject } from 'rxjs';

export interface JobProgress {
  jobId: string;
  completedChunks: number;
  totalChunks: number;
}

@Injectable({
  providedIn: 'root',
})
export class SocketService {
  private socket: Socket;
  private jobProgress$ = new Subject<JobProgress>();

  constructor() {
    this.socket = io('http://localhost:3000', {
      transports: ['websocket'],
    });

    this.socket.on('connect', () => {
      console.log('🔌 Connected to server');
    });

    this.socket.on('disconnect', () => {
      console.log('❌ Disconnected from server');
    });

    this.socket.on('jobProgress', (data: JobProgress) => {
      this.jobProgress$.next(data);
    });
  }

  getJobProgress(): Observable<JobProgress> {
    return this.jobProgress$.asObservable();
  }
}
