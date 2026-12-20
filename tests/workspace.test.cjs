const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const memory = new Map();
const context = vm.createContext({window:{},Intl,Date,console,localStorage:{getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v)},sessionStorage:{setItem(){},getItem(){return null;}}});
const dependencies=fs.readFileSync(path.join(__dirname,'../frontend/utility/workspace-dependencies.js'),'utf8');
for (const match of dependencies.matchAll(/import ["']([^"']+)["']/g)) vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../frontend/utility',match[1]),'utf8'),context);
const {DashboardModel}=context.window.PlanIT;
const model = new DashboardModel();
assert.equal(model.data.tasks.length, 0, 'Novos ambientes começam sem tarefas de exemplo');
assert.equal(model.activityFor('manager').length, 0, 'Novos ambientes começam sem notificações');
model.data.employees = [
  {id:'FUN-001', name:'Rafael Lima', email:'rafael@example.com', active:true},
  {id:'FUN-002', name:'Ana Oliveira', email:'ana@example.com', active:true}
];
model.data.materials = [{id:'MAT-003', name:'Luva', unit:'un', stock:12}];
model.data.devices = [{id:'ESP-001', employeeId:'FUN-001'}, {id:'ESP-006'}];
model.today='2026-01-02';
assert.equal(JSON.stringify(model.range('last-month')),JSON.stringify({start:'2025-12-01',end:'2025-12-31'}));
assert.equal(JSON.stringify(model.range('last-week')),JSON.stringify({start:'2025-12-22',end:'2025-12-28'}));
model.today='2024-03-05';
assert.equal(model.range('last-month').end,'2024-02-29');
model.data.tasks=[{id:'T1',title:'Inspeção',date:'2026-10-01',employeeId:'FUN-001',status:'pending',priority:'high',history:[]},{id:'T2',title:'Montagem',date:'2026-10-20',employeeId:'FUN-002',status:'done',priority:'normal',history:[]},{id:'T3',title:'Revisão',date:'2026-10-21',employeeId:'FUN-001',status:'pending',priority:'high',history:[]}];
assert.equal(model.tasks({period:'custom',dateStart:'2026-10-01',dateEnd:'2026-10-20'}).length,2);
assert.equal(model.tasks({period:'custom',dateStart:'2026-10-01',dateEnd:'2026-10-20',employee:'FUN-001',priority:'high'}).length,1);
assert.deepEqual(Array.from(model.employees(),e=>e.name),Array.from(model.employees(),e=>e.name).sort((a,b)=>a.localeCompare(b,'pt-BR',{sensitivity:'base'})));
model.data.devices[0].connectionStatus='connecting';
assert.equal(model.devices({deviceEmployee:'FUN-001',deviceConnection:'connecting'}).length,1);
assert.equal(model.devices({deviceEmployee:'FUN-001',deviceConnection:'online'}).length,0);
model.data.activity=[{id:'N1',text:'Camila concluiu uma tarefa.',type:'task',read:false},{id:'N2',text:'Rafael recebeu materiais.',type:'material',read:false}];
assert.throws(()=>model.markNotificationRead('N1','employee'));
model.markNotificationRead('N2','employee');
assert.equal(model.data.activity[0].read,false); assert.equal(model.data.activity[1].read,true);
model.data.requests=[{id:'R1',employeeId:'FUN-001',taskId:'T1',items:[{materialId:'MAT-003',quantity:3,delivered:3,received:3}],date:'2026-10-21'},{id:'R2',employeeId:'FUN-002',taskId:'T2',items:[{materialId:'MAT-003',quantity:3,delivered:3,received:3}],date:'2026-10-21'}];
const stock = model.material('MAT-003').stock;
model.consumeMaterial('R1','MAT-003',2,'Usado na inspeção.','employee');
assert.equal(model.data.requests[0].items[0].consumed,2);
assert.equal(model.material('MAT-003').stock,stock);
assert.equal(model.data.requests[0].consumption[0].note,'Usado na inspeção.');
assert.throws(()=>model.consumeMaterial('R1','MAT-003',2,'','employee'));
assert.throws(()=>model.consumeMaterial('R2','MAT-003',1,'','employee'));
assert.throws(()=>model.consumeMaterial('R1','MAT-003',1,'','manager'));
assert.equal(new DashboardModel().data.requests[0].items[0].consumed,2);
assert.equal(new DashboardModel().data.tasks.length,3);
console.log('OK: períodos, filtros, ordem alfabética, leitura por perfil e consumo.');


