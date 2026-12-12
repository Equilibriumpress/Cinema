import {shot,type Shot} from '../_shared/city-symphony/timeline';
export const SHOTS:Shot[]=[
 shot(0,4,'night',0,0,{zoom:1.035,title:'AMSTERDAM SYMPHONY'}),
 shot(4,12,'harbor',0,1,{title:'AMSTERDAM SYMPHONY',zoom:1.02}),
 shot(12,20,'station',0,1),shot(20,28,'tram',0,1),
 shot(28,32,'dam-fast',0,1),shot(32,34,'tower',0,1.3),
 shot(34,36,'station',5,1.5),shot(36,38,'tram',5,1.5),
 shot(38,40,'dam-fast',2,1),shot(40,42,'harbor',5,1),
 shot(42,44,'tower',3,1),shot(44,46,'station',8,1),
 shot(46,48,'dam',9,1.4),
 shot(48,64,'dam',12,1,{mode:'grid'}),
 shot(64,76,'canal',4,.5,{zoom:1.04}),
 shot(76,84,'archive',0,1),
 shot(84,92,'archive',4,1,{mode:'split'}),
 shot(92,94,'tram',8,1),shot(94,96,'station',12,1),
 shot(96,97,'dam-fast',4,1),shot(97,98,'tower',5,1),
 shot(98,99,'harbor',10,1),shot(99,100,'canal',8,1),
 shot(100,101,'station',15,1),shot(101,102,'tram',10,1),
 shot(102,103,'dam-fast',6,1),shot(103,104,'tower',6,1),
 shot(104,105,'harbor',14,1),shot(105,106,'dam',20,1),
 shot(106,112,'night',0,0,{zoom:1.04}),
 shot(112,120,'night',0,0,{mode:'credits'})
];
export const MOSAIC=['dam','station','tram','harbor','tower','canal'];
