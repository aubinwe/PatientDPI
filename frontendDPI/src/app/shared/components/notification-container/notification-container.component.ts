import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { Notification, NotificationService } from '../../../core/services/notification.service';
import { NgClass } from '@angular/common';

@Component({
  selector: 'app-notification-container',
  standalone: true,
  imports: [NgClass],
  template: `
    <div class="notification-container">
      @for (n of notifications; track n.id) {
        <div class="notification" [ngClass]="'notification-' + n.type" (click)="dismiss(n.id)">
          <div class="notification-progress-bar" [style.animation-duration]="n.duration + 'ms'"></div>
          <div class="notification-icon">
            @switch (n.type) {
              @case ('success') { <i class="fas fa-check-circle"></i> }
              @case ('error')   { <i class="fas fa-exclamation-circle"></i> }
              @case ('warning') { <i class="fas fa-exclamation-triangle"></i> }
              @default          { <i class="fas fa-info-circle"></i> }
            }
          </div>
          <div class="notification-body">
            <div class="notification-title">{{ n.title }}</div>
            <div class="notification-message">{{ n.message }}</div>
          </div>
          <button class="notification-close" (click)="dismiss(n.id); $event.stopPropagation()">
            <i class="fas fa-times"></i>
          </button>
        </div>
      }
    </div>
  `,
})
export class NotificationContainerComponent implements OnInit, OnDestroy {
  notifications: Notification[] = [];
  private sub!: Subscription;

  constructor(
    private readonly svc: NotificationService,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.sub = this.svc.getNotifications$().subscribe(list => {
      this.notifications = list;
      this.cdr.detectChanges();
    });
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  dismiss(id: string): void {
    this.svc.dismiss(id);
  }
}
