import {QUEST_DEFINITIONS,QUEST_CATEGORIES,QUEST_METRICS} from '../content/quests.js';
import {sharedItemCatalog} from './bag.js';
import {initializeQuests,questList} from './quest-state.js';
import {mountQuestBoard,questTrackerMarkup} from '../src/quest-ui.js';
export {initializeQuests,questMetric,recordQuestCooking,questList,createPersonalQuest,togglePersonalRequirement,completeQuest,abandonQuest,restoreQuest,deletePersonalQuest,trackedQuests,toggleQuestPin,QUEST_METRICS,QUEST_CATEGORIES} from './quest-state.js';

export function refreshQuestConditions(G,catalog=questCatalog,options={}){
 const progress=Object.fromEntries(questList(G,catalog,{...options,mode:'all'}).map(task=>[task.id,{ready:task.ready,status:task.status,requirements:task.requirements.map(({current,goal,done})=>({current,goal,done}))}]));
 if(G.quest){G.quest.day=G.day;G.quest.progress=progress;}return progress;
}
const questCatalog=sharedItemCatalog();
export const MOD_quest={
 data:{definitions:QUEST_DEFINITIONS,categories:QUEST_CATEGORIES,metrics:QUEST_METRICS},
 state(G){initializeQuests(G);return {version:1,day:G.day,progress:refreshQuestConditions(G)};},
 screen(G,{catalog=questCatalog,view='board',...options}={}){refreshQuestConditions(G,catalog,options);return view==='tracker'?questTrackerMarkup(G,catalog,options):mountQuestBoard({state:G,catalog,...options});},
 hooks:{onDayStart(G){refreshQuestConditions(G);},onDayEnd(G){refreshQuestConditions(G);},onNight(G){refreshQuestConditions(G);},onItem(G){refreshQuestConditions(G);},onBond(G){refreshQuestConditions(G);}}
};
