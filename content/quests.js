// Stage 2: existing content moved without changing values or wording.
export const QUEST_CATEGORIES=({main:{label:'主線',color:'#97744a'},tutorial:{label:'入門',color:'#788e68'},side:{label:'支線',color:'#66848e'},daily:{label:'每日',color:'#aa8654'},loop:{label:'循環',color:'#7c7897'},personal:{label:'個人',color:'#ad7e78'},bond:{label:'羈絆',color:'#a26e85'}});
export const QUEST_METRICS=({kills:'擊敗感染者',scavenges:'完成搜刮',harvests:'收成次數',totalTalks:'與居民交談',meals:'一起用餐',cooked:'完成料理'});
export let TUTORIAL_REWARD=50;
export const TUTORIAL_TASKS=[
  {
    "id": "street",
    "title": "下車認識村莊",
    "description": "從房車下車，到集會地看看村莊裡的生活。",
    "destination": "street",
    "button": "下車逛逛",
    "progress": [
      {
        "path": [
          "visitedScenes",
          "street"
        ],
        "operator": "truthy"
      }
    ]
  },
  {
    "id": "talk",
    "title": "認識一位居民",
    "description": "走近場景中的居民，互動後選「打個招呼」。",
    "destination": "outpost",
    "button": "拜訪據點",
    "requiresResidents": true,
    "progress": [
      {
        "path": [
          "totalTalks"
        ],
        "operator": "positive"
      }
    ]
  },
  {
    "id": "supplies",
    "title": "帶回第一份物資",
    "description": "到野外完成一次搜刮，或擊退感染者帶回物資。",
    "destination": "explore",
    "button": "前往探索",
    "progress": [
      {
        "path": [
          "kills"
        ],
        "operator": "positive"
      },
      {
        "path": [
          "survival",
          "scavenges"
        ],
        "operator": "positive"
      }
    ]
  },
  {
    "id": "harvest",
    "title": "收穫第一根蘿蔔",
    "description": "在農田靠近田地播種，休息一天後再回來收成。",
    "destination": "farm",
    "button": "前往農田",
    "progress": [
      {
        "path": [
          "harvests"
        ],
        "operator": "positive"
      }
    ]
  },
  {
    "id": "cook",
    "title": "煮出第一碗熱湯",
    "description": "到房車內的廚房，使用 2 根蘿蔔完成正式料理火候挑戰。練習不計入。",
    "destination": "house",
    "button": "回房車煮飯",
    "progress": [
      {
        "path": [
          "cooked"
        ],
        "operator": "positive"
      }
    ]
  },
  {
    "id": "meal",
    "title": "分享一頓晚餐",
    "description": "準備一碗熱湯，和居民互動後選「一起吃飯」。",
    "destination": "outpost",
    "button": "邀居民共餐",
    "requiresResidents": true,
    "progress": [
      {
        "path": [
          "meals"
        ],
        "operator": "positive"
      }
    ]
  }
];
export const QUEST_DEFINITIONS=[
  {
    "id": "main:settle",
    "category": "main",
    "title": "在松林安頓下來",
    "outline": "找一處能停靠的地方，帶回物資，為自己煮一頓飯。",
    "destination": "street",
    "reward": 30,
    "requirements": [
      {
        "kind": "fixed",
        "label": "認識松林村",
        "goal": 1,
        "source": "visitedStreet"
      },
      {
        "kind": "metric",
        "target": "scavenges",
        "goal": 1,
        "baseline": 0,
        "label": "完成搜刮"
      },
      {
        "kind": "metric",
        "target": "cooked",
        "goal": 1,
        "baseline": 0,
        "label": "完成料理"
      }
    ]
  },
  {
    "id": "side:clear-road",
    "category": "side",
    "title": "清理村外公路",
    "outline": "減少路上的感染者，讓返家的路安全一些。",
    "destination": "explore",
    "reward": 35,
    "requirements": [
      {
        "kind": "metric",
        "target": "kills",
        "goal": 10,
        "baseline": 0,
        "label": "擊敗感染者"
      }
    ]
  },
  {
    "id": "daily:",
    "category": "daily",
    "title": "今天的補給行程",
    "outline": "出門找些能用的物資，讓房車維持補給。",
    "destination": "explore",
    "reward": 10,
    "idFrom": "day",
    "requirements": [
      {
        "kind": "fixed",
        "label": "今日搜刮",
        "goal": 2,
        "source": "dailyScavenges"
      }
    ]
  },
  {
    "id": "loop:",
    "category": "loop",
    "title": "讓鍋裡一直有熱湯",
    "outline": "多備幾碗熱湯，留住旅途中的一點溫暖。",
    "destination": "house",
    "reward": 15,
    "idFrom": "loopRound",
    "requirements": [
      {
        "kind": "fixed",
        "label": "製作熱湯",
        "goal": 3,
        "source": "loopCooking"
      }
    ]
  },
  {
    "id": "bond:shared-meal",
    "category": "bond",
    "title": "有人一起吃的晚餐",
    "outline": "聊聊近況，再一起吃一頓暖和的飯。",
    "destination": "outpost",
    "reward": 15,
    "requiresResidents": true,
    "requirements": [
      {
        "kind": "metric",
        "target": "totalTalks",
        "goal": 3,
        "baseline": 0,
        "label": "與居民交談"
      },
      {
        "kind": "metric",
        "target": "meals",
        "goal": 1,
        "baseline": 0,
        "label": "一起用餐"
      }
    ]
  }
];

export const setTutorialReward=value=>{TUTORIAL_REWARD=value;};
