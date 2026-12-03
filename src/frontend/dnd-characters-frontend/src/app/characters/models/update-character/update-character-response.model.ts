import { CharacterClass } from "../character-class.enum";
import { CharacterRace } from "../character-race.enum";
import { Pet } from "../get-character-by-id/get-character-by-id-response.model";

export interface UpdateCharacterResponse{
    id: number;
    name: string;
    surname?: string;
    gender: string;
    height: number;
    age: number;
    birthday: Date;
    lore: string;
    displayImageUrl?: string;
    race: CharacterRace;
    class: CharacterClass;
    pet: Pet | null;
}