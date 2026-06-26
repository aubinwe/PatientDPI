import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Notification, NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-notification-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="notification-container">
      @for (notif of notifications; track notif.id) {
        <div class="notification notification-{{ notif.type }}" (click)="dismiss(notif.id)">
          <div class="notification-icon">
            @switch (notif.type) {
              @case ('success') { <i class="fas fa-check-circle"></i> }
              @case ('error')   { <i class="fas fa-exclamation-circle"></i> }
              @case ('warning') { <i class="fas fa-exclamation-triangle"></i> }
              @default          { <i class="fas fa-info-circle"></i> }
            }
          </div>
          <div class="notification-body">
            <div class="notification-title">{{ notif.title }}</div>
            <div class="notification-message">{{ notif.message }}</div>
          </div>
          <button class="notification-close" (click)="dismiss(notif.id); $event.stopPropagation()">
            <i class="fas fa-times"></i>
          </button>
        </div>
      }
    </div>
  `,
})
export class NotificationContainerComponent implements OnInit, OnDestroy {
  notifications: Notification[] = [];
  private cb: ((n: Notification[]) => void) | null = null;

  constructor(private notificationService: NotificationService) {}

  ngOnInit(): void {
    this.cb = (n) => (this.notifications = n);
    this.notificationService.onNotificationsChange(this.cb);
  }

  ngOnDestroy(): void {
    this.cb = null;
  }

  dismiss(id: string): void {
    this.notificationService.dismiss(id);
  }
}
