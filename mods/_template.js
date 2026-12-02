// Register as ['yourModule', MOD_template]. state() defaults are merged into G.yourModule.
// Hooks change G only; external side effects cannot participate in save rollback.
export const MOD_template={
 data:{},
 state:()=>({}),
 screen(G){},
 hooks:{onDayStart(G){},onDayEnd(G){},onNight(G,result){},onItem(G,id,delta){},onBond(G,who,delta){}}
};
