// Turn playback uses the resolved battle log. These poses never change damage or timing on the server.
const motions={
 'squirrel':       ['rush',0xe0ac58,'leaves',[.14,.27,.0,0],[.91,.78,-.28,.1],[.46,.16,.18,0]],
 'raccoon':        ['swipe',0xc3dbe2,'slashes',[.05,.08,.08,-.8],[.77,.24,-.3,.92],[.59,.12,.12,-.3]],
 'fox':            ['feint',0xff944d,'embers',[.34,.17,.08,-.78],[.81,.54,-.28,.42],[.38,.31,.15,.6]],
 'meerkat':        ['lunge',0xffd88b,'dust',[0,.06,.56,.06],[.91,.1,-.45,-.06],[.55,.04,-.08,.03]],
 'badger':         ['burrow',0xd8ae75,'dust',[.18,-.31,-.28,0],[.76,.4,.32,-.12],[.49,.04,-.15,.12]],
 'otter':          ['roll',0x7addff,'water',[.09,.26,.12,.15],[.81,.35,-.18,Math.PI],[.47,.19,.11,Math.PI*2]],
 'coyote':         ['running',0xeec182,'dust',[.29,.07,-.16,-.24],[.93,.24,-.2,0],[.58,.08,.12,.45]],
 'owl':            ['swoop',0xc5ecff,'wind',[.14,1.11,.48,-.27],[.83,-.23,-.52,.16],[.59,.63,.21,-.45]],
 'bobcat':         ['rake',0xffab62,'slashes',[.05,.02,-.11,-.36],[.76,.68,-.21,.62],[.68,.24,.12,.23]],
 'wolf':           ['howl',0xbddeef,'wave',[.02,.02,.49,0],[.26,.05,.66,.1],[.34,.11,.12,-.1]],
 'cheetah':        ['sprint',0xffcf63,'wind',[.43,.08,-.05,-.2],[.96,.29,-.09,.06],[.79,.12,.09,-.1]],
 'eagle':          ['dive',0xffdf83,'wind',[.27,1.48,.29,-.3],[.85,-.26,-.67,.18],[.41,.82,.33,.26]],
 'jaguar':         ['pounce',0xe6cc69,'leaves',[.07,.1,-.19,.2],[.88,.83,-.44,-.34],[.65,.17,-.08,.27]],
 'crocodile':      ['roll',0x8bce9d,'water',[.28,.04,.05,-.14],[.96,.18,.04,-Math.PI],[.67,.13,-.03,-Math.PI*2]],
 'gorilla':        ['hammer',0xffbe79,'quake',[.1,.28,.33,.2],[.62,.03,-.69,-.16],[.46,.15,.12,.07]],
 'komodo':         ['tail',0xbacf7c,'slashes',[.31,.04,.12,-1.1],[.78,.08,-.07,2.26],[.52,.08,.04,5.1]],
 'lion':           ['roar',0xffc260,'wave',[.09,.09,.61,0],[.42,.12,.48,-.07],[.53,.12,-.11,.07]],
 'tiger':          ['ambush',0xff914a,'slashes',[.23,-.13,-.17,-.48],[.92,.83,-.39,.47],[.67,.27,.22,-.18]],
 'elephant':       ['stomp',0xe6bc8d,'quake',[.13,.08,.49,.14],[.67,.02,-.38,-.04],[.46,.06,.11,.05]],
 'polar-bear':     ['paw',0x9dd5ff,'ice',[.12,.31,.38,-.25],[.66,.16,-.39,.72],[.54,.04,.13,.29]],
 'white-tiger':    ['cross',0xdfeaff,'slashes',[.15,.12,.02,.73],[.91,.68,-.48,-.37],[.73,.22,.18,.61]],
 'snow-leopard':   ['vault',0xa8e9ff,'ice',[.17,.39,.31,-.46],[.86,1.08,-.52,.68],[.43,.45,.29,-.35]],
 'orca':           ['breach',0x70dcfa,'water',[.28,.66,.52,.1],[.82,1.03,-.48,.67],[.62,-.18,-.34,.38]],
 'great-white':    ['bite',0x6dbcff,'water',[.24,-.11,.03,-.46],[.94,.42,.12,.24],[.61,.08,-.17,-.42]],
 'trex':           ['bellow',0xff9657,'wave',[.08,.12,.42,-.17],[.47,.1,.57,.12],[.68,.07,-.19,-.05]],
 'triceratops':    ['horn',0xe8a467,'quake',[.19,.02,-.25,-.06],[.93,.06,.31,.13],[.72,.11,.2,-.04]],
 'smilodon':       ['saber',0xffbd8b,'slashes',[.23,.19,.19,.52],[.87,.62,-.48,-.54],[.69,.11,.22,.09]],
 'mammoth':        ['tusk',0xb4e4ff,'ice',[.22,.06,-.28,-.26],[.72,.13,.27,.64],[.56,.06,-.14,-.12]],
 'aurora-stag':    ['antlers',0x77ffcd,'stars',[.29,.23,.38,-.11],[.82,.48,-.23,.35],[.5,.24,.16,-.44]],
 'moon-wolf':      ['dash',0xbca6ff,'stars',[.38,.17,.16,.31],[.99,.44,-.16,-.45],[.64,.07,.19,.43]],
 'phoenix':        ['flare',0xff9b4f,'embers',[.22,1.39,.38,.34],[.8,.04,-.69,-.36],[.44,.88,.44,.46]],
 'comet-dragon':   ['comet',0x79d9ff,'stars',[.43,1.16,.51,-.53],[.92,-.04,-.73,.57],[.58,.63,.25,-.52]],
 'shadow-panther': ['fade',0xd894ff,'shadow',[.35,-.12,-.12,.49],[.98,.65,-.47,-.65],[.72,.09,.18,.45]],
 'leviathan':      ['surge',0x7196ff,'water',[.15,.62,.17,-.82],[.85,.78,-.21,1.09],[.52,.22,.06,2.7]],
 'dire-bear':      ['crush',0xc285ff,'quake',[.18,.4,.44,.26],[.74,.04,-.61,-.29],[.55,.07,.05,.18]],
 'void-squid':     ['swirl',0xd349df,'shadow',[.08,.7,.39,-1.2],[.63,.38,-.28,1.8],[.46,.4,.14,5.5]]
};

