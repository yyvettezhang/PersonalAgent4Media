// Rename team references without changing approved content or public authors.
const names = {林悦:'马瑞',小林:'高晗昱',阿澄:'乔泽宇',Maya:'吕筱',周琪:'谭钦云'};
const memberFields = new Set(['owner','reviewer','publisher','user','by','verifiedBy','createdBy','updatedBy','uploadedBy','assignee']);
const renameText = text => text.replace(/茶旅|林悦|小林|阿澄|Maya|周琪/g, value => value === '茶旅' ? 'TeaFlight' : names[value]);

export function migrateTeamIdentity(state) {
  let changed = false;
  const set = (object, key, value) => {
    if (object[key] !== value) { object[key] = value; changed = true; }
  };
  const walk = value => {
    if (!value || typeof value !== 'object') return;
    for (const [key, item] of Object.entries(value)) {
      if (memberFields.has(key) && typeof item === 'string' && Object.hasOwn(names, item)) set(value, key, names[item]);
      else if (item && typeof item === 'object') walk(item);
    }
  };
  for (const key of ['accounts','projects','jobs','decisions','logs','batches','todos','meeting','assets']) walk(state[key]);
  for (const account of state.accounts || []) {
    if (typeof account.name === 'string') set(account, 'name', renameText(account.name));
  }
  for (const log of state.logs || []) {
    if (typeof log.text === 'string') set(log, 'text', renameText(log.text));
  }
  return changed;
}
