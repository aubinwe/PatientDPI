import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';

interface AdminStats {
  usersParRole: Record<string, number>;
  totalServices: number;
  totalStructures: number;
  totalPatients: number;
  totalAdmissions: number;
  totalReferences: number;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, StatCardComponent],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.css'
})
export class AdminDashboardComponent implements OnInit {
  protected stats: AdminStats = {
    usersParRole: {},
    totalServices: 0,
    totalStructures: 0,
    totalPatients: 0,
    totalAdmissions: 0,
    totalReferences: 0,
  };
  protected loading = true;
  protected error = false;

  constructor(private readonly api: ApiService) {}

  ngOnInit(): void {
    setTimeout(() => { if (this.loading) { this.loading = false; this.error = true; } }, 5000);

    this.api.get<{ data: AdminStats }>('admin/statistiques').subscribe({
      next: (res) => {
        this.stats = res.data;
        this.loading = false;
      },
      error: () => {
        this.error = true;
        this.loading = false;
      }
    });
  }

  protected totalUtilisateurs(): number {
    return Object.values(this.stats.usersParRole).reduce((a, b) => a + b, 0);
  }

  protected getNb(role: string): number {
    return this.stats.usersParRole[role] ?? 0;
  }
}
