import { Component, computed, inject, signal } from '@angular/core';
import { CharactersService } from '../../characters.service';
import { GetCharacterByIdResponse } from '../../models/get-character-by-id/get-character-by-id-response.model';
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

@Component({
  imports: [Loader, DatePipe, RouterLink, ConfirmModal, AddWeaponModal],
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
          this.isLoadingCharacter.set(false);
        },
        error: () => {
          this.error.set('Failed to load character details.');
          this.isLoadingCharacter.set(false);
        }
      });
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

}
