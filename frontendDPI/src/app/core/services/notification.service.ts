import { Injectable, NgZone } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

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
  private readonly subject = new BehaviorSubject<Notification[]>([]);
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
  private counter = 0;

  constructor(private readonly zone: NgZone) {}

  getNotifications$(): Observable<Notification[]> {
    return this.subject.asObservable();
  }

  show(title: string, message: string, type: Notification['type'] = 'info', duration = 5000): void {
    const id = `n-${++this.counter}-${Date.now()}`;
    this.notifications.push({ id, title, message, type, duration });
    this.emit();

    if (duration > 0) {
      this.scheduleDismiss(id, duration);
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
    this.clearTimer(id);
    this.notifications = this.notifications.filter(n => n.id !== id);
    this.emit();
  }

  clear(): void {
    this.timers.forEach((_, id) => this.clearTimer(id));
    this.timers.clear();
    this.notifications = [];
    this.emit();
  }

  /**
   * Émet la liste dans le zone Angular pour garantir la change detection.
   */
  private emit(): void {
    this.zone.run(() => {
      this.subject.next([...this.notifications]);
    });
  }

  private scheduleDismiss(id: string, duration: number): void {
    this.clearTimer(id);
    const timerId = setTimeout(() => {
      this.timers.delete(id);
      this.dismiss(id);
    }, duration);
    this.timers.set(id, timerId);
  }

  private clearTimer(id: string): void {
    const timerId = this.timers.get(id);
    if (timerId !== undefined) {
      clearTimeout(timerId);
      this.timers.delete(id);
    }
  }
}
