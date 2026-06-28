import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ApiService } from '../../../core/services/api.service';

interface DocumentItem {
  idDocument: number;
  typeDocument: string;
  nomFichier: string;
  taille: number;
  mimeType: string;
  created_at: string;
}

const TYPE_ICONS: Record<string, string> = {
  radio: 'fa-x-ray',
  echo: 'fa-cube',
  labo: 'fa-flask',
  compte_rendu: 'fa-file-lines',
  ordonnance: 'fa-prescription',
  autre: 'fa-file',
};

const TYPE_LABELS: Record<string, string> = {
  radio: 'Radiologie',
  echo: 'Échographie',
  labo: 'Analyse labo',
  compte_rendu: 'Compte rendu',
  ordonnance: 'Ordonnance',
  autre: 'Autre',
};

@Component({
  selector: 'app-documents',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Mes documents médicaux</h1>
        <p class="page-subtitle">Consultez et téléchargez vos documents</p>
      </div>
      <button class="btn btn-primary" (click)="showUploadForm = !showUploadForm">
        <i class="fas fa-upload"></i> {{ showUploadForm ? 'Annuler' : 'Uploader' }}
      </button>
    </div>

    @if (alertMessage) {
      <div class="alert alert-{{ alertType }}">
        <i class="fas fa-{{ alertType === 'success' ? 'check-circle' : 'exclamation-circle' }}"></i>
        {{ alertMessage }}
      </div>
    }

    @if (showUploadForm) {
      <div class="form-card" style="margin-bottom:24px">
        <div class="form-card-header">
          <h2>Uploader un document</h2>
        </div>
        <form [formGroup]="uploadForm" (ngSubmit)="onUpload()">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Type de document <span class="required">*</span></label>
              <select class="form-select" formControlName="typeDocument">
                <option value="">Sélectionner...</option>
                <option value="radio">Radiologie</option>
                <option value="echo">Échographie</option>
                <option value="labo">Analyse laboratoire</option>
                <option value="compte_rendu">Compte rendu</option>
                <option value="ordonnance">Ordonnance</option>
                <option value="autre">Autre</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Fichier <span class="required">*</span></label>
              <input type="file" class="form-input" (change)="onFileSelected($event)"
                     accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx">
            </div>
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary" [disabled]="uploading">
              @if (uploading) { <i class="fas fa-spinner"></i> } @else { <i class="fas fa-upload"></i> }
              Uploader
            </button>
          </div>
        </form>
      </div>
    }

    @if (loading) {
      <div class="loading-state"><i class="fas fa-spinner"></i> Chargement...</div>
    } @else if (error) {
      <div class="error-state"><i class="fas fa-exclamation-circle"></i> Erreur de chargement</div>
    } @else {
      <div class="data-table-wrapper">
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Nom du fichier</th>
                <th>Taille</th>
                <th>Date d'ajout</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (d of documents; track d.idDocument) {
                <tr>
                  <td>
                    <span class="status-badge">
                      <i class="fas {{ typeIcon(d.typeDocument) }}"></i>
                      {{ typeLabel(d.typeDocument) }}
                    </span>
                  </td>
                  <td>{{ d.nomFichier }}</td>
                  <td>{{ formatSize(d.taille) }}</td>
                  <td>{{ d.created_at | date:'medium' }}</td>
                  <td>
                    <button class="action-btn action-btn-view" (click)="download(d)">
                      <i class="fas fa-download"></i> Télécharger
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5" class="empty-state">
                    <i class="fas fa-file-medical"></i>
                    <p>Aucun document médical disponible.</p>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }
  `,
})
export class DocumentsComponent implements OnInit {
  private api = inject(ApiService);
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);

  protected loading = true;
  protected error = false;
  protected documents: DocumentItem[] = [];

  protected showUploadForm = false;
  protected uploading = false;
  protected selectedFile: File | null = null;

  protected alertMessage = '';
  protected alertType: 'success' | 'danger' = 'success';

  protected uploadForm = this.fb.group({
    typeDocument: ['', Validators.required],
  });

  ngOnInit(): void {
    this.loadDocuments();
  }

  private loadDocuments(): void {
    this.api.get<{ data: DocumentItem[] }>('patient/documents').subscribe({
      next: (res) => { this.documents = res.data ?? []; this.loading = false; },
      error: () => { this.error = true; this.loading = false; },
    });
  }

  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files?.[0] ?? null;
  }

  protected onUpload(): void {
    if (this.uploadForm.invalid || !this.selectedFile) return;
    this.uploading = true;
    this.alertMessage = '';

    const formData = new FormData();
    formData.append('typeDocument', this.uploadForm.value.typeDocument!);
    formData.append('fichier', this.selectedFile);

    this.http.post('/api/patient/documents/upload', formData).subscribe({
      next: () => {
        this.alert('success', 'Document uploadé avec succès.');
        this.showUploadForm = false;
        this.uploadForm.reset();
        this.selectedFile = null;
        this.uploading = false;
        this.loadDocuments();
      },
      error: () => {
        this.alert('danger', 'Erreur lors de l\'upload.');
        this.uploading = false;
      },
    });
  }

  protected typeIcon(t: string): string {
    return TYPE_ICONS[t] ?? 'fa-file';
  }

  protected typeLabel(t: string): string {
    return TYPE_LABELS[t] ?? t;
  }

  protected formatSize(bytes: number): string {
    if (!bytes) return '—';
    if (bytes < 1024) return bytes + ' o';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' Ko';
    return (bytes / 1048576).toFixed(1) + ' Mo';
  }

  protected download(d: DocumentItem): void {
    this.api.downloadBlob(`patient/documents/${d.idDocument}/download`).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = d.nomFichier || `document-${d.idDocument}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      },
      error: () => {
        this.alert('danger', 'Erreur lors du téléchargement.');
      }
    });
  }

  private alert(type: 'success' | 'danger', msg: string): void {
    this.alertType = type;
    this.alertMessage = msg;
    setTimeout(() => this.alertMessage = '', 4000);
  }
}