const newMotions={
 'capybara':          ['splash',0x94cdd2,'reed',[.10,-.13,.28,.24],[.66,.16,-.16,-.42],[.49,.08,.05,.21]],
 'red-panda':         ['zigzag',0xfec871,'zigzag',[.32,.18,.02,-.94],[.90,.56,-.36,.43],[.51,.20,.24,-.52]],
 'cassowary':         ['kick',0x7fd4ed,'kick',[.10,.20,.59,.27],[.79,.59,-.31,-.09],[.62,.24,.17,.41]],
 'hippo':             ['chomp',0x82acf6,'chomp',[.05,.07,.47,-.15],[.77,.13,-.35,.18],[.63,.04,.20,.05]],
 'velociraptor':      ['sickle',0xfec878,'sickle',[.22,.21,-.22,-.26],[.98,.89,-.19,.62],[.67,.28,.22,-.19]],
 'stegosaurus':       ['sweep',0xe99556,'sweep',[.21,.02,-.08,-1.17],[.74,.15,.09,2.31],[.60,.04,.09,5.82]],
 'ankylosaurus':      ['club',0xdfc182,'club',[.15,.05,.22,1.37],[.78,.10,-.11,-2.42],[.55,.04,.05,-5.71]],
 'brachiosaurus':     ['stomp',0xefd19b,'stomp',[.11,.13,.46,.025],[.68,-.14,-.49,-.025],[.56,.05,.04,.08]],
 'spinosaurus':       ['surge',0x72d9fb,'surge',[.15,.09,.17,-.46],[.88,.41,-.46,.79],[.61,.12,.11,-.29]],
 'carnotaurus':       ['blitz',0xff8051,'blitz',[.31,.06,-.19,.23],[.97,.20,-.59,-.11],[.75,.05,.12,.19]],
 'parasaurolophus':   ['echo',0xb2ffbd,'echo',[.025,.04,.31,-.21],[.24,.07,.63,.14],[.33,.1,.08,-.11]],
 'pachycephalosaurus':['headbutt',0xe8b8ff,'headbutt',[.18,.27,.16,.40],[.93,.13,-.72,-.19],[.58,.08,.30,.10]]
};
export const ANIMAL_ATTACKS=new Map(Object.entries({...motions,...newMotions}).map(([id,[name,color,effect,...frames]])=>[
 id,{name,color,effect,frames,custom:Object.hasOwn(newMotions,id)}
]));
const zero=[0,0,0,0];
const quickStrike=[[.10,.035,.06,0],[.76,.19,-.19,.09],[.54,.035,.06,.025]];
const lerp=(a,b,s)=>a+(b-a)*s;
const smooth=x=>x*x*(3-2*x);

export function turnPose(id,move,t,damaged,fainted){
 const attack=ANIMAL_ATTACKS.get(id);
 const times=[0,.24,.49,.68,.88];
 const segment=times.findIndex(time=>t<time)-1;
 let go=0,air=0,pitch=0,twist=0;
 if(move!=='guard'&&segment>=0){
  const track=attack.custom&&move==='strike'?quickStrike:attack.frames;
  const endTwist=Math.round(track[2][3]/(Math.PI*2))*Math.PI*2;
  const frames=[zero,...track,[0,0,0,endTwist]];
  const s=smooth((t-times[segment])/(times[segment+1]-times[segment]));
  [go,air,pitch,twist]=frames[segment].map((v,i)=>lerp(v,frames[segment+1][i],s));
  if(move==='strike'){air*=.77;pitch*=.74;}
 }
 const flinch=damaged?Math.sin(Math.PI*Math.min(1,Math.max(0,(t-.49)*4.9))):0;
 const fall=fainted?smooth(Math.min(1,Math.max(0,(t-.64)/.28))):0;
 const effort=Math.sin(Math.PI*Math.min(1,t/.86));
 if(move==='guard'){pitch=-Math.sin(Math.PI*Math.min(1,t/.87))*.21;air=-effort*.16;}
 return {go,air,pitch,twist,flinch,fall,effort};
}
