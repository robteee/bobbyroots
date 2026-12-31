const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{randomUUID}=require('node:crypto');
// Synthetic family only: no real archive records.
const people=[
 ['r','f','m'],['f','gf','gm'],['m','',''],['gf','',''],['gm','',''],
 ['sib','f','m'],['half','f',''],['aunt','gf','gm'],['cousin','','aunt'],['child','r',''],['partner','','']
].map(([id,father,mother])=>({id,name:id,father,mother,sex:'',status:'Family supplied'}));
const archive={people,couples:[['r','partner','']],families:[]};
const context={archive,pages:{tree:()=>''},details:()=>'',render:()=>{},attachPan:()=>{},person:id=>archive.people.find(p=>p.id===id),crypto:{randomUUID},document:{createElement:()=>({}),head:{append(){}},addEventListener(){}},console};
vm.createContext(context);
let src=fs.readFileSync('dist/tree-v4.js','utf8');
src=src.replace(/  render\(\);\n\}\)\(\);\s*$/, '  globalThis.tests={familyGraph,relationTo,changeRelationship,validateParents,syncParentMembership};\n})();');
vm.runInContext(src,context);
const {familyGraph,relationTo,changeRelationship,syncParentMembership}=context.tests;
assert.equal(familyGraph('r',4).pos.size,11);
for(const [id,expected] of [['r','Focus person'],['partner','Partner'],['sib','Sibling'],['half','Half-sibling / sibling'],['aunt','Aunt / uncle'],['cousin','1st cousin'],['child','Child'],['gf','Grandparent']])assert.equal(relationTo('r',id),expected);
let d=structuredClone(archive);d.people.push({id:'new',name:'New',father:'',mother:''});
changeRelationship(d,'r','new','child','father');assert.equal(d.people.at(-1).father,'r');assert(d.families.some(f=>f.children.includes('new')));
changeRelationship(d,'r','new','child','father',true);assert.equal(d.people.at(-1).father,'');assert(!d.families.some(f=>f.children.includes('new')));
changeRelationship(d,'r','new','sibling','father');assert.equal(d.people.at(-1).father,'f');
changeRelationship(d,'r','new','sibling','mother');assert.equal(d.people.at(-1).mother,'m');
assert(d.families.some(f=>f.father==='f'&&f.mother==='m'&&f.children.includes('new')));
assert.throws(()=>changeRelationship(structuredClone(d),'gf','r','parent','father'),/cycle/);
assert.throws(()=>changeRelationship(structuredClone(d),'r','new','parent','father'),/already linked/);
assert.throws(()=>changeRelationship(structuredClone(d),'r','r','partner','father'),/different/);
changeRelationship(d,'r','new','partner','father');assert(d.couples.some(c=>c[0]==='r'&&c[1]==='new'));
changeRelationship(d,'r','new','partner','father',true);assert(!d.couples.some(c=>c.includes('new')));
console.log('PASS: graph, cousin/sibling labels, link/unlink, parent consistency, cycles, occupied parent, partner edits');
