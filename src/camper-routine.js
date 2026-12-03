import {COMPOSED_HOTSPOTS,COMPOSED_ROOM} from './composed-room.js';
export const CAMPER_STATIONS=Object.fromEntries(COMPOSED_HOTSPOTS.map(h=>[h.id,{...h,facing:{bed:'back',plants:'left',kitchen:'left',chair:'right',basket:'right',door:'front'}[h.id]}]));
CAMPER_STATIONS.wardrobe={...CAMPER_STATIONS.basket,id:'wardrobe',label:'衣櫃',facing:'right'};
export function normalizeCamperRoutine(value){const posture=value?.posture==='sleeping'?'sleeping':'awake',station=posture==='sleeping'?'bed':Object.hasOwn(CAMPER_STATIONS,value?.station)?value.station:'aisle';return {version:1,posture,station};}
export const camperStationPoint=value=>({...CAMPER_STATIONS[normalizeCamperRoutine(value).station]?.anchor||COMPOSED_ROOM.spawn});
export const camperBedPhase=phase=>['reaching-bed','lifting-quilt','climbing-in','kneeling','turning-in','settling','tucking-in','sleeping','waking','yawning','uncovering','sitting-up','getting-out'].includes(phase);
export function camperDelay(milliseconds,signal){return new Promise(resolve=>{if(signal.aborted){resolve(false);return;}const stop=()=>{clearTimeout(timer);resolve(false);},timer=setTimeout(()=>{signal.removeEventListener('abort',stop);resolve(true);},milliseconds);signal.addEventListener('abort',stop,{once:true});});}
// Only stable posture/station are saved. Transient poses belong to one cancellable visit.
export function createCamperRoutine({getState,setState,getScope=()=>'',move,stop,pose,onPhase=()=>{},wait=camperDelay,reduced=()=>false,getStation=id=>CAMPER_STATIONS[id]}){
 let operation=null,phase=normalizeCamperRoutine(getState()).posture;
 const emit=(next,station)=>{phase=next;onPhase(next,station);};
 function cancel(){const old=operation;operation=null;old?.abort();stop?.();emit(normalizeCamperRoutine(getState()).posture,normalizeCamperRoutine(getState()).station);}
 async function run(job){cancel();const controller=new AbortController(),scope=getScope();operation=controller;const signal=controller.signal,valid=()=>!signal.aborted&&operation===controller&&scope===getScope();
  const stage=async(next,station,ms)=>{if(!valid())return false;emit(next,station);pose?.(next,station);await wait(reduced()?Math.min(100,ms):ms,signal);return valid();};
  const awake=async()=>{if(normalizeCamperRoutine(getState()).posture!=='sleeping')return true;for(const[p,ms]of [['waking',550],['yawning',600],['uncovering',700],['sitting-up',500],['getting-out',1000]])if(!await stage(p,'bed',ms))return false;if(!valid())return false;setState({version:1,posture:'awake',station:'bed'});emit('awake','bed');pose?.('awake','bed');return true;};
  try{return await job({signal,valid,stage,awake});}finally{if(operation===controller){operation=null;const stable=normalizeCamperRoutine(getState());emit(stable.posture,stable.station);}}
 }
 return {get phase(){return phase;},get busy(){return !!operation;},cancel,
  async visit(id,onArrive=()=>{}){const station=getStation(id);if(!station)return false;return run(async({signal,valid,stage})=>{emit('arriving',id);const arrived=await move(station.anchor,signal);if(!arrived||!valid())return false;setState({version:1,posture:'awake',station:id});if(!await stage('looking',id,450))return false;if(!valid())return false;emit('awake',id);await onArrive();return true;});},
  async wake(onAwake=()=>{}){return run(async({valid,awake})=>{if(!await awake()||!valid())return false;await onAwake();return true;});},
  async sleep(commit=()=>{}){if(['reaching-bed','lifting-quilt','climbing-in','kneeling','turning-in','settling','tucking-in'].includes(phase))return false;return run(async({signal,valid,stage,awake})=>{if(!await awake())return false;emit('arriving','bed');if(!await move(getStation('bed').anchor,signal)||!valid())return false;for(const[p,ms]of [['reaching-bed',500],['lifting-quilt',600],['climbing-in',850],['kneeling',550],['turning-in',600],['settling',750],['tucking-in',700]])if(!await stage(p,'bed',ms))return false;if(!valid())return false;commit();setState({version:1,posture:'sleeping',station:'bed'});emit('sleeping','bed');pose?.('sleeping','bed');return true;});}
 };
}