assert.equal(model.devices({deviceSort:'id-desc'})[0].id,'ESP-006');
assert.equal(model.employees({peopleSort:'desc'})[0].name,'Rafael Lima');
model.setActor('employee');
const count=model.data.audit.length;
model.consumeMaterial('R1','MAT-003',1,'Uso final','employee');
const entry=model.data.audit.find(row=>row.entity==='R1' && row.changes.some(change=>change.field==='items'));
assert.equal(entry.actor.id,'FUN-001');
assert.equal(entry.actor.role,'employee');
assert.ok(entry.changes.find(change=>change.field==='items').after[0].consumed===3);
assert.ok(model.data.audit.length>count);
const savedCount=model.data.audit.length;
model.save(); assert.equal(model.data.audit.length,savedCount,'Salvar sem alterações não duplica o histórico');
model.recordAccess('Materiais');
assert.equal(model.data.audit[0].action,'Página consultada');
assert.equal(model.auditRecords({role:'employee'}).length,0);
assert.ok(model.auditRecords({role:'manager',auditActor:'FUN-001',auditArea:'Acessos'}).length>0);
const auditIds=model.data.audit.map(row=>row.id);
assert.ok(auditIds.every(id=>new DashboardModel().data.audit.some(row=>row.id===id)));
console.log('OK: ordenação reversa, autoria, antes/depois, acesso, filtros e preservação do histórico.');

const permissionsModel = new DashboardModel();
const ana = permissionsModel.employee('FUN-002');
const rafael = permissionsModel.employee('FUN-001');
assert.equal(permissionsModel.employeePermission(ana, 'tasks'), true, 'Cadastros antigos preservam o acesso');
assert.throws(() => permissionsModel.setEmployeePermission(ana.id, 'audit', true), /Permissão inválida/);
permissionsModel.setEmployeePermission(ana.id, 'tasks', false);
assert.equal(permissionsModel.employeePermission(rafael, 'tasks'), true);
assert.equal(new DashboardModel().employee(ana.id).permissions.tasks, false);
assert.equal(permissionsModel.data.audit[0].entity, ana.id);
assert.equal(permissionsModel.data.audit[0].actor.role, 'manager');
const previousAudit = permissionsModel.data.audit.length;
const store = context.window.PlanIT.WorkspaceStore;
const write = store.write;
store.write = () => { throw new Error('Sem espaço'); };
try {
  assert.throws(() => permissionsModel.setEmployeePermission(ana.id, 'tasks', true), /não permitiu salvar/);
  assert.equal(ana.permissions.tasks, false);
  assert.equal(permissionsModel.data.audit.length, previousAudit);
} finally {
  store.write = write;
}
permissionsModel.previewEmployeeId = ana.id;
permissionsModel.setActor('employee');
assert.equal(permissionsModel.profile('employee').name, ana.name);
assert.equal(permissionsModel.canUse('employee', 'taskStatus'), false, 'A ação exige acesso à área');
assert.equal(permissionsModel.tasks({ role: 'employee' }).length, 0);
const deniedStatus = assert.rejects(permissionsModel.changeStatus('T2', 'doing'), /não tem permissão/);
assert.throws(() => permissionsModel.setEmployeePermission(ana.id, 'tasks', true), /Somente o gestor/);
permissionsModel.setActor('manager');
permissionsModel.setEmployeePermission(ana.id, 'tasks', true);
assert.equal(permissionsModel.canUse('employee', 'taskStatus'), true);
assert.ok(permissionsModel.tasks({ role: 'employee' }).every((task) => task.employeeId === ana.id));
permissionsModel.setEmployeePermission(ana.id, 'requests', false);
assert.equal(permissionsModel.canUse('employee', 'requestCreate'), false);
assert.equal(permissionsModel.canUse('employee', 'requestReceive'), false);
permissionsModel.setEmployeePermission(ana.id, 'requests', true);
permissionsModel.setEmployeePermission(ana.id, 'materials', false);
assert.equal(permissionsModel.canUse('employee', 'materialConsume'), false);
permissionsModel.setEmployeePermission(ana.id, 'materials', true);
permissionsModel.minhasPermissoes = { 'tarefas.verProprias': false, 'tarefas.alterarEstadoProprias': true };
assert.equal(permissionsModel.canUse('employee', 'taskStatus'), false);
assert.equal(permissionsModel.canUse('employee', 'taskExport'), false);
assert.equal(permissionsModel.canUse('employee', 'requestCreate'), false);
delete permissionsModel.minhasPermissoes;
console.log('OK: permissões individuais, persistência, auditoria, dependências, autorização e reversão se o salvamento falhar.');

