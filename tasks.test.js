// Run with node --test tasks.test.js. No package installation required.
const test = require('node:test');
const assert = require('node:assert/strict');
const model = require('./tasks.js');

const list = [
  {id:'3',title:'Review report',category:'Study',due:'',done:false,example:false},
  {id:'2',title:'Book tickets',category:'Personal',due:'2026-12-31',done:true,example:false},
  {id:'1',title:'Buy fruit',category:'Home',due:'2027-01-02',done:false,example:false}
];
const ids = tasks => tasks.map(t => t.id);

test('A new browser gets examples, a saved empty list stays empty', () => {
  assert.ok(model.read(null).every(t => t.example));
  assert.ok(model.read(null).length > 0);
  assert.deepEqual(model.read('[]'), []);
});
test('Serialization preserves title, status, category and date', () => {
  assert.deepEqual(model.read(JSON.stringify(list)), list);
});
test('Invalid JSON and duplicate IDs cannot silently replace a list', () => {
  assert.throws(() => model.read('['));
  assert.throws(() => model.read(JSON.stringify([list[0], list[0]])));
  assert.throws(() => model.read('{}'));
});
test('Whitespace is trimmed and an empty title is rejected', () => {
  assert.equal(model.normalize('  Plan  ', '', '').title, 'Plan');
  assert.throws(() => model.normalize('    ', '', ''));
});
test('The 160 character limit is inclusive', () => {
  assert.equal(model.normalize('x'.repeat(160),'','').title.length, 160);
  assert.throws(() => model.normalize('x'.repeat(161),'',''));
});
test('Only known categories and calendar dates are accepted', () => {
  assert.throws(() => model.normalize('Task','School',''));
  assert.throws(() => model.normalize('Task','Home','2025-02-29'));
  assert.equal(model.normalize('Task','Work','2028-02-29').due,'2028-02-29');
});
test('All tasks keeps unfinished tasks first without changing storage order', () => {
  assert.deepEqual(ids(model.select(list,'all','','default')), ['3','1','2']);
  assert.deepEqual(ids(list), ['3','2','1']);
});
test('Active and completed filters are disjoint', () => {
  assert.deepEqual(ids(model.select(list,'active','','default')), ['3','1']);
  assert.deepEqual(ids(model.select(list,'completed','','default')), ['2']);
});
test('Search combines state and category, ignoring case and extra spaces', () => {
  assert.deepEqual(ids(model.select(list,'active',' STUDY ','default')), ['3']);
  assert.deepEqual(model.select(list,'completed','fruit','default'), []);
  assert.deepEqual(ids(model.select(list,'all','FRUIT','default')), ['1']);
});
test('Due date sort puts unscheduled tasks last', () => {
  assert.deepEqual(ids(model.select(list,'all','','date')), ['2','1','3']);
});
test('Alphabetical order and newest order are independent', () => {
  assert.deepEqual(ids(model.select(list,'all','','az')), ['2','1','3']);
  assert.deepEqual(ids(model.select(list,'all','','newest')), ['3','2','1']);
});
test('Progress rounds and handles zero and full completion', () => {
  assert.deepEqual(model.counts(list), {all:3,completed:1,active:2,percent:33});
  assert.equal(model.counts([]).percent, 0);
  assert.equal(model.counts([list[1]]).percent, 100);
});
test('Relative labels use local dates across the new year', () => {
  const eve = new Date(2026,11,31,23,59);
  assert.equal(model.dueLabel('2026-12-31',eve),'Today');
  assert.equal(model.dueLabel('2027-01-01',eve),'Tomorrow');
  assert.equal(model.dueLabel('2026-12-30',eve),'Yesterday');
  assert.equal(model.dueLabel('',eve),'');
});
test('Changing a title keeps special characters and international text', () => {
  const title = 'जाँच <draft> & ₹';
  assert.equal(model.normalize(title, 'Study','').title, title);
});
