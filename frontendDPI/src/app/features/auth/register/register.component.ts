import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../../core/services/auth.service';
import { ApiService } from '../../../core/services/api.service';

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
export class RegisterComponent implements OnInit {
  registerForm: FormGroup;
  isLoading = false;
  errorMessage = '';
  fieldErrors: Record<string, string> = {};

  private readonly apiService = inject(ApiService);

  structures: { idSanitaire: number; nomSanitaire: string }[] = [];
  services: { idService: number; nomService: string; idSanitaire: number }[] = [];
  filteredServices: { idService: number; nomService: string }[] = [];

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
      specialite: [''],
      idSanitaire: [null as number | null],
      idService: [null as number | null],
    }, { validators: passwordMatchValidator });

    this.registerForm.get('role')?.valueChanges.subscribe(role => {
      const lieu = this.registerForm.get('lieuNaissance');
      const date = this.registerForm.get('dateNaissance');
      const specialite = this.registerForm.get('specialite');
      const idSanitaire = this.registerForm.get('idSanitaire');
      const idService = this.registerForm.get('idService');
      if (role === 'patient') {
        lieu?.setValidators([Validators.required]);
        date?.setValidators([Validators.required]);
        specialite?.clearValidators();
        idSanitaire?.clearValidators();
        idService?.clearValidators();
      } else if (role === 'prescripteur') {
        lieu?.clearValidators();
        date?.clearValidators();
        specialite?.setValidators([Validators.required]);
        idSanitaire?.setValidators([Validators.required]);
        idService?.setValidators([Validators.required]);
        this.loadStructuresAndServices();
      } else {
        lieu?.clearValidators();
        date?.clearValidators();
        specialite?.clearValidators();
        idSanitaire?.clearValidators();
        idService?.clearValidators();
      }
      lieu?.updateValueAndValidity();
      date?.updateValueAndValidity();
      specialite?.updateValueAndValidity();
      idSanitaire?.updateValueAndValidity();
      idService?.updateValueAndValidity();
    });

    this.registerForm.get('idSanitaire')?.valueChanges.subscribe(val => {
      const idSanitaire = val != null ? Number(val) : null;
      this.registerForm.get('idService')?.setValue(null);
      if (idSanitaire) {
        this.filteredServices = this.services.filter(s => Number(s.idSanitaire) === idSanitaire);
      } else {
        this.filteredServices = [];
      }
    });
  }

  ngOnInit(): void {}

  loadStructuresAndServices(): void {
    this.apiService.get<{ data: { idSanitaire: number; nomSanitaire: string }[] }>('public/structures-liste').subscribe({
      next: (res) => { this.structures = res.data ?? []; },
      error: () => { this.structures = []; },
    });
    this.apiService.get<{ data: { idService: number; nomService: string; idSanitaire: number }[] }>('public/services-liste').subscribe({
      next: (res) => {
        this.services = (res.data ?? []).map(s => ({
          idService: Number(s.idService),
          nomService: s.nomService,
          idSanitaire: Number(s.idSanitaire),
        }));
      },
      error: () => { this.services = []; },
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
