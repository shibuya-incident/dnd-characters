import { Component, computed, inject, signal } from '@angular/core';
import { CharactersService } from '../../characters.service';
import { GetCharacterByIdResponse, Pet } from '../../models/get-character-by-id/get-character-by-id-response.model';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Loader } from '../../../shared/components/loader/loader.component';
import { DatePipe } from '@angular/common';
import { WeaponsService } from '../../../weapons/weapons-service';
import { GetWeaponsResponse } from '../../../weapons/models/get-weapons/get-weapons-response.model';
import { PagedListResponse } from '../../../shared/models/pagination/paged-list-response';
import { GetWeaponsRequest } from '../../../weapons/models/get-weapons/get-weapons-request.model';
import { GetWeaponsSortBy } from '../../../weapons/models/get-weapons/get-weapons-sort-by';
import { SortDirection } from '../../../shared/models/pagination/sort-direction.enum';
import { ConfirmModal } from '../../../shared/components/confirm-modal/confirm-modal';
import { AddWeaponModal } from '../../components/add-weapon-modal/add-weapon-modal';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { UpdateCharacterRequest } from '../../models/update-character/update-character-request.model';
import { CharacterRace } from '../../models/character-race.enum';
import { CharacterClass } from '../../models/character-class.enum';

@Component({
  imports: [Loader, DatePipe, RouterLink, ConfirmModal, AddWeaponModal, ReactiveFormsModule],
  selector: 'app-character-detail-page',
  styleUrl: './character-detail-page.css',
  templateUrl: './character-detail-page.html',
})

export class CharacterDetailPage {

  readonly charactersService: CharactersService = inject(CharactersService);

  readonly weaponsService: WeaponsService = inject(WeaponsService);

  readonly isLoadingCharacter = signal<boolean>(false);

  readonly isLoadingWeapons = signal<boolean>(false);

  readonly isDeletingWeapon = signal<boolean>(false);

  showRemovePetConfirmation = signal<boolean>(false);

  readonly error = signal<string | null>(null);

  readonly character = signal<GetCharacterByIdResponse | null>(null);

  readonly weapons = signal<PagedListResponse<GetWeaponsResponse> | null>(null);

  private route = inject(ActivatedRoute);

  readonly characterId = Number(this.route.snapshot.paramMap.get('id')) || null;

  readonly weaponCount = computed(() => this.weapons()?.items.length ?? 0);

  readonly request = signal<GetWeaponsRequest>({
      page: 1,
      pageSize: 5,
      sortBy: GetWeaponsSortBy.Name,
      sortDirection: SortDirection.Descending
    });

  showDeleteModal = signal<boolean>(false);

  selectedWeaponId = signal<number | null>(null);

  readonly availableWeaponsRequest = signal<GetWeaponsRequest>({
      page: 1,
      pageSize: 5,
      sortBy: GetWeaponsSortBy.Name,
      sortDirection: SortDirection.Ascending
  });

  readonly availableWeapons = signal<PagedListResponse<GetWeaponsResponse> | null>(null);

  readonly showAddWeaponModal = signal<boolean>(false);

  private readonly formBuilder = inject(FormBuilder).nonNullable;

  readonly isEditingCharacter = signal<boolean>(false);
  readonly isEditingPet = signal<boolean>(false);

  readonly isSavingCharacter = signal<boolean>(false);
  readonly isSavingPet = signal<boolean>(false);

  readonly updateError = signal<string | null>(null);

  readonly characterForm = this.formBuilder.group({
    name: ['', Validators.required],
    surname: [''],
    gender: ['', Validators.required],
    height: [0, [Validators.required, Validators.min(0.01)]],
    age: [0, [Validators.required, Validators.min(1)]],
    birthday: ['', Validators.required],
    lore: ['', Validators.required],
    displayImageUrl: [''],
    race: [0, Validators.required],
    class: [0, Validators.required],
  });

  readonly petForm = this.formBuilder.group({
    name: ['', Validators.required],
    species: ['', Validators.required],
    lore: ['', Validators.required],
    displayImageUrl: ['']
  });

