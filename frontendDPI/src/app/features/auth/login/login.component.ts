import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  loginForm: FormGroup;
  isLoading = false;
  errorMessage = '';

  constructor(
    private readonly fb: FormBuilder,
    private readonly authService: AuthService,
    private readonly router: Router
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  get emailControl() {
    return this.loginForm.get('email');
  }

  get passwordControl() {
    return this.loginForm.get('password');
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.authService.login(this.loginForm.value as { email: string; password: string }).subscribe({
      next: (response) => {
        this.redirectByRole(response.user.role);
      },
      error: (err) => {
        this.errorMessage = err.error?.message || err.status === 0 ? 'Impossible de contacter le serveur' : 'Email ou mot de passe incorrect';
        this.isLoading = false;
      }
    });
  }

  private redirectByRole(role: string): void {
    const routes: Record<string, string> = {
      patient: '/patient/dashboard',
      gerant: '/gerant/dashboard',
      prescripteur: '/prescripteur/dashboard',
      administrateur: '/admin/dashboard'
    };

    void this.router.navigate([routes[role] ?? '/']);
  }
}
