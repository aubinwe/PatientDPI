import { Component } from '@angular/core';
import { LoadingService } from '../../../core/services/loading.service';

@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  template: `
    @if (loadingService.isLoading) {
      <div class="loading-overlay">
        <div class="loading-spinner">
          <div class="spinner-ring"></div>
          <span>Chargement...</span>
        </div>
      </div>
    }
  `,
})
export class LoadingSpinnerComponent {
  constructor(public loadingService: LoadingService) {}
}
