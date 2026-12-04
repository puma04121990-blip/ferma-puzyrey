import {makeGrid} from '../core/grid.ts';
import type {Grid} from '../core/grid.ts';
export function demoGrid(): Grid {
  return makeGrid(8,10,[
    [{row:0,col:0},{type:'red'}],[{row:0,col:1},{type:'red'}],
    [{row:0,col:3},{type:'green'}],[{row:0,col:4},{type:'yellow'}],
    [{row:1,col:0},{type:'red'}],[{row:2,col:0},{type:'purple'}],
    [{row:1,col:3},{type:'green'}],[{row:1,col:4},{type:'orange'}]
  ]);
}
