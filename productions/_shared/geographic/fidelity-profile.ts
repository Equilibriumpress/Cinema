export type GeographicQuality='performance'|'high'|'cinema';
export const geographicProfiles={performance:{supersampling:1,anisotropy:4,texturePixels:12_000_000,patches:false},high:{supersampling:1.5,anisotropy:8,texturePixels:20_000_000,patches:true},cinema:{supersampling:2,anisotropy:16,texturePixels:32_000_000,patches:true}} as const;
export function getGeographicQuality(exporting=false):GeographicQuality{
 try{const p=localStorage.getItem('cinema.geographic.quality');if(p==='performance'||p==='high'||p==='cinema')return p;}catch{}
 return exporting?'cinema':'high';
}
export function setGeographicQuality(p:GeographicQuality){try{localStorage.setItem('cinema.geographic.quality',p);}catch{}}