  ngOnInit() {

    if (this.characterId === null) {
      return;
    }

    this.request.update(request => ({
      ...request,
      characterId : this.characterId ?? undefined
    }));

    this.loadCharacter(this.characterId);
    this.loadWeapons();
  }

  loadCharacter(id: number) {
    if (this.isLoadingCharacter()) {
      return;
    }

    this.isLoadingCharacter.set(true);

    this.charactersService.getCharacterById({ id })
      .subscribe({
        next: (response) => {
          this.character.set(response);

          this.characterForm.patchValue({
            name: response.name,
            surname: response.surname ?? '',
            gender: response.gender,
            height: response.height,
            age: response.age,
            birthday: this.formatBirthday(response.birthday),
            lore: response.lore,
            displayImageUrl: response.displayImageUrl ?? '',
            race: response.race,
            class: response.class
          });

          if (response.pet) {
            this.petForm.patchValue({
              name: response.pet.name,
              species: response.pet.species,
              lore: response.pet.lore,
              displayImageUrl: response.pet.displayImageUrl ?? ''
            });
          } else {
            this.petForm.reset();
          }

          this.isLoadingCharacter.set(false);
        },
        error: () => {
          this.error.set('Failed to load character details.');
          this.isLoadingCharacter.set(false);
        }
      });
  }

  private formatBirthday(birthday: Date): string {
    return new Date(birthday).toISOString().split('T')[0];
  }

  loadWeapons() {
    if (this.isLoadingWeapons()){
      return;
    }

    this.isLoadingWeapons.set(true);
    this.weaponsService.getWeapons(this.request())
    .subscribe({
      next: (response) => {
        this.weapons.set(response);
        this.isLoadingWeapons.set(false);
      },
      error: () => {
        this.error.set('Something went wrong')
        this.isLoadingWeapons.set(false);
      }
    });
  }

  deleteWeapon(characterId: number, weaponId: number){
    if (this.isDeletingWeapon()){
      return;
    }

    this.isDeletingWeapon.set(true);

    this.charactersService.deleteCharacterWeapon({characterId, weaponId})
      .subscribe({
        next: () => {
          this.isDeletingWeapon.set(false);
          this.loadWeapons();
        },
        error: () => {
          this.error.set('Failed to remove the selected weapon.');
          this.isDeletingWeapon.set(false);
        }
      });
  }

  confirmDelete(weaponId: number): void {
    this.selectedWeaponId.set(weaponId);
    this.showDeleteModal.set(true);
  }

  cancelDelete(): void {
    this.showDeleteModal.set(false);
    this.selectedWeaponId.set(null);
  }

  executeDelete(): void {
    const weaponId = this.selectedWeaponId();
    const characterId = this.characterId;

    if (weaponId === null || characterId === null) return;

    this.showDeleteModal.set(false);
    this.selectedWeaponId.set(null);

    this.deleteWeapon(characterId, weaponId);
  }

  openAddWeaponModal(): void {
    this.showAddWeaponModal.set(true);
  }

  closeAddWeaponModal(): void {
    this.showAddWeaponModal.set(false);
  }

  addWeapon(weaponId: number): void {
    if (this.characterId === null) return;

    this.charactersService.addCharacterWeapon(this.characterId, weaponId)
      .subscribe({
        next: () => {
          this.closeAddWeaponModal();
          this.loadWeapons();
        },
        error: () => {
          this.error.set('Failed to add the selected weapon.');
        }
      });
  }

  enableCharacterEdit(): void {

    if (this.isEditingPet()) return;

    this.updateError.set(null);
    this.isEditingCharacter.set(true);
  }

  cancelCharacterEdit(): void {
    const character = this.character();

    if (!character) return;

    this.characterForm.patchValue({
      name: character.name,
      surname: character.surname ?? '',
      gender: character.gender,
      height: character.height,
      age: character.age,
      birthday: this.formatBirthday(character.birthday),
      lore: character.lore,
      displayImageUrl: character.displayImageUrl ?? '',
      race: character.race,
      class: character.class
    });

    this.isEditingCharacter.set(false);
    this.updateError.set(null);
  }

