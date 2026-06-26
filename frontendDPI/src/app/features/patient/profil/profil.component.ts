import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-profil',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Mon profil</h1>
        <p class="page-subtitle">Modifiez vos informations personnelles</p>
      </div>
    </div>

    @if (alertMessage) {
      <div class="alert alert-{{ alertType }}">
        <i class="fas fa-{{ alertType === 'success' ? 'check-circle' : 'exclamation-circle' }}"></i>
        {{ alertMessage }}
      </div>
    }

    <div class="form-card">
      <div class="form-card-header">
        <h2>Coordonnées</h2>
        <p>Téléphone et mot de passe</p>
      </div>

      <form [formGroup]="form" (ngSubmit)="onSubmit()">
        <div class="form-group">
          <label class="form-label">Téléphone</label>
          <input type="text" class="form-input" formControlName="telephone"
                 [class.has-error]="form.get('telephone')?.invalid && form.get('telephone')?.touched"
                 placeholder="Votre numéro de téléphone">
          @if (form.get('telephone')?.invalid && form.get('telephone')?.touched) {
            <div class="form-error"><i class="fas fa-exclamation-circle"></i> Numéro de téléphone invalide</div>
          }
        </div>

        <div class="form-section">
          <div class="form-section-title">Changer de mot de passe</div>
          <p style="font-size:13px;color:var(--text-muted);margin:-8px 0 16px">Laissez vide pour conserver le mot de passe actuel.</p>

          <div class="form-group">
            <label class="form-label">Nouveau mot de passe</label>
            <input type="password" class="form-input" formControlName="password"
                   [class.has-error]="form.get('password')?.invalid && form.get('password')?.touched"
                   placeholder="Minimum 8 caractères">
            @if (form.get('password')?.invalid && form.get('password')?.touched) {
              <div class="form-error"><i class="fas fa-exclamation-circle"></i> Minimum 8 caractères</div>
            }
          </div>

          <div class="form-group">
            <label class="form-label">Confirmer le mot de passe</label>
            <input type="password" class="form-input" formControlName="password_confirmation"
                   [class.has-error]="form.errors?.['passwordMismatch'] && form.get('password_confirmation')?.touched"
                   placeholder="Confirmez le mot de passe">
          </div>
        </div>

        <div class="form-actions">
          <button type="submit" class="btn btn-primary" [disabled]="submitting">
            @if (submitting) { <i class="fas fa-spinner"></i> } @else { <i class="fas fa-save"></i> }
            Enregistrer
          </button>
        </div>
      </form>
    </div>
  `,
})
export class ProfilComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);

  protected submitting = false;
  protected alertMessage = '';
  protected alertType: 'success' | 'danger' = 'success';

  protected form = this.fb.group({
    telephone: ['', [Validators.required, Validators.pattern(/^[0-9+\s-]{8,15}$/)]],
    password: ['', [Validators.minLength(8)]],
    password_confirmation: [''],
  }, { validators: this.passwordMatch });

  ngOnInit(): void {
    this.api.get<{ data: { patient?: { user?: { telephone: string } } } }>('patient/informations-medicales').subscribe({
      next: (res) => {
        const tel = res.data?.patient?.user?.telephone ?? '';
        this.form.patchValue({ telephone: tel });
      },
    });
  }

  private passwordMatch(g: { get: (k: string) => any }): { passwordMismatch?: boolean } | null {
    const pwd = g.get('password')?.value;
    const confirm = g.get('password_confirmation')?.value;
    return pwd && confirm && pwd !== confirm ? { passwordMismatch: true } : null;
  }

  protected onSubmit(): void {
    if (this.form.invalid) return;
    this.submitting = true;
    this.alertMessage = '';

    const body: Record<string, string> = {};
    if (this.form.value.telephone) body['telephone'] = this.form.value.telephone;
    if (this.form.value.password) {
      body['password'] = this.form.value.password;
      body['password_confirmation'] = this.form.value.password_confirmation ?? '';
    }

    this.api.put('patient/profil', null, body).subscribe({
      next: () => {
        this.alertType = 'success';
        this.alertMessage = 'Profil mis à jour avec succès.';
        this.form.patchValue({ password: '', password_confirmation: '' });
        this.submitting = false;
        setTimeout(() => this.alertMessage = '', 3000);
      },
      error: () => {
        this.alertType = 'danger';
        this.alertMessage = 'Erreur lors de la mise à jour. Vérifiez vos données.';
        this.submitting = false;
      },
    });
  }
}
