import test from 'node:test';
import assert from 'node:assert/strict';
import {createTreeSpace} from '../js/simulations/tree-space.js';
const board=n=>Array.from({length:n*n},()=>({isGold:false}));
const wall=(x=10,width=1)=>({nodes:[{x:18,y:2,px:x,py:2,width,base:width,parent:-1},{x:18,y:18,px:x,py:18,width,base:width,parent:0}]});
test('a free endpoint cannot hide wood halfway along the displayed corridor',()=>{
 const space=createTreeSpace(wall(),24,board(24));
 const path=space.corridor({x:2,y:10},0,18,.65);
 assert(path.distance<8);assert(path.distance>4);
 assert(!space.allowed({x:8,y:10},{x:9,y:10},.65));
});
test('shoots can emerge from their support but cannot enter wood from outside',()=>{
 const space=createTreeSpace(wall(10,4),24,board(24));
 const emerging=space.corridor({x:10,y:10},0,10,.65);
 assert(emerging.distance>8);assert(emerging.open>5);
 assert(space.corridor({x:5,y:10},0,10,.65).distance<3);
});
test('gold and board edges interrupt the entire path',()=>{
 const cells=board(24);cells[10*24+10].isGold=true;
 const space=createTreeSpace({nodes:[]},24,cells);
 assert(space.corridor({x:2,y:10},0,18,.65).distance<8);
 assert(space.corridor({x:2,y:3},-Math.PI/2,18,.65).distance<3);
});
test('density follows retained wood, independent of expired birth cooldowns',()=>{
 const sparse=createTreeSpace(wall(),24,board(24));
 assert(sparse.density({x:10,y:10},6)<.46);
 const dense=createTreeSpace(wall(10,12),24,board(24));
 assert(dense.density({x:10,y:10},6)>.8);
});
