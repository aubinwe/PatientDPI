import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../../core/services/auth.service';

function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password');
  const confirmation = control.get('password_confirmation');
  return password && confirmation && password.value !== confirmation.value ? { mismatch: true } : null;
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css'
})
export class RegisterComponent {
  registerForm: FormGroup;
  isLoading = false;
  errorMessage = '';
  fieldErrors: Record<string, string> = {};

  constructor(
    private readonly fb: FormBuilder,
    private readonly authService: AuthService,
    private readonly router: Router
  ) {
    this.registerForm = this.fb.group({
      nom: ['', [Validators.required]],
      prenom: ['', [Validators.required]],
      sexe: ['', [Validators.required]],
      role: ['patient', [Validators.required]],
      telephone: ['', [Validators.required, Validators.pattern(/^[0-9]{8,}$/)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      password_confirmation: ['', [Validators.required]],
      lieuNaissance: [''],
      dateNaissance: [''],
    }, { validators: passwordMatchValidator });

    this.registerForm.get('role')?.valueChanges.subscribe(role => {
      const lieu = this.registerForm.get('lieuNaissance');
      const date = this.registerForm.get('dateNaissance');
      if (role === 'patient') {
        lieu?.setValidators([Validators.required]);
        date?.setValidators([Validators.required]);
      } else {
        lieu?.clearValidators();
        date?.clearValidators();
      }
      lieu?.updateValueAndValidity();
      date?.updateValueAndValidity();
    });
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.fieldErrors = {};

    this.authService.register(this.registerForm.value).subscribe({
      next: (response) => {
        const role = response.user.role;
        const routes: Record<string, string> = {
          patient: '/patient/dashboard',
          gerant: '/gerant/dashboard',
          prescripteur: '/prescripteur/dashboard',
          administrateur: '/admin/dashboard',
        };
        this.router.navigate([routes[role] ?? '/']);
      },
      error: (err) => {
        this.isLoading = false;
        if (err.error?.errors) {
          for (const [field, messages] of Object.entries(err.error.errors)) {
            const msgs = messages as string[];
            if (msgs.length) this.fieldErrors[field] = msgs[0];
          }
        }
        this.errorMessage = err.error?.message || (err.status === 0 ? 'Impossible de contacter le serveur' : "Erreur lors de l'inscription");
      }
    });
  }
}
