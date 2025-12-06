import { Routes } from '@angular/router';
import { JobProgressComponent } from './components/job-progress/job-progress.component';

export const routes: Routes = [
  { path: '', component: JobProgressComponent },
  { path: '**', redirectTo: '' },
];
