export const EMOTES=[
 {id:'take-l',name:'Take the L',duration:3.2},
 {id:'wave',name:'Wave',duration:2.6},
 {id:'dance',name:'Dance',duration:3.5},
 {id:'double-flex',name:'Double Flex',duration:2.8},
 {id:'dab',name:'Dab',duration:2.0},
 {id:'robot',name:'Robot',duration:3.2},
 {id:'victory-jump',name:'Victory Jump',duration:2.8},
 {id:'bow',name:'Bow',duration:2.4},
 {id:'facepalm',name:'Facepalm',duration:2.8},
 {id:'slow-clap',name:'Slow Clap',duration:3.0},
 {id:'air-guitar',name:'Air Guitar',duration:3.5},
 {id:'spin',name:'Spin',duration:2.4},
 {id:'salute',name:'Salute',duration:2.5},
 {id:'cheer',name:'Cheer',duration:2.9},
 {id:'moonwalk',name:'Moonwalk',duration:3.4}
];
const byId=new Map(EMOTES.map(emote=>[emote.id,emote]));
export const emoteById=id=>byId.get(id);
