import { Injectable, NgZone } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LoadingService {
  private loadingCount = 0;
  isLoading = false;
  private safetyTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly ngZone: NgZone) {}

  loadingStart(): void {
    this.loadingCount++;
    this.isLoading = true;

    if (this.safetyTimer === null) {
      this.ngZone.runOutsideAngular(() => {
        this.safetyTimer = setTimeout(() => {
          this.ngZone.run(() => {
            if (this.isLoading) {
              this.loadingCount = 0;
              this.isLoading = false;
            }
            this.safetyTimer = null;
          });
        }, 30_000);
      });
    }
  }

  loadingEnd(): void {
    this.loadingCount = Math.max(0, this.loadingCount - 1);
    if (this.loadingCount === 0) {
      this.isLoading = false;
      this.clearSafetyTimer();
    }
  }

  private clearSafetyTimer(): void {
    if (this.safetyTimer !== null) {
      clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }
  }
}
