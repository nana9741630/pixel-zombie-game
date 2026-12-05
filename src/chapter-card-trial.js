import {createGameplayTestState,GAMEPLAY_TEST_SAVE} from './test-session.js';
import {beginRebirthChapter,advanceRebirthChapter} from './rebirth-chapter.js';
// Disposable first-chapter entry. Never reads the browser's production storage.
export function createChapterCardTrialState(catalog){
 const G=createGameplayTestState(catalog);G.hp=100;beginRebirthChapter(G);advanceRebirthChapter(G,'living');for(let i=0;i<3;i++)advanceRebirthChapter(G);return JSON.parse(JSON.stringify(G));
}
export function createChapterCardTrialStorage(catalog){const data=new Map([[GAMEPLAY_TEST_SAVE,JSON.stringify(createChapterCardTrialState(catalog))]]);return {getItem:key=>data.get(String(key))??null,setItem:(key,value)=>data.set(String(key),String(value)),removeItem:key=>data.delete(String(key))};}
