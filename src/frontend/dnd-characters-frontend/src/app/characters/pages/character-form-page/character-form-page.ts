import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CreateCharacterRequest } from '../../models/create-character/create-character-request.model';
import { CharactersService } from '../../characters.service';

@Component({
  imports: [ReactiveFormsModule],
  standalone: true,
  selector: 'app-character-form-page',
  styleUrl: './character-form-page.css',
  templateUrl: './character-form-page.html',
})

export class CharacterFormPage {

  private readonly characterService = inject(CharactersService);

  private readonly formBuilder = inject(FormBuilder).nonNullable;
  private readonly router = inject(Router);

  readonly isSaving = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  readonly isAddingPet = signal<boolean>(false);

  readonly characterForm = this.formBuilder.group({
    name: ['', Validators.required],
    surname: [''],
    gender: ['', Validators.required],
    height: [0, [Validators.required, Validators.min(0.01)]],
    age: [0, [Validators.required, Validators.min(1)]],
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

  enablePetForm(): void {
    this.isAddingPet.set(true);

    const petControls = this.characterForm.controls.pet.controls;

    petControls.name.addValidators(Validators.required);
    petControls.species.addValidators(Validators.required);
    petControls.lore.addValidators(Validators.required);

    petControls.name.updateValueAndValidity();
    petControls.species.updateValueAndValidity();
    petControls.lore.updateValueAndValidity();
  }

  removePetForm(): void {
    this.isAddingPet.set(false);

    const petControls = this.characterForm.controls.pet.controls;

    petControls.name.clearValidators();
    petControls.species.clearValidators();
    petControls.lore.clearValidators();

    petControls.name.reset();
    petControls.species.reset();
    petControls.lore.reset();
    petControls.displayImageUrl.reset();

    petControls.name.updateValueAndValidity();
    petControls.species.updateValueAndValidity();
    petControls.lore.updateValueAndValidity();
  }

  createCharacter(): void {
    if (this.characterForm.invalid) {
      this.characterForm.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    this.error.set(null);

    const formValue = this.characterForm.getRawValue();

    const [year, month, day] = formValue.birthday.split('-').map(Number);
    const birthday = new Date(year, month - 1, day);

    const request: CreateCharacterRequest = {
      name: formValue.name,
      surname: formValue.surname || undefined,
      gender: formValue.gender,
      height: formValue.height,
      age: formValue.age,
      birthday: birthday,
      lore: formValue.lore,
      displayImageUrl: formValue.displayImageUrl || undefined,
      race: Number(formValue.race) as CreateCharacterRequest['race'],
      class: Number(formValue.class) as CreateCharacterRequest['class'],
      pet: this.isAddingPet() ? {
        name: formValue.pet.name,
        species: formValue.pet.species,
        lore: formValue.pet.lore,
        displayImageUrl: formValue.pet.displayImageUrl || ''
      } : null
    };

    this.characterService.createCharacter(request).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.router.navigate(['/characters', response.id]);
      },
      error: () => {
        this.error.set('Failed to create character. Please try again.');
        this.isSaving.set(false);
      }
    });
  }

  cancelCreate(): void {
    this.router.navigate(['/characters']);
  }
}