import catalog from '../../showcase/original-films.json';
export const originalFilms=catalog.films;
export const originalFilmCatalog=catalog;
export type OriginalFilm=typeof originalFilms[number];
const byId=new Map(originalFilms.map(f=>[f.id,f]));
export const findOriginalFilm=(id:string)=>byId.get(id);
export const originalFilmCounts={total:originalFilms.length,inline:originalFilms.filter(f=>f.mode==='inline').length,sourceOnly:originalFilms.filter(f=>f.mode==='source-only').length};
