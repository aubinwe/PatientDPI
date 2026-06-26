import { Injectable } from '@angular/core';

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  duration: number;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private notifications: Notification[] = [];
  private listeners: Array<(notifications: Notification[]) => void> = [];

  getNotifications(): Notification[] {
    return this.notifications;
  }

  onNotificationsChange(callback: (notifications: Notification[]) => void): void {
    this.listeners.push(callback);
  }

  show(title: string, message: string, type: Notification['type'] = 'info', duration = 5000): void {
    const notification: Notification = {
      id: crypto.randomUUID(),
      title,
      message,
      type,
      duration,
    };
    this.notifications.push(notification);
    this.notify();

    if (duration > 0) {
      setTimeout(() => this.dismiss(notification.id), duration);
    }
  }

  success(title: string, message: string): void {
    this.show(title, message, 'success');
  }

  error(title: string, message: string): void {
    this.show(title, message, 'error', 8000);
  }

  warning(title: string, message: string): void {
    this.show(title, message, 'warning');
  }

  info(title: string, message: string): void {
    this.show(title, message, 'info');
  }

  dismiss(id: string): void {
    this.notifications = this.notifications.filter(n => n.id !== id);
    this.notify();
  }

  clear(): void {
    this.notifications = [];
    this.notify();
  }

  private notify(): void {
    this.listeners.forEach(cb => cb([...this.notifications]));
  }
}