  enablePetEdit(): void {

    if (this.isEditingCharacter()) return;

    this.updateError.set(null);
    this.isEditingPet.set(true);
  }

  cancelPetEdit(): void {
    const pet = this.character()?.pet;

    if (pet) {
      this.petForm.patchValue({
        name: pet.name,
        species: pet.species,
        lore: pet.lore,
        displayImageUrl: pet.displayImageUrl ?? ''
      });
    } else {
      this.petForm.reset();
    }

    this.isEditingPet.set(false);
    this.updateError.set(null);
  }

  private createUpdateRequest(pet: Pet | null): UpdateCharacterRequest {
    const form = this.characterForm.getRawValue();

    return {
      name: form.name,
      surname: form.surname || undefined,
      gender: form.gender,
      height: form.height,
      age: form.age,
      birthday: new Date(form.birthday),
      lore: form.lore,
      displayImageUrl: form.displayImageUrl || undefined,
      race: form.race as CharacterRace,
      class: form.class as CharacterClass,
      pet: pet
    };
  }

  saveCharacter(): void {
    if (this.characterId === null || this.characterForm.invalid) {
      this.characterForm.markAllAsTouched();
      return;
    }

    if (this.isSavingCharacter()) return;

    const request = this.createUpdateRequest(this.character()?.pet ?? null);

    this.isSavingCharacter.set(true);
    this.updateError.set(null);

    this.charactersService.updateCharacter(this.characterId, request)
      .subscribe({
        next: () => {
          this.isSavingCharacter.set(false);
          this.isEditingCharacter.set(false);
          this.loadCharacter(this.characterId!);
        },
        error: () => {
          this.updateError.set('Failed to update character.');
          this.isSavingCharacter.set(false);
        }
      });
  }

  savePet(): void {
    if (this.characterId === null || this.characterForm.invalid || this.petForm.invalid) {
      this.characterForm.markAllAsTouched();
      this.petForm.markAllAsTouched();
      return;
    }

    if (this.isSavingPet()) return;

    const petValues = this.petForm.getRawValue();

    const pet: Pet = {
      name: petValues.name,
      species: petValues.species,
      lore: petValues.lore,
      displayImageUrl: petValues.displayImageUrl || undefined
    };

    const request = this.createUpdateRequest(pet);

    this.isSavingPet.set(true);
    this.updateError.set(null);

    this.charactersService.updateCharacter(this.characterId, request)
      .subscribe({
        next: () => {
          this.isSavingPet.set(false);
          this.isEditingPet.set(false);
          this.loadCharacter(this.characterId!);
        },
        error: () => {
          this.updateError.set('Failed to update pet.');
          this.isSavingPet.set(false);
        }
      });
  }

  removePet(): void {
    this.showRemovePetConfirmation.set(true);
  }

  cancelRemovePet(): void {
    this.showRemovePetConfirmation.set(false);
  }

  executeRemovePet(): void {

    if (this.characterId === null || this.characterForm.invalid) {
        this.characterForm.markAllAsTouched();
        return;
    } 

    if (this.isSavingPet()) return;

    this.showRemovePetConfirmation.set(false);
    this.isSavingPet.set(true);
    this.updateError.set(null);

    this.petForm.reset();
    this.isEditingPet.set(false);

    const formValue = this.characterForm.getRawValue();

    const [year, month, day] = formValue.birthday.split('-').map(Number);
    const birthday = new Date(year, month - 1, day);

    const request: UpdateCharacterRequest = {
      ...formValue,
      birthday,
      pet: null
    };

    this.charactersService.updateCharacter(this.characterId!, request)
      .subscribe({
        next: () => {
          this.loadCharacter(this.characterId!);
        },
        error: () => {
          this.updateError.set('Failed to remove pet.');
        }
      });
  }

}