(async()=>{
  await deniedStatus;
  const calendar = new DashboardModel();
  const event = await calendar.saveEvent({title:'Reunião', date:'2026-11-23', time:'17:59', participantIds:[ana.id, rafael.id]});
  assert.deepEqual(Array.from(new DashboardModel().data.events.at(-1).participantIds), [ana.id, rafael.id]);
  await calendar.saveEvent({...event, participantIds:[rafael.id]}, event.id);
  assert.deepEqual(Array.from(new DashboardModel().data.events.at(-1).participantIds), [rafael.id]);
  const {split, format} = context.window.PlanIT.materialLocation;
  assert.equal(format(split('Prateleira A-01')), 'Prateleira A — 01');
  assert.equal(format(split('Armário B — 00-2')), 'Armário B — 00-2');
  calendar.authenticatedEmployeeEmail = ana.email;
  calendar.setActor('employee');
  calendar.task('T2').status = 'pending';
  calendar.task('T2').materialIds = ['MAT-003'];
  assert.throws(() => calendar.createRequest('T1', [{materialId:'MAT-003', quantity:1}], ''), /não tem permissão/);
  const requestCount = calendar.data.requests.length;
  store.write = () => { throw new Error('Sem espaço'); };
  try {
    assert.throws(() => calendar.createRequest('T2', [{materialId:'MAT-003', quantity:1}], ''), /não permitiu salvar/);
    assert.equal(calendar.data.requests.length, requestCount);
  } finally {
    store.write = write;
  }
  assert.equal(calendar.createRequest('T2', [{materialId:'MAT-003', quantity:2}], '').employeeId, ana.id);
  console.log('OK: participantes e edição de compromissos, localização com zeros e solicitações restritas ao funcionário.');

  vm.runInContext(fs.readFileSync(path.join(__dirname,'../frontend/model/auth/auth-model.js'),'utf8'),context);
  const editedMaterial = model.material('MAT-003');
  const changes = { name: editedMaterial.name, unit: 'kg', stock: 15, minimum: 3, location: 'Prateleira A - 01' };
  context.window.PlanIT.API = {
    async put(endpoint, payload) {
      assert.equal(endpoint, '/materiais/MAT-003');
      assert.equal(payload.unit, 'kg');
      return { ...editedMaterial };
    },
    async get(endpoint, options) {
      assert.equal(endpoint, '/materiais/MAT-003');
      assert.equal(options.cache, 'no-store');
      return { ...changes, unit: 'KG' };
    }
  };
  await model.updateMaterial('MAT-003', changes);
  assert.equal(editedMaterial.unit, 'KG');
  assert.equal(editedMaterial.stock, 15);
  assert.equal(editedMaterial.location, changes.location);

  context.window.PlanIT.API.get = async () => { throw new Error('Consulta indisponível'); };
  await model.updateMaterial('MAT-003', { ...changes, stock: 16 });
  assert.equal(editedMaterial.stock, 16);
  console.log('OK: edição de material sincroniza a resposta atual sem recarregar a página.');

  context.window.PlanIT.API = { async post(endpoint, payload) {
    assert.equal(endpoint, '/auth/authenticate');
    assert.equal(payload.username, 'teste@example.com');
    return {token:'auth-test-token', username:payload.username, role:'ADMIN'};
  } };
  const secret='SenhaApenasNoTeste!123';
  const result=await new context.window.PlanIT.AuthModel().authenticate({email:'teste@example.com',password:secret});
  assert.equal(result.status,'authenticated');
  assert.ok(!memory.get('kivo.demo.workspace.v1').includes(secret));
  assert.equal(memory.get('soldmec.token'), 'auth-test-token');
  console.log('OK: autenticação pelo contrato existente, sem senha no workspace.');
})().catch(error=>{console.error(error);process.exitCode=1;});
