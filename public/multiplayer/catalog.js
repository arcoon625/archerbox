import {maps as megaMaps} from '../games/megacolor-hider/rules.js?v=party1';
import {arenas as rushArenas} from '../games/obstacle-rush/arenas.js';
import {themes} from '../games/build-battle/rules.js';
import {modes} from '../games/dodgeball-arena/rules.js?v=modes2';
import {DISTRICTS} from '../games/skyline-chase/rules.js?v=citycrew1';
import {RIVER_GAME,RIVER_PLAYERS} from '../games/riverbank-fishing/shared-river.js?v=riverfriends1';
import {COURSES} from '../games/mini-golf/rules.js?v=golf-friends1';

export const FRIEND_GAMES=[
 {id:'wildlife-showdown',name:'Wildlife Showdown',arenas:['Forest Arena'],detail:'1v1 card duel · Bring three animals from your collection'},
 {id:'monster-world',name:'Monster World',arenas:['Northhaven'],detail:'2–4 friends · Escape the bus, upgrade your blades and defeat the Rift King together',groupSize:4},
 {id:'megacolor-hider',name:'Megacolor Hider',arenas:megaMaps.map(m=>m.name),detail:'2–4 players · Pick two seekers in the lobby. Bots fill the other spots.',groupSize:4},
 {id:'dogs-v-skeletons',name:'Dogs v Skeletons',arenas:['Moonlit Crypt'],detail:'2–4 friends · Bring your dogs, revive teammates and earn bucks together',groupSize:4},
 {id:'school-trouble',name:'School Trouble',arenas:['After school'],detail:'2–4 friends · Share six keys and escape together',groupSize:4},
 {id:'obstacle-rush',name:'Ultimate Obstacle Rush',arenas:rushArenas.map(a=>a.name),detail:'2–4 friends · Race to the buzzer',groupSize:4},
 {id:'jurassic-island',name:'Dino Tycoon',arenas:['Park visits'],detail:'2–4 friends · Walk through each other’s dinosaur parks',groupSize:4},
 {id:'build-battle',name:'Build Battle',arenas:themes,detail:'2–4 friends · Five minutes to build, then vote',groupSize:4},
 {id:'shark-attack',name:'Shark Attack',arenas:['Escape together','Host is shark','First guest is shark'],detail:'2–4 friends · One shark vs five boats',groupSize:4},
 {id:'dodgeball-arena',name:'Dodgeball Arena',arenas:modes.flatMap(name=>[name+' · Team up',name+' · Against friends']),detail:'8v8 · 2–4 friends · CPUs fill both teams',groupSize:4},
 {id:'alpine-archery',name:'Alpine Archery',arenas:Array.from({length:10},(_,i)=>'Lake Summit · Level '+(i+1)+(i<3?' · Aim assist':'')),detail:'1v1 · Six arrows each · Same wind for both archers'},
 {id:'turbo-kart-racing',name:'Turbo Kart Racing',arenas:['Neon City','Desert Dash','Glacier Circuit','Volcano Valley'],detail:'2 friends + 4 CPU racers'},
 {id:RIVER_GAME,name:'Riverbank Fishing',arenas:['Riverbank'],detail:'2–4 players · Fish together with your own base and upgrades',groupSize:RIVER_PLAYERS},
 {id:'skyline-chase',name:'Skyline Chase',arenas:DISTRICTS.map(d=>d.name),detail:'2–4 friends · CPUs fill the city · 14 players total',groupSize:4},
 {id:'breakaway-tag',name:'Breakaway Tag',arenas:['Training Field'],detail:'2 friends + 17 CPUs · Shared walkable lobby'},
 {id:'hide-and-seek',name:'Hide and Seek',arenas:['After-school Hideout','Maplewood Mansion','Sunset City Park','Oakwood House'],detail:'1 friend seeks, 1 hides + 4 CPU hiders'},
 {id:'shark-racing',name:'Shark Racing',arenas:['Coral Cove','Shipwreck Run','Glow Trench'],detail:'2 friends + 4 CPU sharks'},
 {id:'color-rush',name:'Color Rush',arenas:['Prism Plaza','Neon Night','Skyline Deck'],detail:'2 friends + 6 CPU rivals'},
 {id:'touchdown-rush',name:'NFL Football 27',arenas:['Sunday Field','Friday Lights','Harbor Stadium'],detail:'Opposing teams · 11v11 · CPU teammates'},
 {id:'ultimate-team',name:'NFL Ultimate Team',arenas:['Sunday Field','Friday Lights','Harbor Stadium'],detail:'Opposing teams · 11v11 · CPU teammates'},
 {id:'mini-golf',name:'Mini Golf Mayhem',arenas:['All six holes',...COURSES.map(course=>course.name)],detail:'Two friends · Take turns · Lowest total wins'},
 {id:'fruit-seas',name:'Fruit Seas',arenas:['Starter Island'],detail:'Two friends · Five islands · Shared fights and quests'},
 {id:'bearwatch',name:'Survive 100 Days in a Forest',arenas:['Pine Hollow'],detail:'Two friends · Shared campfire · Survive together'},
 {id:'neon-clash',name:'Rivals',arenas:['Original Arena','Skyline Rooftops','Orbital Station','Construction Clash','Desert Outpost','Frost Fortress','Metro Mayhem'],detail:'Versus or team up · 1v1–4v4'}
];
export const friendGame=id=>FRIEND_GAMES.find(g=>g.id===id)||FRIEND_GAMES[0];
