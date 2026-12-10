import test from 'node:test';
import assert from 'node:assert/strict';
import {simulateGoMove,tacticalReplyRisk,chooseMove,REPLY_CANDIDATE_LIMIT} from '../../Manager/IPvGO/ipvgo-manager.js';
test('local simulation captures multiple adjacent chains and preserves input',()=>{
 const b=['.O.','X.X','.O.'];
 const r=simulateGoMove(b,1,1,'O');
 // Each black stone still has two liberties on this board.
 assert.equal(r.captured,0);
 assert.deepEqual(b,['.O.','X.X','.O.']);
 const c=['OXO','O.O','OXO'];
 const capture=simulateGoMove(c,1,1,'O');
 assert.equal(capture.captured,2);
 assert.equal(capture.board[0][1],'.');
 assert.equal(capture.board[2][1],'.');
});
test('local simulation rejects suicide, occupied and offline intersections',()=>{
 const b=['.O.','O.O','.#.'];
 assert.equal(simulateGoMove(b,1,1,'X'),null);
 assert.equal(simulateGoMove(b,2,1,'X'),null);
 assert.equal(simulateGoMove(b,0,1,'X'),null);
});
test('tactical reply recognizes a two-liberty chain becoming vulnerable',()=>{
 const vulnerable=['.....','.OO..','.XXO.','.....','.....'];
 // The chain has three liberties here; reduce one to create a two-liberty group.
 const b=['.....','.OO..','.XXO.','.O...','.....'];
 assert.ok(tacticalReplyRisk(b)>0);
 assert.equal(tacticalReplyRisk(['.....','.....','..X..','.....','.....']),0);
 assert.equal(tacticalReplyRisk(vulnerable),0);
});
test('candidate selection remains legal and bounded, without mutating board',()=>{
 const b=['.....','.....','.....','.....','.....'];
 const mask=b.map((r,x)=>Array.from(r,(_,y)=>x===1&&y===3));
 const result=chooseMove(b,mask);
 assert.deepEqual([result.x,result.y],[1,3]);
 assert.equal(REPLY_CANDIDATE_LIMIT,12);
 assert.deepEqual(b,['.....','.....','.....','.....','.....']);
});
