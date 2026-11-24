export function tutorialTasks(state,hasResidents=true){return [
 {id:'street',title:'下車認識村莊',description:'從房車下車，到集會地看看村莊裡的生活。',done:!!state.visitedScenes?.street,destination:'street',button:'下車逛逛'},
 ...(hasResidents?[{id:'talk',title:'認識一位居民',description:'走近場景中的居民，互動後選「打個招呼」。',done:(state.totalTalks||0)>0,destination:'outpost',button:'拜訪據點'}]:[]),
 {id:'supplies',title:'帶回第一份物資',description:'到野外完成一次搜刮，或擊退感染者帶回物資。',done:state.kills>0||(state.survival?.scavenges||0)>0,destination:'explore',button:'前往探索'},
 {id:'harvest',title:'收穫第一根蘿蔔',description:'在農田靠近田地播種，休息一天後再回來收成。',done:state.harvests>0,destination:'farm',button:'前往農田'},
 {id:'cook',title:'煮出第一碗熱湯',description:'到房車內的廚房，使用 2 根蘿蔔完成正式料理火候挑戰。練習不計入。',done:state.cooked>0,destination:'house',button:'回房車煮飯'},
 ...(hasResidents?[{id:'meal',title:'分享一頓晚餐',description:'準備一碗熱湯，和居民互動後選「一起吃飯」。',done:state.meals>0,destination:'outpost',button:'邀居民共餐'}]:[])
 ];}
export function claimTutorialReward(state,hasResidents=true){if(state.tutorialRewardClaimed||!tutorialTasks(state,hasResidents).every(t=>t.done))return false;state.tutorialRewardClaimed=true;state.gold+=50;return true;}
