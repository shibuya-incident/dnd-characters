import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  imports: [ReactiveFormsModule],
  standalone: true,
  selector: 'app-character-form-page',
  styleUrl: './character-form-page.css',
  templateUrl: './character-form-page.html',
})

export class CharacterFormPage {

  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  readonly characterId = Number(this.route.snapshot.paramMap.get('id')) || null;

  readonly characterForm = this.formBuilder.group({
    name: ['', Validators.required],
    surname: [''],
    gender: ['', Validators.required],
    height: [0, [Validators.required, Validators.min(0)]],
    age: [0, [Validators.required, Validators.min(0)]],
    birthday: ['', Validators.required],
    lore: ['', Validators.required],
    displayImageUrl: [''],
    race: ['', Validators.required],
    class: ['', Validators.required],
    pet: this.formBuilder.group({
      name: [''],
      species: [''],
      lore: [''],
      displayImageUrl: ['']
    })
  });

}
