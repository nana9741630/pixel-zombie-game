// Stage 2: existing content moved without changing values or wording.
export const INVENTORY_RECIPES=Object.freeze({vegetable_soup:{name:'煮蔬菜湯',ingredients:{carrot:2}},carrot_soup:{name:'煮蘿蔔湯',ingredients:{carrot:2,drinking_water:1}}});
export const COOKING_STEPS=[{name:'下鍋',center:.32,speed:.48},{name:'慢燉',center:.67,speed:.57},{name:'收火',center:.48,speed:.66}];
export const COOKING_RULES=Object.freeze({
  "tolerance": 0.2,
  "slowTolerance": 0.28,
  "perfectScore": 85,
  "goodScore": 55,
  "perfectQuality": "完美火候",
  "goodQuality": "香氣十足",
  "normalQuality": "家常滋味",
  "perfectBowls": 2,
  "normalBowls": 1,
  "product": "vegetable_soup",
  "productName": "蔬菜熱湯",
  "productQuantity": "1–2 碗",
  "mealHint": "♥ +35　ϟ +25"
});
