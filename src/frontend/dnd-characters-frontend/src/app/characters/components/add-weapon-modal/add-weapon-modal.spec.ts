import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AddWeaponModal } from './add-weapon-modal';

describe('AddWeaponModal', () => {
  let component: AddWeaponModal;
  let fixture: ComponentFixture<AddWeaponModal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddWeaponModal],
    }).compileComponents();

    fixture = TestBed.createComponent(AddWeaponModal);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
