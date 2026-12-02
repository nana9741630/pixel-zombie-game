import {BOND_DEFAULTS,gainBondAffection} from '../src/relationships.js';
import {createRelationshipUI} from '../src/relationship-ui.js';
export function gainRomanceAffection(core,characters,id,amount){return core.act(G=>gainBondAffection(G,characters,id,amount));}
export const MOD_romance={data:{hearts:10,defaults:BOND_DEFAULTS},state:()=>({version:1,lastBond:null}),screen(G,options){return createRelationshipUI({...options,state:G});},hooks:{onBond(G,id,delta){G.romance.lastBond={id,delta};}}};
