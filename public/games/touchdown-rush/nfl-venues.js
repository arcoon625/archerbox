// Home venues for the 2026 season, using the regular home site for each club.
// https://www.nfl.com/teams/
// https://media.nfl.com/football-information/2026/news/2026-nfl-schedule-announced
const venue=(name,city,structure,detail,options={})=>({name,city,structure,detail,...options});
const sofi=venue('SoFi Stadium','Inglewood, CA','sofi','Infinity Screen · translucent canopy',{turf:true,sign:0x102151});
const metlife=venue('MetLife Stadium','East Rutherford, NJ','metlife','Open bowl · four corner displays',{turf:true});
const venues={
 ARI:venue('State Farm Stadium','Glendale, AZ','arch','Retractable roof · steel trusses',{sign:0xb71833}),
 ATL:venue('Mercedes-Benz Stadium','Atlanta, GA','petals','Petal roof · Halo Board',{turf:true,sign:0x222229}),
 BAL:venue('M&T Bank Stadium','Baltimore, MD','corners','Purple seating · corner video boards',{urban:true,sign:0x154b42}),
 BUF:venue('Highmark Stadium','Orchard Park, NY','canopy','New Highmark Stadium · wraparound canopy',{sign:0x125078}),
 CAR:venue('Bank of America Stadium','Charlotte, NC','city','Charlotte skyline · corner light towers',{turf:true,urban:true,sign:0x103663}),
 CHI:venue('Soldier Field','Chicago, IL','columns','Stone colonnades · lakefront',{urban:true,water:true,sign:0x263443}),
 CIN:venue('Paycor Stadium','Cincinnati, OH','wing','Angled sideline canopies · riverfront',{turf:true,urban:true,water:true,sign:0x242021}),
 CLE:venue('Huntington Bank Field','Cleveland, OH','corners','Corner display decks · Lake Erie',{urban:true,water:true,sign:0x174534}),
 DAL:venue('AT&T Stadium','Arlington, TX','dallas','Retractable roof · center-hung video board',{turf:true,sign:0x0a2742}),
 DEN:venue('Empower Field at Mile High','Denver, CO','ridge','High stands · Rocky Mountain skyline',{sign:0x162955}),
 DET:venue('Ford Field','Detroit, MI','warehouse','Indoor roof · brick warehouse suites',{turf:true,sign:0x093d66}),
 GB:venue('Lambeau Field','Green Bay, WI','atrium','Green and gold bowl · atrium',{sign:0x223a31}),
 HOU:venue('Reliant Stadium','Houston, TX','arch','Retractable roof · glass end walls',{turf:true,sign:0x0a2339}),
 IND:venue('Lucas Oil Stadium','Indianapolis, IN','gable','Gabled roof · brick and glass end wall',{turf:true,sign:0x702727}),
 JAX:venue('EverBank Stadium','Jacksonville, FL','decks','End-zone video boards · club decks',{water:true,sign:0x063d42}),
 KC:venue('GEHA Field at Arrowhead Stadium','Kansas City, MO','arrowhead','Red bowl · open sky',{sign:0x7d1421}),
 LV:venue('Allegiant Stadium','Las Vegas, NV','allegiant','Dark roof · Al Davis Memorial Torch',{sign:0x17191d}),
 LAC:sofi,
 LAR:sofi,
 MIA:venue('Hard Rock Stadium','Miami Gardens, FL','hardrock','Open center · four-corner canopy',{sign:0x0a4f56}),
 MIN:venue('U.S. Bank Stadium','Minneapolis, MN','asymmetric','Angular glass roof · glass entry wall',{turf:true,sign:0x4d3270}),
 NE:venue('Gillette Stadium','Foxborough, MA','lighthouse','North end-zone screen · lighthouse',{turf:true,sign:0x203951}),
 NO:venue('Caesars Superdome','New Orleans, LA','round','Circular dome · enclosed seating',{turf:true,sign:0x544829}),
 NYG:metlife,
 NYJ:metlife,
 PHI:venue('Lincoln Financial Field','Philadelphia, PA','split','Open corners · raised sideline decks',{sign:0x114549}),
 PIT:venue('Acrisure Stadium','Pittsburgh, PA','river','Open river end · yellow seating',{urban:true,water:true,seat:0xf0b31a,sign:0x262c33}),
 SF:venue("Levi's Stadium",'Santa Clara, CA','suites','Tall sideline suite tower',{seat:0xa22029,sign:0x8d1c24}),
 SEA:venue('Lumen Field','Seattle, WA','seattle','Twin arched roofs · Hawks Nest',{turf:true,urban:true,sign:0x172f47}),
 TB:venue('Raymond James Stadium','Tampa, FL','pirate','Buccaneer Cove · pirate ship',{sign:0x751c28}),
 TEN:venue('Nissan Stadium','Nashville, TN','river','Open bowl · Cumberland River',{turf:true,urban:true,water:true,sign:0x173658}),
 WAS:venue('Northwest Stadium','Landover, MD','split','Open stadium · burgundy and gold decks',{sign:0x62233b})
};
const indoor=new Set(['arch','petals','dallas','warehouse','gable','allegiant','sofi','asymmetric','round']);

// Custom clubs can reuse game abbreviations. Only official clubs use NFL venues.
export function homeVenue(team){
 return team?.custom||!team?.id?null:venues[team.mark]??null;
}

export function coveredVenue(venue){
 return !!venue&&indoor.has(venue.structure);
}
