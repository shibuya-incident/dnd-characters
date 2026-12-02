import { Component, computed, EventEmitter, inject, OnInit, Output, signal } from '@angular/core';
import { WeaponsService } from '../../../weapons/weapons-service';
import { GetWeaponsResponse } from '../../../weapons/models/get-weapons/get-weapons-response.model';
import { PagedListResponse } from '../../../shared/models/pagination/paged-list-response';
import { GetWeaponsRequest } from '../../../weapons/models/get-weapons/get-weapons-request.model';
import { GetWeaponsSortBy } from '../../../weapons/models/get-weapons/get-weapons-sort-by';
import { SortDirection } from '../../../shared/models/pagination/sort-direction.enum';
import { Loader } from '../../../shared/components/loader/loader.component';

@Component({
  imports: [Loader],
  standalone: true,
  selector: 'app-add-weapon-modal',
  styleUrl: './add-weapon-modal.css',
  templateUrl: './add-weapon-modal.html',
})
export class AddWeaponModal implements OnInit {

  readonly weaponsService = inject(WeaponsService);

  @Output() selected = new EventEmitter<number>();
  @Output() cancelled = new EventEmitter<void>();

  readonly isLoading = signal<boolean>(false);

  readonly error = signal<string | null>(null);

  readonly availableWeapons = signal<PagedListResponse<GetWeaponsResponse> | null>(null);

  readonly selectedWeaponId = signal<number | null>(null);

  readonly searchName = signal<string>('');

  readonly request = signal<GetWeaponsRequest>({
    page: 1,
    pageSize: 5,
    sortBy: GetWeaponsSortBy.Name,
    sortDirection: SortDirection.Ascending,
    onlyAvailable: true
  });

  readonly totalPages = computed(() => {
    const totalCount = this.availableWeapons()?.totalCount ?? 0;
    return Math.ceil(totalCount / this.request().pageSize);
  }); 

  ngOnInit(): void {
    this.loadAvailableWeapons();
  }

  loadAvailableWeapons(): void {
    if (this.isLoading()) {
      return;
    }

    this.isLoading.set(true);

    this.weaponsService.getWeapons(this.request()).subscribe({
      next: (response) => {
        this.availableWeapons.set(response);
        this.isLoading.set(false);
      },
      error: () => {
        this.error.set('Failed to load available weapons.');
        this.isLoading.set(false);
      }
    });
  }

  selectWeapon(weaponId: number): void {
    this.selectedWeaponId.set(weaponId);
  }

  confirmSelection(): void {
    const weaponId = this.selectedWeaponId();

    if (weaponId === null) return;
    
    this.selected.emit(weaponId);
  }

  onSearchChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchName.set(value);
  }

  searchWeapons(): void {
    this.updateRequest({
      page: 1,
      name: this.searchName().trim() || undefined
    });

    this.loadAvailableWeapons();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.request().page) return;

    this.updateRequest({ page });
  }

  private updateRequest(patch: Partial<GetWeaponsRequest>): void {
    if (this.isLoading()) return;

    this.request.update((currentRequest) => ({
      ...currentRequest,
      ...patch
    }));

    this.loadAvailableWeapons();
  }
}
